import React, { useState, useRef, useEffect, useMemo } from 'react';
import { 
  Play, Square, Trash2, RotateCw, Undo2, Cpu, CheckCircle2, ArrowRight, Printer,
  ChevronDown, FileText, Camera, Edit3, X, Sliders, Check, Zap, Sparkles, Search
} from 'lucide-react';
import Oscilloscope2DWidget from './Oscilloscope2DWidget';
import CircuitoComponentPicker from './CircuitoComponentPicker';
import { getDistinctWireColor } from '../utils/wireColors';

// Common presets for variable components
const COMPONENT_VALUE_PRESETS = {
  resistor: ['100Ω', '220Ω', '330Ω', '600Ω', '1kΩ', '3.3kΩ', '4.7kΩ', '10kΩ', '47kΩ', '100kΩ', '1MΩ', '2MΩ'],
  capacitor: ['100pF', '10nF', '100nF', '1µF', '10µF', '47µF', '100µF', '470µF', '1000µF'],
  potentiometer: ['1kΩ', '5kΩ', '10kΩ', '20kΩ', '50kΩ', '100kΩ'],
  dc_source: ['3.3V', '5V', '9V', '12V', '15V', '24V'],
  ac_source: ['1Vp-p 1kHz', '6Vp-p 1kHz', '8Vp-p 1kHz', '10Vp-p 50Hz', '12V RMS 50Hz', '120Vrms 60Hz'],
  ac_mains: ['120Vrms 60Hz', '230Vrms 50Hz', '12Vrms 60Hz', '24Vrms 50Hz'],
  vref_source: ['2.1V DC', '2.3V DC', '-2.1V DC', '3.3V DC', '5.0V DC'],
  vcc_rail: ['+5V DC', '+12V DC', '+15V DC', '+24V DC'],
  function_generator: ['1kHz 1Vp-p', '1kHz 6Vp-p', '1kHz 8Vp-p', '10kHz 2Vp-p'],
  jfet_n: ['BFW10', '2N5457', '2N3819', 'MPF102'],
  transistor_bc107: ['BC107BP', 'BC108', 'BC109', '2N2222A Metal'],
  mosfet_n: ['2N7000', 'BS170', 'IRF540N', 'IRFZ44N'],
  bridge_rectifier: ['1B4B42 4A', 'DB107 1A', 'KBL406 4A', 'KBPC3510 35A'],
  zener_diode: ['1N4737A (7.5V)', '1N4733A (5.1V)', '1N4728A (3.3V)', '1N4742A (12V)'],
  transformer: ['10:1 Step-Down', '5:1 Step-Down', '1:1 Isolation', '1:10 Step-Up'],
  ammeter: ['0-1mA (µA)', '0-10mA', '0-100mA', '0-10A Range'],
  solar: ['5W 3V', '10W 5.2V', '25W 12V', '50W 18V'],
  led: ['Red 1.8V', 'Green 2.2V', 'Blue 3.2V', 'Yellow 2.0V', 'White 3.3V'],
  battery: ['3.7V Li-Po', '7.4V 2S', '11.1V 3S', '12V Lead-Acid'],
  liion_18650: ['3.7V 2600mAh', '3.7V 3000mAh', '4.2V Charged'],
  mt3608_boost: ['5.0V Boost Out', '9.0V Boost Out', '12.0V Boost Out'],
  tp4056_charger: ['5V USB-C 1A', '5V Micro-USB 1A'],
  lcd_16x2_i2c: ['0x27 Green 16x2', '0x27 Blue 16x2', '0x3F Blue 16x2'],
  slide_switch: ['ON (Closed)', 'OFF (Open)'],
  buzzer: ['Active 5V 2.3kHz', 'Active 3.3V', 'Passive Piezo'],
  ky038_sound: ['Mic Thresh 65dB', 'High Sens 45dB', 'Clap Trig 85dB'],
  dht22: ['26.5°C / 62% RH', '32.0°C / 78% RH', '18.5°C / 40% RH'],
  adxl345_accel: ['±2g I2C (0x53)', '±4g I2C (0x53)', '±16g SPI Mode'],
  sw420_vibration: ['Shock Trig (HIGH)', 'Idle (LOW)'],
  gsm_sim800l: ['SIM800L 2G 900/1800', 'SIM900A 5V UART'],
  logic_level_converter: ['5V <-> 3.3V Bi-Dir', '3.3V <-> 1.8V Bi-Dir']
};

