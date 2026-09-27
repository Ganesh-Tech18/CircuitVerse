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
  }
];
