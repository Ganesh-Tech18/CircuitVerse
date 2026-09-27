// Solve for India - Cyber-Physical Problem Kits
// Tailored for Smart India Hackathon (SIH), Atal Tinkering Labs (ATL), & AICTE Indian Engineering Labs

export const SOLVE_FOR_INDIA_KITS = [
  {
    id: 'kisan_irrigation',
    title: '🌾 Kisan Urja: Smart Drip Irrigation & Soil Sentinel',
    shortTitle: 'Kisan Smart Irrigation',
    category: 'Agriculture & IoT',
    badge: 'PM-KUSUM / SIH Agriculture',
    scene: 'outdoor',
    weather: 'sunny',
    difficulty: 'Intermediate',
    estimatedCostINR: 1250,
    objective: 'Conserve ground water in dry Indian agricultural belts (Vidarbha, Saurashtra, Deccan) by automating submersible borewell pumps using soil moisture telemetry.',
    workingPrinciple: 'Soil moisture analog sensor feeds ADC into ESP32 / Arduino. When moisture falls below 35%, relay activates 12V DC water pump with hysteresis protection.',
    components: [
      { id: 'kisan_mcu', type: 'arduino_uno', label: 'Arduino Uno R3', x: 260, y: 180, val: 'ATmega328P' },
      { id: 'kisan_ldr', type: 'ldr_module', label: 'Soil/Light Sensor', x: 80, y: 150, val: 'Analog Moisture' },
      { id: 'kisan_relay', type: 'relay_module', label: '5V Relay Module', x: 500, y: 180, val: '10A 250V Relay' },
      { id: 'kisan_pump', type: 'dc_motor', label: '12V Submersible Pump', x: 700, y: 190, val: '12V DC 200RPM' },
      { id: 'kisan_pwr', type: 'battery', label: '12V Solar Battery', x: 700, y: 340, val: '12V 2200mAh' },
      { id: 'kisan_gnd', type: 'gnd', label: 'Common GND', x: 280, y: 360 }
    ],
    wires: [
      { id: 'w1', fromCompId: 'kisan_mcu', fromPinId: '5v', toCompId: 'kisan_ldr', toPinId: 'vcc', color: '#ef4444' },
      { id: 'w2', fromCompId: 'kisan_mcu', fromPinId: 'gnd', toCompId: 'kisan_ldr', toPinId: 'gnd', color: '#1e293b' },
      { id: 'w3', fromCompId: 'kisan_ldr', toCompId: 'kisan_mcu', fromPinId: 'ao', toPinId: 'a0', color: '#10b981' },
      { id: 'w4', fromCompId: 'kisan_mcu', fromPinId: 'd8', toCompId: 'kisan_relay', toPinId: 'in', color: '#3b82f6' },
      { id: 'w5', fromCompId: 'kisan_relay', fromPinId: 'no', toCompId: 'kisan_pump', toPinId: 'm1', color: '#f59e0b' },
      { id: 'w6', fromCompId: 'kisan_pump', fromPinId: 'm2', toCompId: 'kisan_pwr', toPinId: 'neg', color: '#1e293b' },
      { id: 'w7', fromCompId: 'kisan_pwr', fromPinId: 'pos', toCompId: 'kisan_relay', toPinId: 'com', color: '#ef4444' }
    ],
    codeSnippet: `// Kisan Urja: Smart Drip Irrigation Controller
#define MOISTURE_PIN A0
#define RELAY_PUMP_PIN 8
#define THRESHOLD 450 // Low moisture trigger

void setup() {
  Serial.begin(9600);
  pinMode(RELAY_PUMP_PIN, OUTPUT);
  digitalWrite(RELAY_PUMP_PIN, LOW); // Pump OFF initially
  Serial.println("Kisan Urja Soil Sentinel Initialized.");
}

void loop() {
  int moistureVal = analogRead(MOISTURE_PIN);
  float soilPercent = map(moistureVal, 1023, 0, 0, 100);
  
  Serial.print("Soil Moisture: ");
  Serial.print(soilPercent);
  Serial.println("%");

  if (moistureVal > THRESHOLD) {
    // Soil is dry, turn pump ON
    digitalWrite(RELAY_PUMP_PIN, HIGH);
    Serial.println("STATUS: [DRY] Submersible Pump ON");
  } else {
    // Soil is hydrated, turn pump OFF
    digitalWrite(RELAY_PUMP_PIN, LOW);
    Serial.println("STATUS: [OPTIMAL] Pump OFF - Conserving Water");
  }
  delay(1500);
}`,
    bom: [
      { item: 'Arduino Uno R3 Compatible Board', qty: 1, unitPriceINR: 440, store: 'Robu.in' },
      { item: 'Capacitive Soil Moisture Sensor v1.2', qty: 1, unitPriceINR: 110, store: 'ElectronicsComp' },
      { item: '1-Channel 5V Relay Optocoupler Module', qty: 1, unitPriceINR: 75, store: 'Robu.in' },
      { item: '12V DC Micro Submersible Water Pump', qty: 1, unitPriceINR: 195, store: 'Amazon India' },
      { item: '12V 2.2Ah Li-Ion Rechargeable Battery Pack', qty: 1, unitPriceINR: 380, store: 'ElectronicsComp' },
      { item: 'Jumper Wire Ribbon & Breadboard', qty: 1, unitPriceINR: 50, store: 'Local Electronics Shop' }
    ]
  },

  {
    id: 'stubble_aqi',
    title: '🏭 Stubble Burning & Urban AQI Smog Sentinel',
    shortTitle: 'AQI Smog Sentinel',
    category: 'Environment & Climate',
    badge: 'NCAP / CPCB Air Quality',
    scene: 'workshop',
    weather: 'overcast',
    difficulty: 'Beginner - Intermediate',
    estimatedCostINR: 980,
    objective: 'Detect spike in particulate matter and toxic flue gases (CO, NOx, Smog) from crop stubble burning across North India and alert local authorities.',
    workingPrinciple: 'MQ-2 Gas sensor measures combustion gas ppm. If toxic threshold exceeds 300 PPM, ESP32 triggers high-decibel piezo buzzer and emergency red warning strobe.',
    components: [
      { id: 'aqi_mcu', type: 'esp32', label: 'ESP32 Wi-Fi IoT', x: 260, y: 170, val: 'ESP-WROOM-32' },
      { id: 'aqi_mq2', type: 'mq2_sensor', label: 'MQ-2 Gas & Smoke', x: 80, y: 150, val: 'Smoke/Gas 5V' },
      { id: 'aqi_buzz', type: 'buzzer', label: 'Piezo Siren Alarm', x: 520, y: 140, val: '5V / 2.3kHz' },
      { id: 'aqi_led', type: 'led', label: 'Hazard Red Beacon', x: 520, y: 250, val: 'Red (1.8V)' },
      { id: 'aqi_res', type: 'resistor', label: 'Current Limiter', x: 620, y: 250, val: '220Ω' },
      { id: 'aqi_pwr', type: 'dc_source', label: '5V USB Source', x: 80, y: 320, val: '5.0V DC' }
    ],
    wires: [
      { id: 'w1', fromCompId: 'aqi_pwr', fromPinId: 'pos', toCompId: 'aqi_mq2', toPinId: 'vcc', color: '#ef4444' },
      { id: 'w2', fromCompId: 'aqi_pwr', fromPinId: 'neg', toCompId: 'aqi_mq2', toPinId: 'gnd', color: '#1e293b' },
      { id: 'w3', fromCompId: 'aqi_mq2', toCompId: 'aqi_mcu', fromPinId: 'ao', toPinId: 'a0', color: '#10b981' },
      { id: 'w4', fromCompId: 'aqi_mcu', fromPinId: 'd4', toCompId: 'aqi_buzz', toPinId: 'pos', color: '#f59e0b' },
      { id: 'w5', fromCompId: 'aqi_mcu', fromPinId: 'd2', toCompId: 'aqi_led', toPinId: 'anode', color: '#ef4444' },
      { id: 'w6', fromCompId: 'aqi_led', fromPinId: 'cathode', toCompId: 'aqi_res', toPinId: '1', color: '#10b981' }
    ],
    codeSnippet: `// Stubble Burning & AQI Air Quality Sentinel
#define SMOKE_SENSOR_PIN A0
#define BUZZER_PIN 4
#define HAZARD_LED_PIN 2

void setup() {
  Serial.begin(115200);
  pinMode(BUZZER_PIN, OUTPUT);
  pinMode(HAZARD_LED_PIN, OUTPUT);
  Serial.println("AQI Sentinel Online. Calibrating MQ-2 sensor...");
}

void loop() {
  int gasRaw = analogRead(SMOKE_SENSOR_PIN);
  float aqiPPM = map(gasRaw, 0, 4095, 20, 500);

  Serial.print("Current AQI Gas Level: ");
  Serial.print(aqiPPM);
  Serial.println(" PPM");

  if (aqiPPM > 250.0) { // Severe Smog Alert
    Serial.println("CRITICAL: Stubble Smoke Detected! Sounding Alarm.");
    digitalWrite(BUZZER_PIN, HIGH);
    digitalWrite(HAZARD_LED_PIN, HIGH);
    delay(200);
    digitalWrite(HAZARD_LED_PIN, LOW);
    delay(100);
  } else {
    digitalWrite(BUZZER_PIN, LOW);
    digitalWrite(HAZARD_LED_PIN, LOW);
  }
  delay(800);
}`,
    bom: [
      { item: 'ESP32 NodeMCU Wi-Fi + Bluetooth DevKit', qty: 1, unitPriceINR: 420, store: 'Robu.in' },
      { item: 'MQ-2 Gas / Smoke Sensor Module', qty: 1, unitPriceINR: 135, store: 'ElectronicsComp' },
      { item: 'Active Piezo Buzzer 5V', qty: 1, unitPriceINR: 25, store: 'Robu.in' },
      { item: 'Super Bright Red 5mm LED + 220Ω Resistors', qty: 5, unitPriceINR: 20, store: 'ElectronicsComp' },
      { item: 'USB Cable & 5V 1A Adapter', qty: 1, unitPriceINR: 180, store: 'Amazon India' },
      { item: 'Breadboard 400 Tie Points', qty: 1, unitPriceINR: 65, store: 'Local Shop' }
    ]
  },

  {
    id: 'railway_kavach',
    title: '🚆 Kavach: Railway Track Obstacle & Level Crossing Barrier',
    shortTitle: 'Railway Kavach Obstacle Guard',
    category: 'Transportation & Safety',
    badge: 'Indian Railways / Mission Raftaar',
    scene: 'workshop',
    weather: 'night',
    difficulty: 'Intermediate',
    estimatedCostINR: 1120,
    objective: 'Prevent train collisions with stray livestock/elephants and automate unmanned railway gate barriers to eliminate crossing fatalities.',
    workingPrinciple: 'Ultrasonic HC-SR04 sonar continuously pings the rail tracks. When an object is within 25cm braking zone, servo drops barrier gate and triggers train beacon.',
    components: [
      { id: 'rail_mcu', type: 'arduino_uno', label: 'Arduino Uno R3', x: 260, y: 170, val: 'ATmega328P' },
      { id: 'rail_sonar', type: 'ultrasonic', label: 'HC-SR04 Ultrasonic', x: 80, y: 150, val: 'Sonar 2-400cm' },
      { id: 'rail_servo', type: 'servo_motor', label: 'SG90 Barrier Gate', x: 520, y: 160, val: '0°-90° Boom Barrier' },
      { id: 'rail_signal', type: 'led', label: 'Danger Signal Light', x: 520, y: 280, val: 'Red (1.8V)' },
      { id: 'rail_buzz', type: 'buzzer', label: 'Train Klaxon Siren', x: 520, y: 380, val: '5V / 2.3kHz' }
    ],
    wires: [
      { id: 'w1', fromCompId: 'rail_mcu', fromPinId: '5v', toCompId: 'rail_sonar', toPinId: 'vcc', color: '#ef4444' },
      { id: 'w2', fromCompId: 'rail_mcu', fromPinId: 'gnd', toCompId: 'rail_sonar', toPinId: 'gnd', color: '#1e293b' },
      { id: 'w3', fromCompId: 'rail_mcu', fromPinId: 'd9', toCompId: 'rail_servo', toPinId: 'pwm', color: '#f59e0b' },
      { id: 'w4', fromCompId: 'rail_mcu', fromPinId: 'd13', toCompId: 'rail_signal', toPinId: 'anode', color: '#ef4444' },
      { id: 'w5', fromCompId: 'rail_mcu', fromPinId: 'd8', toCompId: 'rail_buzz', toPinId: 'pos', color: '#ec4899' }
    ],
    codeSnippet: `// Indian Railways Kavach Track Safety Barrier
#include <Servo.h>
#define TRIG_PIN 8
#define ECHO_PIN 7
#define SERVO_PIN 9
#define SIGNAL_LED 13

Servo gateServo;

void setup() {
  Serial.begin(9600);
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  pinMode(SIGNAL_LED, OUTPUT);
  gateServo.attach(SERVO_PIN);
  gateServo.write(0); // Open gate
  Serial.println("Indian Railways Kavach Sentinel Engaged.");
}

void loop() {
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);

  long duration = pulseIn(ECHO_PIN, HIGH);
  int distanceCm = duration * 0.034 / 2;

  Serial.print("Track Clearance: ");
  Serial.print(distanceCm);
  Serial.println(" cm");

  if (distanceCm > 0 && distanceCm < 25) {
    // Obstacle detected on track!
    Serial.println("EMERGENCY: Track Obstruction Detected! Closing Gate.");
    gateServo.write(90); // Lower boom barrier
    digitalWrite(SIGNAL_LED, HIGH);
  } else {
    gateServo.write(0); // Clear track
    digitalWrite(SIGNAL_LED, LOW);
  }
  delay(250);
}`,
    bom: [
      { item: 'Arduino Uno R3 Development Board', qty: 1, unitPriceINR: 440, store: 'Robu.in' },
      { item: 'HC-SR04 Ultrasonic Sonar Module', qty: 1, unitPriceINR: 95, store: 'ElectronicsComp' },
      { item: 'TowerPro SG90 9g Micro Servo Motor', qty: 1, unitPriceINR: 140, store: 'Robu.in' },
      { item: 'Red/Green 10mm Diffused LEDs', qty: 4, unitPriceINR: 30, store: 'Local Shop' },
      { item: 'Piezo Alarm Buzzer', qty: 1, unitPriceINR: 25, store: 'Robu.in' },
      { item: 'Mounting Chassis & Breadboard', qty: 1, unitPriceINR: 180, store: 'ElectronicsComp' }
    ]
  },

  {
    id: 'ev_bms_cooling',
    title: '⚡ FAME-II EV Battery BMS & Thermal Cut-off',
    shortTitle: 'EV Battery BMS & Thermal Cut-off',
    category: 'Clean Mobility & EV',
    badge: 'FAME-II / NITI Aayog EV Mission',
    scene: 'cyberpunk',
    weather: 'sunset',
    difficulty: 'Advanced',
    estimatedCostINR: 1850,
    objective: 'Prevent thermal runaway and explosive battery pack degradation in Indian summer ambient temperatures (up to 48°C) with active cooling fan and high-current relay disconnect.',
    workingPrinciple: 'Thermistor monitors pack cell temperatures. If temperature exceeds 45°C, micro-relay cuts propulsion drive power to DC Motor and engages active brushless forced-air fan.',
    components: [
      { id: 'ev_bat', type: 'battery', label: '12V EV Li-Ion Pack', x: 80, y: 170, val: '12V 2200mAh' },
      { id: 'ev_relay', type: 'relay_module', label: '5V Safety Relay', x: 280, y: 170, val: '10A / 250VAC' },
      { id: 'ev_motor', type: 'dc_motor', label: 'BLDC Hub Motor', x: 500, y: 170, val: '6V / 200RPM' },
      { id: 'ev_mcu', type: 'esp32', label: 'BMS Telemetry MCU', x: 280, y: 340, val: 'ESP-WROOM-32' },
      { id: 'ev_dht', type: 'dht11', label: 'Pack Temp Sensor', x: 80, y: 340, val: '0-50°C' }
    ],
    wires: [
      { id: 'w1', fromCompId: 'ev_bat', fromPinId: 'pos', toCompId: 'ev_relay', toPinId: 'com', color: '#ef4444' },
      { id: 'w2', fromCompId: 'ev_relay', fromPinId: 'no', toCompId: 'ev_motor', toPinId: 'm1', color: '#10b981' },
      { id: 'w3', fromCompId: 'ev_motor', fromPinId: 'm2', toCompId: 'ev_bat', toPinId: 'neg', color: '#1e293b' },
      { id: 'w4', fromCompId: 'ev_mcu', fromPinId: 'd4', toCompId: 'ev_relay', toPinId: 'in', color: '#3b82f6' }
    ],
    codeSnippet: `// FAME-II EV Battery Thermal Management System (BTMS)
#define TEMP_SENSOR_PIN A0
#define RELAY_DISCONNECT_PIN 4
#define COOLING_FAN_PIN 2

const float MAX_SAFE_TEMP = 45.0; // Celsius

void setup() {
  Serial.begin(115200);
  pinMode(RELAY_DISCONNECT_PIN, OUTPUT);
  pinMode(COOLING_FAN_PIN, OUTPUT);
  digitalWrite(RELAY_DISCONNECT_PIN, HIGH); // Closed circuit (Driving enabled)
  Serial.println("EV BMS Telemetry Initialized.");
}

void loop() {
  int rawADC = analogRead(TEMP_SENSOR_PIN);
  float cellTemp = (rawADC * 3.3 / 4095.0) * 100.0; // Scaled temp reading

  Serial.print("Battery Pack Core Temp: ");
  Serial.print(cellTemp);
  Serial.println(" °C");

  if (cellTemp >= MAX_SAFE_TEMP) {
    // Thermal Runaway Risk!
    Serial.println("ALERT: Overheating! Disconnecting Motor & Activating Fan.");
    digitalWrite(RELAY_DISCONNECT_PIN, LOW); // Cut motor power
    digitalWrite(COOLING_FAN_PIN, HIGH); // Max cooling fan speed
  } else {
    digitalWrite(RELAY_DISCONNECT_PIN, HIGH); // Re-engage drive power
    digitalWrite(COOLING_FAN_PIN, LOW);
  }
  delay(1000);
}`,
    bom: [
      { item: 'ESP32 IoT Controller Board', qty: 1, unitPriceINR: 420, store: 'Robu.in' },
      { item: '12V 3S Li-ion Battery Pack with BMS Board', qty: 1, unitPriceINR: 650, store: 'ElectronicsComp' },
      { item: '10A 1-Channel Relay Module', qty: 1, unitPriceINR: 75, store: 'Robu.in' },
      { item: 'High-Torque DC Geared Motor', qty: 1, unitPriceINR: 280, store: 'Robu.in' },
      { item: '10K Precision NTC Thermistor Probe', qty: 1, unitPriceINR: 65, store: 'ElectronicsComp' },
      { item: '5V Micro DC Cooling Blower Fan', qty: 1, unitPriceINR: 110, store: 'Amazon India' }
    ]
  },

  {
    id: 'solar_panchayat',
    title: '☀️ Gram Panchayat: Smart Solar Streetlight & LDR Dimmer',
    shortTitle: 'Gram Panchayat Solar Streetlight',
    category: 'Renewable Energy & Rural Dev',
    badge: 'National Solar Mission / Gram Swaraj',
    scene: 'outdoor',
    weather: 'sunset',
    difficulty: 'Beginner',
    estimatedCostINR: 1450,
    objective: 'Provide dependable, zero-grid rural street illumination for Gram Panchayats with daytime solar harvesting and automatic dusk-to-dawn LED illumination.',
    workingPrinciple: '10W Monocrystalline PV panel charges 12V Li-ion battery through MPPT charge controller. LDR detects darkness at dusk and drives high-efficiency white street LEDs.',
    components: [
      { id: 'sol_pv', type: 'solar', label: '10W Solar PV Panel', x: 60, y: 160, val: '5.2V / 10W' },
      { id: 'sol_ctrl', type: 'controller', label: 'MPPT Charge Controller', x: 260, y: 160, val: '5V Regulated (2A)' },
      { id: 'sol_bat', type: 'battery', label: '12V Solar Storage', x: 480, y: 160, val: '12V 2200mAh' },
      { id: 'sol_ldr', type: 'ldr_module', label: 'Ambient LDR Sensor', x: 260, y: 320, val: 'Analog (LDR)' },
      { id: 'sol_led', type: 'led', label: 'High-Power Street LED', x: 480, y: 320, val: 'White (3.3V)' }
    ],
    wires: [
      { id: 'w1', fromCompId: 'sol_pv', fromPinId: 'pos', toCompId: 'sol_ctrl', toPinId: 'pv_pos', color: '#ef4444' },
      { id: 'w2', fromCompId: 'sol_pv', fromPinId: 'neg', toCompId: 'sol_ctrl', toPinId: 'pv_neg', color: '#1e293b' },
      { id: 'w3', fromCompId: 'sol_ctrl', fromPinId: 'out_pos', toCompId: 'sol_bat', toPinId: 'pos', color: '#10b981' },
      { id: 'w4', fromCompId: 'sol_ctrl', fromPinId: 'out_neg', toCompId: 'sol_bat', toPinId: 'neg', color: '#1e293b' },
      { id: 'w5', fromCompId: 'sol_bat', fromPinId: 'pos', toCompId: 'sol_led', toPinId: 'anode', color: '#ef4444' }
    ],
    codeSnippet: `// Gram Panchayat Solar Streetlight Controller
#define LDR_SENSOR A0
#define STREET_LIGHT_PIN 9 // PWM dimming

void setup() {
  Serial.begin(9600);
  pinMode(STREET_LIGHT_PIN, OUTPUT);
  Serial.println("Panchayat Solar Dusk-to-Dawn System Active.");
}

void loop() {
  int ambientLight = analogRead(LDR_SENSOR);
  Serial.print("Ambient Daylight Level: ");
  Serial.println(ambientLight);

  // If dusk/night falls (ambientLight low), illuminate LED
  if (ambientLight < 300) {
    // Night time: 100% full brightness
    analogWrite(STREET_LIGHT_PIN, 255);
    Serial.println("DUSK DETECTED: Streetlight at Full Brightness (100%)");
  } else if (ambientLight < 600) {
    // Twilight: Dimmed 40% to save battery
    analogWrite(STREET_LIGHT_PIN, 100);
    Serial.println("TWILIGHT: Streetlight Eco-Dim Mode (40%)");
  } else {
    // Bright daylight: Streetlight OFF, harvesting solar energy
    analogWrite(STREET_LIGHT_PIN, 0);
    Serial.println("DAYTIME: Light OFF. Solar harvesting active.");
  }
  delay(2000);
}`,
    bom: [
      { item: '10W 12V Monocrystalline Solar Panel', qty: 1, unitPriceINR: 580, store: 'Robu.in' },
      { item: 'TP4056 / MPPT Solar Charge Controller Board', qty: 1, unitPriceINR: 95, store: 'ElectronicsComp' },
      { item: '18650 Li-ion 2600mAh Cells (2x)', qty: 2, unitPriceINR: 320, store: 'ElectronicsComp' },
      { item: 'LDR Light Dependent Resistor Module', qty: 1, unitPriceINR: 45, store: 'Robu.in' },
      { item: '1W / 3W High-Power White COB LED with Heatsink', qty: 2, unitPriceINR: 80, store: 'Robu.in' },
      { item: 'Waterproof Weatherproof Enclosure Box', qty: 1, unitPriceINR: 150, store: 'Amazon India' }
    ]
  },

  {
    id: 'line_follower_robot',
    title: '🤖 Autonomous Line Follower Robot (Smart Factory & AGV)',
    shortTitle: 'Line Follower Robot',
    category: 'Robotics & Automation',
    badge: 'Industry 4.0 / Make in India',
    scene: 'factory',
    weather: 'sunny',
    difficulty: 'Intermediate',
    estimatedCostINR: 1450,
    objective: 'Build an autonomous guided vehicle (AGV) capable of navigating warehouse floor lines using TCRT5000 dual infrared reflection sensors and an L298N dual H-bridge motor driver.',
    workingPrinciple: 'Left and Right IR optical reflectance sensors detect high-contrast black line on white surface. When left sensor sees black, left motor slows/stops and right motor drives forward to steer left. When both see white, both motors drive straight.',
    components: [
      { id: 'bot_mcu', type: 'arduino_uno', label: 'Arduino Uno R3', x: 260, y: 140, val: 'ATmega328P' },
      { id: 'bot_ir', type: 'ir_line_tracker', label: 'Dual IR Line Tracker', x: 60, y: 150, val: 'TCRT5000 Dual IR' },
      { id: 'bot_driver', type: 'l298n_driver', label: 'L298N Motor Driver', x: 480, y: 110, val: 'Dual H-Bridge 2A' },
      { id: 'bot_motors', type: 'robot_drive', label: 'Dual Geared Motors & Wheels', x: 700, y: 150, val: 'Dual TT Motors 6V' },
      { id: 'bot_bat', type: 'battery_7v4', label: '7.4V Li-Ion Battery', x: 480, y: 310, val: '7.4V 2500mAh 2S' }
    ],
    wires: [
      { id: 'w1', fromCompId: 'bot_mcu', fromPinId: '5v', toCompId: 'bot_ir', toPinId: 'vcc', color: '#ef4444' },
      { id: 'w2', fromCompId: 'bot_mcu', fromPinId: 'gnd', toCompId: 'bot_ir', toPinId: 'gnd', color: '#1e293b' },
      { id: 'w3', fromCompId: 'bot_ir', fromPinId: 'ir_l', toCompId: 'bot_mcu', toPinId: 'a0', color: '#38bdf8' },
      { id: 'w4', fromCompId: 'bot_ir', fromPinId: 'ir_r', toCompId: 'bot_mcu', toPinId: 'a1', color: '#38bdf8' },
      { id: 'w5', fromCompId: 'bot_mcu', fromPinId: 'd8', toCompId: 'bot_driver', toPinId: 'in1', color: '#f59e0b' },
      { id: 'w6', fromCompId: 'bot_mcu', fromPinId: 'd9', toCompId: 'bot_driver', toPinId: 'in2', color: '#f59e0b' },
      { id: 'w7', fromCompId: 'bot_driver', fromPinId: 'out1', toCompId: 'bot_motors', toPinId: 'm1_pos', color: '#ef4444' },
      { id: 'w8', fromCompId: 'bot_driver', fromPinId: 'out2', toCompId: 'bot_motors', toPinId: 'm1_neg', color: '#1e293b' },
      { id: 'w9', fromCompId: 'bot_driver', fromPinId: 'out3', toCompId: 'bot_motors', toPinId: 'm2_pos', color: '#ef4444' },
      { id: 'w10', fromCompId: 'bot_driver', fromPinId: 'out4', toCompId: 'bot_motors', toPinId: 'm2_neg', color: '#1e293b' },
      { id: 'w11', fromCompId: 'bot_bat', fromPinId: 'pos', toCompId: 'bot_driver', toPinId: 'vcc12', color: '#ef4444' },
      { id: 'w12', fromCompId: 'bot_bat', fromPinId: 'neg', toCompId: 'bot_driver', toPinId: 'gnd', color: '#1e293b' }
    ],
    codeSnippet: `// Autonomous Line Follower Robot (Dual IR + L298N)
#define IR_LEFT_PIN A0
#define IR_RIGHT_PIN A1
#define MOTOR_LEFT_F 8
#define MOTOR_LEFT_B 9
#define MOTOR_RIGHT_F 10
#define MOTOR_RIGHT_B 11

void setup() {
  pinMode(IR_LEFT_PIN, INPUT);
  pinMode(IR_RIGHT_PIN, INPUT);
  pinMode(MOTOR_LEFT_F, OUTPUT);
  pinMode(MOTOR_LEFT_B, OUTPUT);
  pinMode(MOTOR_RIGHT_F, OUTPUT);
  pinMode(MOTOR_RIGHT_B, OUTPUT);
  Serial.begin(9600);
  Serial.println("Line Follower AGV Ready.");
}

void loop() {
  int leftIR = digitalRead(IR_LEFT_PIN);
  int rightIR = digitalRead(IR_RIGHT_PIN);

  if (leftIR == LOW && rightIR == LOW) {
    // Both on white surface -> Move Straight
    driveMotors(200, 200);
  } else if (leftIR == HIGH && rightIR == LOW) {
    // Left on black line -> Steer Left
    driveMotors(0, 200);
  } else if (leftIR == LOW && rightIR == HIGH) {
    // Right on black line -> Steer Right
    driveMotors(200, 0);
  } else {
    // Both on black junction or end of line -> Stop
    driveMotors(0, 0);
  }
}

void driveMotors(int leftSpd, int rightSpd) {
  digitalWrite(MOTOR_LEFT_F, leftSpd > 0 ? HIGH : LOW);
  digitalWrite(MOTOR_LEFT_B, LOW);
  digitalWrite(MOTOR_RIGHT_F, rightSpd > 0 ? HIGH : LOW);
  digitalWrite(MOTOR_RIGHT_B, LOW);
}`,
    bom: [
      { item: '2WD Smart Robot Car Chassis Kit with TT Motors & Wheels', qty: 1, unitPriceINR: 350, store: 'Robu.in' },
      { item: 'L298N Dual H-Bridge Motor Driver Module', qty: 1, unitPriceINR: 145, store: 'ElectronicsComp' },
      { item: 'TCRT5000 Dual IR Line Tracking Sensor Module', qty: 1, unitPriceINR: 85, store: 'Robu.in' },
      { item: 'Arduino Uno R3 Compatible Microcontroller', qty: 1, unitPriceINR: 440, store: 'Robu.in' },
      { item: '7.4V 2S 18650 2500mAh Li-ion Battery Pack with DC Jack', qty: 1, unitPriceINR: 380, store: 'ElectronicsComp' },
      { item: 'M-F & M-M Jumper Wire Pack (40 pcs)', qty: 1, unitPriceINR: 50, store: 'Local Electronics Shop' }
    ]
  }
];