export const COMPONENT_CATALOG = [
  // Passives
  { type: 'resistor', label: 'Resistor', category: 'Passives', pins: [{ id: '1', name: '1', x: 0, y: 24 }, { id: '2', name: '2', x: 100, y: 24 }], val: '10kΩ' },
  { type: 'capacitor', label: 'Capacitor', category: 'Passives', pins: [{ id: 'pos', name: '+', x: 0, y: 24 }, { id: 'neg', name: '-', x: 100, y: 24 }], val: '10µF' },
  { type: 'potentiometer', label: 'Potentiometer', category: 'Passives', pins: [{ id: '1', name: '1', x: 0, y: 24 }, { id: 'w', name: 'W', x: 50, y: 48 }, { id: '2', name: '2', x: 100, y: 24 }], val: '10kΩ' },
  { 
    type: 'transformer', 
    label: 'Step-Down Transformer', 
    category: 'Passives', 
    pins: [
      { id: 'p1', name: 'PRI 1', x: 0, y: 14 },
      { id: 'p2', name: 'PRI 2', x: 0, y: 34 },
      { id: 's1', name: 'SEC 1', x: 100, y: 14 },
      { id: 's2', name: 'SEC 2', x: 100, y: 34 }
    ], 
    val: '10:1 Step-Down' 
  },
  
  // Semiconductors (Diodes, Zener, Bridge Rectifier, BJTs, JFETs, MOSFETs)
  { type: 'diode', label: 'Diode 1N4007', category: 'Semiconductors', pins: [{ id: 'a', name: 'A', x: 0, y: 24 }, { id: 'k', name: 'K', x: 100, y: 24 }], val: '1N4007 1A' },
  { type: 'zener_diode', label: 'Zener Diode 1N4737A', category: 'Semiconductors', pins: [{ id: 'a', name: 'A (Anode)', x: 0, y: 24 }, { id: 'k', name: 'K (Cathode)', x: 100, y: 24 }], val: '1N4737A 7.5V' },
  { 
    type: 'bridge_rectifier', 
    label: 'Diode Bridge Rectifier', 
    category: 'Semiconductors', 
    pins: [
      { id: 'ac1', name: '~ AC1', x: 0, y: 14 },
      { id: 'ac2', name: '~ AC2', x: 0, y: 34 },
      { id: 'pos', name: '+ DC', x: 100, y: 14 },
      { id: 'neg', name: '- DC', x: 100, y: 34 }
    ], 
    val: '1B4B42 Bridge' 
  },
  { type: 'led', label: 'LED Green', category: 'Semiconductors', pins: [{ id: 'anode', name: 'A +', x: 0, y: 24 }, { id: 'cathode', name: 'K -', x: 100, y: 24 }], val: '2.2V / 20mA' },
  { type: 'transistor_npn', label: 'NPN BC547', category: 'Semiconductors', pins: [{ id: 'b', name: 'B', x: 0, y: 24 }, { id: 'c', name: 'C', x: 100, y: 12 }, { id: 'e', name: 'E', x: 100, y: 36 }], val: 'BC547 TO-92' },
  { type: 'transistor_pnp', label: 'PNP BC557', category: 'Semiconductors', pins: [{ id: 'b', name: 'B', x: 0, y: 24 }, { id: 'e', name: 'E', x: 100, y: 12 }, { id: 'c', name: 'C', x: 100, y: 36 }], val: 'BC557 TO-92' },
  { type: 'jfet_n', label: 'BFW10 N-Channel JFET', category: 'Semiconductors', pins: [{ id: 'g', name: 'G (Gate)', x: 0, y: 24 }, { id: 'd', name: 'D (Drain)', x: 100, y: 12 }, { id: 's', name: 'S (Source)', x: 100, y: 36 }], val: 'BFW10 N-JFET' },
  { type: 'transistor_bc107', label: 'BC107BP Metal-Can NPN', category: 'Semiconductors', pins: [{ id: 'b', name: 'B (Base)', x: 0, y: 24 }, { id: 'c', name: 'C (Coll)', x: 100, y: 12 }, { id: 'e', name: 'E (Emit)', x: 100, y: 36 }], val: 'BC107BP TO-18' },
  { type: 'mosfet_n', label: '2N7000 N-Channel MOSFET', category: 'Semiconductors', pins: [{ id: 'g', name: 'G (Gate)', x: 0, y: 24 }, { id: 'd', name: 'D (Drain)', x: 100, y: 12 }, { id: 's', name: 'S (Source)', x: 100, y: 36 }], val: '2N7000 N-Ch' },
  {
    type: 'logic_level_converter',
    label: '4-Ch Logic Level Converter',
    category: 'Semiconductors',
    pins: [
      { id: 'hv1', name: 'HV1 (Ch1 5V)', x: 0, y: 16 },
      { id: 'hv2', name: 'HV2 (Ch2 5V)', x: 0, y: 38 },
      { id: 'hv', name: 'HV (+5V Ref)', x: 0, y: 60 },
      { id: 'gnd_hv', name: 'GND (HV 0V)', x: 0, y: 82 },
      { id: 'hv3', name: 'HV3 (Ch3 5V)', x: 0, y: 104 },
      { id: 'hv4', name: 'HV4 (Ch4 5V)', x: 0, y: 122 },
      { id: 'lv1', name: 'LV1 (Ch1 3.3V)', x: 145, y: 16 },
      { id: 'lv2', name: 'LV2 (Ch2 3.3V)', x: 145, y: 38 },
      { id: 'lv', name: 'LV (+3.3V Ref)', x: 145, y: 60 },
      { id: 'gnd_lv', name: 'GND (LV 0V)', x: 145, y: 82 },
      { id: 'lv3', name: 'LV3 (Ch3 3.3V)', x: 145, y: 104 },
      { id: 'lv4', name: 'LV4 (Ch4 3.3V)', x: 145, y: 122 }
    ],
    val: '5V <-> 3.3V Bi-Dir'
  },

  // Power & Sources
  { type: 'battery', label: 'Battery Pack 12V', category: 'Power', pins: [{ id: 'pos', name: 'BAT +', x: 0, y: 24 }, { id: 'neg', name: 'BAT -', x: 100, y: 24 }], val: '12V 2200mAh' },
  { type: 'dc_source', label: 'DC Voltage 5V', category: 'Power', pins: [{ id: 'pos', name: 'VCC +', x: 0, y: 24 }, { id: 'neg', name: 'GND -', x: 100, y: 24 }], val: '5.0V DC' },
  { type: 'ac_mains', label: 'Mains AC Supply 120V', category: 'Power', pins: [{ id: 'pos', name: 'L (120V)', x: 0, y: 24 }, { id: 'neg', name: 'N (0V)', x: 100, y: 24 }], val: '120Vrms 60Hz' },
  { type: 'ac_source', label: 'AC Sine Generator (Vin)', category: 'Power', pins: [{ id: 'pos', name: '~ Vin', x: 0, y: 24 }, { id: 'neg', name: 'GND', x: 100, y: 24 }], val: '1kHz 1Vp-p' },
  { type: 'vref_source', label: 'Vref DC Bias Source', category: 'Power', pins: [{ id: 'pos', name: '+ Ref', x: 0, y: 24 }, { id: 'neg', name: '- Ref', x: 100, y: 24 }], val: '2.1V DC' },
  { type: 'vcc_rail', label: '+VCC Power Rail', category: 'Power', pins: [{ id: 'vcc', name: '+VCC', x: 50, y: 0 }], val: '+12V DC' },
  { type: 'gnd', label: 'Ground GND', category: 'Power', pins: [{ id: 'gnd', name: 'GND', x: 50, y: 0 }] },
  { type: 'solar', label: 'Solar PV Panel 10W', category: 'Power', pins: [{ id: 'pos', name: 'V+', x: 0, y: 24 }, { id: 'neg', name: 'V-', x: 100, y: 24 }], val: '5.2V / 10W' },
  { type: 'controller', label: 'MPPT Charge Controller', category: 'Power', pins: [
    { id: 'pv_pos', name: 'PV+', x: 0, y: 16 }, { id: 'pv_neg', name: 'PV-', x: 0, y: 34 },
    { id: 'out_pos', name: 'BAT+', x: 100, y: 16 }, { id: 'out_neg', name: 'BAT-', x: 100, y: 34 }
  ], val: '5V Regulated 2A' },

  // Sensors
  { type: 'ldr_module', label: 'LDR Light Sensor', category: 'Sensors', pins: [
    { id: 'vcc', name: 'VCC (+5V)', x: 0, y: 14 }, { id: 'gnd', name: 'GND (0V)', x: 0, y: 34 }, { id: 'ao', name: 'AO (Analog Out)', x: 100, y: 24 }
  ], val: 'Analog LDR' },
  { type: 'mq2_sensor', label: 'MQ-2 Gas / Smoke', category: 'Sensors', pins: [
    { id: 'vcc', name: 'VCC (+5V)', x: 0, y: 14 }, { id: 'gnd', name: 'GND (0V)', x: 0, y: 34 }, { id: 'ao', name: 'AO (Gas Out)', x: 100, y: 24 }
  ], val: 'Smoke/Gas 5V' },
  { type: 'ultrasonic', label: 'HC-SR04 Ultrasonic', category: 'Sensors', pins: [
    { id: 'vcc', name: 'VCC (+5V)', x: 0, y: 12 }, { id: 'trig', name: 'TRIG (Trigger)', x: 0, y: 36 }, { id: 'echo', name: 'ECHO (Echo Out)', x: 100, y: 12 }, { id: 'gnd', name: 'GND (0V)', x: 100, y: 36 }
  ], val: '2cm - 400cm' },
  { type: 'vl53l0x_tof', label: 'VL53L0X ToF Laser Sensor', category: 'Sensors', pins: [
    { id: 'vcc', name: 'VIN (2.8-5V)', x: 0, y: 16 },
    { id: 'gnd', name: 'GND (0V)', x: 0, y: 42 },
    { id: 'xshut', name: 'XSHUT (Enable)', x: 0, y: 68 },
    { id: 'scl', name: 'SCL (I2C Clk)', x: 145, y: 16 },
    { id: 'sda', name: 'SDA (I2C Data)', x: 145, y: 42 },
    { id: 'gpio1', name: 'GPIO1 (INT)', x: 145, y: 68 }
  ], val: 'Laser 2m I2C' },
  { type: 'mpu6050_imu', label: 'MPU6050 6-Axis IMU', category: 'Sensors', pins: [
    { id: 'vcc', name: 'VCC (3.3-5V)', x: 0, y: 14 },
    { id: 'gnd', name: 'GND (0V)', x: 0, y: 34 },
    { id: 'scl', name: 'SCL (I2C Clk)', x: 0, y: 54 },
    { id: 'sda', name: 'SDA (I2C Data)', x: 0, y: 74 },
    { id: 'xda', name: 'XDA (Aux Data)', x: 145, y: 14 },
    { id: 'xcl', name: 'XCL (Aux Clk)', x: 145, y: 34 },
    { id: 'ad0', name: 'AD0 (I2C Addr)', x: 145, y: 54 },
    { id: 'int', name: 'INT (Data Rdy)', x: 145, y: 74 }
  ], val: 'GY-521 6-DOF' },
  { type: 'rfid_rc522', label: 'RFID Reader + Card (RC522)', category: 'Sensors', pins: [
    { id: 'sda', name: 'SDA / SS (CS)', x: 0, y: 14 },
    { id: 'sck', name: 'SCK (SPI Clk)', x: 0, y: 34 },
    { id: 'mosi', name: 'MOSI (SPI In)', x: 0, y: 54 },
    { id: 'miso', name: 'MISO (SPI Out)', x: 0, y: 74 },
    { id: 'irq', name: 'IRQ (Interrupt)', x: 145, y: 14 },
    { id: 'gnd', name: 'GND (0V)', x: 145, y: 34 },
    { id: 'rst', name: 'RST (Reset)', x: 145, y: 54 },
    { id: 'vcc33', name: '3.3V (Power)', x: 145, y: 74 }
  ], val: 'MFRC522 + Tag 13.56MHz' },
  { type: 'keypad_4x4', label: '4x4 Matrix Membrane Keypad', category: 'Sensors', pins: [
    { id: 'r1', name: 'R1 (Row 1)', x: 0, y: 14 },
    { id: 'r2', name: 'R2 (Row 2)', x: 0, y: 34 },
    { id: 'r3', name: 'R3 (Row 3)', x: 0, y: 54 },
    { id: 'r4', name: 'R4 (Row 4)', x: 0, y: 74 },
    { id: 'c1', name: 'C1 (Col 1)', x: 145, y: 14 },
    { id: 'c2', name: 'C2 (Col 2)', x: 145, y: 34 },
    { id: 'c3', name: 'C3 (Col 3)', x: 145, y: 54 },
    { id: 'c4', name: 'C4 (Col 4)', x: 145, y: 74 }
  ], val: '16-Key Matrix' },
  { type: 'dht11', label: 'DHT11 Temp/Humidity', category: 'Sensors', pins: [
    { id: 'vcc', name: 'VCC (+5V)', x: 0, y: 14 }, { id: 'data', name: 'DATA (Signal)', x: 100, y: 24 }, { id: 'gnd', name: 'GND (0V)', x: 0, y: 34 }
  ], val: '0-50°C / 20-90%' },
  { type: 'dht22', label: 'DHT22 (AM2302) Temp/Humidity', category: 'Sensors', pins: [
    { id: 'vcc', name: 'VCC (3.3-5.5V)', x: 0, y: 12 },
    { id: 'data', name: 'DATA (1-Wire Out)', x: 100, y: 12 },
    { id: 'nc', name: 'NC (No Connect)', x: 100, y: 36 },
    { id: 'gnd', name: 'GND (0V)', x: 0, y: 36 }
  ], val: '-40..80°C / 0-100%' },
  { type: 'ky038_sound', label: 'KY-038 Sound Mic Sensor', category: 'Sensors', pins: [
    { id: 'ao', name: 'AO (Analog Mic Out)', x: 0, y: 12 },
    { id: 'gnd', name: 'GND (0V)', x: 0, y: 36 },
    { id: 'vcc', name: 'VCC (+5V)', x: 100, y: 12 },
    { id: 'do', name: 'DO (Digital Trig)', x: 100, y: 36 }
  ], val: 'LM393 Mic + Trimpot' },
  { type: 'sw420_vibration', label: 'SW-420 Vibration Sensor', category: 'Sensors', pins: [
    { id: 'vcc', name: 'VCC (3.3-5V)', x: 0, y: 14 },
    { id: 'gnd', name: 'GND (0V)', x: 0, y: 34 },
    { id: 'do', name: 'DO (Shock Out)', x: 100, y: 24 }
  ], val: 'NC Shock Switch' },
  { type: 'adxl345_accel', label: 'ADXL345 3-Axis Accelerometer', category: 'Sensors', pins: [
    { id: 'vcc', name: 'VCC (3.3-5V)', x: 0, y: 14 },
    { id: 'gnd', name: 'GND (0V)', x: 0, y: 34 },
    { id: 'cs', name: 'CS (Chip Select)', x: 0, y: 54 },
    { id: 'int1', name: 'INT1 (Tap IRQ)', x: 0, y: 74 },
    { id: 'int2', name: 'INT2 (Freefall)', x: 145, y: 14 },
    { id: 'sdo', name: 'SDO (MISO / 0x53)', x: 145, y: 34 },
    { id: 'sda', name: 'SDA (I2C Data)', x: 145, y: 54 },
    { id: 'scl', name: 'SCL (I2C Clk)', x: 145, y: 74 }
  ], val: '±16g GY-291 I2C/SPI' },
  { type: 'gsm_sim800l', label: 'GSM Module (SIM800L GPRS)', category: 'Sensors', pins: [
    { id: 'vcc', name: 'VCC (3.7-4.4V)', x: 0, y: 16 },
    { id: 'gnd', name: 'GND (0V)', x: 0, y: 42 },
    { id: 'rst', name: 'RST (Reset)', x: 0, y: 68 },
    { id: 'txd', name: 'TXD (UART TX)', x: 145, y: 16 },
    { id: 'rxd', name: 'RXD (UART RX)', x: 145, y: 42 },
    { id: 'ring', name: 'RING (Call IRQ)', x: 145, y: 68 }
  ], val: 'Quad-Band 2G GSM' },

  // Actuators & Displays
  { type: 'servo_motor', label: 'SG90 Servo Motor', category: 'Actuators', pins: [
    { id: 'pwm', name: 'SIG (PWM)', x: 0, y: 14 }, { id: 'vcc', name: 'VCC (+5V Red)', x: 0, y: 34 }, { id: 'gnd', name: 'GND (Brown)', x: 100, y: 24 }
  ], val: '0° - 180°' },
  { type: 'dc_motor', label: 'DC Gear Motor', category: 'Actuators', pins: [{ id: 'm1', name: 'M+ (Pos)', x: 0, y: 24 }, { id: 'm2', name: 'M- (Neg)', x: 100, y: 24 }], val: '6V / 200RPM' },
  { type: 'coin_vibration_motor', label: 'Coin Vibration Motor', category: 'Actuators', pins: [
    { id: 'pos', name: 'VCC + (Red)', x: 0, y: 24 }, { id: 'neg', name: 'GND - (Blue)', x: 100, y: 24 }
  ], val: '3V-5V Haptic' },
  { type: 'relay_module', label: '5V Relay Module', category: 'Actuators', pins: [
    { id: 'vcc', name: 'VCC (+5V)', x: 0, y: 14 }, { id: 'in', name: 'IN (Ctrl)', x: 0, y: 34 }, { id: 'gnd', name: 'GND (0V)', x: 50, y: 48 },
    { id: 'com', name: 'COM (Common)', x: 100, y: 16 }, { id: 'no', name: 'NO (Norm Open)', x: 100, y: 34 }
  ], val: '5V / 10A' },
  { type: 'buzzer', label: 'Active Piezo Buzzer', category: 'Actuators', pins: [
    { id: 'pos', name: 'VCC + (Signal)', x: 0, y: 24 }, { id: 'neg', name: 'GND - (0V)', x: 100, y: 24 }
  ], val: 'Active 5V / 2.3kHz' },
  { type: 'lcd_16x2_i2c', label: 'LCD 16x2 I2C Display', category: 'Actuators', pins: [
    { id: 'gnd', name: 'GND (0V)', x: 0, y: 12 },
    { id: 'vcc', name: 'VCC (+5V)', x: 0, y: 36 },
    { id: 'sda', name: 'SDA (I2C Data)', x: 100, y: 12 },
    { id: 'scl', name: 'SCL (I2C Clk)', x: 100, y: 36 }
  ], val: '16x2 I2C (0x27)' },

  // Power Storage, Chargers & Boost
  { type: 'liion_18650', label: '18650 Li-Ion Cell + Holder', category: 'Power', pins: [
    { id: 'pos', name: 'B+ (+3.7V)', x: 0, y: 24 }, { id: 'neg', name: 'B- (0V GND)', x: 100, y: 24 }
  ], val: '3.7V 2600mAh' },
  { type: 'tp4056_charger', label: 'TP4056 Li-Ion Charger', category: 'Power', pins: [
    { id: 'in_pos', name: 'IN+ (5V USB)', x: 0, y: 16 },
    { id: 'in_neg', name: 'IN- (USB GND)', x: 0, y: 68 },
    { id: 'bat_pos', name: 'B+ (Cell +)', x: 55, y: 0 },
    { id: 'bat_neg', name: 'B- (Cell -)', x: 55, y: 85 },
    { id: 'out_pos', name: 'OUT+ (Load +)', x: 145, y: 16 },
    { id: 'out_neg', name: 'OUT- (Load -)', x: 145, y: 68 }
  ], val: '1A BMS USB-C' },
  { type: 'mt3608_boost', label: 'MT3608 Step-Up Boost', category: 'Power', pins: [
    { id: 'in_pos', name: 'VIN+ (In +)', x: 0, y: 12 },
    { id: 'in_neg', name: 'VIN- (In -)', x: 0, y: 36 },
    { id: 'out_pos', name: 'VOUT+ (+5V/+12V)', x: 100, y: 12 },
    { id: 'out_neg', name: 'VOUT- (Out -)', x: 100, y: 36 }
  ], val: '2V-24V -> 5V/12V 2A' },
  { type: 'slide_switch', label: 'SPDT Power Slide Switch', category: 'Passives', pins: [
    { id: 't1', name: 'PIN 1 (ON)', x: 0, y: 24 },
    { id: 'com', name: 'COM (Mid)', x: 50, y: 48 },
    { id: 't2', name: 'PIN 2 (OFF)', x: 100, y: 24 }
  ], val: 'SPDT 500mA' },

  // Prototyping, Perfboard, Connectors & Smart Cane Housing
  { 
    type: 'breadboard', 
    label: '830-Point Solderless Breadboard', 
    category: 'Prototyping', 
    pins: [
      { id: 'pwr_pos_top', name: '+ Red Rail', x: 20, y: 10 },
      { id: 'pwr_neg_top', name: '- Blue Rail', x: 140, y: 10 },
      { id: 'pwr_pos_bot', name: '+ Red Rail', x: 20, y: 110 },
      { id: 'pwr_neg_bot', name: '- Blue Rail', x: 140, y: 110 }
    ], 
    val: '830 Tie-Points' 
  },
  { type: 'perfboard', label: 'Perfboard Prototype PCB', category: 'Prototyping', pins: [
    { id: 'vcc_a', name: 'VCC Rail (+)', x: 0, y: 12 },
    { id: 'gnd_a', name: 'GND Rail (-)', x: 0, y: 36 },
    { id: 'sig_b', name: 'Bus B (Pad)', x: 100, y: 12 },
    { id: 'sig_c', name: 'Bus C (Pad)', x: 100, y: 36 }
  ], val: '5x7cm FR4 Matrix' },
  { type: 'jst_connector', label: 'JST / Screw Terminal Header', category: 'Prototyping', pins: [
    { id: 'p1', name: 'PIN 1 (VCC)', x: 0, y: 12 },
    { id: 'p2', name: 'PIN 2 (GND)', x: 0, y: 36 },
    { id: 'p3', name: 'PIN 3 (SIG1)', x: 100, y: 12 },
    { id: 'p4', name: 'PIN 4 (SIG2)', x: 100, y: 36 }
  ], val: '4-Pin Connector' },
  { type: 'jumper_wire_pack', label: 'Dupont Jumper Ribbon Bus', category: 'Prototyping', pins: [
    { id: 'w1', name: 'CH1 (Red)', x: 0, y: 12 },
    { id: 'w2', name: 'CH2 (Blk)', x: 0, y: 36 },
    { id: 'w3', name: 'CH3 (Grn)', x: 100, y: 12 },
    { id: 'w4', name: 'CH4 (Yel)', x: 100, y: 36 }
  ], val: '4-Wire Splice' },
  { type: 'smart_cane_housing', label: 'Cane Shaft + Handle Housing', category: 'Robotics', pins: [
    { id: 'pwr_in', name: 'BAT IN (+5V)', x: 0, y: 16 },
    { id: 'gnd', name: 'CHASSIS GND', x: 0, y: 42 },
    { id: 'btn_sos', name: 'HANDLE BTN (SOS)', x: 0, y: 68 },
    { id: 'sonar_bay', name: 'FRONT BAY (ToF/Sonar)', x: 145, y: 16 },
    { id: 'haptic_bay', name: 'GRIP BAY (Vibrate)', x: 145, y: 42 },
    { id: 'audio_bay', name: 'TOP BAY (Buzzer)', x: 145, y: 68 }
  ], val: 'PVC / 3D Handle + Shaft' },

  // Robotics & Autonomous Line Follower
  { 
    type: 'l298n_driver', 
    label: 'L298N Dual Motor Driver', 
    category: 'Robotics', 
    pins: [
      { id: 'vcc12', name: '12V BAT', x: 0, y: 15 },
      { id: 'gnd', name: 'GND', x: 0, y: 28 },
      { id: 'vcc5', name: '5V OUT', x: 0, y: 41 },
      { id: 'ena', name: 'ENA', x: 0, y: 54 },
      { id: 'in1', name: 'IN1', x: 0, y: 67 },
      { id: 'in2', name: 'IN2', x: 0, y: 80 },
      { id: 'in3', name: 'IN3', x: 0, y: 93 },
      { id: 'in4', name: 'IN4', x: 0, y: 106 },
      { id: 'enb', name: 'ENB', x: 0, y: 119 },
      { id: 'out1', name: 'OUT1 (M1+)', x: 145, y: 22 },
      { id: 'out2', name: 'OUT2 (M1-)', x: 145, y: 44 },
      { id: 'out3', name: 'OUT3 (M2+)', x: 145, y: 76 },
      { id: 'out4', name: 'OUT4 (M2-)', x: 145, y: 98 }
    ], 
    val: 'Dual H-Bridge 2A' 
  },
  { 
    type: 'ir_line_tracker', 
    label: 'Dual IR Line Tracker Sensor', 
    category: 'Robotics', 
    pins: [
      { id: 'vcc', name: 'VCC 5V', x: 0, y: 16 },
      { id: 'gnd', name: 'GND', x: 0, y: 32 },
      { id: 'ir_l', name: 'L-OUT (D0)', x: 100, y: 16 },
      { id: 'ir_r', name: 'R-OUT (D0)', x: 100, y: 32 }
    ], 
    val: 'TCRT5000 Dual IR' 
  },
  { 
    type: 'robot_drive', 
    label: 'Dual Geared Motors & Wheels', 
    category: 'Robotics', 
    pins: [
      { id: 'm1_pos', name: 'Left M+', x: 0, y: 16 },
      { id: 'm1_neg', name: 'Left M-', x: 0, y: 32 },
      { id: 'm2_pos', name: 'Right M+', x: 100, y: 16 },
      { id: 'm2_neg', name: 'Right M-', x: 100, y: 32 }
    ], 
    val: 'Dual TT Motors 6V' 
  },
  { 
    type: 'battery_7v4', 
    label: '2S 7.4V Li-Ion Battery Pack', 
    category: 'Robotics', 
    pins: [
      { id: 'pos', name: '7.4V +', x: 0, y: 24 },
      { id: 'neg', name: 'GND -', x: 100, y: 24 }
    ], 
    val: '7.4V 2500mAh 2S' 
  },

  // Instruments
  { type: 'multimeter', label: 'Digital Multimeter', category: 'Instruments', pins: [{ id: 'red', name: 'V/Ω Red', x: 25, y: 48 }, { id: 'com', name: 'COM Blk', x: 75, y: 48 }], val: 'DC 20V Range' },
  { type: 'oscilloscope', label: '2-CH Oscilloscope', category: 'Instruments', pins: [
    { id: 'ch1', name: 'CH1 In', x: 0, y: 16 }, { id: 'ch2', name: 'CH2 In', x: 0, y: 32 }, { id: 'gnd', name: 'GND', x: 100, y: 24 }
  ], val: '20MHz Dual CH' },
  { type: 'function_generator', label: 'XFG1 Function Generator', category: 'Instruments', pins: [
    { id: 'pos', name: '+ Out', x: 100, y: 14 }, { id: 'com', name: 'COM', x: 100, y: 24 }, { id: 'neg', name: '- Out', x: 100, y: 34 }
  ], val: '1kHz 1Vp-p Sine' },
  { type: 'cro_meter', label: 'CRO Oscilloscope Probe', category: 'Instruments', pins: [
    { id: 'pos', name: 'Vo In', x: 0, y: 24 }, { id: 'neg', name: 'GND', x: 100, y: 24 }
  ], val: 'Ch A Probe' },
  { type: 'ammeter', label: 'DC Ammeter Gauge', category: 'Instruments', pins: [
    { id: 'pos', name: 'A+ In', x: 0, y: 24 }, { id: 'neg', name: 'A- Out', x: 100, y: 24 }
  ], val: '0-100mA Range' },

  // Microcontrollers
  {
    type: 'esp32',
    label: 'ESP32 30-Pin DevKit (WROOM-32)',
    category: 'Microcontrollers',
    pins: [
      // Left 15 Pins (Top to Bottom)
      { id: 'en', name: 'EN (Reset)', x: 0, y: 18 },
      { id: 'a0', name: 'VP / GPIO36 (ADC0)', x: 0, y: 35 },
      { id: 'vn', name: 'VN / GPIO39 (ADC3)', x: 0, y: 52 },
      { id: 'd34', name: 'D34 / GPIO34 (In)', x: 0, y: 69 },
      { id: 'd35', name: 'D35 / GPIO35 (In)', x: 0, y: 86 },
      { id: 'd32', name: 'D32 / GPIO32 (Touch)', x: 0, y: 103 },
      { id: 'd33', name: 'D33 / GPIO33 (Touch)', x: 0, y: 120 },
      { id: 'd25', name: 'D25 / GPIO25 (DAC1)', x: 0, y: 137 },
      { id: 'd26', name: 'D26 / GPIO26 (DAC2)', x: 0, y: 154 },
      { id: 'd27', name: 'D27 / GPIO27 (PWM)', x: 0, y: 171 },
      { id: 'd14', name: 'D14 / GPIO14 (HSPI)', x: 0, y: 188 },
      { id: 'd12', name: 'D12 / GPIO12 (MISO)', x: 0, y: 205 },
      { id: 'd13', name: 'D13 / GPIO13 (MOSI)', x: 0, y: 222 },
      { id: 'gnd1', name: 'GND (Ground 1)', x: 0, y: 239 },
      { id: '5v', name: 'VIN (5V Supply)', x: 0, y: 256 },
      // Right 15 Pins (Top to Bottom)
      { id: 'd23', name: 'D23 / GPIO23 (VSPI)', x: 185, y: 18 },
      { id: 'd22', name: 'D22 / GPIO22 (SCL)', x: 185, y: 35 },
      { id: 'tx0', name: 'TX0 / GPIO1 (UART0)', x: 185, y: 52 },
      { id: 'rx0', name: 'RX0 / GPIO3 (UART0)', x: 185, y: 69 },
      { id: 'd21', name: 'D21 / GPIO21 (SDA)', x: 185, y: 86 },
      { id: 'd19', name: 'D19 / GPIO19 (MISO)', x: 185, y: 103 },
      { id: 'd18', name: 'D18 / GPIO18 (SCK)', x: 185, y: 120 },
      { id: 'd5', name: 'D5 / GPIO5 (SS)', x: 185, y: 137 },
      { id: 'tx2', name: 'TX2 / GPIO17 (UART2)', x: 185, y: 154 },
      { id: 'rx2', name: 'RX2 / GPIO16 (UART2)', x: 185, y: 171 },
      { id: 'd4', name: 'D4 / GPIO4 (PWM)', x: 185, y: 188 },
      { id: 'd2', name: 'D2 / GPIO2 (LED)', x: 185, y: 205 },
      { id: 'd15', name: 'D15 / GPIO15 (PWM)', x: 185, y: 222 },
      { id: 'gnd2', name: 'GND (Ground 2)', x: 185, y: 239 },
      { id: '3v3', name: '3V3 (3.3V Out)', x: 185, y: 256 }
    ],
    val: 'ESP-WROOM-32 Wi-Fi + BLE'
  },
  { type: 'arduino_uno', label: 'Arduino Uno R3', category: 'Microcontrollers', pins: [
    { id: '5v', name: '5V', x: 0, y: 18 }, { id: '3v3', name: '3V3', x: 0, y: 34 }, { id: 'gnd', name: 'GND', x: 0, y: 50 },
    { id: 'a0', name: 'A0', x: 0, y: 66 }, { id: 'a1', name: 'A1', x: 0, y: 80 },
    { id: 'd13', name: 'D13 LED', x: 145, y: 18 }, { id: 'd9', name: 'D9 PWM', x: 145, y: 38 }, { id: 'd8', name: 'D8', x: 145, y: 58 }, { id: 'd4', name: 'D4', x: 145, y: 78 }
  ], val: 'ATmega328P 16MHz' }
];

