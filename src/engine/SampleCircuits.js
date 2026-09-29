/**
 * SampleCircuits.js
 * Pre-engineered sample circuits with accurate components, positions, and wiring.
 * Allows 1-click loading into both 2D Proteus schematic and 3D Cyber-Physical World.
 */

export const SAMPLE_CIRCUITS = [
  {
    id: 'line_follower_robot',
    name: '🤖 Autonomous Line Follower Robot',
    desc: 'Dual TT gear motors, L298N H-Bridge driver, TCRT5000 dual IR tracking sensors, and 7.4V Li-Ion power.',
    scene: 'road',
    components: [
      { id: 'uno_1', type: 'arduino_uno', label: 'Arduino Uno R3', x: 260, y: 160, rotation: 0, val: 'ATmega328P 16MHz' },
      { id: 'l298n_1', type: 'l298n_driver', label: 'L298N Motor Driver', x: 440, y: 160, rotation: 0, val: 'Dual H-Bridge 2A' },
      { id: 'drive_1', type: 'robot_drive', label: 'Dual Geared Motors & Wheels', x: 620, y: 160, rotation: 0, val: 'Dual TT Motors 6V' },
      { id: 'ir_1', type: 'ir_line_tracker', label: 'Dual IR Line Tracker Sensor', x: 140, y: 260, rotation: 0, val: 'TCRT5000 Dual IR' },
      { id: 'bat_1', type: 'battery_7v4', label: '2S 7.4V Li-Ion Battery Pack', x: 440, y: 320, rotation: 0, val: '7.4V 2500mAh 2S' }
    ],
    wires: [
      { id: 'w1', fromComp: 'bat_1', fromPin: 'pos', toComp: 'l298n_1', toPin: 'vcc12', color: '#ef4444' },
      { id: 'w2', fromComp: 'bat_1', fromPin: 'neg', toComp: 'l298n_1', toPin: 'gnd', color: '#09090b' },
      { id: 'w3', fromComp: 'l298n_1', fromPin: 'vcc5', toComp: 'uno_1', toPin: '5v', color: '#ef4444' },
      { id: 'w4', fromComp: 'l298n_1', fromPin: 'gnd', toComp: 'uno_1', toPin: 'gnd', color: '#09090b' },
      { id: 'w5', fromComp: 'ir_1', fromPin: 'vcc', toComp: 'uno_1', toPin: '5v', color: '#ef4444' },
      { id: 'w6', fromComp: 'ir_1', fromPin: 'gnd', toComp: 'uno_1', toPin: 'gnd', color: '#09090b' },
      { id: 'w7', fromComp: 'ir_1', fromPin: 'ir_l', toComp: 'uno_1', toPin: 'd4', color: '#3b82f6' },
      { id: 'w8', fromComp: 'ir_1', fromPin: 'ir_r', toComp: 'uno_1', toPin: 'd8', color: '#3b82f6' },
      { id: 'w9', fromComp: 'uno_1', fromPin: 'd9', toComp: 'l298n_1', toPin: 'in1', color: '#22c55e' },
      { id: 'w10', fromComp: 'uno_1', fromPin: 'd13', toComp: 'l298n_1', toPin: 'in2', color: '#22c55e' },
      { id: 'w11', fromComp: 'l298n_1', fromPin: 'out1', toComp: 'drive_1', toPin: 'm1_pos', color: '#f59e0b' },
      { id: 'w12', fromComp: 'l298n_1', fromPin: 'out2', toComp: 'drive_1', toPin: 'm1_neg', color: '#f59e0b' },
      { id: 'w13', fromComp: 'l298n_1', fromPin: 'out3', toComp: 'drive_1', toPin: 'm2_pos', color: '#f59e0b' },
      { id: 'w14', fromComp: 'l298n_1', fromPin: 'out4', toComp: 'drive_1', toPin: 'm2_neg', color: '#f59e0b' }
    ]
  },
  {
    id: 'solar_agtech_microgrid',
    name: '☀️ Smart Solar AgTech Microgrid',
    desc: '10W Monocrystalline PV panel, MPPT charge controller, 12V storage battery, DHT11 sensor, and power LED.',
    scene: 'farm',
    components: [
      { id: 'sol_1', type: 'solar', label: 'Solar PV Panel 10W', x: 120, y: 160, rotation: 0, val: '5.2V / 10W' },
      { id: 'ctrl_1', type: 'controller', label: 'MPPT Charge Controller', x: 300, y: 160, rotation: 0, val: '5V Regulated 2A' },
      { id: 'bat_1', type: 'battery', label: 'Battery Pack 12V', x: 480, y: 160, rotation: 0, val: '12V 2200mAh' },
      { id: 'dht_1', type: 'dht11', label: 'DHT11 Temp/Humidity', x: 300, y: 300, rotation: 0, val: '0-50°C / 20-90%' },
      { id: 'led_1', type: 'led', label: 'LED Green', x: 620, y: 220, rotation: 0, val: '2.2V / 20mA' },
      { id: 'res_1', type: 'resistor', label: 'Resistor 220Ω', x: 480, y: 300, rotation: 0, val: '220Ω' },
      { id: 'dmm_1', type: 'multimeter', label: 'Digital Multimeter', x: 640, y: 320, rotation: 0, val: 'DC 20V Range' }
    ],
    wires: [
      { id: 'sw1', fromComp: 'sol_1', fromPin: 'pos', toComp: 'ctrl_1', toPin: 'pv_pos', color: '#ef4444' },
      { id: 'sw2', fromComp: 'sol_1', fromPin: 'neg', toComp: 'ctrl_1', toPin: 'pv_neg', color: '#09090b' },
      { id: 'sw3', fromComp: 'ctrl_1', fromPin: 'out_pos', toComp: 'bat_1', toPin: 'pos', color: '#ef4444' },
      { id: 'sw4', fromComp: 'ctrl_1', fromPin: 'out_neg', toComp: 'bat_1', toPin: 'neg', color: '#09090b' },
      { id: 'sw5', fromComp: 'bat_1', fromPin: 'pos', toComp: 'led_1', toPin: 'anode', color: '#22c55e' },
      { id: 'sw6', fromComp: 'led_1', fromPin: 'cathode', toComp: 'res_1', toPin: '1', color: '#22c55e' },
      { id: 'sw7', fromComp: 'res_1', fromPin: '2', toComp: 'bat_1', toPin: 'neg', color: '#09090b' },
      { id: 'sw8', fromComp: 'bat_1', fromPin: 'pos', toComp: 'dmm_1', toPin: 'red', color: '#ef4444' },
      { id: 'sw9', fromComp: 'bat_1', fromPin: 'neg', toComp: 'dmm_1', toPin: 'com', color: '#09090b' }
    ]
  },
  {
    id: 'breadboard_flasher_servo',
    name: '⚡ Breadboard Dual LED Flasher & Servo',
    desc: '830-Point solderless breadboard, Arduino Uno R3, SG90 micro-servo motor, and alternating flasher LEDs.',
    scene: 'classroom',
    components: [
      { id: 'bb_1', type: 'breadboard', label: '830-Point Solderless Breadboard', x: 380, y: 220, rotation: 0, val: '830 Tie-Points' },
      { id: 'uno_1', type: 'arduino_uno', label: 'Arduino Uno R3', x: 160, y: 220, rotation: 0, val: 'ATmega328P 16MHz' },
      { id: 'led_r', type: 'led', label: 'LED Red', x: 420, y: 150, rotation: 0, val: 'Red 1.8V' },
      { id: 'led_g', type: 'led', label: 'LED Green', x: 500, y: 150, rotation: 0, val: 'Green 2.2V' },
      { id: 'res_1', type: 'resistor', label: 'Resistor 330Ω', x: 420, y: 280, rotation: 0, val: '330Ω' },
      { id: 'res_2', type: 'resistor', label: 'Resistor 330Ω', x: 500, y: 280, rotation: 0, val: '330Ω' },
      { id: 'servo_1', type: 'servo_motor', label: 'SG90 Servo Motor', x: 620, y: 220, rotation: 0, val: '0° - 180°' }
    ],
    wires: [
      { id: 'bw1', fromComp: 'uno_1', fromPin: '5v', toComp: 'servo_1', toPin: 'vcc', color: '#ef4444' },
      { id: 'bw2', fromComp: 'uno_1', fromPin: 'gnd', toComp: 'servo_1', toPin: 'gnd', color: '#09090b' },
      { id: 'bw3', fromComp: 'uno_1', fromPin: 'd9', toComp: 'servo_1', toPin: 'pwm', color: '#f97316' },
      { id: 'bw4', fromComp: 'uno_1', fromPin: 'd13', toComp: 'led_r', toPin: 'anode', color: '#22c55e' },
      { id: 'bw5', fromComp: 'led_r', fromPin: 'cathode', toComp: 'res_1', toPin: '1', color: '#22c55e' },
      { id: 'bw6', fromComp: 'res_1', fromPin: '2', toComp: 'uno_1', toPin: 'gnd', color: '#09090b' },
      { id: 'bw7', fromComp: 'uno_1', fromPin: 'd8', toComp: 'led_g', toPin: 'anode', color: '#22c55e' },
      { id: 'bw8', fromComp: 'led_g', fromPin: 'cathode', toComp: 'res_2', toPin: '1', color: '#22c55e' },
      { id: 'bw9', fromComp: 'res_2', fromPin: '2', toComp: 'uno_1', toPin: 'gnd', color: '#09090b' }
    ]
  },
  {
    id: 'jfet_cs_amplifier',
    name: '🔬 JFET Common-Source Amplifier (BFW10)',
    desc: 'Image 1 Lab: BFW10 N-JFET amplifier, XFG1 Function Generator (1kHz 1Vp-p), 24V VCC rail, 10µF input cap, 47µF bypass, and dual-trace scope.',
    scene: 'classroom',
    components: [
      { id: 'xfg_1', type: 'function_generator', label: 'XFG1 Function Generator', x: 80, y: 160, rotation: 0, val: '1kHz 1Vp-p Sine' },
      { id: 'c1', type: 'capacitor', label: 'C1 Input Cap 10µF', x: 230, y: 160, rotation: 0, val: '10µF' },
      { id: 'rg', type: 'resistor', label: 'RG Gate Resistor 2MΩ', x: 300, y: 280, rotation: 90, val: '2MΩ' },
      { id: 'q1', type: 'jfet_n', label: 'Q1 BFW10 N-JFET', x: 380, y: 160, rotation: 0, val: 'BFW10 N-JFET' },
      { id: 'rd', type: 'resistor', label: 'RD Drain Resistor 3.3kΩ', x: 380, y: 50, rotation: 90, val: '3.3kΩ' },
      { id: 'vcc', type: 'vcc_rail', label: '+VCC 24V Rail', x: 380, y: 0, rotation: 0, val: '+24V DC' },
      { id: 'rs', type: 'resistor', label: 'RS Source Resistor 1kΩ', x: 380, y: 280, rotation: 90, val: '1kΩ' },
      { id: 'cs', type: 'capacitor', label: 'CS Bypass Cap 47µF', x: 480, y: 280, rotation: 0, val: '47µF' },
      { id: 'scope', type: 'oscilloscope', label: 'XSC1 Dual-Trace Scope', x: 620, y: 160, rotation: 0, val: '20MHz Dual CH' },
      { id: 'gnd', type: 'gnd', label: 'Ground GND', x: 300, y: 380, rotation: 0, val: '0V GND' }
    ],
    wires: [
      { id: 'jw1', fromComp: 'xfg_1', fromPin: 'pos', toComp: 'c1', toPin: 'pos', color: '#ef4444' },
      { id: 'jw2', fromComp: 'c1', fromPin: 'neg', toComp: 'q1', toPin: 'g', color: '#3b82f6' },
      { id: 'jw3', fromComp: 'q1', fromPin: 'g', toComp: 'rg', toPin: '1', color: '#3b82f6' },
      { id: 'jw4', fromComp: 'rg', fromPin: '2', toComp: 'gnd', toPin: 'gnd', color: '#09090b' },
      { id: 'jw5', fromComp: 'vcc', fromPin: 'vcc', toComp: 'rd', toPin: '1', color: '#ef4444' },
      { id: 'jw6', fromComp: 'rd', fromPin: '2', toComp: 'q1', toPin: 'd', color: '#ef4444' },
      { id: 'jw7', fromComp: 'q1', fromPin: 's', toComp: 'rs', toPin: '1', color: '#22c55e' },
      { id: 'jw8', fromComp: 'rs', fromPin: '1', toComp: 'cs', toPin: 'pos', color: '#22c55e' },
      { id: 'jw9', fromComp: 'rs', fromPin: '2', toComp: 'gnd', toPin: 'gnd', color: '#09090b' },
      { id: 'jw10', fromComp: 'cs', fromPin: 'neg', toComp: 'gnd', toPin: 'gnd', color: '#09090b' },
      { id: 'jw11', fromComp: 'q1', fromPin: 'd', toComp: 'scope', toPin: 'ch1', color: '#f59e0b' },
      { id: 'jw12', fromComp: 'xfg_1', fromPin: 'pos', toComp: 'scope', toPin: 'ch2', color: '#38bdf8' },
      { id: 'jw13', fromComp: 'xfg_1', fromPin: 'com', toComp: 'gnd', toPin: 'gnd', color: '#09090b' }
    ]
  },
  {
    id: 'emitter_follower_bc107',
    name: '📻 Emitter Follower Circuit (BC107BP)',
    desc: 'Image 2 Lab: Common-collector buffer with BC107BP metal-can NPN, 12V VCC, 1Vp-p 1kHz sine input, 1µF cap, 1kΩ & 600Ω resistors, and CRO Vo output.',
    scene: 'classroom',
    components: [
      { id: 'vin', type: 'ac_source', label: 'Vin AC Generator', x: 80, y: 180, rotation: 0, val: '1Vp-p 1kHz' },
      { id: 'c1', type: 'capacitor', label: 'C1 Coupling Cap 1µF', x: 220, y: 180, rotation: 0, val: '1µF' },
      { id: 'r1', type: 'resistor', label: 'R1 Bias Resistor 1kΩ', x: 290, y: 290, rotation: 90, val: '1kΩ' },
      { id: 'q1', type: 'transistor_bc107', label: 'Q1 BC107BP Metal-Can NPN', x: 380, y: 180, rotation: 0, val: 'BC107BP TO-18' },
      { id: 'vcc', type: 'vcc_rail', label: '+VCC 12V Rail', x: 380, y: 40, rotation: 0, val: '+12V DC' },
      { id: 're', type: 'resistor', label: 'RE Emitter Resistor 600Ω', x: 400, y: 290, rotation: 90, val: '600Ω' },
      { id: 'cro', type: 'cro_meter', label: 'CRO Vo Output Probe', x: 580, y: 180, rotation: 0, val: 'Ch A Vo Probe' },
      { id: 'gnd', type: 'gnd', label: 'Ground GND', x: 290, y: 390, rotation: 0, val: '0V GND' }
    ],
    wires: [
      { id: 'ew1', fromComp: 'vin', fromPin: 'pos', toComp: 'c1', toPin: 'pos', color: '#ef4444' },
      { id: 'ew2', fromComp: 'c1', fromPin: 'neg', toComp: 'q1', toPin: 'b', color: '#3b82f6' },
      { id: 'ew3', fromComp: 'q1', fromPin: 'b', toComp: 'r1', toPin: '1', color: '#3b82f6' },
      { id: 'ew4', fromComp: 'r1', fromPin: '2', toComp: 'gnd', toPin: 'gnd', color: '#09090b' },
      { id: 'ew5', fromComp: 'vcc', fromPin: 'vcc', toComp: 'q1', toPin: 'c', color: '#ef4444' },
      { id: 'ew6', fromComp: 'q1', fromPin: 'e', toComp: 're', toPin: '1', color: '#22c55e' },
      { id: 'ew7', fromComp: 're', fromPin: '1', toComp: 'cro', toPin: 'pos', color: '#22c55e' },
      { id: 'ew8', fromComp: 're', fromPin: '2', toComp: 'gnd', toPin: 'gnd', color: '#09090b' },
      { id: 'ew9', fromComp: 'vin', fromPin: 'neg', toComp: 'gnd', toPin: 'gnd', color: '#09090b' },
      { id: 'ew10', fromComp: 'cro', fromPin: 'neg', toComp: 'gnd', toPin: 'gnd', color: '#09090b' }
    ]
  },
  {
    id: 'mosfet_characteristics_2n7000',
    name: '📊 N-Channel MOSFET Characteristics (2N7000)',
    desc: 'Image 3 Lab: 2N7000 N-channel MOSFET characteristics with variable VGS (0-12V) gate bias and VDS (0-15V) drain bias for transfer curves.',
    scene: 'classroom',
    components: [
      { id: 'vgs', type: 'dc_source', label: 'VGS Gate Bias (0-12V)', x: 120, y: 190, rotation: 0, val: '5.0V DC' },
      { id: 'q1', type: 'mosfet_n', label: 'Q1 2N7000 N-MOSFET', x: 330, y: 170, rotation: 0, val: '2N7000 N-Ch' },
      { id: 'vds', type: 'dc_source', label: 'VDS Drain Bias (0-15V)', x: 520, y: 170, rotation: 0, val: '12V DC' },
      { id: 'dmm', type: 'multimeter', label: 'Drain Current / Volts', x: 520, y: 290, rotation: 0, val: 'DC 20V Range' },
      { id: 'gnd', type: 'gnd', label: 'Ground GND', x: 330, y: 320, rotation: 0, val: '0V GND' }
    ],
    wires: [
      { id: 'mw1', fromComp: 'vgs', fromPin: 'pos', toComp: 'q1', toPin: 'g', color: '#3b82f6' },
      { id: 'mw2', fromComp: 'vds', fromPin: 'pos', toComp: 'q1', toPin: 'd', color: '#ef4444' },
      { id: 'mw3', fromComp: 'q1', fromPin: 's', toComp: 'gnd', toPin: 'gnd', color: '#22c55e' },
      { id: 'mw4', fromComp: 'vgs', fromPin: 'neg', toComp: 'gnd', toPin: 'gnd', color: '#09090b' },
      { id: 'mw5', fromComp: 'vds', fromPin: 'neg', toComp: 'gnd', toPin: 'gnd', color: '#09090b' },
      { id: 'mw6', fromComp: 'q1', fromPin: 'd', toComp: 'dmm', toPin: 'red', color: '#ef4444' },
      { id: 'mw7', fromComp: 'gnd', fromPin: 'gnd', toComp: 'dmm', toPin: 'com', color: '#09090b' }
    ]
  },
  {
    id: 'positive_clamper',
    name: '📈 Positive Clamper Circuit (1N4007 Diode)',
    desc: 'Image 4 Lab: Clamping circuit with Vin (8Vp-p 1kHz), C2 1µF capacitor, 1N4007 diode, R1 10kΩ load resistor, Vref DC bias source (-2.1V / 2.3V), and CRO Vo probe.',
    scene: 'classroom',
    components: [
      { id: 'vin', type: 'ac_source', label: 'Vin AC Generator 8Vp-p', x: 80, y: 180, rotation: 0, val: '8Vp-p 1kHz' },
      { id: 'c2', type: 'capacitor', label: 'C2 Clamping Cap 1µF', x: 220, y: 180, rotation: 0, val: '1µF' },
      { id: 'd2', type: 'diode', label: 'D2 Diode 1N4007', x: 360, y: 180, rotation: 90, val: '1N4007 1A' },
      { id: 'vref', type: 'vref_source', label: 'Vref DC Bias Battery', x: 360, y: 280, rotation: 90, val: '2.1V DC' },
      { id: 'r1', type: 'resistor', label: 'R1 Load Resistor 10kΩ', x: 480, y: 180, rotation: 90, val: '10kΩ' },
      { id: 'cro', type: 'cro_meter', label: 'CRO Vo Output Probe', x: 620, y: 180, rotation: 0, val: 'Ch A Vo Probe' },
      { id: 'gnd', type: 'gnd', label: 'Ground GND', x: 250, y: 380, rotation: 0, val: '0V GND' }
    ],
    wires: [
      { id: 'cw1', fromComp: 'vin', fromPin: 'pos', toComp: 'c2', toPin: 'pos', color: '#ef4444' },
      { id: 'cw2', fromComp: 'c2', fromPin: 'neg', toComp: 'd2', toPin: 'a', color: '#3b82f6' },
      { id: 'cw3', fromComp: 'c2', fromPin: 'neg', toComp: 'r1', toPin: '1', color: '#3b82f6' },
      { id: 'cw4', fromComp: 'r1', fromPin: '1', toComp: 'cro', toPin: 'pos', color: '#22c55e' },
      { id: 'cw5', fromComp: 'd2', fromPin: 'k', toComp: 'vref', toPin: 'pos', color: '#f59e0b' },
      { id: 'cw6', fromComp: 'vref', fromPin: 'neg', toComp: 'gnd', toPin: 'gnd', color: '#09090b' },
      { id: 'cw7', fromComp: 'r1', fromPin: '2', toComp: 'gnd', toPin: 'gnd', color: '#09090b' },
      { id: 'cw8', fromComp: 'vin', fromPin: 'neg', toComp: 'gnd', toPin: 'gnd', color: '#09090b' },
      { id: 'cw9', fromComp: 'cro', fromPin: 'neg', toComp: 'gnd', toPin: 'gnd', color: '#09090b' }
    ]
  },
  {
    id: 'double_ended_clipper',
    name: '✂️ Double Ended Clipper (Symmetrical Shaper)',
    desc: 'Image 5 Lab: Symmetrical clipper circuit with Vin AC (6Vp-p 1kHz), R1 10kΩ resistor, dual 1N4007 diodes, Vref1 (+2.1V) & Vref2 (+2.3V) bias, and CRO output probe.',
    scene: 'classroom',
    components: [
      { id: 'vin', type: 'ac_source', label: 'Vin AC Generator 6Vp-p', x: 80, y: 180, rotation: 0, val: '6Vp-p 1kHz' },
      { id: 'r1', type: 'resistor', label: 'R1 Current Limiter 10kΩ', x: 230, y: 180, rotation: 0, val: '10kΩ' },
      { id: 'd1', type: 'diode', label: 'D1 Clipper Diode', x: 380, y: 140, rotation: 90, val: '1N4007 1A' },
      { id: 'vref1', type: 'vref_source', label: 'Vref1 (+2.1V Bias)', x: 380, y: 240, rotation: 90, val: '2.1V DC' },
      { id: 'd2', type: 'diode', label: 'D2 Clipper Diode', x: 500, y: 140, rotation: 90, val: '1N4007 1A' },
      { id: 'vref2', type: 'vref_source', label: 'Vref2 (+2.3V Bias)', x: 500, y: 240, rotation: 90, val: '2.3V DC' },
      { id: 'cro', type: 'cro_meter', label: 'CRO Vo Output Probe', x: 640, y: 180, rotation: 0, val: 'Ch A Vo Probe' },
      { id: 'gnd', type: 'gnd', label: 'Ground GND', x: 350, y: 350, rotation: 0, val: '0V GND' }
    ],
    wires: [
      { id: 'dw1', fromComp: 'vin', fromPin: 'pos', toComp: 'r1', toPin: '1', color: '#ef4444' },
      { id: 'dw2', fromComp: 'r1', fromPin: '2', toComp: 'd1', toPin: 'a', color: '#3b82f6' },
      { id: 'dw3', fromComp: 'r1', fromPin: '2', toComp: 'd2', toPin: 'k', color: '#3b82f6' },
      { id: 'dw4', fromComp: 'r1', fromPin: '2', toComp: 'cro', toPin: 'pos', color: '#22c55e' },
      { id: 'dw5', fromComp: 'd1', fromPin: 'k', toComp: 'vref1', toPin: 'pos', color: '#f59e0b' },
      { id: 'dw6', fromComp: 'vref1', fromPin: 'neg', toComp: 'gnd', toPin: 'gnd', color: '#09090b' },
      { id: 'dw7', fromComp: 'd2', fromPin: 'a', toComp: 'vref2', toPin: 'neg', color: '#f59e0b' },
      { id: 'dw8', fromComp: 'vref2', fromPin: 'pos', toComp: 'gnd', toPin: 'gnd', color: '#09090b' },
      { id: 'dw9', fromComp: 'vin', fromPin: 'neg', toComp: 'gnd', toPin: 'gnd', color: '#09090b' },
      { id: 'dw10', fromComp: 'cro', fromPin: 'neg', toComp: 'gnd', toPin: 'gnd', color: '#09090b' }
    ]
  },
  {
    id: 'bridge_rectifier_filter',
    name: '⚡ Bridge Rectifier with Capacitor Filter',
    desc: 'Image 1: 120Vrms 60Hz AC source, 10:1 step-down transformer, 1B4B42 full-wave diode bridge, 470µF filter cap, 100Ω load resistor, and 2-channel oscilloscope.',
    scene: 'classroom',
    components: [
      { id: 'v1', type: 'ac_mains', label: 'V1 120Vrms 60Hz', x: 80, y: 160, rotation: 0, val: '120Vrms 60Hz' },
      { id: 't1', type: 'transformer', label: 'T1 10:1 Transformer', x: 220, y: 160, rotation: 0, val: '10:1 Step-Down' },
      { id: 'd1', type: 'bridge_rectifier', label: 'D1 1B4B42 Bridge', x: 360, y: 160, rotation: 0, val: '1B4B42 Bridge' },
      { id: 'c1', type: 'capacitor', label: 'C1 Filter Cap 470µF', x: 490, y: 160, rotation: 90, val: '470µF' },
      { id: 'r1', type: 'resistor', label: 'R1 Load Resistor 100Ω', x: 590, y: 160, rotation: 90, val: '100Ω' },
      { id: 'scope', type: 'oscilloscope', label: 'XSC1 Dual-Trace Scope', x: 740, y: 160, rotation: 0, val: '20MHz Dual CH' },
      { id: 'gnd', type: 'gnd', label: 'Ground GND', x: 490, y: 320, rotation: 0, val: '0V GND' }
    ],
    wires: [
      { id: 'bw1', fromComp: 'v1', fromPin: 'pos', toComp: 't1', toPin: 'p1', color: '#ef4444' },
      { id: 'bw2', fromComp: 'v1', fromPin: 'neg', toComp: 't1', toPin: 'p2', color: '#ef4444' },
      { id: 'bw3', fromComp: 't1', fromPin: 's1', toComp: 'd1', toPin: 'ac1', color: '#ef4444' },
      { id: 'bw4', fromComp: 't1', fromPin: 's2', toComp: 'd1', toPin: 'ac2', color: '#ef4444' },
      { id: 'bw5', fromComp: 'd1', fromPin: 'pos', toComp: 'c1', toPin: 'pos', color: '#22c55e' },
      { id: 'bw6', fromComp: 'c1', fromPin: 'pos', toComp: 'r1', toPin: '1', color: '#22c55e' },
      { id: 'bw7', fromComp: 'r1', fromPin: '1', toComp: 'scope', toPin: 'ch1', color: '#22c55e' },
      { id: 'bw8', fromComp: 'd1', fromPin: 'neg', toComp: 'c1', toPin: 'neg', color: '#ef4444' },
      { id: 'bw9', fromComp: 'c1', fromPin: 'neg', toComp: 'r1', toPin: '2', color: '#ef4444' },
      { id: 'bw10', fromComp: 'r1', fromPin: '2', toComp: 'gnd', toPin: 'gnd', color: '#09090b' },
      { id: 'bw11', fromComp: 't1', fromPin: 's1', toComp: 'scope', toPin: 'ch2', color: '#3b82f6' },
      { id: 'bw12', fromComp: 'gnd', fromPin: 'gnd', toComp: 'scope', toPin: 'gnd', color: '#09090b' }
    ]
  },
  {
    id: 'zener_regulator_multimeters',
    name: '📊 Zener Diode Voltage Regulator with Multimeters',
    desc: 'Image 2: 9V DC source, R1 1kΩ series resistor, D1 1N4737A 7.5V Zener diode, R2 10kΩ rheostat, XMM1 & XMM2 ammeters (µA), and XMM3 voltmeter (7.405V).',
    scene: 'classroom',
    components: [
      { id: 'v1', type: 'dc_source', label: 'V1 9V DC Source', x: 80, y: 180, rotation: 0, val: '9V DC' },
      { id: 'r1', type: 'resistor', label: 'R1 Series 1kΩ', x: 220, y: 100, rotation: 0, val: '1kΩ' },
      { id: 'd1', type: 'zener_diode', label: 'D1 1N4737A 7.5V Zener', x: 340, y: 180, rotation: 90, val: '1N4737A 7.5V' },
      { id: 'xmm1', type: 'ammeter', label: 'XMM1 Zener Current (µA)', x: 340, y: 280, rotation: 0, val: '854.28 µA' },
      { id: 'r2', type: 'potentiometer', label: 'R2 Load 10kΩ Rheostat', x: 480, y: 180, rotation: 90, val: '10kΩ' },
      { id: 'xmm2', type: 'ammeter', label: 'XMM2 Load Current (µA)', x: 480, y: 280, rotation: 0, val: '740.52 µA' },
      { id: 'xmm3', type: 'multimeter', label: 'XMM3 Regulated Voltmeter', x: 640, y: 180, rotation: 0, val: '7.405 V' },
      { id: 'gnd', type: 'gnd', label: 'Common GND', x: 340, y: 380, rotation: 0, val: '0V GND' }
    ],
    wires: [
      { id: 'zw1', fromComp: 'v1', fromPin: 'pos', toComp: 'r1', toPin: '1', color: '#ef4444' },
      { id: 'zw2', fromComp: 'r1', fromPin: '2', toComp: 'd1', toPin: 'k', color: '#ef4444' },
      { id: 'zw3', fromComp: 'd1', fromPin: 'a', toComp: 'xmm1', toPin: 'pos', color: '#ef4444' },
      { id: 'zw4', fromComp: 'xmm1', fromPin: 'neg', toComp: 'gnd', toPin: 'gnd', color: '#09090b' },
      { id: 'zw5', fromComp: 'r1', fromPin: '2', toComp: 'r2', toPin: '1', color: '#ef4444' },
      { id: 'zw6', fromComp: 'r2', fromPin: 'w', toComp: 'xmm2', toPin: 'pos', color: '#ef4444' },
      { id: 'zw7', fromComp: 'xmm2', fromPin: 'neg', toComp: 'gnd', toPin: 'gnd', color: '#09090b' },
      { id: 'zw8', fromComp: 'r1', fromPin: '2', toComp: 'xmm3', toPin: 'red', color: '#ef4444' },
      { id: 'zw9', fromComp: 'gnd', fromPin: 'gnd', toComp: 'xmm3', toPin: 'com', color: '#09090b' },
      { id: 'zw10', fromComp: 'v1', fromPin: 'neg', toComp: 'gnd', toPin: 'gnd', color: '#09090b' }
    ]
  },
  {
    id: 'bridge_rectifier_no_filter',
    name: '⚡ Bridge Rectifier without Filter',
    desc: 'Image 3: 120Vrms 60Hz AC source, 10:1 step-down transformer, 1B4B42 diode bridge, R1 1kΩ load resistor, and XSC1 dual-trace oscilloscope showing full-wave rectified pulses.',
    scene: 'classroom',
    components: [
      { id: 'v1', type: 'ac_mains', label: 'V1 120Vrms 60Hz', x: 80, y: 160, rotation: 0, val: '120Vrms 60Hz' },
      { id: 't1', type: 'transformer', label: 'T1 10:1 Transformer', x: 220, y: 160, rotation: 0, val: '10:1 Step-Down' },
      { id: 'd1', type: 'bridge_rectifier', label: 'D1 1B4B42 Bridge', x: 360, y: 160, rotation: 0, val: '1B4B42 Bridge' },
      { id: 'r1', type: 'resistor', label: 'R1 Load Resistor 1kΩ', x: 520, y: 160, rotation: 90, val: '1kΩ' },
      { id: 'scope', type: 'oscilloscope', label: 'XSC1 Dual-Trace Scope', x: 680, y: 160, rotation: 0, val: '20MHz Dual CH' },
      { id: 'gnd', type: 'gnd', label: 'Ground GND', x: 440, y: 320, rotation: 0, val: '0V GND' }
    ],
    wires: [
      { id: 'rw1', fromComp: 'v1', fromPin: 'pos', toComp: 't1', toPin: 'p1', color: '#ef4444' },
      { id: 'rw2', fromComp: 'v1', fromPin: 'neg', toComp: 't1', toPin: 'p2', color: '#ef4444' },
      { id: 'rw3', fromComp: 't1', fromPin: 's1', toComp: 'd1', toPin: 'ac1', color: '#ef4444' },
      { id: 'rw4', fromComp: 't1', fromPin: 's2', toComp: 'd1', toPin: 'ac2', color: '#ef4444' },
      { id: 'rw5', fromComp: 'd1', fromPin: 'pos', toComp: 'r1', toPin: '1', color: '#22c55e' },
      { id: 'rw6', fromComp: 'r1', fromPin: '1', toComp: 'scope', toPin: 'ch1', color: '#22c55e' },
      { id: 'rw7', fromComp: 'd1', fromPin: 'neg', toComp: 'r1', toPin: '2', color: '#ef4444' },
      { id: 'rw8', fromComp: 'r1', toPin: '2', toComp: 'gnd', toPin: 'gnd', color: '#09090b' },
      { id: 'rw9', fromComp: 't1', fromPin: 's1', toComp: 'scope', toPin: 'ch2', color: '#3b82f6' },
      { id: 'rw10', fromComp: 'gnd', fromPin: 'gnd', toComp: 'scope', toPin: 'gnd', color: '#09090b' }
    ]
  }
];
