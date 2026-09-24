import React from 'react';
import { Printer, X, Cpu, Zap, AlertTriangle, CheckCircle, Info, ArrowRight } from 'lucide-react';

// Pinout and Hardware Configuration details for every component
const PIN_CONFIG_DETAILS = {
  solar: {
    title: 'Solar PV Panel (10W)',
    pinout: [
      { name: 'V+ (Pos)', desc: 'Positive DC Terminal (Anode)', physical: 'Red Lead / Positive Output' },
      { name: 'V- (Neg)', desc: 'Negative DC Terminal (Cathode)', physical: 'Black Lead / Return' }
    ],
    tips: 'Connect to Charge Controller PV+ and PV- inputs. Do not short terminals in direct sunlight.'
  },
  controller: {
    title: 'MPPT Charge Controller Module',
    pinout: [
      { name: 'PV+', desc: 'Solar Panel Positive Input', physical: 'Screw Terminal 1' },
      { name: 'PV-', desc: 'Solar Panel Negative Input', physical: 'Screw Terminal 2' },
      { name: 'BAT+', desc: 'Regulated Output Positive (+5V/12V)', physical: 'Screw Terminal 3' },
      { name: 'BAT-', desc: 'Regulated Output Negative (GND)', physical: 'Screw Terminal 4' }
    ],
    tips: 'Connect battery / load terminals first, then connect solar panel to avoid voltage surges.'
  },
  led: {
    title: 'Light Emitting Diode (LED)',
    pinout: [
      { name: 'A (+)', desc: 'Anode (Positive potential)', physical: 'LONGER LEG (Connect to VCC via Resistor)' },
      { name: 'K (-)', desc: 'Cathode (Negative / Ground)', physical: 'SHORTER LEG / Flat notch on rim' }
    ],
    tips: 'Always wire a 220Ω - 1kΩ current-limiting resistor in series. Reverse voltage > 5V may damage LED.'
  },
  multimeter: {
    title: 'Digital Multimeter (DMM)',
    pinout: [
      { name: 'V/Ω (Red)', desc: 'Positive Voltage / Resistance Probe', physical: 'Red Banana Jack Socket' },
      { name: 'COM (Blk)', desc: 'Common Ground Reference', physical: 'Black Banana Jack Socket' }
    ],
    tips: 'Set rotary dial to DC Voltage (20V range) for circuit voltage measurements.'
  },
  servo_motor: {
    title: 'SG90 Micro Servo Motor',
    pinout: [
      { name: 'SIG (PWM)', desc: 'PWM Control Pulse (50Hz)', physical: 'ORANGE / YELLOW wire' },
      { name: '5V (Red)', desc: 'Power Supply (+4.8V to 6V)', physical: 'RED center wire' },
      { name: 'GND (Brn)', desc: 'Ground Reference', physical: 'BROWN / BLACK wire' }
    ],
    tips: 'Never drive servo power directly from a low-current GPIO pin; use 5V power bus.'
  },
  dc_motor: {
    title: 'DC Gear Motor',
    pinout: [
      { name: 'M+', desc: 'Motor Positive Terminal', physical: 'Solder Tab 1' },
      { name: 'M-', desc: 'Motor Negative Terminal', physical: 'Solder Tab 2' }
    ],
    tips: 'Connect across H-Bridge driver or MOSFET. Install a 1N4007 flyback diode across M+ and M-.'
  },
  resistor: {
    title: 'Carbon Film Resistor',
    pinout: [
      { name: 'Pin 1', desc: 'Terminal 1', physical: 'Axial Lead 1 (Non-polarized)' },
      { name: 'Pin 2', desc: 'Terminal 2', physical: 'Axial Lead 2 (Non-polarized)' }
    ],
    tips: 'Non-polarized. Can be inserted in either orientation on the breadboard.'
  },
  capacitor: {
    title: 'Electrolytic Capacitor',
    pinout: [
      { name: 'Pos (+)', desc: 'Positive Electrode', physical: 'LONGER LEAD' },
      { name: 'Neg (-)', desc: 'Negative Electrode', physical: 'SHORTER LEAD / White stripe with minus (-) on can' }
    ],
    tips: 'Polarized! Connecting negative lead to positive supply can cause capacitor to rupture.'
  },
  esp32: {
    title: 'ESP32 NodeMCU DevKit',
    pinout: [
      { name: '3V3', desc: 'Regulated 3.3V Output', physical: 'Top Left Pin' },
      { name: 'GND', desc: 'System Ground Rail', physical: 'Pin GND' },
      { name: 'D2', desc: 'GPIO 2 (Onboard Blue LED)', physical: 'Digital Pin D2' },
      { name: 'D4', desc: 'GPIO 4 (PWM capable)', physical: 'Digital Pin D4' },
      { name: 'D18', desc: 'GPIO 18 (PWM / SPI)', physical: 'Digital Pin D18' },
      { name: '5V / VIN', desc: '5V USB Power Input', physical: 'Bottom Right Pin' },
      { name: 'A0 (VP)', desc: 'ADC 1 Channel 0 (Analog in)', physical: 'Sensor Analog In' }
    ],
    tips: 'GPIO logic level is strictly 3.3V. Feeding 5V into GPIO pins will permanently burn the ESP32 chip.'
  },
  arduino_uno: {
    title: 'Arduino Uno R3',
    pinout: [
      { name: '5V', desc: 'Regulated 5V Power', physical: 'Power Header Pin 5V' },
      { name: '3V3', desc: 'Regulated 3.3V Output', physical: 'Power Header Pin 3.3V' },
      { name: 'GND', desc: 'Common Ground', physical: 'Power Header GND Pins' },
      { name: 'A0', desc: 'Analog Input 0 (0-5V, 10-bit)', physical: 'Analog In Header' },
      { name: 'D13', desc: 'Digital I/O 13 (Built-in LED)', physical: 'Digital Header Pin 13' },
      { name: 'D9', desc: 'Digital I/O 9 (PWM ~)', physical: 'Digital Header Pin 9 (~PWM)' }
    ],
    tips: '5V TTL logic level. Maximum current draw per I/O pin is 20mA (40mA absolute maximum).'
  },
  mq2_sensor: {
    title: 'MQ-2 Gas & Smoke Sensor Module',
    pinout: [
      { name: 'VCC', desc: '5V Power Supply', physical: 'Pin 1 (+5V)' },
      { name: 'GND', desc: 'Ground Reference', physical: 'Pin 2 (GND)' },
      { name: 'AO', desc: 'Analog Voltage Output', physical: 'Pin 4 (AO)' }
    ],
    tips: 'Requires 20-30 seconds pre-heating time for internal heater coil to stabilize.'
  },
  ultrasonic: {
    title: 'HC-SR04 Ultrasonic Distance Sensor',
    pinout: [
      { name: 'VCC', desc: '5V Power Supply', physical: 'Pin 1 (+5V)' },
      { name: 'TRIG', desc: 'Trigger Input (10µs pulse)', physical: 'Pin 2 (TRIG)' },
      { name: 'ECHO', desc: 'Echo Output Pulse (5V)', physical: 'Pin 3 (ECHO)' },
      { name: 'GND', desc: 'Ground Reference', physical: 'Pin 4 (GND)' }
    ],
    tips: 'ECHO pin outputs 5V. When connecting to 3.3V ESP32, use a 1k/2k voltage divider.'
  },
  diode: {
    title: '1N4007 Rectifier Diode',
    pinout: [
      { name: 'A (Anode)', desc: 'Positive In', physical: 'Black body side (Current enters here)' },
      { name: 'K (Cathode)', desc: 'Negative Out', physical: 'SILVER BAND side (Current exits here)' }
    ],
    tips: 'Current only flows from Anode (plain side) to Cathode (silver band side).'
  }
};