export function getComponentDimensions(comp) {
  const pinCount = comp?.pins?.length || 0;
  if (comp?.type === 'esp32' || pinCount > 14) return { w: 185, h: 270 };
  if (comp?.type === 'l298n_driver' || comp?.type === 'logic_level_converter') return { w: 145, h: 135 };
  if (pinCount > 4) return { w: 145, h: 85 };
  return { w: 100, h: 48 };
}

/**
 * Ensures all pins snap strictly flush to outer perimeter edges (left: 0, right: w, top: 0, bottom: h)
 */
export function getCompPinPos(comp, pin) {
  const { w, h } = getComponentDimensions(comp);

  let px = pin.x;
  let py = pin.y;

  // Horizontal edge clamping:
  if (pin.x <= 15) {
    px = 0;
  } else if (pin.x >= 35 && pin.y > 6 && pin.y < (h - 6)) {
    px = w;
  }

  // Vertical edge clamping for top/bottom pins (e.g. GND, Potentiometer wiper, Multimeter probes, TP4056 B+/B-)
  if (pin.y <= 6) {
    py = 0;
  } else if (pin.y >= (h - 8)) {
    py = h;
  } else if (comp.pins && comp.pins.length <= 2) {
    py = Math.round(h / 2);
  }

  return { x: px, y: py };
}

/**
 * Computes exact absolute canvas coordinates of a pin taking component rotation into account.
 * Rotation center is the component's geometric center (w/2, h/2).
 */
