/**
 * CircuitFailureEngine.js
 * High-fidelity electrical failure and catastrophic damage simulation engine.
 * Detects real-world physical mistakes such as overcurrent, reverse breakdown,
 * direct shorts, and overvoltage, and produces detailed engineering failure reports.
 */

export function analyzeCircuitFailures(placedComponents = [], wires = [], sourceVoltage = 5.0) {
  const damagedComps = new Map(); // compId -> { isDamaged, type, title, reason, labConsequence, fixGuide }
  const failureAlerts = [];

  if (!placedComponents.length || !wires.length) {
    return { damagedComps, failureAlerts, isShortCircuit: false };
  }

  // Build adjacency netlist
  // node: `${compId}:${pinId}`
  const graph = new Map();
  wires.forEach((w) => {
    const n1 = `${w.fromComp}:${w.fromPin}`;
    const n2 = `${w.toComp}:${w.toPin}`;
    if (!graph.has(n1)) graph.set(n1, []);
    if (!graph.has(n2)) graph.set(n2, []);
    graph.get(n1).push({ target: n2, wireId: w.id });
    graph.get(n2).push({ target: n1, wireId: w.id });
  });

  // Helper to check if two pins are connected
  const arePinsConnected = (c1Id, p1Id, c2Id, p2Id, visited = new Set()) => {
    const start = `${c1Id}:${p1Id}`;
    const target = `${c2Id}:${p2Id}`;
    if (start === target) return true;

    const stack = [start];
    visited.add(start);

    while (stack.length > 0) {
      const cur = stack.pop();
      if (cur === target) return true;

      const neighbors = graph.get(cur) || [];
      for (const n of neighbors) {
        if (!visited.has(n.target)) {
          visited.add(n.target);
          stack.push(n.target);
        }
      }
    }
    return false;
  };

  // Find all power sources
  const powerSources = placedComponents.filter((c) =>
    ['solar', 'battery', 'dc_source', 'controller'].includes(c.type)
  );

  let isShortCircuit = false;

  // 1. CHECK DIRECT SHORT CIRCUIT ON POWER SOURCES
  powerSources.forEach((src) => {
    let posPin = 'pos';
    let negPin = 'neg';

    if (src.type === 'controller') {
      posPin = 'out_pos';
      negPin = 'out_neg';
    }

    if (arePinsConnected(src.id, posPin, src.id, negPin)) {
      isShortCircuit = true;
      const failure = {
        compId: src.id,
        compName: src.label,
        failureType: 'DEAD_SHORT',
        title: 'Catastrophic Dead Short Circuit',
        reason: `Direct connection between positive (${posPin}) and negative/ground (${negPin}) terminals with 0Ω impedance.`,
        labConsequence: 'In a real hardware lab, this draws >15A surge, causing rapid boiling of battery cells, melted jumper insulation, and PCB trace vaporisation.',
        fixGuide: 'Immediately disconnect the shorting wire and ensure an active electrical load is placed in series between VCC and GND.'
      };
      damagedComps.set(src.id, failure);
      failureAlerts.push(failure);
    }
  });

  // 2. CHECK LED DAMAGE (OVERCURRENT / NO CURRENT-LIMITING RESISTOR OR REVERSE BREAKDOWN)
  const leds = placedComponents.filter((c) => c.type === 'led');
  const resistors = placedComponents.filter((c) => c.type === 'resistor');

  leds.forEach((led) => {
    powerSources.forEach((src) => {
      let srcPos = 'pos';
      let srcNeg = 'neg';
      if (src.type === 'controller') {
        srcPos = 'out_pos';
        srcNeg = 'out_neg';
      }

      // Check if Anode is connected to Pos, and Cathode connected to Neg
      const anodeToPos = arePinsConnected(led.id, 'anode', src.id, srcPos);
      const cathodeToNeg = arePinsConnected(led.id, 'cathode', src.id, srcNeg);

      // Check if Cathode is connected to Pos, and Anode connected to Neg (Reverse Polarity)
      const cathodeToPos = arePinsConnected(led.id, 'cathode', src.id, srcPos);
      const anodeToNeg = arePinsConnected(led.id, 'anode', src.id, srcNeg);

      // Check if ANY resistor is in the path
      let hasSeriesResistor = false;
      resistors.forEach((res) => {
        // A resistor is in series if one pin connects towards source and other towards LED
        const pin1ToSrc = arePinsConnected(res.id, '1', src.id, srcPos) || arePinsConnected(res.id, '1', src.id, srcNeg);
        const pin2ToLed = arePinsConnected(res.id, '2', led.id, 'anode') || arePinsConnected(res.id, '2', led.id, 'cathode');
        const pin2ToSrc = arePinsConnected(res.id, '2', src.id, srcPos) || arePinsConnected(res.id, '2', src.id, srcNeg);
        const pin1ToLed = arePinsConnected(res.id, '1', led.id, 'anode') || arePinsConnected(res.id, '1', led.id, 'cathode');

        if ((pin1ToSrc && pin2ToLed) || (pin2ToSrc && pin1ToLed)) {
          hasSeriesResistor = true;
        }
      });

      // CASE A: Direct Forward Connection with No Current-Limiting Resistor (Thermal Runaway)
      if (anodeToPos && cathodeToNeg && !hasSeriesResistor) {
        const failure = {
          compId: led.id,
          compName: led.label,
          failureType: 'THERMAL_RUNAWAY',
          title: 'PN Junction Burnout (Overcurrent Thermal Runaway)',
          reason: `Connected directly across ${src.label} without a current-limiting resistor. Forward current exceeded 350mA (Max rated: 20mA).`,
          labConsequence: 'In a physical lab, the transparent epoxy casing instantly snaps with an audible "pop", emitting acrid white smoke as the microscopic semiconductor bond wire vaporizes.',
          fixGuide: 'Insert a 220Ω or 330Ω resistor in series between the positive supply rail and the LED anode pin.'
        };
        damagedComps.set(led.id, failure);
        failureAlerts.push(failure);
      }

      // CASE B: Reverse Breakdown Puncture (Reverse Bias > 5V)
      if (cathodeToPos && anodeToNeg) {
        const failure = {
          compId: led.id,
          compName: led.label,
          failureType: 'REVERSE_BREAKDOWN',
          title: 'Zener Reverse Breakdown Puncture',
          reason: `Connected backwards with Cathode to +VCC and Anode to GND under ${src.label} potential, exceeding the Peak Inverse Voltage (PIV rating 5V).`,
          labConsequence: 'Silicon lattice withstand breakdown causes microscopic avalanche puncture, turning the diode into a permanent high-resistance burnt open-circuit.',
          fixGuide: 'Reverse the connection: connect the Anode (longer lead, +) to positive voltage through a resistor, and Cathode (flat notch, -) to GND.'
        };
        damagedComps.set(led.id, failure);
        failureAlerts.push(failure);
      }
    });
  });

  // 3. CHECK MICROCONTROLLER OVERVOLTAGE (ESP32 / Arduino 3.3V Pin)
  const mcus = placedComponents.filter((c) => ['esp32', 'arduino_uno'].includes(c.type));
  const highVoltageSources = placedComponents.filter((c) =>
    ['battery', 'solar'].includes(c.type)
  );

  mcus.forEach((mcu) => {
    highVoltageSources.forEach((hv) => {
      // If 12V battery connects to 3.3V or analog input directly
      const connectsTo3V3 = arePinsConnected(hv.id, 'pos', mcu.id, '3v3') || arePinsConnected(hv.id, 'pos', mcu.id, 'a0');
      if (connectsTo3V3) {
        const failure = {
          compId: mcu.id,
          compName: mcu.label,
          failureType: 'CMOS_GATE_PUNCTURE',
          title: 'CMOS Sub-Micron Gate Oxide Rupture',
          reason: `High voltage (12V) injected directly into low-voltage 3.3V rail / ADC pin (Maximum tolerance: 3.6V).`,
          labConsequence: 'Dielectric breakdown across the internal silicon MOSFET gates, causing immediate chip freeze, severe overheating (>100°C), and permanent silicon death.',
          fixGuide: 'Route high voltage into a buck converter regulator or resistive voltage divider (e.g. 10kΩ / 3.3kΩ) before connecting to microcontroller GPIOs.'
        };
        damagedComps.set(mcu.id, failure);
        failureAlerts.push(failure);
      }
    });
  });

  // 3B. CHECK GSM SIM800L / 3.3V SENSOR OVERVOLTAGE (Direct 12V Battery Damage)
  const lowVoltModules = placedComponents.filter((c) =>
    ['gsm_sim800l', 'adxl345_accel', 'dht22', 'ky038_sound', 'sw420_vibration'].includes(c.type)
  );
  lowVoltModules.forEach((mod) => {
    highVoltageSources.forEach((hv) => {
      if (arePinsConnected(hv.id, 'pos', mod.id, 'vcc')) {
        const failure = {
          compId: mod.id,
          compName: mod.label,
          failureType: 'SENSOR_OVERVOLTAGE',
          title: 'Overvoltage Module Regulator Burnout',
          reason: `${hv.label} connected directly to ${mod.label} VCC (Max safe input: ${mod.type === 'gsm_sim800l' ? '4.4V' : '5.5V'}).`,
          labConsequence: 'Input protection diode and baseband LDO overheat rapidly, causing brownout smoke and permanent IC damage.',
          fixGuide: mod.type === 'gsm_sim800l'
            ? 'Power SIM800L from an 18650 Li-Ion (3.7-4.2V) or MT3608 step-down supply, and bridge UART signals through a Logic Level Converter.'
            : 'Feed module from a regulated 3.3V/5V rail and use the 4-Ch Logic Level Converter when interfacing 5V Arduino Uno to 3.3V logic.'
        };
        damagedComps.set(mod.id, failure);
        failureAlerts.push(failure);
      }
    });
  });

  // 4. CHECK TRANSISTOR BASE SATURATION OVERCURRENT
  const transistors = placedComponents.filter((c) =>
    ['transistor_npn', 'transistor_pnp'].includes(c.type)
  );
  transistors.forEach((tr) => {
    powerSources.forEach((src) => {
      let srcPos = src.type === 'controller' ? 'out_pos' : 'pos';
      const baseConnectedToVcc = arePinsConnected(tr.id, 'b', src.id, srcPos);
      let hasBaseResistor = false;
      resistors.forEach((res) => {
        if (arePinsConnected(res.id, '1', src.id, srcPos) && arePinsConnected(res.id, '2', tr.id, 'b')) {
          hasBaseResistor = true;
        }
      });
      if (baseConnectedToVcc && !hasBaseResistor) {
        const failure = {
          compId: tr.id,
          compName: tr.label,
          failureType: 'BASE_EMITTER_BLOWOUT',
          title: 'Base-Emitter Junction Blowout',
          reason: `Direct connection of transistor base to +VCC without a current-limiting base resistor (Ib exceeded 100mA).`,
          labConsequence: 'Excessive forward base current destroys the thin emitter-base depletion layer, welding the transistor into a dead short.',
          fixGuide: 'Always connect a 1kΩ to 10kΩ base resistor between the driving signal/rail and the transistor Base pin.'
        };
        damagedComps.set(tr.id, failure);
        failureAlerts.push(failure);
      }
    });
  });

  return {
    damagedComps,
    failureAlerts,
    isShortCircuit
  };
}