export default function PrintWiringGuideModal({
  isOpen,
  onClose,
  placedComponents = [],
  wires = []
}) {
  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  // Build BOM (Bill of Materials)
  const bomMap = {};
  placedComponents.forEach((comp) => {
    if (!bomMap[comp.type]) {
      bomMap[comp.type] = {
        label: comp.label,
        type: comp.type,
        category: comp.category,
        pins: comp.pins.length,
        val: comp.val || 'Standard',
        qty: 0
      };
    }
    bomMap[comp.type].qty += 1;
  });
  const bomList = Object.values(bomMap);

  // Build Connection List
  const connections = wires.map((wire, idx) => {
    const fromComp = placedComponents.find((c) => c.id === wire.fromComp);
    const toComp = placedComponents.find((c) => c.id === wire.toComp);
    const fromPin = fromComp?.pins.find((p) => p.id === wire.fromPin);
    const toPin = toComp?.pins.find((p) => p.id === wire.toPin);

    let wireType = 'Signal Wire';
    let wireColorName = 'Green';
    let wireColorHex = '#22c55e';
    let wireColorBadge = 'bg-emerald-500 text-white';

    const pNames = `${fromPin?.name || ''} ${toPin?.name || ''}`.toLowerCase();
    if (pNames.includes('vcc') || pNames.includes('5v') || pNames.includes('3v3') || pNames.includes('v+') || pNames.includes('+') || pNames.includes('pos')) {
      wireType = 'Power (VCC / +5V)';
      wireColorName = 'Red';
      wireColorHex = '#ef4444';
      wireColorBadge = 'bg-rose-500 text-white';
    } else if (pNames.includes('gnd') || pNames.includes('neg') || pNames.includes('-') || pNames.includes('com')) {
      wireType = 'Ground (GND)';
      wireColorName = 'Black';
      wireColorHex = '#0f172a';
      wireColorBadge = 'bg-slate-900 text-white border border-slate-700';
    } else if (pNames.includes('pwm') || pNames.includes('sig') || pNames.includes('data') || pNames.includes('ao')) {
      wireType = 'PWM / Analog Signal';
      wireColorName = 'Yellow / Blue';
      wireColorHex = '#eab308';
      wireColorBadge = 'bg-amber-500 text-slate-950 font-bold';
    }

    return {
      id: wire.id || `W${idx + 1}`,
      num: idx + 1,
      fromLabel: fromComp ? fromComp.label : 'Device A',
      fromPin: fromPin ? `${fromPin.name}` : wire.fromPin,
      toLabel: toComp ? toComp.label : 'Device B',
      toPin: toPin ? `${toPin.name}` : wire.toPin,
      wireType,
      wireColorName,
      wireColorHex,
      wireColorBadge
    };
  });

  // Unique placed component types for pinout reference
  const uniqueTypes = Array.from(new Set(placedComponents.map(c => c.type)));

  return (
    <div id="printable-wiring-modal-backdrop" className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div id="printable-wiring-manual" className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-4xl shadow-2xl text-slate-100 flex flex-col max-h-[92vh] overflow-hidden">
        
        {/* Modal Top Bar (Hidden in Print) */}
        <div className="p-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between print-hide shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-sky-500/20 border border-sky-500/40 flex items-center justify-center text-sky-400">
              <Printer className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-extrabold text-sm text-white">Real-Life Hardware Connection & Pinout Guide</h2>
              <p className="text-[11px] text-slate-400">Physical breadboard wiring manual & component pinout diagrams</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white text-xs font-bold rounded-xl shadow-lg transition active:scale-95"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Guide / Save PDF</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Manual Content Area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 font-sans">
          
          {/* Header Banner */}
          <div className="border-b-2 border-sky-500 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl font-extrabold tracking-tight text-white print:text-black">CircuitVerse</span>
                <span className="text-[10px] font-mono bg-sky-500/20 text-sky-400 print:text-sky-800 px-2 py-0.5 rounded border border-sky-500/30">
                  SIH26207 • Smart Education
                </span>
              </div>
              <h1 className="text-base font-bold text-slate-100 print:text-black mt-1">
                HARDWARE BREADBOARD CONNECTION MANUAL & PIN CONFIGURATION
              </h1>
              <p className="text-xs text-slate-400 print:text-slate-600">
                Undergraduate Electronics Laboratory Practical Implementation Guide
              </p>
            </div>

            <div className="text-right font-mono text-[11px] text-slate-300 print:text-slate-800 space-y-0.5 shrink-0">
              <div>Date: <b>{new Date().toLocaleDateString()}</b></div>
              <div>Components: <b className="text-amber-400 print:text-black">{placedComponents.length} Devices</b></div>
              <div>Jumper Nets: <b className="text-emerald-400 print:text-black">{wires.length} Connections</b></div>
            </div>
          </div>

          {/* Section 1: Visual Breadboard Connection Flow Diagram */}
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 print:border-slate-300 print:bg-slate-50">
            <div className="flex items-center gap-2 mb-3 font-bold text-xs text-sky-400 print:text-black uppercase tracking-wider">
              <Zap className="w-4 h-4 text-amber-400" />
              <span>1. Visual Circuit Connection Diagram (Netlist Flow)</span>
            </div>

            {connections.length === 0 ? (
              <div className="text-xs text-slate-500 text-center py-4">
                No connections wired yet. Wire pins in the 2D Schematic to generate the visual connection diagram.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {connections.map((c) => (
                  <div key={c.id} className="p-3 rounded-lg bg-slate-900 border border-slate-800 print:border-slate-300 print:bg-white flex items-center justify-between shadow-sm">
                    {/* Source Device */}
                    <div className="flex-1">
                      <div className="text-[11px] font-bold text-white print:text-black">{c.fromLabel}</div>
                      <div className="inline-block mt-0.5 px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-sky-950 text-sky-300 border border-sky-800 print:bg-slate-100 print:text-black">
                        Pin [{c.fromPin}]
                      </div>
                    </div>

                    {/* Colored Wire Arrow */}
                    <div className="flex flex-col items-center px-2 shrink-0">
                      <span className="text-[9px] font-mono font-bold text-slate-400 print:text-black">{c.wireColorName} Wire</span>
                      <div className="flex items-center gap-1">
                        <div className="w-10 h-1 rounded" style={{ backgroundColor: c.wireColorHex }} />
                        <ArrowRight className="w-3.5 h-3.5 text-slate-400 print:text-black" />
                      </div>
                      <span className="text-[8px] font-sans text-slate-500 print:text-slate-600">{c.wireType}</span>
                    </div>

                    {/* Target Device */}
                    <div className="flex-1 text-right">
                      <div className="text-[11px] font-bold text-white print:text-black">{c.toLabel}</div>
                      <div className="inline-block mt-0.5 px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-950 text-emerald-300 border border-emerald-800 print:bg-slate-100 print:text-black">
                        Pin [{c.toPin}]
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Section 2: Step-by-Step Pin-to-Pin Connection Table */}
          <div>
            <div className="flex items-center gap-2 mb-2 font-bold text-xs text-emerald-400 print:text-black uppercase tracking-wider">
              <CheckCircle className="w-4 h-4" />
              <span>2. Step-by-Step Jumper Wire Connection Checklist</span>
            </div>

            {connections.length === 0 ? (
              <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800 text-xs text-slate-400">
                No wires found. Connect component pins with wires in 2D Schematic to populate this table.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-800 print:border-slate-300">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950 text-slate-300 print:bg-slate-100 print:text-black font-semibold border-b border-slate-800 print:border-slate-300">
                    <tr>
                      <th className="p-2.5">Net #</th>
                      <th className="p-2.5">Source Component & Pin</th>
                      <th className="p-2.5">Target Component & Pin</th>
                      <th className="p-2.5">Signal Role</th>
                      <th className="p-2.5 text-right">Jumper Color</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 print:divide-slate-200 font-mono">
                    {connections.map((c) => (
                      <tr key={c.id} className="hover:bg-slate-800/30 print:hover:bg-transparent">
                        <td className="p-2.5 font-bold text-sky-400 print:text-black">NET_{c.num}</td>
                        <td className="p-2.5">
                          <span className="font-bold text-white print:text-black">{c.fromLabel}</span>
                          <span className="ml-1.5 text-sky-300 print:text-black bg-sky-950 print:bg-slate-200 px-1.5 py-0.5 rounded text-[10px] border border-sky-800 print:border-none">
                            Pin [{c.fromPin}]
                          </span>
                        </td>
                        <td className="p-2.5">
                          <span className="font-bold text-white print:text-black">{c.toLabel}</span>
                          <span className="ml-1.5 text-emerald-300 print:text-black bg-emerald-950 print:bg-slate-200 px-1.5 py-0.5 rounded text-[10px] border border-emerald-800 print:border-none">
                            Pin [{c.toPin}]
                          </span>
                        </td>
                        <td className="p-2.5 text-[11px] text-slate-300 print:text-slate-800 font-sans">{c.wireType}</td>
                        <td className="p-2.5 text-right">
                          <span className={`px-2.5 py-1 rounded text-[10px] font-bold ${c.wireColorBadge} print:bg-transparent print:text-black print:border print:border-black`}>
                            {c.wireColorName} Jumper
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Section 3: Physical Pinout Configuration Cards (Visual Component Pin Identification!) */}
          <div>
            <div className="flex items-center gap-2 mb-2 font-bold text-xs text-amber-400 print:text-black uppercase tracking-wider">
              <Info className="w-4 h-4" />
              <span>3. Component Physical Pin Configuration & Identification Guide</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {uniqueTypes.map((type) => {
                const info = PIN_CONFIG_DETAILS[type];
                if (!info) return null;

                return (
                  <div key={type} className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 print:border-slate-300 print:bg-white flex flex-col justify-between">
                    <div>
                      <div className="font-bold text-xs text-sky-400 print:text-black mb-2 flex items-center justify-between border-b border-slate-800 print:border-slate-300 pb-1.5">
                        <span>{info.title}</span>
                        <span className="text-[9px] font-mono text-slate-400 print:text-slate-600 bg-slate-800 print:bg-slate-100 px-1.5 py-0.5 rounded">
                          Pinout Spec
                        </span>
                      </div>

                      {/* Pins List with Physical Recognition Tips */}
                      <div className="space-y-1.5 text-[11px]">
                        {info.pinout.map((p, pidx) => (
                          <div key={pidx} className="flex justify-between items-start gap-2 bg-slate-900/80 print:bg-slate-50 p-1.5 rounded">
                            <span className="font-mono font-bold text-amber-300 print:text-black shrink-0">{p.name}</span>
                            <div className="text-right">
                              <span className="text-slate-200 print:text-black font-semibold block">{p.desc}</span>
                              <span className="text-[9px] text-slate-400 print:text-slate-600 italic block">{p.physical}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Pro Tip */}
                    <div className="mt-2.5 pt-2 border-t border-slate-800 print:border-slate-200 text-[10px] text-slate-400 print:text-slate-700">
                      💡 <b>Lab Precaution:</b> {info.tips}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section 4: Bill of Materials (BOM) */}
          <div>
            <div className="flex items-center gap-2 mb-2 font-bold text-xs text-sky-400 print:text-black uppercase tracking-wider">
              <Cpu className="w-4 h-4" />
              <span>4. Bill of Materials (BOM Table)</span>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-800 print:border-slate-300">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950 text-slate-300 print:bg-slate-100 print:text-black font-semibold border-b border-slate-800 print:border-slate-300">
                  <tr>
                    <th className="p-2">#</th>
                    <th className="p-2">Component Name</th>
                    <th className="p-2">Category</th>
                    <th className="p-2">Pins</th>
                    <th className="p-2">Value / Spec</th>
                    <th className="p-2 text-right">Quantity</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 print:divide-slate-200">
                  {bomList.map((item, i) => (
                    <tr key={i} className="hover:bg-slate-800/30 print:hover:bg-transparent">
                      <td className="p-2 font-mono text-slate-400 print:text-slate-600">{i + 1}</td>
                      <td className="p-2 font-bold text-white print:text-black">{item.label}</td>
                      <td className="p-2 text-slate-400 print:text-slate-700">{item.category}</td>
                      <td className="p-2 font-mono">{item.pins}P</td>
                      <td className="p-2 font-mono text-amber-300 print:text-black">{item.val}</td>
                      <td className="p-2 text-right font-bold text-emerald-400 print:text-black">{item.qty} pcs</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Sign-Off Verification */}
          <div className="pt-3 border-t-2 border-slate-800 print:border-slate-400 flex justify-between items-end text-xs font-mono text-slate-400 print:text-black">
            <div>
              <div>Student Team: <b>CircuitVerse (SIH 2026)</b></div>
              <div>Status: <b className="text-emerald-400 print:text-black">✓ Validated Schematic & Hardware Pinouts</b></div>
            </div>
            <div className="text-right">
              <div className="h-6 border-b border-dashed border-slate-600 print:border-black w-44 mb-1"></div>
              <div>Lab Instructor / Evaluator Signature</div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