export function getAbsolutePinCoords(comp, pin) {
  const { w, h } = getComponentDimensions(comp);
  const localPos = getCompPinPos(comp, pin);

  const rotation = comp.rotation || 0;
  if (rotation === 0) {
    return {
      x: comp.x + localPos.x,
      y: comp.y + localPos.y
    };
  }

  const cx = w / 2;
  const cy = h / 2;
  const dx = localPos.x - cx;
  const dy = localPos.y - cy;
  const rad = (rotation * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  const rotDx = dx * cos - dy * sin;
  const rotDy = dx * sin + dy * cos;

  return {
    x: Math.round(comp.x + cx + rotDx),
    y: Math.round(comp.y + cy + rotDy)
  };
}

// Rich Visual Component Graphic component
export function ComponentGraphic({ type, val, width = 40, height = 24 }) {
  switch (type) {
    case 'breadboard':
      return (
        <svg width={width} height={height} viewBox="0 0 64 36" className="shrink-0">
          <rect x="2" y="3" width="60" height="30" rx="3" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.5" />
          <line x1="6" y1="7" x2="58" y2="7" stroke="#ef4444" strokeWidth="1" />
          <line x1="6" y1="10" x2="58" y2="10" stroke="#3b82f6" strokeWidth="1" />
          <line x1="6" y1="26" x2="58" y2="26" stroke="#3b82f6" strokeWidth="1" />
          <line x1="6" y1="29" x2="58" y2="29" stroke="#ef4444" strokeWidth="1" />
          <line x1="6" y1="18" x2="58" y2="18" stroke="#94a3b8" strokeDasharray="2,2" strokeWidth="0.8" />
          <circle cx="16" cy="14" r="1" fill="#475569" />
          <circle cx="26" cy="14" r="1" fill="#475569" />
          <circle cx="36" cy="14" r="1" fill="#475569" />
          <circle cx="46" cy="14" r="1" fill="#475569" />
          <circle cx="16" cy="22" r="1" fill="#475569" />
          <circle cx="26" cy="22" r="1" fill="#475569" />
          <circle cx="36" cy="22" r="1" fill="#475569" />
          <circle cx="46" cy="22" r="1" fill="#475569" />
        </svg>
      );
    case 'solar':
      return (
        <svg width={width} height={height} viewBox="0 0 60 36" className="shrink-0">
          <rect x="2" y="2" width="56" height="32" rx="3" fill="#0284c7" stroke="#38bdf8" strokeWidth="1.5" />
          <line x1="2" y1="12" x2="58" y2="12" stroke="#bae6fd" strokeWidth="0.8" />
          <line x1="2" y1="24" x2="58" y2="24" stroke="#bae6fd" strokeWidth="0.8" />
          <line x1="20" y1="2" x2="20" y2="34" stroke="#bae6fd" strokeWidth="0.8" />
          <line x1="40" y1="2" x2="40" y2="34" stroke="#bae6fd" strokeWidth="0.8" />
          <circle cx="50" cy="8" r="4" fill="#facc15" />
        </svg>
      );
    case 'controller':
      return (
        <svg width={width} height={height} viewBox="0 0 60 36" className="shrink-0">
          <rect x="2" y="4" width="56" height="28" rx="3" fill="#0f172a" stroke="#06b6d4" strokeWidth="1.5" />
          <rect x="6" y="8" width="48" height="6" rx="1" fill="#1e293b" />
          <circle cx="12" cy="24" r="2.5" fill="#10b981" />
          <circle cx="20" cy="24" r="2.5" fill="#06b6d4" />
          <rect x="28" y="20" width="24" height="8" rx="1" fill="#334155" />
          <text x="40" y="26" fontSize="6" fill="#f8fafc" fontFamily="monospace" textAnchor="middle">MPPT</text>
        </svg>
      );
    case 'led':
      return (
        <svg width={width} height={height} viewBox="0 0 50 36" className="shrink-0">
          <path d="M 16 28 L 16 16 C 16 10 34 10 34 16 L 34 28 Z" fill="#22c55e" stroke="#86efac" strokeWidth="1.2" />
          <rect x="13" y="28" width="24" height="3" rx="1" fill="#16a34a" />
          <line x1="20" y1="31" x2="20" y2="36" stroke="#cbd5e1" strokeWidth="1.5" />
          <line x1="30" y1="31" x2="30" y2="35" stroke="#cbd5e1" strokeWidth="1.5" />
          <circle cx="25" cy="18" r="3" fill="#bbf7d0" opacity="0.8" />
        </svg>
      );
    case 'multimeter':
      return (
        <svg width={width} height={height} viewBox="0 0 54 36" className="shrink-0">
          <rect x="4" y="2" width="46" height="32" rx="4" fill="#eab308" stroke="#ca8a04" strokeWidth="1.5" />
          <rect x="10" y="6" width="34" height="11" rx="2" fill="#022c22" stroke="#065f46" strokeWidth="1" />
          <text x="27" y="14" fontSize="7.5" fill="#34d399" fontFamily="monospace" fontWeight="bold" textAnchor="middle">4.98V</text>
          <circle cx="27" cy="25" r="5" fill="#1e293b" stroke="#475569" strokeWidth="1" />
          <line x1="27" y1="25" x2="27" y2="21" stroke="#ef4444" strokeWidth="1.5" />
        </svg>
      );
    case 'esp32':
      return (
        <svg width={width} height={height} viewBox="0 0 60 36" className="shrink-0">
          <rect x="4" y="2" width="52" height="32" rx="3" fill="#111827" stroke="#38bdf8" strokeWidth="1.5" />
          <rect x="22" y="7" width="26" height="22" rx="2" fill="#cbd5e1" stroke="#94a3b8" strokeWidth="1" />
          <path d="M 8 10 L 14 10 L 14 16 L 8 16 L 8 22 L 14 22 L 14 26" fill="none" stroke="#f59e0b" strokeWidth="1.2" />
          <text x="35" y="20" fontSize="5.5" fill="#0f172a" fontFamily="monospace" fontWeight="bold" textAnchor="middle">ESP32</text>
        </svg>
      );
    case 'arduino_uno':
      return (
        <svg width={width} height={height} viewBox="0 0 60 36" className="shrink-0">
          <rect x="3" y="3" width="54" height="30" rx="3" fill="#0284c7" stroke="#38bdf8" strokeWidth="1.5" />
          <rect x="5" y="7" width="10" height="9" fill="#cbd5e1" stroke="#64748b" strokeWidth="1" />
          <rect x="5" y="20" width="8" height="10" fill="#0f172a" />
          <rect x="26" y="11" width="22" height="14" rx="1" fill="#0f172a" stroke="#334155" strokeWidth="1" />
          <text x="37" y="20" fontSize="5.5" fill="#f8fafc" fontFamily="monospace" textAnchor="middle">UNO R3</text>
        </svg>
      );
    case 'resistor':
      return (
        <svg width={width} height={height} viewBox="0 0 60 30" className="shrink-0">
          <line x1="2" y1="15" x2="16" y2="15" stroke="#cbd5e1" strokeWidth="2" />
          <rect x="16" y="9" width="28" height="12" rx="3" fill="#fde68a" stroke="#d97706" strokeWidth="1" />
          <rect x="21" y="9" width="3" height="12" fill="#b45309" />
          <rect x="27" y="9" width="3" height="12" fill="#0f172a" />
          <rect x="33" y="9" width="3" height="12" fill="#ea580c" />
          <rect x="39" y="9" width="2.5" height="12" fill="#eab308" />
          <line x1="44" y1="15" x2="58" y2="15" stroke="#cbd5e1" strokeWidth="2" />
        </svg>
      );
    case 'capacitor':
      return (
        <svg width={width} height={height} viewBox="0 0 50 32" className="shrink-0">
          <line x1="2" y1="16" x2="14" y2="16" stroke="#cbd5e1" strokeWidth="2" />
          <rect x="14" y="6" width="22" height="20" rx="3" fill="#2563eb" stroke="#1d4ed8" strokeWidth="1" />
          <rect x="16" y="6" width="4" height="20" fill="#cbd5e1" />
          <text x="18" y="18" fontSize="6" fill="#0f172a" fontWeight="bold" textAnchor="middle">-</text>
          <line x1="36" y1="16" x2="48" y2="16" stroke="#cbd5e1" strokeWidth="2" />
        </svg>
      );
    case 'potentiometer':
      return (
        <svg width={width} height={height} viewBox="0 0 54 36" className="shrink-0">
          <circle cx="27" cy="18" r="14" fill="#0284c7" stroke="#38bdf8" strokeWidth="1.5" />
          <circle cx="27" cy="18" r="7" fill="#f59e0b" stroke="#d97706" strokeWidth="1" />
          <rect x="26" y="13" width="2" height="10" fill="#0f172a" />
        </svg>
      );
    case 'servo_motor':
      return (
        <svg width={width} height={height} viewBox="0 0 54 36" className="shrink-0">
          <rect x="6" y="8" width="42" height="22" rx="3" fill="#0284c7" stroke="#0ea5e9" strokeWidth="1" />
          <circle cx="36" cy="19" r="6" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1" />
          <rect x="33" y="11" width="6" height="16" rx="2" fill="#f8fafc" />
          <text x="18" y="22" fontSize="6.5" fill="#ffffff" fontWeight="bold" fontFamily="monospace">SG90</text>
        </svg>
      );
    case 'dc_motor':
      return (
        <svg width={width} height={height} viewBox="0 0 54 36" className="shrink-0">
          <rect x="8" y="6" width="34" height="24" rx="4" fill="#64748b" stroke="#94a3b8" strokeWidth="1.5" />
          <rect x="42" y="15" width="8" height="6" rx="1" fill="#f59e0b" />
          <circle cx="25" cy="18" r="7" fill="#334155" />
          <text x="25" y="21" fontSize="7" fill="#ffffff" fontWeight="bold" textAnchor="middle">M</text>
        </svg>
      );
    case 'ultrasonic':
      return (
        <svg width={width} height={height} viewBox="0 0 56 36" className="shrink-0">
          <rect x="2" y="6" width="52" height="24" rx="3" fill="#0284c7" stroke="#38bdf8" strokeWidth="1" />
          <circle cx="16" cy="18" r="8" fill="#cbd5e1" stroke="#64748b" strokeWidth="1.5" />
          <circle cx="16" cy="18" r="4" fill="#334155" />
          <circle cx="40" cy="18" r="8" fill="#cbd5e1" stroke="#64748b" strokeWidth="1.5" />
          <circle cx="40" cy="18" r="4" fill="#334155" />
        </svg>
      );
    case 'mq2_sensor':
      return (
        <svg width={width} height={height} viewBox="0 0 54 36" className="shrink-0">
          <rect x="4" y="6" width="46" height="24" rx="3" fill="#0284c7" stroke="#38bdf8" strokeWidth="1" />
          <circle cx="27" cy="18" r="10" fill="#94a3b8" stroke="#cbd5e1" strokeWidth="1.5" />
          <circle cx="27" cy="18" r="7" fill="#475569" stroke="#64748b" strokeDasharray="1.5 1.5" />
        </svg>
      );
    case 'diode':
      return (
        <svg width={width} height={height} viewBox="0 0 54 28" className="shrink-0">
          <line x1="2" y1="14" x2="15" y2="14" stroke="#cbd5e1" strokeWidth="2" />
          <rect x="15" y="8" width="24" height="12" rx="2" fill="#0f172a" stroke="#334155" strokeWidth="1" />
          <rect x="33" y="8" width="4" height="12" fill="#cbd5e1" />
          <line x1="39" y1="14" x2="52" y2="14" stroke="#cbd5e1" strokeWidth="2" />
        </svg>
      );
    case 'battery':
      return (
        <svg width={width} height={height} viewBox="0 0 54 28" className="shrink-0">
          <rect x="6" y="5" width="38" height="18" rx="3" fill="#0f172a" stroke="#10b981" strokeWidth="1.5" />
          <rect x="44" y="10" width="4" height="8" rx="1" fill="#10b981" />
          <text x="14" y="17" fontSize="8" fill="#10b981" fontWeight="bold">+</text>
          <text x="34" y="17" fontSize="8" fill="#94a3b8" fontWeight="bold">-</text>
        </svg>
      );
    case 'dc_source':
      return (
        <svg width={width} height={height} viewBox="0 0 54 28" className="shrink-0">
          <circle cx="27" cy="14" r="11" fill="#0f172a" stroke="#ef4444" strokeWidth="1.5" />
          <text x="27" y="17" fontSize="8" fill="#ef4444" fontWeight="bold" textAnchor="middle">5V</text>
        </svg>
      );
    case 'gnd':
      return (
        <svg width={width} height={height} viewBox="0 0 40 28" className="shrink-0">
          <line x1="20" y1="2" x2="20" y2="12" stroke="#38bdf8" strokeWidth="2" />
          <line x1="6" y1="12" x2="34" y2="12" stroke="#38bdf8" strokeWidth="2" />
          <line x1="11" y1="17" x2="29" y2="17" stroke="#38bdf8" strokeWidth="1.8" />
          <line x1="16" y1="22" x2="24" y2="22" stroke="#38bdf8" strokeWidth="1.5" />
        </svg>
      );
    case 'l298n_driver':
      return (
        <svg width={width} height={height} viewBox="0 0 60 40" className="shrink-0">
          <rect x="2" y="2" width="56" height="36" rx="3" fill="#b91c1c" stroke="#ef4444" strokeWidth="1.2" />
          {/* Black aluminum finned heatsink */}
          <rect x="18" y="6" width="24" height="22" rx="2" fill="#0f172a" stroke="#334155" strokeWidth="1" />
          <line x1="23" y1="6" x2="23" y2="28" stroke="#475569" strokeWidth="1.2" />
          <line x1="28" y1="6" x2="28" y2="28" stroke="#475569" strokeWidth="1.2" />
          <line x1="33" y1="6" x2="33" y2="28" stroke="#475569" strokeWidth="1.2" />
          <line x1="38" y1="6" x2="38" y2="28" stroke="#475569" strokeWidth="1.2" />
          {/* Screw terminals */}
          <rect x="5" y="8" width="8" height="12" rx="1" fill="#0284c7" />
          <rect x="47" y="8" width="8" height="12" rx="1" fill="#0284c7" />
          <rect x="5" y="24" width="8" height="10" rx="1" fill="#0284c7" />
          <text x="30" y="34" fontSize="5" fill="#f8fafc" fontWeight="bold" fontFamily="monospace" textAnchor="middle">L298N</text>
        </svg>
      );
    case 'ir_line_tracker':
      return (
        <svg width={width} height={height} viewBox="0 0 54 32" className="shrink-0">
          <rect x="2" y="4" width="50" height="24" rx="3" fill="#0284c7" stroke="#38bdf8" strokeWidth="1.2" />
          {/* Dual IR Diodes (Left & Right) */}
          <circle cx="14" cy="14" r="5" fill="#0f172a" stroke="#94a3b8" strokeWidth="1" />
          <circle cx="14" cy="14" r="2.5" fill="#06b6d4" />
          <circle cx="40" cy="14" r="5" fill="#0f172a" stroke="#94a3b8" strokeWidth="1" />
          <circle cx="40" cy="14" r="2.5" fill="#06b6d4" />
          {/* Trimmer pots */}
          <rect x="22" y="8" width="10" height="10" rx="1" fill="#3b82f6" />
          <circle cx="27" cy="13" r="2" fill="#f59e0b" />
          <text x="27" y="25" fontSize="4.5" fill="#ffffff" fontWeight="bold" fontFamily="monospace" textAnchor="middle">TCRT5000</text>
        </svg>
      );
    case 'robot_drive':
      return (
        <svg width={width} height={height} viewBox="0 0 56 36" className="shrink-0">
          {/* Left and Right Rubber Tires with Yellow Rims */}
          <rect x="2" y="4" width="10" height="28" rx="2" fill="#18181b" stroke="#3f3f46" strokeWidth="1" />
          <rect x="4" y="8" width="6" height="20" rx="1" fill="#eab308" />
          <rect x="44" y="4" width="10" height="28" rx="2" fill="#18181b" stroke="#3f3f46" strokeWidth="1" />
          <rect x="46" y="8" width="6" height="20" rx="1" fill="#eab308" />
          {/* Yellow TT Geared Motor Chassis */}
          <rect x="14" y="10" width="28" height="16" rx="2" fill="#facc15" stroke="#ca8a04" strokeWidth="1.2" />
          <rect x="20" y="13" width="16" height="10" rx="1" fill="#334155" />
          <text x="28" y="20" fontSize="5.5" fill="#ffffff" fontWeight="bold" textAnchor="middle">2WD</text>
        </svg>
      );
    case 'battery_7v4':
      return (
        <svg width={width} height={height} viewBox="0 0 54 28" className="shrink-0">
          <rect x="4" y="5" width="42" height="18" rx="3" fill="#0284c7" stroke="#38bdf8" strokeWidth="1.2" />
          <rect x="46" y="10" width="4" height="8" rx="1" fill="#38bdf8" />
          <line x1="24" y1="5" x2="24" y2="23" stroke="#0369a1" strokeWidth="1.2" />
          <text x="23" y="17" fontSize="7" fill="#ffffff" fontWeight="bold" textAnchor="middle">7.4V</text>
        </svg>
      );
    case 'buzzer':
      return (
        <svg width={width} height={height} viewBox="0 0 50 32" className="shrink-0">
          <circle cx="25" cy="16" r="13" fill="#18181b" stroke="#3f3f46" strokeWidth="1.5" />
          <circle cx="25" cy="16" r="4.5" fill="#09090b" />
          <text x="32" y="11" fontSize="7" fill="#ef4444" fontWeight="bold">+</text>
        </svg>
      );
    case 'relay_module':
      return (
        <svg width={width} height={height} viewBox="0 0 54 34" className="shrink-0">
          <rect x="2" y="2" width="50" height="30" rx="2" fill="#0284c7" stroke="#38bdf8" strokeWidth="1.2" />
          <rect x="14" y="6" width="26" height="18" rx="2" fill="#1e40af" stroke="#60a5fa" strokeWidth="1" />
          <text x="27" y="18" fontSize="5.5" fill="#ffffff" fontWeight="bold" textAnchor="middle">RELAY</text>
          <circle cx="8" cy="16" r="2.5" fill="#10b981" />
        </svg>
      );
    case 'dht11':
      return (
        <svg width={width} height={height} viewBox="0 0 46 34" className="shrink-0">
          <rect x="4" y="3" width="38" height="28" rx="3" fill="#0284c7" stroke="#38bdf8" strokeWidth="1.2" />
          <rect x="9" y="7" width="28" height="18" rx="1.5" fill="#0369a1" />
          <line x1="14" y1="7" x2="14" y2="25" stroke="#38bdf8" strokeWidth="1" />
          <line x1="19" y1="7" x2="19" y2="25" stroke="#38bdf8" strokeWidth="1" />
          <line x1="24" y1="7" x2="24" y2="25" stroke="#38bdf8" strokeWidth="1" />
          <line x1="29" y1="7" x2="29" y2="25" stroke="#38bdf8" strokeWidth="1" />
        </svg>
      );
    case 'ldr_module':
      return (
        <svg width={width} height={height} viewBox="0 0 50 32" className="shrink-0">
          <rect x="3" y="4" width="44" height="24" rx="2" fill="#0284c7" stroke="#38bdf8" strokeWidth="1.2" />
          <circle cx="25" cy="16" r="8" fill="#ea580c" stroke="#fed7aa" strokeWidth="1" />
          <path d="M 20 13 Q 25 15 30 13 Q 25 19 20 19" fill="none" stroke="#7c2d12" strokeWidth="1.2" />
        </svg>
      );
    case 'transistor_npn':
    case 'transistor_pnp':
      return (
        <svg width={width} height={height} viewBox="0 0 48 30" className="shrink-0">
          <path d="M 12 7 C 12 7 24 2 36 7 L 36 23 C 24 28 12 23 12 23 Z" fill="#18181b" stroke="#3f3f46" strokeWidth="1.2" />
          <line x1="16" y1="24" x2="16" y2="29" stroke="#cbd5e1" strokeWidth="1.5" />
          <line x1="24" y1="25" x2="24" y2="29" stroke="#cbd5e1" strokeWidth="1.5" />
          <line x1="32" y1="24" x2="32" y2="29" stroke="#cbd5e1" strokeWidth="1.5" />
          <text x="24" y="16" fontSize="5.5" fill="#f8fafc" fontWeight="bold" textAnchor="middle">TO-92</text>
        </svg>
      );
    case 'oscilloscope':
      return (
        <svg width={width} height={height} viewBox="0 0 56 36" className="shrink-0">
          <rect x="2" y="3" width="52" height="30" rx="3" fill="#1e293b" stroke="#475569" strokeWidth="1.2" />
          <rect x="6" y="6" width="30" height="24" rx="1.5" fill="#022c22" stroke="#065f46" strokeWidth="1" />
          <path d="M 7 18 Q 14 8 21 18 T 35 18" fill="none" stroke="#22c55e" strokeWidth="1.5" />
          <circle cx="44" cy="12" r="3.5" fill="#475569" stroke="#94a3b8" strokeWidth="1" />
          <circle cx="44" cy="24" r="3.5" fill="#475569" stroke="#94a3b8" strokeWidth="1" />
        </svg>
      );
    case 'function_generator':
      return (
        <svg width={width} height={height} viewBox="0 0 58 36" className="shrink-0">
          <rect x="2" y="3" width="54" height="30" rx="3" fill="#1e293b" stroke="#38bdf8" strokeWidth="1.3" />
          {/* LCD Screen */}
          <rect x="6" y="6" width="28" height="15" rx="1.5" fill="#032535" stroke="#0284c7" strokeWidth="0.8" />
          <text x="20" y="16" fontSize="6" fill="#38bdf8" fontFamily="monospace" fontWeight="bold" textAnchor="middle">1.000 kHz</text>
          {/* Waveform Selector Icons */}
          <path d="M 7 26 Q 10 22 13 26 T 19 26" fill="none" stroke="#38bdf8" strokeWidth="1" />
          <path d="M 23 28 L 23 23 L 28 23 L 28 28" fill="none" stroke="#94a3b8" strokeWidth="0.8" />
          <path d="M 31 28 L 34 23 L 37 28" fill="none" stroke="#94a3b8" strokeWidth="0.8" />
          {/* Rotary Frequency Dial & BNC Connectors */}
          <circle cx="46" cy="12" r="5" fill="#334155" stroke="#64748b" strokeWidth="1" />
          <line x1="46" y1="12" x2="49" y2="10" stroke="#f59e0b" strokeWidth="1.2" />
          <circle cx="42" cy="26" r="2.5" fill="#0f172a" stroke="#ef4444" strokeWidth="1" />
          <circle cx="48" cy="26" r="2.5" fill="#0f172a" stroke="#64748b" strokeWidth="1" />
          <circle cx="53" cy="26" r="2.2" fill="#0f172a" stroke="#38bdf8" strokeWidth="1" />
          <text x="29" y="34" fontSize="4.5" fill="#cbd5e1" fontFamily="sans-serif" fontWeight="bold" textAnchor="middle">XFG1 DDS</text>
        </svg>
      );
    case 'cro_meter':
      return (
        <svg width={width} height={height} viewBox="0 0 56 36" className="shrink-0">
          <rect x="2" y="3" width="52" height="30" rx="3" fill="#0f172a" stroke="#22c55e" strokeWidth="1.3" />
          {/* Green CRT Screen with Reticle Grids */}
          <rect x="6" y="6" width="34" height="24" rx="2" fill="#052e16" stroke="#16a34a" strokeWidth="0.8" />
          <line x1="6" y1="18" x2="40" y2="18" stroke="#14532d" strokeWidth="0.5" strokeDasharray="1.5 1.5" />
          <line x1="23" y1="6" x2="23" y2="30" stroke="#14532d" strokeWidth="0.5" strokeDasharray="1.5 1.5" />
          {/* Glowing Output Sine Wave */}
          <path d="M 6 18 Q 12 8 18 18 T 30 18 T 40 18" fill="none" stroke="#4ade80" strokeWidth="1.6" />
          {/* BNC Probes & Channel Selector */}
          <circle cx="46" cy="12" r="3" fill="#1e293b" stroke="#eab308" strokeWidth="1" />
          <circle cx="46" cy="22" r="3" fill="#1e293b" stroke="#ef4444" strokeWidth="1" />
          <text x="46" y="31" fontSize="4" fill="#a7f3d0" fontFamily="monospace" textAnchor="middle">CRO Vo</text>
        </svg>
      );
    case 'jfet_n':
      return (
        <svg width={width} height={height} viewBox="0 0 54 36" className="shrink-0">
          <circle cx="27" cy="18" r="14" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.2" />
          {/* Gate Terminal with Inward Arrow */}
          <line x1="8" y1="18" x2="22" y2="18" stroke="#38bdf8" strokeWidth="1.5" />
          <polygon points="18,15 23,18 18,21" fill="#38bdf8" />
          {/* Channel Bar */}
          <line x1="23" y1="10" x2="23" y2="26" stroke="#ffffff" strokeWidth="2.2" />
          {/* Drain Line */}
          <path d="M 23 12 L 34 12 L 44 8" fill="none" stroke="#cbd5e1" strokeWidth="1.5" />
          {/* Source Line */}
          <path d="M 23 24 L 34 24 L 44 28" fill="none" stroke="#cbd5e1" strokeWidth="1.5" />
          <text x="27" y="34" fontSize="5" fill="#38bdf8" fontFamily="monospace" fontWeight="bold" textAnchor="middle">BFW10</text>
        </svg>
      );
    case 'transistor_bc107':
      return (
        <svg width={width} height={height} viewBox="0 0 54 36" className="shrink-0">
          {/* TO-18 Metal Can Package with Emitter Index Tab */}
          <circle cx="27" cy="18" r="12" fill="#cbd5e1" stroke="#475569" strokeWidth="1.5" />
          <circle cx="27" cy="18" r="9" fill="#94a3b8" />
          {/* Index Tab at lower left */}
          <path d="M 17 25 L 13 28 L 16 30 Z" fill="#64748b" />
          {/* Lead Pin Protrusions */}
          <circle cx="22" cy="15" r="1.5" fill="#0f172a" />
          <circle cx="32" cy="15" r="1.5" fill="#0f172a" />
          <circle cx="27" cy="23" r="1.5" fill="#0f172a" />
          <text x="27" y="19" fontSize="4.5" fill="#0f172a" fontFamily="monospace" fontWeight="bold" textAnchor="middle">BC107</text>
          <text x="27" y="34" fontSize="4.5" fill="#475569" fontFamily="sans-serif" textAnchor="middle">TO-18</text>
        </svg>
      );
    case 'mosfet_n':
      return (
        <svg width={width} height={height} viewBox="0 0 54 36" className="shrink-0">
          <circle cx="27" cy="18" r="14" fill="#0f172a" stroke="#818cf8" strokeWidth="1.2" />
          {/* Gate Terminal with Dielectric Gap */}
          <line x1="8" y1="18" x2="20" y2="18" stroke="#818cf8" strokeWidth="1.5" />
          <line x1="20" y1="10" x2="20" y2="26" stroke="#818cf8" strokeWidth="1.8" />
          {/* 3 Broken Channel Segments */}
          <line x1="24" y1="11" x2="24" y2="14" stroke="#ffffff" strokeWidth="1.8" />
          <line x1="24" y1="16.5" x2="24" y2="19.5" stroke="#ffffff" strokeWidth="1.8" />
          <line x1="24" y1="22" x2="24" y2="25" stroke="#ffffff" strokeWidth="1.8" />
          {/* Drain Line */}
          <path d="M 24 12.5 L 34 12.5 L 44 8" fill="none" stroke="#cbd5e1" strokeWidth="1.5" />
          {/* Source & Substrate Inward Arrow */}
          <path d="M 24 18 L 30 18 L 30 23.5 L 24 23.5" fill="none" stroke="#cbd5e1" strokeWidth="1.2" />
          <polygon points="26,16.5 29,18 26,19.5" fill="#818cf8" />
          <path d="M 30 23.5 L 44 28" fill="none" stroke="#cbd5e1" strokeWidth="1.5" />
          <text x="27" y="34" fontSize="5" fill="#818cf8" fontFamily="monospace" fontWeight="bold" textAnchor="middle">2N7000</text>
        </svg>
      );
    case 'ac_source':
      return (
        <svg width={width} height={height} viewBox="0 0 54 32" className="shrink-0">
          <circle cx="27" cy="16" r="12" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.5" />
          <path d="M 19 16 Q 23 9 27 16 T 35 16" fill="none" stroke="#38bdf8" strokeWidth="1.8" />
          <text x="27" y="26" fontSize="5" fill="#e2e8f0" fontFamily="sans-serif" fontWeight="bold" textAnchor="middle">Vin (AC)</text>
        </svg>
      );
    case 'vref_source':
      return (
        <svg width={width} height={height} viewBox="0 0 54 30" className="shrink-0">
          <rect x="12" y="6" width="30" height="18" rx="2" fill="#0f172a" stroke="#f59e0b" strokeWidth="1.3" />
          <line x1="2" y1="15" x2="12" y2="15" stroke="#cbd5e1" strokeWidth="1.5" />
          <line x1="42" y1="15" x2="52" y2="15" stroke="#cbd5e1" strokeWidth="1.5" />
          <text x="18" y="18" fontSize="7" fill="#ef4444" fontWeight="bold">+</text>
          <text x="34" y="18" fontSize="7" fill="#64748b" fontWeight="bold">-</text>
          <text x="26" y="21" fontSize="4.5" fill="#f59e0b" fontFamily="monospace" textAnchor="middle">Vref</text>
        </svg>
      );
    case 'vcc_rail':
      return (
        <svg width={width} height={height} viewBox="0 0 50 30" className="shrink-0">
          <line x1="25" y1="26" x2="25" y2="10" stroke="#ef4444" strokeWidth="2" />
          <polygon points="25,6 20,13 30,13" fill="#ef4444" />
          <line x1="12" y1="6" x2="38" y2="6" stroke="#ef4444" strokeWidth="2" />
          <text x="25" y="24" fontSize="6.5" fill="#ef4444" fontFamily="monospace" fontWeight="bold" textAnchor="middle">+VCC</text>
        </svg>
      );
    case 'transformer':
      return (
        <svg width={width} height={height} viewBox="0 0 60 36" className="shrink-0">
          {/* Primary 3-loop coil on left */}
          <path d="M 14 6 C 22 6 22 13 14 13 C 22 13 22 20 14 20 C 22 20 22 27 14 27" fill="none" stroke="#ef4444" strokeWidth="1.8" />
          {/* Iron core center parallel bars */}
          <line x1="28" y1="4" x2="28" y2="30" stroke="#94a3b8" strokeWidth="1.5" />
          <line x1="32" y1="4" x2="32" y2="30" stroke="#94a3b8" strokeWidth="1.5" />
          {/* Secondary 3-loop coil on right */}
          <path d="M 46 6 C 38 6 38 13 46 13 C 38 13 38 20 46 20 C 38 20 38 27 46 27" fill="none" stroke="#3b82f6" strokeWidth="1.8" />
          <text x="30" y="34" fontSize="4.5" fill="#f8fafc" fontFamily="monospace" fontWeight="bold" textAnchor="middle">10:1</text>
        </svg>
      );
    case 'bridge_rectifier':
      return (
        <svg width={width} height={height} viewBox="0 0 58 36" className="shrink-0">
          <rect x="4" y="2" width="50" height="32" rx="3" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.3" />
          {/* Diamond 4-Diode Bridge Representation */}
          <polygon points="29,6 46,18 29,30 12,18" fill="#1e293b" stroke="#64748b" strokeWidth="1" />
          {/* AC input marks ~ */}
          <text x="14" y="14" fontSize="6.5" fill="#38bdf8" fontWeight="bold">~</text>
          <text x="14" y="26" fontSize="6.5" fill="#38bdf8" fontWeight="bold">~</text>
          {/* DC output marks + and - */}
          <text x="42" y="14" fontSize="7" fill="#ef4444" fontWeight="bold">+</text>
          <text x="42" y="27" fontSize="8" fill="#3b82f6" fontWeight="bold">-</text>
          <text x="29" y="20" fontSize="5" fill="#f8fafc" fontFamily="monospace" fontWeight="bold" textAnchor="middle">1B4B42</text>
        </svg>
      );
    case 'zener_diode':
      return (
        <svg width={width} height={height} viewBox="0 0 54 28" className="shrink-0">
          <line x1="2" y1="14" x2="18" y2="14" stroke="#cbd5e1" strokeWidth="2" />
          {/* Diode Triangle */}
          <polygon points="18,6 34,14 18,22" fill="#0284c7" stroke="#38bdf8" strokeWidth="1" />
          {/* Zener Bent Wing Cathode Bar */}
          <path d="M 31 7 L 34 7 L 34 21 L 37 21" fill="none" stroke="#f8fafc" strokeWidth="1.8" />
          <line x1="34" y1="14" x2="52" y2="14" stroke="#cbd5e1" strokeWidth="2" />
          <text x="26" y="26" fontSize="4.5" fill="#38bdf8" fontFamily="monospace" fontWeight="bold" textAnchor="middle">1N4737A</text>
        </svg>
      );
    case 'ammeter':
      return (
        <svg width={width} height={height} viewBox="0 0 52 34" className="shrink-0">
          <circle cx="26" cy="17" r="14" fill="#0f172a" stroke="#22c55e" strokeWidth="1.5" />
          <text x="26" y="20" fontSize="11" fill="#4ade80" fontFamily="sans-serif" fontWeight="bold" textAnchor="middle">A</text>
          <path d="M 26 21 L 32 10" stroke="#f59e0b" strokeWidth="1.5" />
          <text x="26" y="28" fontSize="4" fill="#94a3b8" fontFamily="monospace" textAnchor="middle">µA / mA</text>
        </svg>
      );
    case 'ac_mains':
      return (
        <svg width={width} height={height} viewBox="0 0 54 32" className="shrink-0">
          <circle cx="27" cy="16" r="12" fill="#0f172a" stroke="#ef4444" strokeWidth="1.5" />
          <path d="M 19 16 Q 23 8 27 16 T 35 16" fill="none" stroke="#ef4444" strokeWidth="2" />
          <text x="27" y="26" fontSize="5" fill="#fca5a5" fontFamily="monospace" fontWeight="bold" textAnchor="middle">120Vrms</text>
        </svg>
      );
    case 'keypad_4x4':
      return (
        <svg width={width} height={height} viewBox="0 0 56 38" className="shrink-0">
          <rect x="6" y="2" width="44" height="32" rx="2" fill="#0f172a" stroke="#475569" strokeWidth="1.2" />
          {[0, 1, 2, 3].map((r) =>
            [0, 1, 2, 3].map((c) => (
              <rect
                key={`${r}-${c}`}
                x={10 + c * 9.5}
                y={5 + r * 6.8}
                width="7.5"
                height="5"
                rx="1"
                fill={c === 3 ? '#dc2626' : '#0284c7'}
              />
            ))
          )}
          <rect x="20" y="34" width="16" height="3" fill="#e2e8f0" />
        </svg>
      );
    case 'lcd_16x2_i2c':
      return (
        <svg width={width} height={height} viewBox="0 0 64 36" className="shrink-0">
          <rect x="2" y="3" width="60" height="30" rx="2.5" fill="#15803d" stroke="#166534" strokeWidth="1.2" />
          <rect x="7" y="7" width="50" height="22" rx="1.5" fill="#84cc16" stroke="#365314" strokeWidth="1" />
          <text x="32" y="16" fontSize="5.5" fill="#14532d" fontFamily="monospace" fontWeight="bold" textAnchor="middle">PIVOT 16x2</text>
          <text x="32" y="24" fontSize="5" fill="#14532d" fontFamily="monospace" textAnchor="middle">I2C 0x27 OK</text>
        </svg>
      );
    case 'rfid_rc522':
      return (
        <svg width={width} height={height} viewBox="0 0 60 38" className="shrink-0">
          <rect x="3" y="3" width="36" height="32" rx="2.5" fill="#0284c7" stroke="#38bdf8" strokeWidth="1.2" />
          <rect x="7" y="7" width="22" height="18" rx="2" fill="none" stroke="#bae6fd" strokeWidth="1.4" />
          <rect x="11" y="11" width="14" height="10" rx="1" fill="#0f172a" />
          <text x="21" y="31" fontSize="4.5" fill="#ffffff" fontFamily="monospace" fontWeight="bold" textAnchor="middle">RC522</text>
          <rect x="42" y="6" width="15" height="24" rx="2" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1" />
          <circle cx="49.5" cy="15" r="3" fill="none" stroke="#0284c7" strokeWidth="1" />
        </svg>
      );
    case 'vl53l0x_tof':
      return (
        <svg width={width} height={height} viewBox="0 0 54 32" className="shrink-0">
          <rect x="4" y="4" width="46" height="24" rx="3" fill="#7e22ce" stroke="#c084fc" strokeWidth="1.2" />
          <rect x="20" y="9" width="14" height="12" rx="1.5" fill="#0f172a" stroke="#cbd5e1" strokeWidth="0.8" />
          <circle cx="24" cy="15" r="2.2" fill="#ef4444" />
          <circle cx="30" cy="15" r="2.2" fill="#38bdf8" />
          <text x="27" y="26" fontSize="4.5" fill="#f3e8ff" fontFamily="monospace" fontWeight="bold" textAnchor="middle">VL53L0X</text>
        </svg>
      );
    case 'mpu6050_imu':
      return (
        <svg width={width} height={height} viewBox="0 0 54 32" className="shrink-0">
          <rect x="4" y="4" width="46" height="24" rx="2.5" fill="#0369a1" stroke="#38bdf8" strokeWidth="1.2" />
          <rect x="20" y="9" width="12" height="12" rx="1" fill="#0f172a" />
          <path d="M 10 22 L 10 10 M 10 22 L 18 22" stroke="#4ade80" strokeWidth="1.3" />
          <text x="38" y="18" fontSize="5" fill="#e0f2fe" fontFamily="monospace" fontWeight="bold" textAnchor="middle">MPU</text>
          <text x="38" y="24" fontSize="4.5" fill="#bae6fd" fontFamily="monospace" textAnchor="middle">6050</text>
        </svg>
      );
    case 'coin_vibration_motor':
      return (
        <svg width={width} height={height} viewBox="0 0 54 32" className="shrink-0">
          <circle cx="24" cy="16" r="11" fill="#cbd5e1" stroke="#64748b" strokeWidth="1.5" />
          <circle cx="24" cy="16" r="6" fill="#94a3b8" />
          <path d="M 34 13 L 48 11" stroke="#ef4444" strokeWidth="1.8" />
          <path d="M 34 19 L 48 21" stroke="#2563eb" strokeWidth="1.8" />
        </svg>
      );
    case 'liion_18650':
      return (
        <svg width={width} height={height} viewBox="0 0 58 32" className="shrink-0">
          <rect x="3" y="4" width="52" height="24" rx="3" fill="#0f172a" stroke="#334155" strokeWidth="1.2" />
          <rect x="8" y="7" width="40" height="18" rx="3" fill="#16a34a" stroke="#4ade80" strokeWidth="1" />
          <rect x="48" y="11" width="4" height="10" fill="#cbd5e1" />
          <text x="28" y="18" fontSize="6" fill="#ffffff" fontFamily="monospace" fontWeight="bold" textAnchor="middle">18650 3.7V</text>
        </svg>
      );
    case 'tp4056_charger':
      return (
        <svg width={width} height={height} viewBox="0 0 56 32" className="shrink-0">
          <rect x="5" y="4" width="46" height="24" rx="2" fill="#0369a1" stroke="#38bdf8" strokeWidth="1.2" />
          <rect x="2" y="10" width="7" height="12" rx="1" fill="#cbd5e1" />
          <rect x="22" y="10" width="11" height="12" rx="1" fill="#0f172a" />
          <circle cx="42" cy="11" r="2.2" fill="#ef4444" />
          <circle cx="42" cy="21" r="2.2" fill="#3b82f6" />
          <text x="28" y="27" fontSize="4.5" fill="#e0f2fe" fontFamily="monospace" fontWeight="bold" textAnchor="middle">TP4056</text>
        </svg>
      );
    case 'mt3608_boost':
      return (
        <svg width={width} height={height} viewBox="0 0 56 32" className="shrink-0">
          <rect x="4" y="4" width="48" height="24" rx="2" fill="#1d4ed8" stroke="#60a5fa" strokeWidth="1.2" />
          <rect x="10" y="9" width="12" height="12" rx="2" fill="#334155" stroke="#94a3b8" strokeWidth="1" />
          <rect x="28" y="9" width="10" height="10" rx="1" fill="#0284c7" />
          <circle cx="33" cy="14" r="2.5" fill="#eab308" />
          <text x="28" y="26" fontSize="4.5" fill="#dbeafe" fontFamily="monospace" fontWeight="bold" textAnchor="middle">MT3608</text>
        </svg>
      );
    case 'perfboard':
      return (
        <svg width={width} height={height} viewBox="0 0 58 34" className="shrink-0">
          <rect x="3" y="3" width="52" height="28" rx="2" fill="#15803d" stroke="#22c55e" strokeWidth="1.2" />
          {[0, 1, 2, 3].map((r) =>
            [0, 1, 2, 3, 4, 5].map((c) => (
              <circle key={`${r}-${c}`} cx={10 + c * 7.5} cy={8 + r * 6} r="1.4" fill="#fbbf24" />
            ))
          )}
        </svg>
      );
    case 'slide_switch':
      return (
        <svg width={width} height={height} viewBox="0 0 52 30" className="shrink-0">
          <rect x="8" y="7" width="36" height="14" rx="2" fill="#cbd5e1" stroke="#64748b" strokeWidth="1.2" />
          <rect x="14" y="9" width="12" height="10" rx="1" fill="#0f172a" />
          <line x1="16" y1="21" x2="16" y2="27" stroke="#94a3b8" strokeWidth="2" />
          <line x1="26" y1="21" x2="26" y2="27" stroke="#94a3b8" strokeWidth="2" />
          <line x1="36" y1="21" x2="36" y2="27" stroke="#94a3b8" strokeWidth="2" />
        </svg>
      );
    case 'jst_connector':
      return (
        <svg width={width} height={height} viewBox="0 0 54 30" className="shrink-0">
          <rect x="8" y="6" width="38" height="18" rx="2" fill="#f8fafc" stroke="#64748b" strokeWidth="1.3" />
          {[14, 22, 30, 38].map((px) => (
            <rect key={px} x={px} y="11" width="3" height="8" fill="#eab308" />
          ))}
        </svg>
      );
    case 'jumper_wire_pack':
      return (
        <svg width={width} height={height} viewBox="0 0 56 30" className="shrink-0">
          <line x1="6" y1="7" x2="50" y2="7" stroke="#ef4444" strokeWidth="2.5" />
          <line x1="6" y1="13" x2="50" y2="13" stroke="#0f172a" strokeWidth="2.5" />
          <line x1="6" y1="19" x2="50" y2="19" stroke="#22c55e" strokeWidth="2.5" />
          <line x1="6" y1="25" x2="50" y2="25" stroke="#eab308" strokeWidth="2.5" />
          <rect x="4" y="4" width="6" height="24" fill="#334155" />
          <rect x="46" y="4" width="6" height="24" fill="#334155" />
        </svg>
      );
    case 'smart_cane_housing':
      return (
        <svg width={width} height={height} viewBox="0 0 60 36" className="shrink-0">
          <rect x="4" y="10" width="16" height="16" rx="4" fill="#1e293b" stroke="#475569" strokeWidth="1.2" />
          <rect x="20" y="14" width="34" height="8" rx="2" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1.2" />
          <rect x="38" y="14" width="8" height="8" fill="#ef4444" />
          <circle cx="12" cy="18" r="3" fill="#22c55e" />
        </svg>
      );
    case 'ky038_sound':
      return (
        <svg width={width} height={height} viewBox="0 0 56 36" className="shrink-0">
          <rect x="8" y="6" width="42" height="24" rx="2" fill="#dc2626" stroke="#991b1b" strokeWidth="1.2" />
          <circle cx="15" cy="18" r="7" fill="#cbd5e1" stroke="#64748b" strokeWidth="1.2" />
          <circle cx="15" cy="18" r="4.5" fill="#1e293b" />
          <rect x="27" y="11" width="11" height="10" rx="1" fill="#2563eb" stroke="#1e40af" strokeWidth="0.8" />
          <circle cx="32.5" cy="16" r="2.2" fill="#eab308" />
          <rect x="42" y="13" width="5" height="9" fill="#0f172a" />
        </svg>
      );
    case 'dht22':
      return (
        <svg width={width} height={height} viewBox="0 0 54 36" className="shrink-0">
          <rect x="11" y="4" width="32" height="24" rx="2.5" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1.4" />
          <line x1="15" y1="10" x2="39" y2="10" stroke="#cbd5e1" strokeWidth="1.6" />
          <line x1="15" y1="15" x2="39" y2="15" stroke="#cbd5e1" strokeWidth="1.6" />
          <line x1="15" y1="20" x2="39" y2="20" stroke="#cbd5e1" strokeWidth="1.6" />
          <line x1="16" y1="28" x2="16" y2="34" stroke="#64748b" strokeWidth="1.8" />
          <line x1="23" y1="28" x2="23" y2="34" stroke="#64748b" strokeWidth="1.8" />
          <line x1="31" y1="28" x2="31" y2="34" stroke="#64748b" strokeWidth="1.8" />
          <line x1="38" y1="28" x2="38" y2="34" stroke="#64748b" strokeWidth="1.8" />
        </svg>
      );
    case 'adxl345_accel':
      return (
        <svg width={width} height={height} viewBox="0 0 56 36" className="shrink-0">
          <rect x="6" y="6" width="44" height="24" rx="2.5" fill="#1d4ed8" stroke="#60a5fa" strokeWidth="1.2" />
          <rect x="22" y="12" width="12" height="12" rx="1" fill="#0f172a" stroke="#475569" strokeWidth="1" />
          <circle cx="12" cy="11" r="2" fill="#eab308" />
          <circle cx="44" cy="25" r="2" fill="#eab308" />
          <text x="28" y="29" fontSize="5" fill="#e2e8f0" fontFamily="monospace" textAnchor="middle">ADXL345</text>
        </svg>
      );
    case 'sw420_vibration':
      return (
        <svg width={width} height={height} viewBox="0 0 56 36" className="shrink-0">
          <rect x="5" y="7" width="46" height="22" rx="2" fill="#15803d" stroke="#4ade80" strokeWidth="1.2" />
          <rect x="9" y="12" width="14" height="12" rx="3" fill="#0284c7" stroke="#bae6fd" strokeWidth="1" />
          <rect x="26" y="11" width="9" height="9" rx="1" fill="#2563eb" />
          <circle cx="30.5" cy="15.5" r="2" fill="#eab308" />
          <rect x="38" y="13" width="8" height="10" fill="#0f172a" />
        </svg>
      );
    case 'gsm_sim800l':
      return (
        <svg width={width} height={height} viewBox="0 0 56 36" className="shrink-0">
          <rect x="5" y="6" width="38" height="24" rx="2.5" fill="#b91c1c" stroke="#f87171" strokeWidth="1.2" />
          <rect x="12" y="10" width="22" height="16" rx="1.5" fill="#cbd5e1" stroke="#64748b" strokeWidth="1" />
          <text x="23" y="20" fontSize="5" fill="#0f172a" fontWeight="bold" fontFamily="monospace" textAnchor="middle">SIM800L</text>
          <path d="M43 12 Q47 8 50 12 Q53 16 49 20 Q46 23 51 26" fill="none" stroke="#eab308" strokeWidth="2" />
        </svg>
      );
    case 'logic_level_converter':
      return (
        <svg width={width} height={height} viewBox="0 0 56 36" className="shrink-0">
          <rect x="6" y="6" width="44" height="24" rx="2" fill="#0284c7" stroke="#38bdf8" strokeWidth="1.2" />
          {[14, 22, 30, 38].map((fx) => (
            <rect key={fx} x={fx} y="14" width="5" height="8" rx="0.8" fill="#0f172a" />
          ))}
          <text x="28" y="12" fontSize="4.5" fill="#f8fafc" fontFamily="monospace" textAnchor="middle">HV 5V &lt;-&gt; LV 3.3V</text>
        </svg>
      );
    default:
      return (
        <div className="w-8 h-6 rounded bg-[#1e293b] border border-cyan-500/30 flex items-center justify-center text-[10px] text-cyan-300 font-bold shrink-0">
          ⚡
        </div>
      );
  }
}

// Helper to convert any series of points into strictly 90-degree orthogonal horizontal/vertical segments
export function normalizeToOrthogonalPoints(pts, defaultCornerStyle = 'HV') {
  if (!pts || pts.length === 0) return [];
  if (pts.length === 1) return [{ x: Math.round(pts[0].x / 10) * 10, y: Math.round(pts[0].y / 10) * 10 }];

  const orthoPts = [{ x: Math.round(pts[0].x / 10) * 10, y: Math.round(pts[0].y / 10) * 10 }];

  for (let i = 1; i < pts.length; i++) {
    const prev = orthoPts[orthoPts.length - 1];
    const curr = { x: Math.round(pts[i].x / 10) * 10, y: Math.round(pts[i].y / 10) * 10 };

    if (prev.x === curr.x || prev.y === curr.y) {
      if (prev.x !== curr.x || prev.y !== curr.y) {
        orthoPts.push(curr);
      }
    } else {
      // Orthogonal corner required
      if (pts.length === 2 && i === 1) {
        // Default direct wire without waypoints: 3-segment Z-step
        const midX = Math.round((prev.x + curr.x) / 20) * 10;
        orthoPts.push({ x: midX, y: prev.y });
        orthoPts.push({ x: midX, y: curr.y });
        orthoPts.push(curr);
      } else {
        if (defaultCornerStyle === 'HV') {
          orthoPts.push({ x: curr.x, y: prev.y });
        } else {
          orthoPts.push({ x: prev.x, y: curr.y });
        }
        orthoPts.push(curr);
      }
    }
  }

  return orthoPts;
}

// Extract all vertical segments from placed wires to compute jumper bridge hops
export function getVerticalSegmentsFromWires(wires, placedComponents) {
  const vSegments = [];
  if (!wires || !placedComponents) return vSegments;

  for (const wire of wires) {
    const fromComp = placedComponents.find((c) => c.id === wire.fromComp);
    const toComp = placedComponents.find((c) => c.id === wire.toComp);
    if (!fromComp || !toComp) continue;

    const fromPin = fromComp.pins?.find((p) => p.id === wire.fromPin);
    const toPin = toComp.pins?.find((p) => p.id === wire.toPin);
    if (!fromPin || !toPin) continue;

    const p1 = getAbsolutePinCoords(fromComp, fromPin);
    const p2 = getAbsolutePinCoords(toComp, toPin);

    const x1 = p1.x;
    const y1 = p1.y;
    const x2 = p2.x;
    const y2 = p2.y;

    const rawPts = [{ x: x1, y: y1 }, ...(wire.waypoints || []), { x: x2, y: y2 }];
    const orthoPts = normalizeToOrthogonalPoints(rawPts);

    for (let i = 0; i < orthoPts.length - 1; i++) {
      const pA = orthoPts[i];
      const pB = orthoPts[i + 1];
      if (pA.x === pB.x && pA.y !== pB.y) {
        vSegments.push({
          x: pA.x,
          yMin: Math.min(pA.y, pB.y),
          yMax: Math.max(pA.y, pB.y),
          wireId: wire.id
        });
      }
    }
  }
  return vSegments;
}

// Extract all line segments of a placed wire for snapping and intersection detection
export function getWireSegments(wire, placedComponents) {
  const fromComp = placedComponents.find((c) => c.id === wire.fromComp);
  const toComp = placedComponents.find((c) => c.id === wire.toComp);
  if (!fromComp || !toComp) return [];

  const fromPin = fromComp.pins?.find((p) => p.id === wire.fromPin);
  const toPin = toComp.pins?.find((p) => p.id === wire.toPin);
  if (!fromPin || !toPin) return [];

  const p1 = wire.startPoint || getAbsolutePinCoords(fromComp, fromPin);
  const p2 = wire.junction || getAbsolutePinCoords(toComp, toPin);

  const rawPts = [{ x: p1.x, y: p1.y }, ...(wire.waypoints || []), { x: p2.x, y: p2.y }];
  const orthoPts = normalizeToOrthogonalPoints(rawPts);

  const segments = [];
  for (let i = 0; i < orthoPts.length - 1; i++) {
    segments.push({
      p1: orthoPts[i],
      p2: orthoPts[i + 1],
      wireId: wire.id,
      wire
    });
  }
  return segments;
}

// Find closest point on any wire segment to (x, y) with snap threshold
export function findWireSnapPoint(x, y, wires, placedComponents, excludeCompId = null, excludePinId = null, threshold = 16) {
  if (!wires || wires.length === 0 || !placedComponents) return null;

  let closest = null;
  let minDistance = threshold;

  for (const wire of wires) {
    const segments = getWireSegments(wire, placedComponents);
    for (const seg of segments) {
      const { p1, p2 } = seg;
      const isHorizontal = p1.y === p2.y;

      let projX = x;
      let projY = y;

      if (isHorizontal) {
        const minX = Math.min(p1.x, p2.x);
        const maxX = Math.max(p1.x, p2.x);
        projY = p1.y;
        projX = Math.max(minX, Math.min(maxX, x));
      } else {
        const minY = Math.min(p1.y, p2.y);
        const maxY = Math.max(p1.y, p2.y);
        projX = p1.x;
        projY = Math.max(minY, Math.min(maxY, y));
      }

      const dist = Math.hypot(x - projX, y - projY);

      if (dist < minDistance) {
        // Prevent snapping to the exact pin we just started wiring from
        if (excludeCompId && excludePinId) {
          const fromComp = placedComponents.find((c) => c.id === wire.fromComp);
          const fromPin = fromComp?.pins?.find((p) => p.id === wire.fromPin);
          if (fromComp && fromPin) {
            const pinPos = getAbsolutePinCoords(fromComp, fromPin);
            if (wire.fromComp === excludeCompId && wire.fromPin === excludePinId && Math.hypot(projX - pinPos.x, projY - pinPos.y) < 12) {
              continue;
            }
          }
        }

        minDistance = dist;
        const snappedX = Math.round(projX / 10) * 10;
        const snappedY = Math.round(projY / 10) * 10;

        closest = {
          x: isHorizontal ? snappedX : p1.x,
          y: isHorizontal ? p1.y : snappedY,
          distance: dist,
          wire: wire,
          targetCompId: wire.fromComp,
          targetPinId: wire.fromPin
        };
      }
    }
  }

  return closest;
}

// Helper to compute SVG path string with 90° orthogonal pathing and jumper bridge arcs for crossing wires
export function getWirePathSvg(x1, y1, x2, y2, waypoints = [], vSegments = [], currentWireId = null) {
  const rawPts = [{ x: x1, y: y1 }, ...(waypoints || []), { x: x2, y: y2 }];
  const orthoPts = normalizeToOrthogonalPoints(rawPts);

  if (orthoPts.length < 2) return `M ${x1} ${y1}`;

  let d = `M ${orthoPts[0].x} ${orthoPts[0].y}`;

  for (let i = 0; i < orthoPts.length - 1; i++) {
    const p1 = orthoPts[i];
    const p2 = orthoPts[i + 1];

    if (p1.y === p2.y) {
      // Horizontal segment
      const hy = p1.y;
      const hxMin = Math.min(p1.x, p2.x);
      const hxMax = Math.max(p1.x, p2.x);

      // Find any vertical segments that cross this horizontal line
      const crossings = [];
      if (vSegments && vSegments.length > 0) {
        for (const vs of vSegments) {
          if (vs.wireId && currentWireId && vs.wireId === currentWireId) continue;
          // Must cross strictly in interior (8px margin from ends to avoid jumping at corners)
          if (vs.x > hxMin + 8 && vs.x < hxMax - 8 && hy > vs.yMin + 4 && hy < vs.yMax - 4) {
            crossings.push(vs.x);
          }
        }
      }

      if (crossings.length === 0) {
        d += ` L ${p2.x} ${hy}`;
      } else {
        if (p1.x < p2.x) {
          // Left to right traversal
          crossings.sort((a, b) => a - b);
          const uniqueCrossings = [];
          for (const cx of crossings) {
            if (uniqueCrossings.length === 0 || cx - uniqueCrossings[uniqueCrossings.length - 1] >= 14) {
              uniqueCrossings.push(cx);
            }
          }
          for (const cx of uniqueCrossings) {
            d += ` L ${cx - 6} ${hy}`;
            d += ` A 6 6 0 0 1 ${cx + 6} ${hy}`;
          }
          d += ` L ${p2.x} ${hy}`;
        } else {
          // Right to left traversal
          crossings.sort((a, b) => b - a);
          const uniqueCrossings = [];
          for (const cx of crossings) {
            if (uniqueCrossings.length === 0 || uniqueCrossings[uniqueCrossings.length - 1] - cx >= 14) {
              uniqueCrossings.push(cx);
            }
          }
          for (const cx of uniqueCrossings) {
            d += ` L ${cx + 6} ${hy}`;
            d += ` A 6 6 0 0 1 ${cx - 6} ${hy}`;
          }
          d += ` L ${p2.x} ${hy}`;
        }
      }
    } else {
      // Vertical segment (runs straight)
      d += ` L ${p2.x} ${p2.y}`;
    }
  }

  return d;
}

export default function CircuitBuilderProteus({
  placedComponents,
  setPlacedComponents,
  wires,
  setWires,
  onExecuteIn3D,
  onToggleExecute2D = null,
  canUndo = false,
  onUndo = null,
  onPushUndo = null,
  requestConfirm = null,
  activeCategory,
  setActiveCategory,
  onOpenPrintModal,
  voltage = 0.0,
  current = 0.0,
  isRunning = false,
  temperature = 32,
  sunlight = 800,
  activeWeather = 'Sunny',
  failureReport = null,
  onRepairComponents = null,
  virtualFirmware = null
}) {
  const [selectedCompId, setSelectedCompId] = useState(null);
  const [wiringStart, setWiringStart] = useState(null);
  const [wiringWaypoints, setWiringWaypoints] = useState([]);
  const [wiringCornerStyle, setWiringCornerStyle] = useState('HV'); // 'HV' (horizontal then vertical) or 'VH' (vertical then horizontal)
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [draggedComp, setDraggedComp] = useState(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [isPrintMenuOpen, setIsPrintMenuOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [isCircuitoModalOpen, setIsCircuitoModalOpen] = useState(false);

  // Context Menu State for Editing Variable Values (Right Click)
  const [contextMenu, setContextMenu] = useState(null);
  const [editValueText, setEditValueText] = useState('');

  // Context Menu State for Deleting Wire (Right Click on Wire)
  const [wireContextMenu, setWireContextMenu] = useState(null);

  // Wire Hover/Snap Target for wire-to-wire T-junction connections
  const [wireSnapTarget, setWireSnapTarget] = useState(null);

  const canvasRef = useRef(null);

  // Global mouseup listener so dragged components NEVER get stuck to the cursor
  useEffect(() => {
    const handleGlobalMouseUp = () => {
      setDraggedComp(null);
    };
    window.addEventListener('mouseup', handleGlobalMouseUp);
    return () => window.removeEventListener('mouseup', handleGlobalMouseUp);
  }, []);

  // Compute all vertical wire segments across the circuit to detect crossings and draw bridge hops
  const allVerticalSegments = useMemo(() => {
    return getVerticalSegmentsFromWires(wires, placedComponents);
  }, [wires, placedComponents]);

  // Keyboard shortcut listener for Rotate (R), Delete, Space (Flip Corner), Backspace (Undo Waypoint)
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Don't trigger shortcuts if user is typing in an input
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedCompId && !wiringStart) {
        handleDelete();
      } else if ((e.key === 'r' || e.key === 'R') && selectedCompId && !wiringStart) {
        handleRotate();
      } else if (e.code === 'Space' && wiringStart) {
        e.preventDefault();
        setWiringCornerStyle((prev) => (prev === 'HV' ? 'VH' : 'HV'));
      } else if (e.key === 'Backspace' && wiringStart && wiringWaypoints.length > 0) {
        e.preventDefault();
        setWiringWaypoints((prev) => prev.slice(0, -1));
      } else if (e.key === 'Escape') {
        setSelectedCompId(null);
        setWiringStart(null);
        setWiringWaypoints([]);
        setContextMenu(null);
        setWireContextMenu(null);
        setIsPrintMenuOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedCompId, wiringStart, wiringWaypoints]);

  const handleClear = () => {
    if (placedComponents.length === 0 && wires.length === 0) return;
    const doClear = () => {
      onPushUndo?.('Clear workbench');
      setPlacedComponents([]);
      setWires([]);
      setSelectedCompId(null);
      setWiringStart(null);
      setWiringWaypoints([]);
      setContextMenu(null);
      setWireContextMenu(null);
    };
    if (requestConfirm) {
      requestConfirm({
        title: 'Clear Entire Workbench?',
        message: `Are you sure you want to delete all ${placedComponents.length} component(s) and ${wires.length} wire(s)? You can restore them anytime with Undo.`,
        confirmLabel: 'Clear All',
        variant: 'danger',
        onConfirm: doClear
      });
    } else if (window.confirm('Clear all placed components?')) {
      doClear();
    }
  };

  const handleAddComponent = (catalogItem) => {
    const id = `${catalogItem.type}_${Date.now()}`;
    const newComponent = {
      id,
      type: catalogItem.type,
      label: catalogItem.label,
      category: catalogItem.category,
      pins: catalogItem.pins,
      x: 70 + (placedComponents.length % 5) * 60,
      y: 70 + (placedComponents.length % 5) * 45,
      rotation: 0,
      val: catalogItem.val || ''
    };
    setPlacedComponents((prev) => [...prev, newComponent]);
    setSelectedCompId(id);
  };

  const handlePinClick = (compId, pinId, pinRawX, pinRawY, e) => {
    e.stopPropagation();
    const comp = placedComponents.find((c) => c.id === compId);
    if (!comp) return;

    const pinObj = comp.pins.find((p) => p.id === pinId);
    const absPos = pinObj ? getAbsolutePinCoords(comp, pinObj) : { x: comp.x + pinRawX, y: comp.y + pinRawY };

    const absX = absPos.x;
    const absY = absPos.y;

    if (!wiringStart) {
      setWiringStart({ compId, pinId, x: absX, y: absY });
      setWiringWaypoints([]);
      setWireSnapTarget(null);
    } else {
      if (wiringStart.compId !== compId || wiringStart.pinId !== pinId) {
        const startCompObj = placedComponents.find((c) => c.id === wiringStart.compId);
        const startPinObj = startCompObj?.pins?.find((p) => p.id === wiringStart.pinId);
        const color = getDistinctWireColor(
          startPinObj?.name || wiringStart.pinId,
          pinObj?.name || pinId,
          wires.length
        );

        const lastPt = wiringWaypoints.length > 0 
          ? wiringWaypoints[wiringWaypoints.length - 1] 
          : { x: wiringStart.x, y: wiringStart.y };

        const corner = wiringCornerStyle === 'HV'
          ? { x: absX, y: lastPt.y }
          : { x: lastPt.x, y: absY };

        const finalWaypoints = [...wiringWaypoints];
        if (corner.x !== lastPt.x || corner.y !== lastPt.y) {
          if (corner.x !== absX || corner.y !== absY) {
            finalWaypoints.push(corner);
          }
        }

        const newWire = {
          id: `wire_${Date.now()}`,
          fromComp: wiringStart.compId,
          fromPin: wiringStart.pinId,
          toComp: compId,
          toPin: pinId,
          color,
          waypoints: finalWaypoints,
          ...(wiringStart.startPoint ? { startPoint: wiringStart.startPoint } : {})
        };
        setWires((prev) => [...prev, newWire]);
      }
      setWiringStart(null);
      setWiringWaypoints([]);
      setWireSnapTarget(null);
    }
  };

  // Wire Click Handler: Connects to existing wire (T-junction) if wiring, or starts branch if not wiring
  const handleWireClick = (wire, e) => {
    e.stopPropagation();
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const rawX = e.clientX - rect.left;
    const rawY = e.clientY - rect.top;

    const snap = findWireSnapPoint(rawX, rawY, [wire], placedComponents, null, null, 30);
    const snapX = snap ? snap.x : Math.round(rawX / 10) * 10;
    const snapY = snap ? snap.y : Math.round(rawY / 10) * 10;

    if (wiringStart) {
      // Connect to this wire's net!
      const lastPt = wiringWaypoints.length > 0 
        ? wiringWaypoints[wiringWaypoints.length - 1] 
        : { x: wiringStart.x, y: wiringStart.y };

      const corner = wiringCornerStyle === 'HV'
        ? { x: snapX, y: lastPt.y }
        : { x: lastPt.x, y: snapY };

      const finalWaypoints = [...wiringWaypoints];
      if (corner.x !== lastPt.x || corner.y !== lastPt.y) {
        if (corner.x !== snapX || corner.y !== snapY) {
          finalWaypoints.push(corner);
        }
      }

      const startCompObj = placedComponents.find((c) => c.id === wiringStart.compId);
      const startPinObj = startCompObj?.pins?.find((p) => p.id === wiringStart.pinId);
      const branchColor = getDistinctWireColor(
        startPinObj?.name || wiringStart.pinId,
        wire.fromPin,
        wires.length
      );
      const newWire = {
        id: `wire_${Date.now()}`,
        fromComp: wiringStart.compId,
        fromPin: wiringStart.pinId,
        toComp: wire.fromComp,
        toPin: wire.fromPin,
        color: branchColor,
        waypoints: finalWaypoints,
        junction: { x: snapX, y: snapY, wireId: wire.id },
        ...(wiringStart.startPoint ? { startPoint: wiringStart.startPoint } : {})
      };

      setWires((prev) => [...prev, newWire]);
      setWiringStart(null);
      setWiringWaypoints([]);
      setWireSnapTarget(null);
      return;
    }

    // Start branch wire from this wire junction
    setWiringStart({
      compId: wire.fromComp,
      pinId: wire.fromPin,
      x: snapX,
      y: snapY,
      startPoint: { x: snapX, y: snapY },
      fromWireId: wire.id
    });
    setWiringWaypoints([]);
    setWireSnapTarget(null);
  };

  const handleCanvasMouseMove = (e) => {
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setMousePos({ x, y });

    if (wiringStart) {
      const snap = findWireSnapPoint(x, y, wires, placedComponents, wiringStart.compId, wiringStart.pinId, 16);
      setWireSnapTarget(snap);
    } else {
      if (wireSnapTarget) setWireSnapTarget(null);
    }

    if (draggedComp && !wiringStart) {
      setPlacedComponents((prev) =>
        prev.map((c) => {
          if (c.id === draggedComp) {
            const snappedX = Math.round((x - dragOffset.x) / 10) * 10;
            const snappedY = Math.round((y - dragOffset.y) / 10) * 10;
            return { ...c, x: Math.max(10, snappedX), y: Math.max(10, snappedY) };
          }
          return c;
        })
      );
    }
  };

  const handleCanvasMouseUp = () => {
    setDraggedComp(null);
  };

  const handleRotate = () => {
    if (!selectedCompId) return;
    setPlacedComponents((prev) =>
      prev.map((c) => (c.id === selectedCompId ? { ...c, rotation: (c.rotation + 90) % 360 } : c))
    );
  };

  const handleDelete = () => {
    if (!selectedCompId) return;
    const comp = placedComponents.find((c) => c.id === selectedCompId);
    const attachedCount = wires.filter((w) => w.fromComp === selectedCompId || w.toComp === selectedCompId).length;
    const doDelete = () => {
      onPushUndo?.(`Delete ${comp?.label || 'component'}`);
      setPlacedComponents((prev) => prev.filter((c) => c.id !== selectedCompId));
      setWires((prev) => prev.filter((w) => w.fromComp !== selectedCompId && w.toComp !== selectedCompId));
      setSelectedCompId(null);
      setContextMenu(null);
    };

    if (requestConfirm) {
      requestConfirm({
        title: `Delete "${comp?.label || selectedCompId}"?`,
        message: attachedCount > 0
          ? `This will remove the component and ${attachedCount} connected wire(s). You can restore it via Undo.`
          : 'This will remove the selected component from the workbench. You can restore it via Undo.',
        confirmLabel: 'Delete Component',
        variant: 'danger',
        onConfirm: doDelete
      });
    } else if (window.confirm(`Delete "${comp?.label || selectedCompId}"?`)) {
      doDelete();
    }
  };

  const handleDeleteWire = (wireId, e) => {
    if (e && e.stopPropagation) e.stopPropagation();
    const doDeleteWire = () => {
      onPushUndo?.('Delete wire');
      setWires((prev) => prev.filter((w) => w.id !== wireId));
      setWireContextMenu(null);
    };
    if (requestConfirm) {
      requestConfirm({
        title: 'Delete Wire Connection?',
        message: 'Are you sure you want to remove this jumper wire? You can restore it via Undo.',
        confirmLabel: 'Delete Wire',
        variant: 'danger',
        onConfirm: doDeleteWire
      });
    } else if (window.confirm('Delete this wire connection?')) {
      doDeleteWire();
    }
  };

  const handleOpenContextMenu = (comp, e) => {
    e.preventDefault();
    e.stopPropagation();
    setSelectedCompId(comp.id);
    setEditValueText(comp.val || '');
    setContextMenu({
      compId: comp.id,
      type: comp.type,
      label: comp.label,
      x: e.clientX,
      y: e.clientY,
      val: comp.val || ''
    });
  };

  const handleSaveValue = (newVal) => {
    if (!contextMenu) return;
    const valToSave = newVal !== undefined ? newVal : editValueText;
    setPlacedComponents((prev) =>
      prev.map((c) => (c.id === contextMenu.compId ? { ...c, val: valToSave } : c))
    );
    setContextMenu(null);
  };

  const handleLoadSolarSample = () => {
    const applySample = () => {
      onPushUndo?.('Load Solar Sample Circuit');
      const p1 = COMPONENT_CATALOG.find(c => c.type === 'solar');
      const p2 = COMPONENT_CATALOG.find(c => c.type === 'controller');
      const p3 = COMPONENT_CATALOG.find(c => c.type === 'led');
      const p4 = COMPONENT_CATALOG.find(c => c.type === 'multimeter');

      const c1 = { id: 'sol_1', type: p1.type, label: p1.label, category: p1.category, pins: p1.pins, x: 50, y: 90, rotation: 0, val: p1.val };
      const c2 = { id: 'ctrl_1', type: p2.type, label: p2.label, category: p2.category, pins: p2.pins, x: 230, y: 90, rotation: 0, val: p2.val };
      const c3 = { id: 'led_1', type: p3.type, label: p3.label, category: p3.category, pins: p3.pins, x: 420, y: 100, rotation: 0, val: p3.val };
      const c4 = { id: 'm_1', type: p4.type, label: p4.label, category: p4.category, pins: p4.pins, x: 550, y: 70, rotation: 0, val: p4.val };

      setPlacedComponents([c1, c2, c3, c4]);
      setWires([
        { id: 'w1', fromComp: 'sol_1', fromPin: 'pos', toComp: 'ctrl_1', toPin: 'pv_pos', color: '#ef4444' },
        { id: 'w2', fromComp: 'sol_1', fromPin: 'neg', toComp: 'ctrl_1', toPin: 'pv_neg', color: '#1e293b' },
        { id: 'w3', fromComp: 'ctrl_1', fromPin: 'out_pos', toComp: 'led_1', toPin: 'anode', color: '#f97316' },
        { id: 'w4', fromComp: 'ctrl_1', fromPin: 'out_neg', toComp: 'led_1', toPin: 'cathode', color: '#334155' },
        { id: 'w5', fromComp: 'led_1', fromPin: 'anode', toComp: 'm_1', toPin: 'red', color: '#2563eb' },
        { id: 'w6', fromComp: 'led_1', fromPin: 'cathode', toComp: 'm_1', toPin: 'com', color: '#0d9488' },
      ]);
      setSelectedCompId('sol_1');
    };

    if (placedComponents.length > 0 || wires.length > 0) {
      if (requestConfirm) {
        requestConfirm({
          title: 'Replace with Sample Circuit?',
          message: `You currently have ${placedComponents.length} component(s) and ${wires.length} wire(s). Loading the Sample Circuit will replace your workspace, but your previous circuit stays saved in Undo.`,
          confirmLabel: 'Load Sample',
          variant: 'warning',
          onConfirm: applySample
        });
      } else if (window.confirm('Replace your current circuit with the Sample Circuit?')) {
        applySample();
      }
    } else {
      applySample();
    }
  };

  const categories = ['All', 'Passives', 'Semiconductors', 'Power', 'Sensors', 'Actuators', 'Robotics', 'Instruments', 'Microcontrollers'];
  const filteredCatalog = COMPONENT_CATALOG.filter(c => {
    const matchesCategory = !activeCategory || activeCategory === 'All' || c.category === activeCategory;
    if (!matchesCategory) return false;
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return (
      c.label.toLowerCase().includes(q) ||
      c.type.toLowerCase().includes(q) ||
      (c.val && c.val.toLowerCase().includes(q)) ||
      c.category.toLowerCase().includes(q)
    );
  });

  const selectedComp = placedComponents.find(c => c.id === selectedCompId);

  return (
    <div className="w-full h-full flex flex-col bg-white text-slate-900 select-none overflow-hidden font-sans">
      {/* ── Top Action Bar (Overflow visible for Print dropdown) ── */}
      <div className="h-11 shrink-0 bg-white border-b border-slate-200 px-3 flex items-center justify-between text-xs overflow-visible relative z-30">
        <div className="flex items-center gap-2 shrink-0">
          <span className="w-2.5 h-2.5 rounded-sm bg-green-600 shrink-0" />
          <span className="font-bold text-slate-900 shrink-0 text-xs tracking-wide">CIRCUIT SCHEMATIC WORKBENCH</span>
          <div className="hidden sm:flex items-center gap-1.5 text-[10px] text-slate-600 bg-slate-50 px-2 py-0.5 rounded border border-slate-200">
            <span>Netlist: <b className="text-green-800 font-mono">{wires.length}</b></span>
            <span>|</span>
            <span>Parts: <b className="text-slate-900 font-mono">{placedComponents.length}</b></span>
          </div>
          {virtualFirmware && (
            <div
              className="hidden md:flex items-center gap-1.5 text-[10px] bg-green-100 text-green-900 px-2 py-0.5 rounded border border-green-400 font-semibold"
              title={`2D Firmware flashed at ${virtualFirmware.flashedAt} (${virtualFirmware.fqbn})`}
            >
              <Cpu className="w-3 h-3 text-green-800" />
              <span>MCU FW: {virtualFirmware.fileName}</span>
            </div>
          )}
        </div>

        {/* Toolbar Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          {onUndo && (
            <button
              onClick={onUndo}
              disabled={!canUndo}
              className="flex items-center gap-1 px-2.5 py-1 bg-white hover:bg-green-50 disabled:opacity-40 disabled:hover:bg-white text-slate-700 rounded-lg border border-slate-300 text-[11px] font-semibold cursor-pointer"
              title="Undo Previous Action (Ctrl+Z)"
            >
              <Undo2 className="w-3 h-3 text-green-700" />
              <span>Undo</span>
            </button>
          )}
          <button
            onClick={handleRotate}
            disabled={!selectedCompId}
            className="flex items-center gap-1 px-2.5 py-1 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-white text-slate-700 rounded-lg border border-slate-300 text-[11px] cursor-pointer"
            title="Rotate Component"
          >
            <RotateCw className="w-3 h-3 text-slate-600" />
            <span>Rotate</span>
          </button>
          <button
            onClick={handleDelete}
            disabled={!selectedCompId}
            className="flex items-center gap-1 px-2.5 py-1 bg-white hover:bg-red-50 disabled:opacity-40 disabled:hover:bg-white text-slate-700 hover:text-red-700 rounded-lg border border-slate-300 text-[11px] cursor-pointer"
            title="Delete Selected Component"
          >
            <Trash2 className="w-3 h-3" />
            <span>Delete</span>
          </button>
          <button
            onClick={handleClear}
            className="px-2.5 py-1 bg-white hover:bg-slate-50 text-slate-700 rounded-lg border border-slate-300 text-[11px] cursor-pointer"
          >
            Clear
          </button>
          <button
            onClick={handleLoadSolarSample}
            className="px-2.5 py-1 bg-white hover:bg-slate-50 text-slate-800 rounded-lg border border-slate-300 text-[11px] font-semibold cursor-pointer"
          >
            Sample
          </button>

          {/* Print Selection Dropdown */}
          <div className="relative">
            <button
              onClick={() => setIsPrintMenuOpen(!isPrintMenuOpen)}
              className="flex items-center gap-1 px-3 py-1 bg-white hover:bg-slate-50 text-slate-800 rounded-lg border border-slate-300 text-[11px] font-semibold cursor-pointer"
              title="Print Manual / Photo Export"
            >
              <Printer className="w-3 h-3 text-slate-600" />
              <span>Print</span>
              <ChevronDown className="w-3 h-3 text-slate-500" />
            </button>

            {isPrintMenuOpen && (
              <div 
                className="absolute right-0 top-full mt-2 w-72 bg-white border border-slate-200 rounded-xl shadow-md py-1.5 z-50 text-left font-sans"
              >
                <div className="px-3 py-1.5 text-[10px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-100">
                  Select Export Document
                </div>
                <button
                  onClick={() => {
                    setIsPrintMenuOpen(false);
                    onOpenPrintModal('2d');
                  }}
                  className="w-full px-3 py-2.5 hover:bg-green-50 text-left flex items-start gap-2.5 cursor-pointer"
                >
                  <FileText className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs font-semibold text-slate-900">2D Schematic &amp; Hardware Guide</div>
                    <div className="text-[10px] text-slate-500">CAD blueprint, 2D parts list &amp; pinout manual</div>
                  </div>
                </button>
                <button
                  onClick={() => {
                    setIsPrintMenuOpen(false);
                    onOpenPrintModal('3d');
                  }}
                  className="w-full px-3 py-2.5 hover:bg-green-50 text-left flex items-start gap-2.5 border-t border-slate-100 cursor-pointer"
                >
                  <Camera className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs font-semibold text-slate-900">3D Tabletop Photo &amp; Report</div>
                    <div className="text-[10px] text-slate-500">Bench camera snapshot &amp; telemetry report</div>
                  </div>
                </button>
              </div>
            )}
          </div>

          {/* Execute in 2D Toggle Button */}
          {onToggleExecute2D && (
            <button
              onClick={onToggleExecute2D}
              className={`flex items-center gap-1.5 px-3 py-1 font-bold text-xs rounded-lg border cursor-pointer ${
                isRunning
                  ? 'bg-red-50 hover:bg-red-100 text-red-800 border-red-300'
                  : 'bg-green-100 hover:bg-green-200 text-green-900 border-green-400'
              }`}
              title="Run or Stop Live 2D Schematic Simulation & CRO Oscilloscope"
            >
              {isRunning ? <Square className="w-3 h-3 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
              <span>{isRunning ? 'Stop 2D Sim' : 'Execute in 2D'}</span>
            </button>
          )}

          {/* Execute in 3D Button */}
          <button
            onClick={onExecuteIn3D}
            className="flex items-center gap-1.5 px-3.5 py-1 bg-green-100 hover:bg-green-200 text-green-900 font-bold text-xs rounded-lg ml-1 border border-green-400 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>EXECUTE IN 3D →</span>
          </button>
        </div>
      </div>

      {/* ── Main Split: Left Component Library with Graphics | Right Workbench Canvas ── */}
      <div className="flex-1 flex overflow-hidden min-h-0">
        {/* Left Component Library Drawer */}
        <div className="w-64 shrink-0 bg-white border-r border-slate-200 flex flex-col overflow-hidden">
          <CircuitoComponentPicker
            onSelectComponent={handleAddComponent}
            onExpand={() => setIsCircuitoModalOpen(true)}
            className="flex-1 min-h-0"
            activeCategory={activeCategory}
            onSelectCategory={setActiveCategory}
            is3D={false}
          />

          {/* Compact Quick Shortcuts */}
          <div className="px-2 py-1.5 bg-slate-50 border-t border-slate-200 text-[9.5px] text-slate-600 font-sans shrink-0 leading-snug">
            <span className="font-bold text-slate-800">Keys:</span> Click pin to wire • Right-click edit/del • <b>R</b> rotate • <b>Del</b> remove
          </div>
        </div>

        {/* Right Workbench Canvas Grid */}
        <div
          ref={canvasRef}
          onMouseMove={handleCanvasMouseMove}
          onMouseUp={handleCanvasMouseUp}
          onClick={(e) => { 
            if (wiringStart) {
              if (!canvasRef.current) return;
              const rect = canvasRef.current.getBoundingClientRect();
              const rawX = e.clientX - rect.left;
              const rawY = e.clientY - rect.top;

              // Check if clicked close to an existing wire to connect to it!
              const wireSnap = findWireSnapPoint(rawX, rawY, wires, placedComponents, wiringStart.compId, wiringStart.pinId, 16);
              if (wireSnap) {
                const lastPt = wiringWaypoints.length > 0 
                  ? wiringWaypoints[wiringWaypoints.length - 1] 
                  : { x: wiringStart.x, y: wiringStart.y };

                const corner = wiringCornerStyle === 'HV'
                  ? { x: wireSnap.x, y: lastPt.y }
                  : { x: lastPt.x, y: wireSnap.y };

                const finalWaypoints = [...wiringWaypoints];
                if (corner.x !== lastPt.x || corner.y !== lastPt.y) {
                  if (corner.x !== wireSnap.x || corner.y !== wireSnap.y) {
                    finalWaypoints.push(corner);
                  }
                }

                const newWire = {
                  id: `wire_${Date.now()}`,
                  fromComp: wiringStart.compId,
                  fromPin: wiringStart.pinId,
                  toComp: wireSnap.wire.fromComp,
                  toPin: wireSnap.wire.fromPin,
                  color: '#16a34a',
                  waypoints: finalWaypoints,
                  junction: { x: wireSnap.x, y: wireSnap.y, wireId: wireSnap.wire.id },
                  ...(wiringStart.startPoint ? { startPoint: wiringStart.startPoint } : {})
                };

                setWires((prev) => [...prev, newWire]);
                setWiringStart(null);
                setWiringWaypoints([]);
                setWireSnapTarget(null);
                return;
              }

              const snappedX = Math.round(rawX / 10) * 10;
              const snappedY = Math.round(rawY / 10) * 10;

              const lastPt = wiringWaypoints.length > 0 
                ? wiringWaypoints[wiringWaypoints.length - 1] 
                : { x: wiringStart.x, y: wiringStart.y };

              const corner = wiringCornerStyle === 'HV'
                ? { x: snappedX, y: lastPt.y }
                : { x: lastPt.x, y: snappedY };

              const newPts = [];
              if (corner.x !== lastPt.x || corner.y !== lastPt.y) {
                newPts.push(corner);
              }
              if ((snappedX !== corner.x || snappedY !== corner.y) && (snappedX !== lastPt.x || snappedY !== lastPt.y)) {
                newPts.push({ x: snappedX, y: snappedY });
              }

              setWiringWaypoints((prev) => [...prev, ...newPts]);
              return;
            }
            setSelectedCompId(null); 
            setContextMenu(null);
            setWireContextMenu(null);
            setIsPrintMenuOpen(false);
          }}
          onContextMenu={(e) => {
            if (wiringStart) {
              e.preventDefault();
              setWiringStart(null);
              setWiringWaypoints([]);
              setWireSnapTarget(null);
            }
          }}
          className="flex-1 min-w-0 relative overflow-hidden bg-white cursor-crosshair"
          style={{
            backgroundImage: `
              radial-gradient(circle, #cbd5e1 1px, transparent 1px),
              linear-gradient(to right, rgba(226, 232, 240, 0.7) 1px, transparent 1px),
              linear-gradient(to bottom, rgba(226, 232, 240, 0.7) 1px, transparent 1px)
            `,
            backgroundSize: '20px 20px, 100px 100px, 100px 100px'
          }}
        >
          {/* Canvas Title Watermark */}
          <div className="absolute top-2 left-3 text-slate-400 font-mono text-xs font-bold pointer-events-none select-none tracking-wider">
            CIRCUIT SCHEMATIC WORKBENCH • SHEET 1
          </div>

          {/* In-Progress Manual Pathing Helper Banner */}
          {wiringStart && (
            <div className="absolute top-3 left-1/2 -translate-x-1/2 z-40 bg-white border border-green-400 text-slate-800 px-4 py-1.5 rounded-full shadow-sm flex items-center gap-2.5 text-xs font-mono pointer-events-none select-none">
              <span className="w-2 h-2 rounded-full bg-green-600 shrink-0" />
              <span>
                <b>Wiring:</b> Click canvas for 90° corner • <b>Click destination pin or wire to connect</b> • <kbd className="px-1.5 py-0.5 bg-slate-100 text-slate-800 rounded border border-slate-300 text-[10px]">Space</kbd> flip corner • <kbd className="px-1.5 py-0.5 bg-slate-100 text-slate-800 rounded border border-slate-300 text-[10px]">Backspace</kbd> undo • <kbd className="px-1.5 py-0.5 bg-slate-100 text-slate-800 rounded border border-slate-300 text-[10px]">Esc</kbd> cancel
              </span>
            </div>
          )}

          {/* Floating Action Badge above Selected Component */}
          {selectedComp && (
            <div
              className="absolute z-40 flex items-center gap-1 bg-white border border-slate-300 rounded-lg p-1 shadow-sm pointer-events-auto"
              style={{
                left: `${selectedComp.x}px`,
                top: `${Math.max(10, selectedComp.y - 36)}px`
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={handleRotate}
                className="px-2 py-0.5 bg-white hover:bg-green-50 text-slate-700 hover:text-green-900 rounded text-[10px] font-semibold flex items-center gap-1 border border-slate-200 cursor-pointer"
                title="Rotate 90 degrees (R)"
              >
                <RotateCw className="w-3 h-3" />
                <span>Rotate</span>
              </button>
              <button
                onClick={(e) => handleOpenContextMenu(selectedComp, e)}
                className="px-2 py-0.5 bg-white hover:bg-green-50 text-slate-700 hover:text-green-900 rounded text-[10px] font-semibold flex items-center gap-1 border border-slate-200 cursor-pointer"
                title="Change Component Value"
              >
                <Edit3 className="w-3 h-3" />
                <span>Value</span>
              </button>
              <button
                onClick={handleDelete}
                className="px-2 py-0.5 bg-white hover:bg-red-50 text-red-700 rounded text-[10px] font-semibold flex items-center gap-1 border border-red-200 cursor-pointer"
                title="Delete Component (Del)"
              >
                <Trash2 className="w-3 h-3" />
                <span>Delete</span>
              </button>
            </div>
          )}

          {/* Render All Components */}
          {placedComponents.map((comp) => {
            const isSelected = selectedCompId === comp.id;
            const { w, h } = getComponentDimensions(comp);

            const damage = failureReport?.damagedComps?.get(comp.id);

            return (
              <div
                key={comp.id}
                onClick={(e) => {
                  e.stopPropagation();
                  if (!wiringStart) {
                    setSelectedCompId(comp.id);
                  }
                }}
                onContextMenu={(e) => handleOpenContextMenu(comp, e)}
                className={`absolute rounded-xl select-none ${
                  damage
                    ? 'z-20'
                    : isSelected 
                    ? 'z-20' 
                    : 'hover:border-slate-500 z-10'
                }`}
                style={{
                  left: `${comp.x}px`,
                  top: `${comp.y}px`,
                  width: `${w}px`,
                  height: `${h}px`,
                  transform: `rotate(${comp.rotation}deg)`,
                  backgroundColor: damage ? '#fef2f2' : '#ffffff',
                  border: damage 
                    ? '2px solid #dc2626' 
                    : (isSelected ? '2px solid #16a34a' : '1.5px solid #94a3b8')
                }}
              >
                {/* Visual Burn Damage Badge */}
                {damage && (
                  <div className="absolute -top-3.5 right-1 px-1.5 py-0.2 rounded-full bg-red-600 text-white font-bold text-[8px] flex items-center gap-1 z-30 pointer-events-none">
                    <span>DAMAGED</span>
                  </div>
                )}

                {/* Component Label Header / Drag Handle */}
                <div 
                  onMouseDown={(e) => {
                    if (e.button !== 0 || wiringStart) return;
                    e.stopPropagation();
                    setSelectedCompId(comp.id);
                    setDraggedComp(comp.id);
                    const rect = canvasRef.current.getBoundingClientRect();
                    setDragOffset({
                      x: e.clientX - rect.left - comp.x,
                      y: e.clientY - rect.top - comp.y
                    });
                  }}
                  className={`px-2 py-0.5 border-b text-[9px] font-bold truncate flex justify-between items-center rounded-t-[10px] cursor-grab active:cursor-grabbing ${
                    damage
                      ? 'bg-red-100 text-red-900 border-red-200'
                      : isSelected
                      ? 'bg-green-100 text-green-900 border-green-300'
                      : 'bg-slate-100 text-slate-800 border-slate-200'
                  }`}
                  title={damage ? `BURNED OUT: ${damage.reason}` : "Drag header to move component"}
                >
                  <div className="flex items-center gap-1.5 truncate">
                    <span className="text-slate-400 text-[10px] select-none font-mono">⋮⋮</span>
                    <span className={`truncate ${damage ? 'text-red-800 line-through' : ''}`}>{comp.label}</span>
                  </div>
                  {comp.val && (
                    <span className={`font-mono text-[8px] px-1 rounded border shrink-0 ${
                      damage ? 'bg-white text-red-700 border-red-300' : 'text-slate-700 bg-white border-slate-300'
                    }`}>
                      {comp.val}
                    </span>
                  )}
                </div>

                {/* Body Component Graphic */}
                <div className={`flex-1 h-[calc(100%-18px)] flex items-center justify-center p-1 pointer-events-none rounded-b-[10px] relative overflow-hidden ${
                  damage ? 'bg-red-50' : 'bg-white'
                }`}>
                  <ComponentGraphic type={comp.type} val={comp.val} width={w - 24} height={h - 22} />
                  
                  {/* Charred Crack Lines & Soot Overlay */}
                  {damage && (
                    <svg className="absolute inset-0 w-full h-full pointer-events-none z-10 opacity-75">
                      <path d="M 8 8 L 28 22 L 52 14 L 80 30 M 15 35 L 42 24 L 68 38" stroke="#dc2626" strokeWidth="1.6" strokeDasharray="3 2" fill="none" />
                      <circle cx="28" cy="22" r="4" fill="#ef4444" opacity="0.7" />
                      <circle cx="52" cy="14" r="3" fill="#b91c1c" opacity="0.6" />
                    </svg>
                  )}
                </div>

                {/* Failure Tooltip Banner when Selected */}
                {damage && isSelected && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-red-300 rounded-lg p-1.5 text-[9px] text-slate-800 z-40 shadow-md pointer-events-auto leading-tight">
                    <div className="font-bold text-red-700 flex items-center gap-1">
                      <span>{damage.title}</span>
                    </div>
                    <div className="mt-0.5 text-red-700"><b>Cause:</b> {damage.reason}</div>
                    <div className="mt-0.5 text-green-800"><b>Fix:</b> {damage.fixGuide}</div>
                  </div>
                )}

                {/* Connection Pins strictly clamped to outer edges with always-visible detailed labels */}
                {comp.pins.map((pin) => {
                  const isPinWiringStart = wiringStart?.compId === comp.id && wiringStart?.pinId === pin.id;
                  const pinPos = getCompPinPos(comp, pin);
                  const isLeftPin = pinPos.x <= 2;
                  const isRightPin = pinPos.x >= w - 2;
                  const isTopPin = pinPos.y <= 2;
                  const isBottomPin = pinPos.y >= h - 2;

                  let labelPosClass = 'left-3.5 -top-1.5';
                  if (isTopPin) {
                    labelPosClass = 'bottom-full mb-1 left-1/2 -translate-x-1/2';
                  } else if (isBottomPin) {
                    labelPosClass = 'top-full mt-1 left-1/2 -translate-x-1/2';
                  } else if (isLeftPin) {
                    labelPosClass = 'right-full mr-1.5 top-1/2 -translate-y-1/2';
                  } else if (isRightPin) {
                    labelPosClass = 'left-full ml-1.5 top-1/2 -translate-y-1/2';
                  }

                  return (
                    <div
                      key={pin.id}
                      onClick={(e) => handlePinClick(comp.id, pin.id, pinPos.x, pinPos.y, e)}
                      className="absolute group z-30"
                      style={{ left: `${pinPos.x - 5}px`, top: `${pinPos.y - 5}px` }}
                      title={`Pin: ${pin.name} (Click to wire)`}
                    >
                      <div 
                        className={`w-2.5 h-2.5 rounded-full border border-slate-700 cursor-pointer ${
                          isPinWiringStart 
                            ? 'bg-green-500 ring-2 ring-green-300' 
                            : 'bg-slate-700 group-hover:bg-green-600'
                        }`} 
                      />
                      <span
                        className={`absolute ${labelPosClass} text-[8px] font-mono leading-none px-1 py-0.5 rounded pointer-events-none whitespace-nowrap z-30 border ${
                          isPinWiringStart
                            ? 'bg-green-100 text-green-900 border-green-500 font-bold'
                            : 'bg-white/95 text-slate-800 border-slate-300 group-hover:bg-green-50 group-hover:border-green-400 group-hover:text-green-900'
                        }`}
                      >
                        {pin.name}
                      </span>
                    </div>
                  );
                })}
              </div>
            );
          })}

          {/* SVG Canvas overlay for Automatic Manhattan Orthogonal Wires with Jumper Bridges */}
          <svg className="absolute inset-0 w-full h-full pointer-events-none">
            {wires.map((wire) => {
              const fromComp = placedComponents.find((c) => c.id === wire.fromComp);
              const toComp = placedComponents.find((c) => c.id === wire.toComp);
              if (!fromComp || !toComp) return null;

              const fromPin = fromComp.pins.find((p) => p.id === wire.fromPin);
              const toPin = toComp.pins.find((p) => p.id === wire.toPin);
              if (!fromPin || !toPin) return null;

              const p1 = wire.startPoint || getAbsolutePinCoords(fromComp, fromPin);
              const p2 = wire.junction || getAbsolutePinCoords(toComp, toPin);

              const x1 = p1.x;
              const y1 = p1.y;
              const x2 = p2.x;
              const y2 = p2.y;

              const pathD = getWirePathSvg(x1, y1, x2, y2, wire.waypoints, allVerticalSegments, wire.id);
              const wireColor = '#16a34a'; // Green wire on white paper

              return (
                <g 
                  key={wire.id} 
                  className="pointer-events-auto cursor-pointer group"
                  onContextMenu={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setWireContextMenu({
                      wireId: wire.id,
                      x: e.clientX,
                      y: e.clientY,
                      fromName: `${fromComp.label} (${fromPin.name})`,
                      toName: `${toComp.label} (${toPin.name})`
                    });
                  }}
                  title={wiringStart ? "Click to connect wire junction" : "Click to wire branch • Right-click to delete"}
                >
                  {/* Thick Invisible Hover Hit Area */}
                  <path
                    d={pathD}
                    fill="none"
                    stroke="transparent"
                    strokeWidth="16"
                    onClick={(e) => handleWireClick(wire, e)}
                  />
                  {/* Outer Glow */}
                  <path
                    d={pathD}
                    fill="none"
                    stroke={wireColor}
                    strokeWidth="4"
                    strokeOpacity="0.2"
                    className="group-hover:stroke-opacity-60 transition-opacity"
                  />
                  {/* Conductor Line */}
                  <path
                    d={pathD}
                    fill="none"
                    stroke={wireColor}
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="group-hover:stroke-emerald-500 transition-colors"
                  />
                  {/* Manual Waypoint Dots for this wire */}
                  {wire.waypoints?.map((wp, wIdx) => (
                    <circle key={wIdx} cx={wp.x} cy={wp.y} r="2.5" fill={wireColor} opacity="0.8" />
                  ))}
                  {/* Solder Terminals or Junction Dots */}
                  {wire.startPoint ? (
                    <circle cx={wire.startPoint.x} cy={wire.startPoint.y} r="5" fill={wireColor} stroke="#ffffff" strokeWidth="1.5" />
                  ) : (
                    <circle cx={x1} cy={y1} r="3.5" fill={wireColor} stroke="#0f172a" strokeWidth="1.2" />
                  )}
                  {wire.junction ? (
                    <circle cx={wire.junction.x} cy={wire.junction.y} r="5" fill={wireColor} stroke="#ffffff" strokeWidth="1.5" />
                  ) : (
                    <circle cx={x2} cy={y2} r="3.5" fill={wireColor} stroke="#0f172a" strokeWidth="1.2" />
                  )}
                </g>
              );
            })}

            {/* In-Progress Manual Pathing Wire Route */}
            {wiringStart && (
              <g>
                {(() => {
                  const x1 = wiringStart.x;
                  const y1 = wiringStart.y;
                  const targetX = wireSnapTarget ? wireSnapTarget.x : mousePos.x;
                  const targetY = wireSnapTarget ? wireSnapTarget.y : mousePos.y;
                  const snappedX = Math.round(targetX / 10) * 10;
                  const snappedY = Math.round(targetY / 10) * 10;

                  const lastPt = wiringWaypoints.length > 0 
                    ? wiringWaypoints[wiringWaypoints.length - 1] 
                    : { x: x1, y: y1 };

                  const previewCorner = wiringCornerStyle === 'HV'
                    ? { x: snappedX, y: lastPt.y }
                    : { x: lastPt.x, y: snappedY };

                  const previewWaypoints = [...wiringWaypoints];
                  if (previewCorner.x !== lastPt.x || previewCorner.y !== lastPt.y) {
                    if (previewCorner.x !== snappedX || previewCorner.y !== snappedY) {
                      previewWaypoints.push(previewCorner);
                    }
                  }

                  const routePath = getWirePathSvg(x1, y1, snappedX, snappedY, previewWaypoints, allVerticalSegments, 'in_progress');

                  return (
                    <>
                      {/* In-progress dashed path */}
                      <path
                        d={routePath}
                        fill="none"
                        stroke={wireSnapTarget ? "#16a34a" : "#0ea5e9"}
                        strokeWidth="2.5"
                        strokeDasharray="5 3"
                      />
                      {/* Waypoint corner nodes */}
                      {wiringWaypoints.map((wp, wIdx) => (
                        <g key={wIdx}>
                          <circle cx={wp.x} cy={wp.y} r="3.5" fill="#0ea5e9" stroke="#ffffff" strokeWidth="1.5" />
                          <text x={wp.x + 6} y={wp.y - 6} fill="#0ea5e9" fontSize="9" fontFamily="monospace" fontWeight="bold">
                            C{wIdx + 1}
                          </text>
                        </g>
                      ))}
                      {/* Target cursor circle or Wire Snap Ring */}
                      {wireSnapTarget ? (
                        <g>
                          <circle cx={wireSnapTarget.x} cy={wireSnapTarget.y} r="8" fill="none" stroke="#16a34a" strokeWidth="2" strokeDasharray="3 3" />
                          <circle cx={wireSnapTarget.x} cy={wireSnapTarget.y} r="5" fill="#16a34a" stroke="#ffffff" strokeWidth="1.5" />
                          <text x={wireSnapTarget.x + 10} y={wireSnapTarget.y - 6} fill="#16a34a" fontSize="10" fontFamily="sans-serif" fontWeight="bold">
                            Connect Wire (Junction)
                          </text>
                        </g>
                      ) : (
                        <circle cx={snappedX} cy={snappedY} r="4.5" fill="#0ea5e9" stroke="#ffffff" strokeWidth="1.5" />
                      )}
                    </>
                  );
                })()}
              </g>
            )}
          </svg>

          {/* Right Click Context Menu to Change Variable Values */}
          {contextMenu && (
            <div
              className="fixed z-50 bg-white border border-slate-200 rounded-xl shadow-md p-3 w-64 text-slate-900 font-sans"
              style={{
                left: `${Math.min(window.innerWidth - 270, contextMenu.x)}px`,
                top: `${Math.min(window.innerHeight - 260, contextMenu.y)}px`
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-2.5">
                <div className="flex items-center gap-1.5 font-bold text-xs text-slate-900">
                  <Sliders className="w-3.5 h-3.5 text-slate-600" />
                  <span>Configure {contextMenu.label}</span>
                </div>
                <button
                  onClick={() => setContextMenu(null)}
                  className="p-1 rounded hover:bg-slate-100 text-slate-500 hover:text-slate-900 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Custom Value Input */}
              <div className="mb-2.5">
                <label className="text-[10px] text-slate-500 block mb-1 font-mono">Component Value / Spec:</label>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={editValueText}
                    onChange={(e) => setEditValueText(e.target.value)}
                    placeholder="e.g. 10kΩ, 10µF, 5V"
                    className="flex-1 px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-mono text-slate-900 focus:outline-none focus:border-green-500"
                  />
                  <button
                    onClick={() => handleSaveValue()}
                    className="px-2.5 py-1 bg-green-100 hover:bg-green-200 text-green-900 border border-green-400 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Check className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {/* Quick Presets for this component */}
              {COMPONENT_VALUE_PRESETS[contextMenu.type] && (
                <div>
                  <div className="text-[10px] text-slate-500 mb-1.5 font-mono">Quick Presets:</div>
                  <div className="flex flex-wrap gap-1">
                    {COMPONENT_VALUE_PRESETS[contextMenu.type].map((preset) => (
                      <button
                        key={preset}
                        onClick={() => handleSaveValue(preset)}
                        className={`px-2 py-0.5 rounded-md border text-[10px] font-mono cursor-pointer ${
                          contextMenu.val === preset
                            ? 'bg-green-100 text-green-900 border-green-400 font-semibold'
                            : 'bg-slate-50 hover:bg-green-50 hover:text-green-900 border-slate-200 hover:border-green-300 text-slate-700'
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Right Click Context Menu to Delete Wire */}
          {wireContextMenu && (
            <div
              className="fixed z-50 bg-white border border-slate-200 rounded-xl shadow-md p-2.5 w-56 text-slate-900 font-sans"
              style={{
                left: `${Math.min(window.innerWidth - 240, wireContextMenu.x)}px`,
                top: `${Math.min(window.innerHeight - 150, wireContextMenu.y)}px`
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-1.5 mb-2">
                <div className="flex items-center gap-1.5 font-bold text-xs text-slate-900">
                  <span className="w-2 h-2 rounded-full bg-green-600" />
                  <span>Wire Connection</span>
                </div>
                <button
                  onClick={() => setWireContextMenu(null)}
                  className="p-1 rounded hover:bg-slate-100 text-slate-500 hover:text-slate-900 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="text-[10px] text-slate-600 font-mono mb-2.5 space-y-0.5 bg-slate-50 p-1.5 rounded-lg border border-slate-200">
                <div className="truncate text-slate-500">From: <span className="text-slate-900 font-semibold">{wireContextMenu.fromName}</span></div>
                <div className="truncate text-slate-500">To: <span className="text-slate-900 font-semibold">{wireContextMenu.toName}</span></div>
              </div>

              <button
                onClick={(e) => {
                  handleDeleteWire(wireContextMenu.wireId, e);
                  setWireContextMenu(null);
                }}
                className="w-full px-3 py-1.5 rounded-lg bg-white hover:bg-red-50 text-red-700 text-xs font-bold flex items-center justify-center gap-2 border border-red-200 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5 text-red-600" />
                <span>Delete Wire</span>
              </button>
            </div>
          )}

          {/* Live 2D CRO Oscilloscope Instrument Widget (Compares 2D Ideal vs 3D Real-World) */}
          <Oscilloscope2DWidget
            voltage={voltage}
            current={current}
            isRunning={isRunning}
            temperature={temperature}
            sunlight={sunlight}
            activeWeather={activeWeather}
          />
        </div>
      </div>

      {/* ── Fullscreen Component Library Modal ── */}
      <CircuitoComponentPicker
        isModal={true}
        isOpen={isCircuitoModalOpen}
        onClose={() => setIsCircuitoModalOpen(false)}
        activeCategory={activeCategory}
        onSelectCategory={setActiveCategory}
        is3D={false}
        onSelectComponent={(comp) => {
          handleAddComponent(comp);
          setIsCircuitoModalOpen(false);
        }}
      />
    </div>
  );
}
