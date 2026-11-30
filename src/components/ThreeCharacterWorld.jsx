import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { 
  Eye, Move, Sparkles, X, CheckCircle, Info, Zap, Moon, Sun, 
  CloudRain, Gauge, Activity, Camera, Sliders, Shield, RefreshCw, Cpu,
  Plus, Cable, SunMedium, AlertTriangle, Trash2, Check, Layers, RotateCw,
  FolderOpen, Play, CheckCheck, SlidersHorizontal
} from 'lucide-react';
import { RealisticLighting } from '../engine/RealisticLighting';
import { PhysicsEngine } from '../engine/PhysicsEngine';
import { EnvironmentSimulation } from '../engine/EnvironmentSimulation';
import { buildEnvironmentScenario } from '../engine/EnvironmentScenarios';
import { createWoodMaterial, createMetalMaterial } from '../engine/PBRMaterials';
import { generateProceduralTabletopSnapshot } from '../utils/tabletopSnapshotGenerator';
import CircuitoComponentPicker from './CircuitoComponentPicker';
import { buildDetailed3DComponent } from '../engine/Detailed3DComponents';
import { SAMPLE_CIRCUITS } from '../engine/SampleCircuits';

// Component presets available for 1-click addition directly inside the 3D World
const COMPONENT_3D_CATALOG = [
  {
    type: 'breadboard',
    label: '830-Point Solderless Breadboard',
    category: 'Prototyping',
    val: '830 Tie-Points',
    pins: [
      { id: 'pos_top', name: 'V+ Red' },
      { id: 'neg_top', name: 'V- Blue' },
      { id: 'pos_bot', name: 'V+ Red' },
      { id: 'neg_bot', name: 'V- Blue' }
    ]
  },
  {
    type: 'solar',
    label: 'Solar PV Panel (10W)',
    category: 'Power',
    val: '5.2V / 10W',
    pins: [{ id: 'pos', name: 'V+' }, { id: 'neg', name: 'V-' }]
  },
  {
    type: 'controller',
    label: 'MPPT Charge Controller',
    category: 'Power',
    val: '5V Regulated 2A',
    pins: [
      { id: 'pv_pos', name: 'PV+' }, { id: 'pv_neg', name: 'PV-' },
      { id: 'out_pos', name: 'BAT+' }, { id: 'out_neg', name: 'BAT-' }
    ]
  },
  {
    type: 'led',
    label: 'LED (Green)',
    category: 'Semiconductors',
    val: '2.2V / 20mA',
    pins: [{ id: 'anode', name: 'A (+)' }, { id: 'cathode', name: 'K (-)' }]
  },
  {
    type: 'resistor',
    label: 'Resistor (220Ω)',
    category: 'Passives',
    val: '220Ω',
    pins: [{ id: '1', name: '1' }, { id: '2', name: '2' }]
  },
  {
    type: 'resistor',
    label: 'Resistor (1kΩ)',
    category: 'Passives',
    val: '1kΩ',
    pins: [{ id: '1', name: '1' }, { id: '2', name: '2' }]
  },
  {
    type: 'battery',
    label: 'Battery Pack (12V)',
    category: 'Power',
    val: '12V 2200mAh',
    pins: [{ id: 'pos', name: 'BAT+' }, { id: 'neg', name: 'BAT-' }]
  },
  {
    type: 'multimeter',
    label: 'Digital Multimeter',
    category: 'Instruments',
    val: 'DC 20V Range',
    pins: [{ id: 'red', name: 'V/Ω (Red)' }, { id: 'com', name: 'COM (Blk)' }]
  },
  {
    type: 'esp32',
    label: 'ESP32 NodeMCU DevKit',
    category: 'Microcontrollers',
    val: 'ESP-WROOM-32',
    pins: [
      { id: '3v3', name: '3V3' }, { id: 'gnd1', name: 'GND' },
      { id: '5v', name: 'VIN 5V' }, { id: 'a0', name: 'A0 VP' }
    ]
  },
  {
    type: 'l298n_driver',
    label: 'L298N Motor Driver',
    category: 'Robotics',
    val: 'Dual H-Bridge 2A',
    pins: [
      { id: 'vcc12', name: '12V BAT' }, { id: 'gnd', name: 'GND' }, { id: 'vcc5', name: '5V' },
      { id: 'in1', name: 'IN1' }, { id: 'in2', name: 'IN2' }, { id: 'in3', name: 'IN3' }, { id: 'in4', name: 'IN4' },
      { id: 'out1', name: 'OUT1' }, { id: 'out2', name: 'OUT2' }, { id: 'out3', name: 'OUT3' }, { id: 'out4', name: 'OUT4' }
    ]
  },
  {
    type: 'ir_line_tracker',
    label: 'Dual IR Line Tracker Sensor',
    category: 'Robotics',
    val: 'TCRT5000 Dual IR',
    pins: [{ id: 'vcc', name: 'VCC 5V' }, { id: 'gnd', name: 'GND' }, { id: 'ir_l', name: 'L-OUT' }, { id: 'ir_r', name: 'R-OUT' }]
  },
  {
    type: 'robot_drive',
    label: 'Dual Geared Motors & Wheels',
    category: 'Robotics',
    val: '2WD TT Motors 6V',
    pins: [{ id: 'm1_pos', name: 'L+' }, { id: 'm1_neg', name: 'L-' }, { id: 'm2_pos', name: 'R+' }, { id: 'm2_neg', name: 'R-' }]
  },
  {
    type: 'battery_7v4',
    label: '2S 7.4V Li-Ion Battery Pack',
    category: 'Robotics',
    val: '7.4V 2500mAh',
    pins: [{ id: 'pos', name: '7.4V +' }, { id: 'neg', name: 'GND -' }]
  }
];

/**
 * Calculates exact 3D world coordinates for component terminal pins on the table
 */
export function get3DComponentPins(comp, pos3D) {
  const pins = [];
  if (comp.type === 'solar') {
    pins.push({ id: 'pos', name: 'V+', pos: new THREE.Vector3(pos3D.x - 0.10, pos3D.y + 0.035, pos3D.z + 0.20), color: 0xef4444 });
    pins.push({ id: 'neg', name: 'V-', pos: new THREE.Vector3(pos3D.x + 0.10, pos3D.y + 0.035, pos3D.z + 0.20), color: 0x18181b });
  } else if (comp.type === 'controller') {
    pins.push({ id: 'pv_pos', name: 'PV+', pos: new THREE.Vector3(pos3D.x - 0.10, pos3D.y + 0.055, pos3D.z + 0.11), color: 0xef4444 });
    pins.push({ id: 'pv_neg', name: 'PV-', pos: new THREE.Vector3(pos3D.x - 0.035, pos3D.y + 0.055, pos3D.z + 0.11), color: 0x18181b });
    pins.push({ id: 'out_pos', name: 'BAT+', pos: new THREE.Vector3(pos3D.x + 0.035, pos3D.y + 0.055, pos3D.z + 0.11), color: 0xef4444 });
    pins.push({ id: 'out_neg', name: 'BAT-', pos: new THREE.Vector3(pos3D.x + 0.10, pos3D.y + 0.055, pos3D.z + 0.11), color: 0x18181b });
  } else if (comp.type === 'led') {
    pins.push({ id: 'anode', name: 'A (+)', pos: new THREE.Vector3(pos3D.x - 0.025, pos3D.y + 0.03, pos3D.z), color: 0xef4444 });
    pins.push({ id: 'cathode', name: 'K (-)', pos: new THREE.Vector3(pos3D.x + 0.025, pos3D.y + 0.03, pos3D.z), color: 0x22c55e });
  } else if (comp.type === 'resistor') {
    pins.push({ id: '1', name: '1', pos: new THREE.Vector3(pos3D.x - 0.055, pos3D.y + 0.03, pos3D.z), color: 0x38bdf8 });
    pins.push({ id: '2', name: '2', pos: new THREE.Vector3(pos3D.x + 0.055, pos3D.y + 0.03, pos3D.z), color: 0x38bdf8 });
  } else if (comp.type === 'battery' || comp.type === 'battery_7v4') {
    pins.push({ id: 'pos', name: 'BAT+', pos: new THREE.Vector3(pos3D.x - 0.07, pos3D.y + 0.07, pos3D.z), color: 0xef4444 });
    pins.push({ id: 'neg', name: 'BAT-', pos: new THREE.Vector3(pos3D.x + 0.07, pos3D.y + 0.07, pos3D.z), color: 0x22c55e });
  } else if (comp.type === 'multimeter') {
    pins.push({ id: 'red', name: 'V/Ω (Red)', pos: new THREE.Vector3(pos3D.x - 0.06, pos3D.y + 0.12, pos3D.z + 0.16), color: 0xef4444 });
    pins.push({ id: 'com', name: 'COM (Blk)', pos: new THREE.Vector3(pos3D.x + 0.06, pos3D.y + 0.12, pos3D.z + 0.16), color: 0x09090b });
  } else if (comp.type === 'servo_motor') {
    pins.push({ id: 'vcc', name: '5V', pos: new THREE.Vector3(pos3D.x - 0.08, pos3D.y + 0.06, pos3D.z), color: 0xef4444 });
    pins.push({ id: 'gnd', name: 'GND', pos: new THREE.Vector3(pos3D.x - 0.08, pos3D.y + 0.04, pos3D.z), color: 0x78350f });
    pins.push({ id: 'pwm', name: 'SIG', pos: new THREE.Vector3(pos3D.x - 0.08, pos3D.y + 0.08, pos3D.z), color: 0xf97316 });
  } else if (comp.type === 'dc_motor') {
    pins.push({ id: 'm1', name: 'M+', pos: new THREE.Vector3(pos3D.x - 0.20, pos3D.y + 0.08, pos3D.z - 0.04), color: 0xef4444 });
    pins.push({ id: 'm2', name: 'M-', pos: new THREE.Vector3(pos3D.x - 0.20, pos3D.y + 0.08, pos3D.z + 0.04), color: 0x22c55e });
  } else if (comp.type === 'buzzer') {
    pins.push({ id: 'pos', name: '+', pos: new THREE.Vector3(pos3D.x - 0.03, pos3D.y + 0.08, pos3D.z), color: 0xef4444 });
    pins.push({ id: 'neg', name: '-', pos: new THREE.Vector3(pos3D.x + 0.03, pos3D.y + 0.08, pos3D.z), color: 0x22c55e });
  } else if (comp.type === 'relay_module') {
    pins.push({ id: 'vcc', name: 'VCC', pos: new THREE.Vector3(pos3D.x - 0.06, pos3D.y + 0.03, pos3D.z - 0.08), color: 0xef4444 });
    pins.push({ id: 'gnd', name: 'GND', pos: new THREE.Vector3(pos3D.x - 0.02, pos3D.y + 0.03, pos3D.z - 0.08), color: 0x09090b });
    pins.push({ id: 'in', name: 'IN', pos: new THREE.Vector3(pos3D.x + 0.04, pos3D.y + 0.03, pos3D.z - 0.08), color: 0x38bdf8 });
    pins.push({ id: 'no', name: 'NO', pos: new THREE.Vector3(pos3D.x - 0.05, pos3D.y + 0.12, pos3D.z + 0.12), color: 0xf59e0b });
    pins.push({ id: 'com', name: 'COM', pos: new THREE.Vector3(pos3D.x, pos3D.y + 0.12, pos3D.z + 0.12), color: 0xf59e0b });
  } else if (comp.type === 'ultrasonic') {
    pins.push({ id: 'vcc', name: 'VCC', pos: new THREE.Vector3(pos3D.x - 0.06, pos3D.y + 0.01, pos3D.z), color: 0xef4444 });
    pins.push({ id: 'trig', name: 'TRIG', pos: new THREE.Vector3(pos3D.x - 0.02, pos3D.y + 0.01, pos3D.z), color: 0xf59e0b });
    pins.push({ id: 'echo', name: 'ECHO', pos: new THREE.Vector3(pos3D.x + 0.02, pos3D.y + 0.01, pos3D.z), color: 0x38bdf8 });
    pins.push({ id: 'gnd', name: 'GND', pos: new THREE.Vector3(pos3D.x + 0.06, pos3D.y + 0.01, pos3D.z), color: 0x09090b });
  } else if (comp.type === 'dht11') {
    pins.push({ id: 'vcc', name: 'VCC', pos: new THREE.Vector3(pos3D.x - 0.04, pos3D.y + 0.01, pos3D.z), color: 0xef4444 });
    pins.push({ id: 'data', name: 'DATA', pos: new THREE.Vector3(pos3D.x, pos3D.y + 0.01, pos3D.z), color: 0x38bdf8 });
    pins.push({ id: 'gnd', name: 'GND', pos: new THREE.Vector3(pos3D.x + 0.04, pos3D.y + 0.01, pos3D.z), color: 0x09090b });
  } else if (comp.type === 'l298n_driver') {
    pins.push({ id: 'vcc12', name: '12V', pos: new THREE.Vector3(pos3D.x - 0.10, pos3D.y + 0.04, pos3D.z - 0.08), color: 0xef4444 });
    pins.push({ id: 'gnd', name: 'GND', pos: new THREE.Vector3(pos3D.x - 0.10, pos3D.y + 0.04, pos3D.z - 0.03), color: 0x22c55e });
    pins.push({ id: 'vcc5', name: '5V', pos: new THREE.Vector3(pos3D.x - 0.10, pos3D.y + 0.04, pos3D.z + 0.02), color: 0xf59e0b });
    pins.push({ id: 'in1', name: 'IN1', pos: new THREE.Vector3(pos3D.x - 0.10, pos3D.y + 0.04, pos3D.z + 0.07), color: 0x38bdf8 });
    pins.push({ id: 'in2', name: 'IN2', pos: new THREE.Vector3(pos3D.x - 0.06, pos3D.y + 0.04, pos3D.z + 0.07), color: 0x38bdf8 });
    pins.push({ id: 'in3', name: 'IN3', pos: new THREE.Vector3(pos3D.x + 0.06, pos3D.y + 0.04, pos3D.z + 0.07), color: 0x38bdf8 });
    pins.push({ id: 'in4', name: 'IN4', pos: new THREE.Vector3(pos3D.x + 0.10, pos3D.y + 0.04, pos3D.z + 0.07), color: 0x38bdf8 });
    pins.push({ id: 'out1', name: 'OUT1', pos: new THREE.Vector3(pos3D.x + 0.10, pos3D.y + 0.04, pos3D.z - 0.06), color: 0xef4444 });
    pins.push({ id: 'out2', name: 'OUT2', pos: new THREE.Vector3(pos3D.x + 0.10, pos3D.y + 0.04, pos3D.z - 0.02), color: 0x22c55e });
    pins.push({ id: 'out3', name: 'OUT3', pos: new THREE.Vector3(pos3D.x + 0.10, pos3D.y + 0.04, pos3D.z + 0.02), color: 0xef4444 });
    pins.push({ id: 'out4', name: 'OUT4', pos: new THREE.Vector3(pos3D.x + 0.10, pos3D.y + 0.04, pos3D.z + 0.06), color: 0x22c55e });
  } else if (comp.type === 'ir_line_tracker') {
    pins.push({ id: 'vcc', name: 'VCC', pos: new THREE.Vector3(pos3D.x - 0.06, pos3D.y + 0.03, pos3D.z - 0.04), color: 0xef4444 });
    pins.push({ id: 'gnd', name: 'GND', pos: new THREE.Vector3(pos3D.x - 0.02, pos3D.y + 0.03, pos3D.z - 0.04), color: 0x22c55e });
    pins.push({ id: 'ir_l', name: 'L-OUT', pos: new THREE.Vector3(pos3D.x + 0.02, pos3D.y + 0.03, pos3D.z - 0.04), color: 0x38bdf8 });
    pins.push({ id: 'ir_r', name: 'R-OUT', pos: new THREE.Vector3(pos3D.x + 0.06, pos3D.y + 0.03, pos3D.z - 0.04), color: 0x38bdf8 });
  } else if (comp.type === 'robot_drive') {
    pins.push({ id: 'm1_pos', name: 'L+', pos: new THREE.Vector3(pos3D.x - 0.10, pos3D.y + 0.05, pos3D.z - 0.02), color: 0xef4444 });
    pins.push({ id: 'm1_neg', name: 'L-', pos: new THREE.Vector3(pos3D.x - 0.10, pos3D.y + 0.05, pos3D.z + 0.02), color: 0x22c55e });
    pins.push({ id: 'm2_pos', name: 'R+', pos: new THREE.Vector3(pos3D.x + 0.10, pos3D.y + 0.05, pos3D.z - 0.02), color: 0xef4444 });
    pins.push({ id: 'm2_neg', name: 'R-', pos: new THREE.Vector3(pos3D.x + 0.10, pos3D.y + 0.05, pos3D.z + 0.02), color: 0x22c55e });
  } else if (comp.type === 'esp32' || comp.type === 'arduino_uno') {
    pins.push({ id: '3v3', name: '3V3', pos: new THREE.Vector3(pos3D.x - 0.10, pos3D.y + 0.04, pos3D.z - 0.03), color: 0xf59e0b });
    pins.push({ id: 'gnd1', name: 'GND', pos: new THREE.Vector3(pos3D.x - 0.10, pos3D.y + 0.04, pos3D.z + 0.03), color: 0x22c55e });
    pins.push({ id: '5v', name: '5V', pos: new THREE.Vector3(pos3D.x + 0.10, pos3D.y + 0.04, pos3D.z - 0.03), color: 0xef4444 });
    pins.push({ id: 'a0', name: 'A0', pos: new THREE.Vector3(pos3D.x + 0.10, pos3D.y + 0.04, pos3D.z + 0.03), color: 0x38bdf8 });
    pins.push({ id: 'd13', name: 'D13', pos: new THREE.Vector3(pos3D.x + 0.14, pos3D.y + 0.05, pos3D.z - 0.15), color: 0x22c55e });
    pins.push({ id: 'd9', name: 'D9', pos: new THREE.Vector3(pos3D.x + 0.08, pos3D.y + 0.05, pos3D.z - 0.15), color: 0x38bdf8 });
    pins.push({ id: 'd8', name: 'D8', pos: new THREE.Vector3(pos3D.x + 0.04, pos3D.y + 0.05, pos3D.z - 0.15), color: 0x38bdf8 });
    pins.push({ id: 'd4', name: 'D4', pos: new THREE.Vector3(pos3D.x - 0.04, pos3D.y + 0.05, pos3D.z - 0.15), color: 0x38bdf8 });
    pins.push({ id: 'gnd', name: 'GND', pos: new THREE.Vector3(pos3D.x - 0.14, pos3D.y + 0.05, pos3D.z + 0.15), color: 0x09090b });
  } else if (comp.type === 'potentiometer') {
    pins.push({ id: '1', name: '1 (GND)', pos: new THREE.Vector3(pos3D.x - 0.05, pos3D.y + 0.03, pos3D.z + 0.07), color: 0x09090b });
    pins.push({ id: 'w', name: 'W (Wiper)', pos: new THREE.Vector3(pos3D.x, pos3D.y + 0.03, pos3D.z + 0.07), color: 0x38bdf8 });
    pins.push({ id: '2', name: '2 (VCC)', pos: new THREE.Vector3(pos3D.x + 0.05, pos3D.y + 0.03, pos3D.z + 0.07), color: 0xef4444 });
  } else if (comp.type === 'capacitor') {
    pins.push({ id: 'pos', name: '+', pos: new THREE.Vector3(pos3D.x - 0.03, pos3D.y + 0.03, pos3D.z), color: 0xef4444 });
    pins.push({ id: 'neg', name: '-', pos: new THREE.Vector3(pos3D.x + 0.03, pos3D.y + 0.03, pos3D.z), color: 0x22c55e });
  } else if (comp.type === 'diode') {
    pins.push({ id: 'a', name: 'A (Anode)', pos: new THREE.Vector3(pos3D.x - 0.06, pos3D.y + 0.03, pos3D.z), color: 0xef4444 });
    pins.push({ id: 'k', name: 'K (Cathode)', pos: new THREE.Vector3(pos3D.x + 0.06, pos3D.y + 0.03, pos3D.z), color: 0x22c55e });
  } else if (comp.type === 'transistor_npn' || comp.type === 'transistor_pnp') {
    pins.push({ id: 'b', name: 'B (Base)', pos: new THREE.Vector3(pos3D.x - 0.03, pos3D.y + 0.03, pos3D.z), color: 0x38bdf8 });
    pins.push({ id: 'c', name: 'C (Collector)', pos: new THREE.Vector3(pos3D.x, pos3D.y + 0.03, pos3D.z), color: 0xef4444 });
    pins.push({ id: 'e', name: 'E (Emitter)', pos: new THREE.Vector3(pos3D.x + 0.03, pos3D.y + 0.03, pos3D.z), color: 0x22c55e });
  } else if (comp.type === 'jfet_n') {
    pins.push({ id: 'g', name: 'G (Gate)', pos: new THREE.Vector3(pos3D.x - 0.03, pos3D.y + 0.03, pos3D.z), color: 0x38bdf8 });
    pins.push({ id: 'd', name: 'D (Drain)', pos: new THREE.Vector3(pos3D.x, pos3D.y + 0.03, pos3D.z - 0.02), color: 0xef4444 });
    pins.push({ id: 's', name: 'S (Source)', pos: new THREE.Vector3(pos3D.x + 0.03, pos3D.y + 0.03, pos3D.z + 0.02), color: 0x22c55e });
  } else if (comp.type === 'transistor_bc107') {
    pins.push({ id: 'b', name: 'B (Base)', pos: new THREE.Vector3(pos3D.x - 0.03, pos3D.y + 0.03, pos3D.z), color: 0x38bdf8 });
    pins.push({ id: 'c', name: 'C (Collector)', pos: new THREE.Vector3(pos3D.x, pos3D.y + 0.03, pos3D.z - 0.02), color: 0xef4444 });
    pins.push({ id: 'e', name: 'E (Emitter)', pos: new THREE.Vector3(pos3D.x + 0.03, pos3D.y + 0.03, pos3D.z + 0.02), color: 0x22c55e });
  } else if (comp.type === 'mosfet_n') {
    pins.push({ id: 'g', name: 'G (Gate)', pos: new THREE.Vector3(pos3D.x - 0.03, pos3D.y + 0.03, pos3D.z), color: 0x38bdf8 });
    pins.push({ id: 'd', name: 'D (Drain)', pos: new THREE.Vector3(pos3D.x, pos3D.y + 0.03, pos3D.z - 0.02), color: 0xef4444 });
    pins.push({ id: 's', name: 'S (Source)', pos: new THREE.Vector3(pos3D.x + 0.03, pos3D.y + 0.03, pos3D.z + 0.02), color: 0x22c55e });
  } else if (comp.type === 'function_generator') {
    pins.push({ id: 'pos', name: '+ Out', pos: new THREE.Vector3(pos3D.x - 0.08, pos3D.y + 0.08, pos3D.z + 0.12), color: 0xef4444 });
    pins.push({ id: 'com', name: 'COM', pos: new THREE.Vector3(pos3D.x, pos3D.y + 0.08, pos3D.z + 0.12), color: 0x09090b });
    pins.push({ id: 'neg', name: '- Out', pos: new THREE.Vector3(pos3D.x + 0.08, pos3D.y + 0.08, pos3D.z + 0.12), color: 0x38bdf8 });
  } else if (comp.type === 'cro_meter') {
    pins.push({ id: 'pos', name: 'Vo In', pos: new THREE.Vector3(pos3D.x - 0.06, pos3D.y + 0.08, pos3D.z + 0.12), color: 0xef4444 });
    pins.push({ id: 'neg', name: 'GND', pos: new THREE.Vector3(pos3D.x + 0.06, pos3D.y + 0.08, pos3D.z + 0.12), color: 0x09090b });
  } else if (comp.type === 'oscilloscope') {
    pins.push({ id: 'ch1', name: 'CH1 In', pos: new THREE.Vector3(pos3D.x - 0.06, pos3D.y + 0.08, pos3D.z + 0.12), color: 0xef4444 });
    pins.push({ id: 'ch2', name: 'CH2 In', pos: new THREE.Vector3(pos3D.x, pos3D.y + 0.08, pos3D.z + 0.12), color: 0x38bdf8 });
    pins.push({ id: 'gnd', name: 'GND', pos: new THREE.Vector3(pos3D.x + 0.06, pos3D.y + 0.08, pos3D.z + 0.12), color: 0x09090b });
  } else if (comp.type === 'ac_source' || comp.type === 'ac_mains') {
    pins.push({ id: 'pos', name: '~ Vin', pos: new THREE.Vector3(pos3D.x - 0.05, pos3D.y + 0.03, pos3D.z), color: 0xef4444 });
    pins.push({ id: 'neg', name: 'GND', pos: new THREE.Vector3(pos3D.x + 0.05, pos3D.y + 0.03, pos3D.z), color: 0x22c55e });
  } else if (comp.type === 'transformer') {
    pins.push({ id: 'p1', name: 'PRI 1', pos: new THREE.Vector3(pos3D.x - 0.10, pos3D.y + 0.08, pos3D.z - 0.06), color: 0xef4444 });
    pins.push({ id: 'p2', name: 'PRI 2', pos: new THREE.Vector3(pos3D.x - 0.10, pos3D.y + 0.08, pos3D.z + 0.06), color: 0xef4444 });
    pins.push({ id: 's1', name: 'SEC 1', pos: new THREE.Vector3(pos3D.x + 0.10, pos3D.y + 0.08, pos3D.z - 0.06), color: 0x38bdf8 });
    pins.push({ id: 's2', name: 'SEC 2', pos: new THREE.Vector3(pos3D.x + 0.10, pos3D.y + 0.08, pos3D.z + 0.06), color: 0x38bdf8 });
  } else if (comp.type === 'bridge_rectifier') {
    pins.push({ id: 'ac1', name: '~ AC1', pos: new THREE.Vector3(pos3D.x - 0.07, pos3D.y + 0.03, pos3D.z - 0.05), color: 0x38bdf8 });
    pins.push({ id: 'ac2', name: '~ AC2', pos: new THREE.Vector3(pos3D.x - 0.07, pos3D.y + 0.03, pos3D.z + 0.05), color: 0x38bdf8 });
    pins.push({ id: 'pos', name: '+ DC', pos: new THREE.Vector3(pos3D.x + 0.07, pos3D.y + 0.03, pos3D.z - 0.05), color: 0xef4444 });
    pins.push({ id: 'neg', name: '- DC', pos: new THREE.Vector3(pos3D.x + 0.07, pos3D.y + 0.03, pos3D.z + 0.05), color: 0x22c55e });
  } else if (comp.type === 'zener_diode') {
    pins.push({ id: 'a', name: 'A (Anode)', pos: new THREE.Vector3(pos3D.x - 0.05, pos3D.y + 0.03, pos3D.z), color: 0xef4444 });
    pins.push({ id: 'k', name: 'K (Cathode)', pos: new THREE.Vector3(pos3D.x + 0.05, pos3D.y + 0.03, pos3D.z), color: 0x22c55e });
  } else if (comp.type === 'ammeter') {
    pins.push({ id: 'pos', name: 'A+ In', pos: new THREE.Vector3(pos3D.x - 0.06, pos3D.y + 0.07, pos3D.z + 0.10), color: 0xef4444 });
    pins.push({ id: 'neg', name: 'A- Out', pos: new THREE.Vector3(pos3D.x + 0.06, pos3D.y + 0.07, pos3D.z + 0.10), color: 0x09090b });
  } else if (comp.type === 'vref_source') {
    pins.push({ id: 'pos', name: '+ Ref', pos: new THREE.Vector3(pos3D.x - 0.04, pos3D.y + 0.03, pos3D.z), color: 0xef4444 });
    pins.push({ id: 'neg', name: '- Ref', pos: new THREE.Vector3(pos3D.x + 0.04, pos3D.y + 0.03, pos3D.z), color: 0x22c55e });
  } else if (comp.type === 'vcc_rail') {
    pins.push({ id: 'vcc', name: '+VCC', pos: new THREE.Vector3(pos3D.x, pos3D.y + 0.065, pos3D.z), color: 0xef4444 });
  } else if (comp.type === 'gnd') {
    pins.push({ id: 'gnd', name: 'GND', pos: new THREE.Vector3(pos3D.x, pos3D.y + 0.03, pos3D.z), color: 0x22c55e });
  } else if (comp.type === 'ldr_module') {
    pins.push({ id: 'vcc', name: 'VCC', pos: new THREE.Vector3(pos3D.x + 0.10, pos3D.y + 0.03, pos3D.z - 0.04), color: 0xef4444 });
    pins.push({ id: 'gnd', name: 'GND', pos: new THREE.Vector3(pos3D.x + 0.10, pos3D.y + 0.03, pos3D.z), color: 0x09090b });
    pins.push({ id: 'ao', name: 'AO', pos: new THREE.Vector3(pos3D.x + 0.10, pos3D.y + 0.03, pos3D.z + 0.04), color: 0x38bdf8 });
  } else if (comp.type === 'mq2_sensor') {
    pins.push({ id: 'vcc', name: 'VCC', pos: new THREE.Vector3(pos3D.x + 0.10, pos3D.y + 0.03, pos3D.z - 0.06), color: 0xef4444 });
    pins.push({ id: 'gnd', name: 'GND', pos: new THREE.Vector3(pos3D.x + 0.10, pos3D.y + 0.03, pos3D.z - 0.02), color: 0x09090b });
    pins.push({ id: 'ao', name: 'AO', pos: new THREE.Vector3(pos3D.x + 0.10, pos3D.y + 0.03, pos3D.z + 0.02), color: 0x38bdf8 });
  } else if (comp.type === 'dc_source') {
    pins.push({ id: 'pos', name: 'VCC +', pos: new THREE.Vector3(pos3D.x - 0.05, pos3D.y + 0.03, pos3D.z), color: 0xef4444 });
    pins.push({ id: 'neg', name: 'GND -', pos: new THREE.Vector3(pos3D.x + 0.05, pos3D.y + 0.03, pos3D.z), color: 0x22c55e });
  } else {
    pins.push({ id: '1', name: 'T1', pos: new THREE.Vector3(pos3D.x - 0.05, pos3D.y + 0.03, pos3D.z), color: 0xef4444 });
    pins.push({ id: '2', name: 'T2', pos: new THREE.Vector3(pos3D.x + 0.05, pos3D.y + 0.03, pos3D.z), color: 0x22c55e });
  }
  return pins;
}

export default function ThreeCharacterWorld({
  activeScene = 'classroom',
  sunlight = 800,
  temperature = 32,
  clouds = 0,
  timeOfDay = '10:30 AM',
  activeWeather = 'Sunny',
  voltage = 4.98,
  current = 0.48,
  power = 2.50,
  isRunning = true,
  placedComponents = [],
  setPlacedComponents = null,
  wires = [],
  setWires = null,
  failureReport = null,
  environmentMode = 'clean', // 'clean' (Workbench Focus) | 'outdoor' (Simulate Weather)
  setEnvironmentMode = null,
  onTelemetryUpdate = null,
  currentLang = 'en',
  activeCategory = 'All',
  setActiveCategory = null
}) {
  const mountRef = useRef(null);

  // Graphics Quality Preset: 'LOW' | 'MEDIUM' | 'HIGH' | 'ULTRA'
  const [graphicsQuality, setGraphicsQuality] = useState('HIGH');
  // Camera Mode: 'fpp' | 'tpp' | 'orbit'
  const [cameraMode, setCameraMode] = useState('fpp');
  // Volumetric Sun Rays Toggle
  const [sunRaysEnabled, setSunRaysEnabled] = useState(true);
  
  // Interactive inspection modal & Pointer Lock look state
  const [interactTarget, setInteractTarget] = useState(null);
  const [activeModal, setActiveModal] = useState(null);
  const [isPointerLocked, setIsPointerLocked] = useState(false);

  // 3D In-World Wiring & Placement State (Drag-to-Wire & Custom Waypoint Path)
  const [is3DWiringMode, setIs3DWiringMode] = useState(false);
  const [wire3DStart, setWire3DStart] = useState(null); // { compId, pinId, pinName, pos3D }
  const [wiringMessage, setWiringMessage] = useState('');

  // Live Drag-to-Wire & Path Routing References
  const dragWireRef = useRef({
    active: false,
    startPin: null, // { compId, compName, pinId, pinName, pos3D }
    waypoints: [],  // array of THREE.Vector3
    currentHit: null,
    snapPin: null,
    isDragStarted: false
  });
  const liveDragWireMeshRef = useRef(null);
  const snapHaloMeshRef = useRef(null);

  // 3D In-World Component Selection, Drag & Drop, and Deletion
  const [selected3DComp, setSelected3DComp] = useState(null);
  const [is3DDragging, setIs3DDragging] = useState(false);
  const selected3DCompRef = useRef(null);
  const is3DDraggingRef = useRef(false);

  useEffect(() => { selected3DCompRef.current = selected3DComp; }, [selected3DComp]);
  useEffect(() => { is3DDraggingRef.current = is3DDragging; }, [is3DDragging]);

  // Dynamic Workbench / Tabletop Positioning (Moveable anywhere by user)
  const [tablePos, setTablePos] = useState(() => {
    return activeScene === 'farm' ? { x: -3.2, y: 0.85, z: 1.5 } : { x: 0, y: 0.85, z: 0.35 };
  });
  const tablePosRef = useRef(tablePos);
  useEffect(() => { tablePosRef.current = tablePos; }, [tablePos]);

  useEffect(() => {
    if (activeScene === 'farm' && tablePos.x === 0 && tablePos.z === 0.35) {
      setTablePos({ x: -3.2, y: 0.85, z: 1.5 });
    }
  }, [activeScene]);

  const [isRepositioningTable, setIsRepositioningTable] = useState(false);
  const isRepositioningTableRef = useRef(false);
  useEffect(() => { isRepositioningTableRef.current = isRepositioningTable; }, [isRepositioningTable]);

  // Dynamic Breadboard Offset & Rotation (Moveable / Placeable anytime)
  const [breadboardOffset, setBreadboardOffset] = useState({ x: 0.0, z: 0.35, rot: 0 });
  const breadboardOffsetRef = useRef(breadboardOffset);
  useEffect(() => { breadboardOffsetRef.current = breadboardOffset; }, [breadboardOffset]);

  // Live Component Drag & Placement Mode
  const [pendingPlacementPart, setPendingPlacementPart] = useState(null);
  const pendingPlacementPartRef = useRef(null);
  useEffect(() => { pendingPlacementPartRef.current = pendingPlacementPart; }, [pendingPlacementPart]);
  const placementGhostRef = useRef(null);

  // Sample Circuits Menu Toggle & Handler
  const [showSampleMenu, setShowSampleMenu] = useState(false);
  const handleLoadSampleCircuit = (circuit) => {
    if (setPlacedComponents) {
      setPlacedComponents(circuit.components);
    }
    if (setWires) {
      setWires(circuit.wires);
    }
    setShowSampleMenu(false);
    setWiringMessage(`Loaded "${circuit.name}" with full pre-routed wiring!`);
    setTimeout(() => setWiringMessage(''), 3500);
  };

  const tableGroupRef = useRef(null);

  const handleRotateSelected3D = () => {
    if (!selected3DComp) return;
    if (selected3DComp.isBreadboard) {
      setBreadboardOffset((prev) => ({ ...prev, rot: (prev.rot + Math.PI / 2) % (Math.PI * 2) }));
      setWiringMessage('Rotated Solderless Breadboard by 90°.');
      setTimeout(() => setWiringMessage(''), 2500);
      return;
    }
    if (!setPlacedComponents) return;
    const targetId = selected3DComp.id;
    setPlacedComponents((prev) =>
      prev.map((c) => (c.id === targetId ? { ...c, rotation: ((c.rotation || 0) + 90) % 360 } : c))
    );
    setSelected3DComp((prev) => (prev ? { ...prev, rotation: ((prev.rotation || 0) + 90) % 360 } : null));
    setWiringMessage(`Rotated "${selected3DComp.label}" by 90° on the workbench.`);
    setTimeout(() => setWiringMessage(''), 2500);
  };

  const handleDeleteSelected3D = () => {
    if (!selected3DComp) return;
    if (selected3DComp.isBreadboard) {
      setBreadboardOffset({ x: -999, z: -999, rot: 0 });
      setSelected3DComp(null);
      setIs3DDragging(false);
      setWiringMessage('Removed breadboard. Click "+ Breadboard" to place a new one anytime.');
      setTimeout(() => setWiringMessage(''), 2500);
      return;
    }
    if (!setPlacedComponents) return;
    const targetId = selected3DComp.id;
    setPlacedComponents((prev) => prev.filter((c) => c.id !== targetId));
    if (setWires) {
      setWires((prev) => prev.filter((w) => w.fromComp !== targetId && w.toComp !== targetId));
    }
    setWiringMessage(`Deleted "${selected3DComp.label}" and detached all wires from the 3D world.`);
    setSelected3DComp(null);
    setIs3DDragging(false);
    setTimeout(() => setWiringMessage(''), 2500);
  };

  const handleAddBreadboard = () => {
    setBreadboardOffset({ x: 0, z: 0.35, rot: 0 });
    setWiringMessage('830-Point Solderless Breadboard placed on workbench!');
    setTimeout(() => setWiringMessage(''), 3000);
  };

  // Refs to avoid stale closures in event listeners & animation render loop
  const activeWeatherRef = useRef(activeWeather);
  const isRunningRef = useRef(isRunning);
  const activeSceneRef = useRef(activeScene);
  const voltageRef = useRef(voltage);
  const environmentModeRef = useRef(environmentMode);
  const is3DWiringModeRef = useRef(is3DWiringMode);
  const wire3DStartRef = useRef(wire3DStart);
  const interactTargetRef = useRef(null);
  const pointerCoordRef = useRef({ x: 0, y: 0 });
  const dismissedInspectIdRef = useRef(null);
  const activeModalRef = useRef(activeModal);
  const lastHoverMouseRef = useRef(null);

  useEffect(() => { activeWeatherRef.current = activeWeather; }, [activeWeather]);
  useEffect(() => { isRunningRef.current = isRunning; }, [isRunning]);
  useEffect(() => { activeSceneRef.current = activeScene; }, [activeScene]);
  useEffect(() => { voltageRef.current = voltage; }, [voltage]);
  useEffect(() => { environmentModeRef.current = environmentMode; }, [environmentMode]);
  useEffect(() => { is3DWiringModeRef.current = is3DWiringMode; }, [is3DWiringMode]);
  useEffect(() => { wire3DStartRef.current = wire3DStart; }, [wire3DStart]);
  useEffect(() => { activeModalRef.current = activeModal; }, [activeModal]);

  // Engine Instances
  const lightingRef = useRef(null);
  const physicsRef = useRef(new PhysicsEngine());
  const envSimRef = useRef(new EnvironmentSimulation({
    sunlight, temperature, clouds, timeOfDay
  }));

  // Three.js Scene References
  const sceneRef = useRef(null);
  const rendererRef = useRef(null);
  const cameraRef = useRef(null);
  const envGroupRef = useRef(null);
  const componentsGroupRef = useRef(null);
  const wiresGroupRef = useRef(null);
  const interactive3DPinsGroupRef = useRef(null);
  const benchLampRef = useRef(null);
  const componentsList = useRef([]);

  // Animated Actuator & Atmosphere Meshes
  const animatedServosRef = useRef([]);
  const animatedMotorsRef = useRef([]);
  const waterSprayParticlesRef = useRef(null);
  const rainSystemRef = useRef(null);
  const stormCloudsGroupRef = useRef(null);
  const splashSystemRef = useRef(null);
  const tableBulbsMeshRef = useRef([]);

  // Control Keys & Mouse Input
  const keys = useRef({
    w: false, a: false, s: false, d: false,
    shift: false, space: false, c: false, e: false
  });
  const isMouseDown = useRef(false);
  const mousePos = useRef({ x: 0, y: 0 });
  const cameraRotation = useRef(new THREE.Euler(0, 0, 0, 'YXZ'));

  // Sync Camera Mode with Physics Engine
  useEffect(() => {
    physicsRef.current.cameraMode = cameraMode;
    if (cameraMode === 'orbit' && document.pointerLockElement) {
      document.exitPointerLock?.();
    }
  }, [cameraMode]);

  // Release pointer lock automatically when modals or interactive tools open
  useEffect(() => {
    if ((activeModal || is3DWiringMode || pendingPlacementPart || isRepositioningTable) && document.pointerLockElement) {
      document.exitPointerLock?.();
    }
  }, [activeModal, is3DWiringMode, pendingPlacementPart, isRepositioningTable]);

  // Sync Graphics Quality with Lighting Engine
  useEffect(() => {
    if (lightingRef.current) {
      lightingRef.current.setQualityPreset(graphicsQuality);
    }
  }, [graphicsQuality]);

  // Handle Clean Workbench Lighting Mode vs Outdoor Weather Simulation
  useEffect(() => {
    if (benchLampRef.current) {
      benchLampRef.current.intensity = environmentMode === 'clean' ? 2.8 : 0.0;
    }
    if (lightingRef.current) {
      if (environmentMode === 'clean') {
        lightingRef.current.setSunRaysEnabled(false);
      } else {
        lightingRef.current.setSunRaysEnabled(sunRaysEnabled);
      }
    }
  }, [environmentMode, sunRaysEnabled]);

  // Update Environment Simulation Inputs
  useEffect(() => {
    const sim = envSimRef.current;
    sim.sunlight = sunlight;
    sim.temperature = temperature;
    sim.clouds = clouds;
    sim.timeOfDay = timeOfDay;
    sim.rainRate = activeWeather === 'Rainy' ? 45 : 0;
    sim.soilMoisture = activeWeather === 'Rainy' ? 85 : 35;

    if (onTelemetryUpdate) {
      const snap = sim.getTelemetrySnapshot();
      onTelemetryUpdate(snap);
    }
  }, [sunlight, temperature, clouds, timeOfDay, activeWeather, onTelemetryUpdate]);

  // When user chooses dynamic weather, ensure outdoor mode is enabled
  useEffect(() => {
    if (activeWeather === 'Rainy' || activeWeather === 'Evening' || activeWeather === 'Night' || activeWeather === 'Cloudy') {
      setEnvironmentMode('outdoor');
    }
  }, [activeWeather]);

  // Interactive Drag & Place for new components chosen from library
  const handleAddPart3D = (catalogItem) => {
    setPendingPlacementPart({
      ...catalogItem,
      rotation: 0
    });
    setWiringMessage(`Aim on table or breadboard & CLICK to place "${catalogItem.label}" • [R] to Rotate • [Esc] to Cancel`);
  };

  // Primary Three.js Engine Lifecycle
  useEffect(() => {
    const currentMount = mountRef.current;
    if (!currentMount) return;

    const width = currentMount.clientWidth || window.innerWidth || 1280;
    const height = currentMount.clientHeight || window.innerHeight || 720;

    // 1. Scene & Renderer with PBR Configuration
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    currentMount.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // 2. Camera Setup (Perspective 55° FOV)
    const camera = new THREE.PerspectiveCamera(55, width / height, 0.1, 500);
    camera.position.set(0, 1.6, 2.7);
    cameraRef.current = camera;

    // 3. Initialize Realistic Lighting Engine
    const lighting = new RealisticLighting(scene, renderer);
    lightingRef.current = lighting;
    lighting.setQualityPreset(graphicsQuality);

    // 4. Modular Environment Scenario Group
    const envGroup = new THREE.Group();
    scene.add(envGroup);
    envGroupRef.current = envGroup;

    // 5. Workbench (Table) Construction
    const tableGroup = new THREE.Group();
    const tableMat = createWoodMaterial();
    const tableTop = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.08, 2.2), tableMat);
    tableTop.position.set(0, 0.85, 0.35);
    tableTop.castShadow = true;
    tableTop.receiveShadow = true;
    tableGroup.add(tableTop);

    // Table legs with chrome metal trim
    const legMat = createMetalMaterial({ type: 'steel', roughness: 0.35 });
    for (const [lx, lz] of [[-2.0, -0.6], [2.0, -0.6], [-2.0, 1.3], [2.0, 1.3]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.85, 16), legMat);
      leg.position.set(lx, 0.425, lz);
      leg.castShadow = true;
      tableGroup.add(leg);
    }
    scene.add(tableGroup);
    tableGroupRef.current = tableGroup;
    tableGroup.position.set(tablePos.x, tablePos.y - 0.85, tablePos.z - 0.35);

    // 6. Overhead Studio Workbench Lighting Rig & Clean 6500K Inspection Spotlight
    const barMat = createMetalMaterial({ type: 'steel', roughness: 0.2 });
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 3.6, 12), barMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 2.25, 0.35);
    tableGroup.add(bar);

    for (const px of [-1.8, 1.8]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.45, 12), barMat);
      pole.position.set(px, 1.52, 0.35);
      tableGroup.add(pole);
    }

    // Direct Daylight Workbench Inspection Lamp (Activated during Clean Workbench Mode)
    const benchLamp = new THREE.SpotLight(0xffffff, 2.8, 8.0, Math.PI / 2.8, 0.35, 1.2);
    benchLamp.position.set(0, 2.65, 0.35);
    benchLamp.target.position.set(0, 0.90, 0.35);
    benchLamp.castShadow = true;
    tableGroup.add(benchLamp);
    tableGroup.add(benchLamp.target);
    benchLampRef.current = benchLamp;

    // 3 Studio Pendant Work Lamps with glowing filaments
    tableBulbsMeshRef.current = [];
    for (const bx of [-1.2, 0, 1.2]) {
      const shade = new THREE.Mesh(
        new THREE.ConeGeometry(0.16, 0.18, 16, 1, true),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3, side: THREE.DoubleSide })
      );
      shade.position.set(bx, 2.12, 0.35);
      tableGroup.add(shade);

      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.04, 16, 16),
        new THREE.MeshStandardMaterial({
          color: 0xffedd5,
          emissive: 0xfbbf24,
          emissiveIntensity: 2.2,
          roughness: 0.1
        })
      );
      bulb.position.set(bx, 2.05, 0.35);
      tableGroup.add(bulb);
      tableBulbsMeshRef.current.push(bulb);

      const bulbLight = new THREE.PointLight(0xffedd5, 1.8, 4.0, 1.5);
      bulbLight.position.set(bx, 2.02, 0.35);
      bulbLight.castShadow = false;
      tableGroup.add(bulbLight);
    }

    // 7. Realistic Overhead Storm Clouds & Dynamic Rain Drops System
    const stormClouds = new THREE.Group();
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.95,
      metalness: 0.1,
      flatShading: true,
      transparent: true,
      opacity: 0.92
    });

    const cloudPuffs = [
      { x: -8, y: 15, z: -4, sx: 9, sy: 3.5, sz: 8 },
      { x: 3,  y: 16, z: 2,  sx: 11, sy: 4.2, sz: 10 },
      { x: -2, y: 15.5, z: -10, sx: 13, sy: 4.0, sz: 11 },
      { x: 10, y: 14.8, z: -6,  sx: 8,  sy: 3.2, sz: 8 }
    ];
    cloudPuffs.forEach((p) => {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(1.0, 1), cloudMat);
      puff.position.set(p.x, p.y, p.z);
      puff.scale.set(p.sx, p.sy, p.sz);
      stormClouds.add(puff);
    });
    scene.add(stormClouds);
    stormCloudsGroupRef.current = stormClouds;

    // Linear Rain Streaks
    const rainCount = 2800;
    const rainPositions = new Float32Array(rainCount * 6);
    for (let i = 0; i < rainCount; i++) {
      const rx = (Math.random() - 0.5) * 36;
      const ry = 1.0 + Math.random() * 16.0;
      const rz = (Math.random() - 0.5) * 36;
      rainPositions[i * 6] = rx;
      rainPositions[i * 6 + 1] = ry;
      rainPositions[i * 6 + 2] = rz;
      rainPositions[i * 6 + 3] = rx + 0.04;
      rainPositions[i * 6 + 4] = ry - 0.70;
      rainPositions[i * 6 + 5] = rz;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
    const rainMat = new THREE.LineBasicMaterial({
      color: 0xa5d8ff,
      transparent: true,
      opacity: 0.85,
      depthWrite: false
    });
    const rainLines = new THREE.LineSegments(rainGeo, rainMat);
    scene.add(rainLines);
    rainSystemRef.current = rainLines;

    // Concentric Rain Splash Ripple Disks
    const splashCount = 45;
    const splashMeshes = [];
    const splashGeo = new THREE.RingGeometry(0.04, 0.09, 16);
    splashGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < splashCount; i++) {
      const sMat = new THREE.MeshBasicMaterial({
        color: 0xbfdbfe,
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide
      });
      const sRing = new THREE.Mesh(splashGeo, sMat);
      sRing.position.set((Math.random() - 0.5) * 22, 0.02, (Math.random() - 0.5) * 22);
      sRing.userData = { life: Math.random() * 0.7, maxLife: 0.7 };
      scene.add(sRing);
      splashMeshes.push(sRing);
    }
    splashSystemRef.current = splashMeshes;

    // 8. Component, Wire & Interactive Pin Groups (Attached directly to Workbench)
    const compGroup = new THREE.Group();
    tableGroup.add(compGroup);
    componentsGroupRef.current = compGroup;

    const wireGroup = new THREE.Group();
    tableGroup.add(wireGroup);
    wiresGroupRef.current = wireGroup;

    const pinsGroup = new THREE.Group();
    tableGroup.add(pinsGroup);
    interactive3DPinsGroupRef.current = pinsGroup;

    // 8c. Holographic Ghost Preview for Live Drag & Place
    const ghostGeo = new THREE.BoxGeometry(0.28, 0.05, 0.20);
    const ghostMat = new THREE.MeshBasicMaterial({
      color: 0x10b981,
      wireframe: true,
      transparent: true,
      opacity: 0.85
    });
    const ghostMesh = new THREE.Mesh(ghostGeo, ghostMat);
    ghostMesh.visible = false;
    tableGroup.add(ghostMesh);
    placementGhostRef.current = ghostMesh;

    // 8d. Dynamic 3D Live Drag-to-Wire Preview Tube & Magnetic Snap Halo
    const liveWireMat = new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      roughness: 0.3,
      metalness: 0.2,
      emissive: 0x15803d,
      emissiveIntensity: 0.7
    });
    const dummyCurve = new THREE.LineCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.01, 0, 0));
    const liveWireGeo = new THREE.TubeGeometry(dummyCurve, 4, 0.008, 8, false);
    const liveWireMesh = new THREE.Mesh(liveWireGeo, liveWireMat);
    liveWireMesh.visible = false;
    tableGroup.add(liveWireMesh);
    liveDragWireMeshRef.current = liveWireMesh;

    const haloGeo = new THREE.RingGeometry(0.024, 0.046, 24);
    haloGeo.rotateX(-Math.PI / 2);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.95
    });
    const snapHalo = new THREE.Mesh(haloGeo, haloMat);
    snapHalo.visible = false;
    tableGroup.add(snapHalo);
    snapHaloMeshRef.current = snapHalo;

    // 9. Tabletop Photo Snapshot Function
    const captureTabletopPhoto = () => {
      try {
        if (renderer && scene) {
          const renW = renderer.domElement.width || 1280;
          const renH = renderer.domElement.height || 720;
          const tableCam = new THREE.PerspectiveCamera(48, renW / renH, 0.1, 100);
          tableCam.position.set(0, 3.1, 2.85);
          tableCam.lookAt(0, 0.90, 0.28);

          renderer.render(scene, tableCam);
          const dataUrl = renderer.domElement.toDataURL('image/jpeg', 0.95);

          if (camera) {
            renderer.render(scene, camera);
          }
          if (dataUrl && dataUrl.length > 500) {
            return dataUrl;
          }
        }
      } catch (err) {
        console.warn('WebGL capture error, falling back to procedural snapshot:', err);
      }
      return generateProceduralTabletopSnapshot({
        placedComponents,
        wires,
        activeScene,
        activeWeather,
        voltage,
        current,
        power,
        sunlight,
        temperature,
        isRunning
      });
    };
    window.__capture3DTabletopSnapshot = captureTabletopPhoto;

    // 10. Direct 3D Raycasting, Dynamic Drag-to-Wire & Custom Routing Handlers
    const updateLiveWireGeometry = (hitPoint, targetPin = null) => {
      const state = dragWireRef.current;
      if (!state.active || !state.startPin || !liveDragWireMeshRef.current) return;

      const start = new THREE.Vector3(state.startPin.pos3D.x, state.startPin.pos3D.y + 0.012, state.startPin.pos3D.z);
      const end = targetPin
        ? new THREE.Vector3(targetPin.pos3D.x, targetPin.pos3D.y + 0.012, targetPin.pos3D.z)
        : new THREE.Vector3(hitPoint.x, (hitPoint.y !== undefined ? hitPoint.y : 0.895) + 0.012, hitPoint.z);

      const points = [start];
      if (state.waypoints && state.waypoints.length > 0) {
        state.waypoints.forEach((wp) => points.push(wp.clone()));
      } else {
        const dist = start.distanceTo(end);
        const sag = Math.min(0.12, 0.025 + dist * 0.06);
        const mid = new THREE.Vector3(
          (start.x + end.x) / 2,
          Math.max(start.y, end.y) + sag,
          (start.z + end.z) / 2
        );
        points.push(mid);
      }
      points.push(end);

      try {
        const curve = new THREE.CatmullRomCurve3(points);
        const segs = Math.max(20, points.length * 10);
        const tubeGeo = new THREE.TubeGeometry(curve, segs, 0.008, 8, false);
        liveDragWireMeshRef.current.geometry.dispose();
        liveDragWireMeshRef.current.geometry = tubeGeo;
        liveDragWireMeshRef.current.material.color.setHex(targetPin ? 0xf59e0b : 0x22c55e);
        liveDragWireMeshRef.current.material.emissive.setHex(targetPin ? 0xd97706 : 0x15803d);
        liveDragWireMeshRef.current.visible = true;
      } catch (err) {
        // Ignored fallback
      }

      if (targetPin && snapHaloMeshRef.current) {
        snapHaloMeshRef.current.position.set(targetPin.pos3D.x, targetPin.pos3D.y + 0.005, targetPin.pos3D.z);
        snapHaloMeshRef.current.visible = true;
      } else if (snapHaloMeshRef.current) {
        snapHaloMeshRef.current.visible = false;
      }
    };

    const completeWireConnection = (targetPin) => {
      const start = dragWireRef.current.startPin;
      if (!start || !targetPin) return;

      if (start.compId === targetPin.compId && start.pinId === targetPin.pinId) {
        setWiringMessage('Cannot connect a pin to itself.');
        return;
      }

      const waypoints = dragWireRef.current.waypoints.map((wp) => ({
        x: Number(wp.x.toFixed(3)),
        y: Number((wp.y || 0.895).toFixed(3)),
        z: Number(wp.z.toFixed(3))
      }));

      if (setWires) {
        const newWire = {
          id: `wire_${Date.now()}`,
          fromComp: start.compId,
          fromPin: start.pinId,
          toComp: targetPin.compId,
          toPin: targetPin.pinId,
          color: '#22c55e',
          waypoints: waypoints
        };
        setWires((prev) => [...prev, newWire]);
        setWiringMessage(`✓ Connected wire: ${start.compName} [${start.pinName}] ➔ ${targetPin.compName} [${targetPin.pinName}]!`);
        setTimeout(() => setWiringMessage(''), 3500);
      }

      dragWireRef.current = {
        active: false,
        startPin: null,
        waypoints: [],
        currentHit: null,
        snapPin: null,
        isDragStarted: false
      };
      setWire3DStart(null);
      if (liveDragWireMeshRef.current) liveDragWireMeshRef.current.visible = false;
      if (snapHaloMeshRef.current) snapHaloMeshRef.current.visible = false;
    };

    const handlePinClick3D = (pinData) => {
      if (dragWireRef.current.active) {
        if (dragWireRef.current.startPin.compId !== pinData.compId || dragWireRef.current.startPin.pinId !== pinData.pinId) {
          completeWireConnection(pinData);
        } else {
          dragWireRef.current = { active: false, startPin: null, waypoints: [], currentHit: null, snapPin: null, isDragStarted: false };
          setWire3DStart(null);
          if (liveDragWireMeshRef.current) liveDragWireMeshRef.current.visible = false;
          if (snapHaloMeshRef.current) snapHaloMeshRef.current.visible = false;
          setWiringMessage('Wiring cancelled.');
        }
      } else {
        dragWireRef.current = {
          active: true,
          startPin: pinData,
          waypoints: [],
          currentHit: pinData.pos3D.clone(),
          snapPin: null,
          isDragStarted: true
        };
        setWire3DStart(pinData);
        setWiringMessage(`⚡ Drag wire from ${pinData.compName} [${pinData.pinName}] to target pin, or click table to add path bends.`);
        updateLiveWireGeometry(pinData.pos3D);
      }
    };

    // Helper: extract aimed 3D component or breadboard from raycaster hits
    const findComponentFromHits = (hits, maxDist = 5.0) => {
      if (!hits || hits.length === 0) return null;
      const firstHit = hits[0];
      if (firstHit.distance >= maxDist) return null;
      let curr = firstHit.object;
      while (curr && !curr.userData?.compData && !curr.userData?.isBreadboard && curr.parent) {
        curr = curr.parent;
      }
      if (curr?.userData?.isBreadboard) {
        return {
          id: 'breadboard_main',
          type: 'breadboard',
          name: '830-Point Solderless Breadboard',
          label: '830-Point Solderless Breadboard',
          category: 'Prototyping',
          val: '830 Tie-Points',
          isBreadboard: true
        };
      }
      return curr?.userData?.compData || null;
    };

    const getRaycastNdc = (e) => {
      if (document.pointerLockElement === renderer.domElement) {
        return new THREE.Vector2(0, 0);
      }
      const rect = renderer.domElement.getBoundingClientRect();
      return new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
    };

    // Keyboard controls
    const onKeyDown = (e) => {
      // Do not capture hotkeys when user is typing in search/inputs
      if (
        e.target &&
        (e.target.tagName === 'INPUT' ||
          e.target.tagName === 'TEXTAREA' ||
          e.target.tagName === 'SELECT' ||
          e.target.isContentEditable)
      ) {
        return;
      }

      const k = e.key.toLowerCase();
      if (k === 'w' || e.code === 'ArrowUp') keys.current.w = true;
      if (k === 'a' || e.code === 'ArrowLeft') keys.current.a = true;
      if (k === 's' || e.code === 'ArrowDown') keys.current.s = true;
      if (k === 'd' || e.code === 'ArrowRight') keys.current.d = true;
      if (e.shiftKey) keys.current.shift = true;
      if (e.code === 'Space') keys.current.space = true;
      if (k === 'c') {
        keys.current.c = !keys.current.c;
        physicsRef.current.player.isCrouching = keys.current.c;
      }
      if (k === 'e') {
        if (activeModalRef.current) {
          setActiveModal(null);
          return;
        }
        let target = interactTargetRef.current;
        // Fallback immediate raycast in case user moved pointer directly onto component before next frame
        if (!target && camera && componentsGroupRef.current?.children.length > 0) {
          const ray = new THREE.Raycaster();
          const ndc = (document.pointerLockElement === renderer.domElement || physicsRef.current?.cameraMode === 'fpp')
            ? new THREE.Vector2(0, 0)
            : new THREE.Vector2(pointerCoordRef.current.x, pointerCoordRef.current.y);
          ray.setFromCamera(ndc, camera);
          target = findComponentFromHits(ray.intersectObjects(componentsGroupRef.current.children, true), 5.0);
          if (!target && document.pointerLockElement !== renderer.domElement) {
            ray.setFromCamera(new THREE.Vector2(pointerCoordRef.current.x, pointerCoordRef.current.y), camera);
            target = findComponentFromHits(ray.intersectObjects(componentsGroupRef.current.children, true), 5.0);
          }
        }
        if (target) {
          if (document.pointerLockElement === renderer.domElement) {
            document.exitPointerLock?.();
          }
          setActiveModal(target);
        }
      }
      if (k === 'r') {
        if (pendingPlacementPartRef.current) {
          setPendingPlacementPart((prev) => prev ? { ...prev, rotation: ((prev.rotation || 0) + 90) % 360 } : null);
          setWiringMessage(`Rotated "${pendingPlacementPartRef.current.label}" by 90°.`);
          setTimeout(() => setWiringMessage(''), 2000);
        } else if (selected3DCompRef.current) {
          handleRotateSelected3D();
        }
      }
      if (k === '1') setCameraMode('fpp');
      if (k === '2') setCameraMode('tpp');
      if (k === '3') setCameraMode('orbit');
      if (k === 'backspace') {
        if (dragWireRef.current.active && dragWireRef.current.waypoints.length > 0) {
          dragWireRef.current.waypoints.pop();
          setWiringMessage(`Removed last waypoint bend. Remaining bends: ${dragWireRef.current.waypoints.length}`);
          updateLiveWireGeometry(dragWireRef.current.currentHit || dragWireRef.current.startPin.pos3D);
        }
      }
      if (e.key === 'Escape') {
        if (activeModalRef.current) {
          setActiveModal(null);
          return;
        }
        if (dragWireRef.current.active) {
          dragWireRef.current = { active: false, startPin: null, waypoints: [], currentHit: null, snapPin: null, isDragStarted: false };
          setWire3DStart(null);
          if (liveDragWireMeshRef.current) liveDragWireMeshRef.current.visible = false;
          if (snapHaloMeshRef.current) snapHaloMeshRef.current.visible = false;
          setWiringMessage('Wiring cancelled.');
        }
        wire3DStartRef.current = null;
        setWire3DStart(null);
        setWiringMessage('');
        setIs3DWiringMode(false);
        if (pendingPlacementPartRef.current) {
          setPendingPlacementPart(null);
          if (placementGhostRef.current) placementGhostRef.current.visible = false;
        }
      }
    };

    const onKeyUp = (e) => {
      const k = e.key.toLowerCase();
      if (k === 'w' || e.code === 'ArrowUp') keys.current.w = false;
      if (k === 'a' || e.code === 'ArrowLeft') keys.current.a = false;
      if (k === 's' || e.code === 'ArrowDown') keys.current.s = false;
      if (k === 'd' || e.code === 'ArrowRight') keys.current.d = false;
      if (!e.shiftKey) keys.current.shift = false;
      if (e.code === 'Space') keys.current.space = false;
    };

    let mouseDownPos = { x: 0, y: 0 };
    const onMouseDown = (e) => {
      if (e.button !== 0) return;
      isMouseDown.current = true;
      mousePos.current = { x: e.clientX, y: e.clientY };
      mouseDownPos = { x: e.clientX, y: e.clientY };

      if (camera && renderer && !pendingPlacementPartRef.current && !isRepositioningTableRef.current) {
        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(getRaycastNdc(e), camera);

        // 1. PIN INTERACTION (Instant Drag-to-Wire or Pin Connect)
        if (interactive3DPinsGroupRef.current && interactive3DPinsGroupRef.current.children.length > 0) {
          const pinHits = raycaster.intersectObjects(interactive3DPinsGroupRef.current.children, true);
          if (pinHits.length > 0) {
            let pObj = pinHits[0].object;
            while (pObj && !pObj.userData?.is3DPin && pObj.parent) {
              pObj = pObj.parent;
            }
            if (pObj?.userData?.is3DPin) {
              const clickedPin = pObj.userData;
              if (dragWireRef.current.active) {
                if (dragWireRef.current.startPin.compId !== clickedPin.compId || dragWireRef.current.startPin.pinId !== clickedPin.pinId) {
                  completeWireConnection(clickedPin);
                  return;
                }
              } else {
                dragWireRef.current = {
                  active: true,
                  startPin: clickedPin,
                  waypoints: [],
                  currentHit: clickedPin.pos3D.clone(),
                  snapPin: null,
                  isDragStarted: true
                };
                setWire3DStart(clickedPin);
                setWiringMessage(`⚡ Dragging wire from ${clickedPin.compName} [${clickedPin.pinName}]. Drag to target pin, or click table to add path bends.`);
                updateLiveWireGeometry(clickedPin.pos3D);
                return;
              }
            }
          }
        }

        // 2. If in wiring mode and user clicks empty tabletop surface: Drop a custom waypoint/bend!
        if (dragWireRef.current.active) {
          const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.895);
          const hitPoint = new THREE.Vector3();
          raycaster.ray.intersectPlane(plane, hitPoint);
          if (hitPoint && Math.abs(hitPoint.x) < 2.3 && hitPoint.z > -0.7 && hitPoint.z < 1.5) {
            const wp = new THREE.Vector3(hitPoint.x, 0.895 + 0.015, hitPoint.z);
            dragWireRef.current.waypoints.push(wp);
            setWiringMessage(`Added path bend #${dragWireRef.current.waypoints.length}! Continue to target pin (Backspace: undo bend | Esc: cancel).`);
            updateLiveWireGeometry(hitPoint);
            return;
          }
        }

        // 3. Instant Drag: Detect clicking down directly on a placed component or breadboard
        if (componentsGroupRef.current) {
          const hits = raycaster.intersectObjects(componentsGroupRef.current.children, true);
          if (hits.length > 0) {
            let curr = hits[0].object;
            while (curr && !curr.userData?.compData && !curr.userData?.isBreadboard && curr.parent) {
              curr = curr.parent;
            }
            if (curr?.userData?.isBreadboard) {
              setSelected3DComp({
                id: 'breadboard_main',
                type: 'breadboard',
                label: '830-Point Solderless Breadboard',
                isBreadboard: true,
                val: '830 Tie-Points'
              });
              setIs3DDragging(true);
              return;
            }
            if (curr?.userData?.compData) {
              setSelected3DComp(curr.userData.compData);
              setIs3DDragging(true);
              return;
            }
          }
        }
      }
    };

    const onMouseUp = (e) => {
      if (e.button !== 0) return;
      isMouseDown.current = false;
      const distMoved = Math.hypot(e.clientX - mouseDownPos.x, e.clientY - mouseDownPos.y);

      // Handle placement of new component from library
      if (pendingPlacementPartRef.current && camera && renderer) {
        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(getRaycastNdc(e), camera);
        const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.89);
        const hitPoint = new THREE.Vector3();
        raycaster.ray.intersectPlane(plane, hitPoint);
        if (hitPoint) {
          const item = pendingPlacementPartRef.current;
          if (item.type === 'breadboard') {
            setBreadboardOffset({ x: hitPoint.x, z: hitPoint.z, rot: ((item.rotation || 0) * Math.PI) / 180 });
            setWiringMessage('Solderless Breadboard placed on workbench!');
            setTimeout(() => setWiringMessage(''), 2500);
          } else {
            const cx = Math.max(-1.9, Math.min(1.9, hitPoint.x));
            const cz = Math.max(-0.6, Math.min(1.3, hitPoint.z));
            const newX = Math.round(((cx + 2.0) / 4.0) * 750 + 25);
            const newY = Math.round(((cz + 0.6) / 1.9) * 400 + 30);
            const newComp = {
              id: `${item.type}_${Date.now()}`,
              type: item.type,
              label: item.label,
              category: item.category,
              pins: item.pins,
              x: newX,
              y: newY,
              rotation: item.rotation || 0,
              val: item.val || ''
            };
            if (setPlacedComponents) {
              setPlacedComponents((prev) => [...prev, newComp]);
            }
            setWiringMessage(`Placed "${item.label}" onto workbench!`);
            setTimeout(() => setWiringMessage(''), 2500);
          }
          setPendingPlacementPart(null);
          if (placementGhostRef.current) placementGhostRef.current.visible = false;
          return;
        }
      }

      // If user was dragging an existing component, stop dragging
      if (is3DDraggingRef.current) {
        setIs3DDragging(false);
      }

      // IF DRAG-TO-WIRE WAS ACTIVE:
      if (dragWireRef.current.active) {
        if (dragWireRef.current.snapPin) {
          completeWireConnection(dragWireRef.current.snapPin);
          return;
        }
        if (distMoved > 18) {
          setWiringMessage('Wire path extended! Click on destination pin to complete, or click table to add another bend.');
          return;
        }
      }

      // Stationary click -> 3D Raycasting
      if (distMoved < 6 && camera && renderer) {
        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(getRaycastNdc(e), camera);

        // 0. Click ground while in Reposition Workbench mode
        if (isRepositioningTableRef.current) {
          const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
          const hitGround = new THREE.Vector3();
          raycaster.ray.intersectPlane(groundPlane, hitGround);
          if (hitGround) {
            const clampedX = Math.max(-18, Math.min(18, hitGround.x));
            const clampedZ = Math.max(-18, Math.min(18, hitGround.z));
            setTablePos({ x: clampedX, y: 0.85, z: clampedZ });
            setIsRepositioningTable(false);
            setWiringMessage(`Workbench repositioned to [X: ${clampedX.toFixed(1)}, Z: ${clampedZ.toFixed(1)}]!`);
            setTimeout(() => setWiringMessage(''), 2500);
            return;
          }
        }

        // 1. Check if user clicked an interactive 3D Terminal Pin
        if (interactive3DPinsGroupRef.current && interactive3DPinsGroupRef.current.children.length > 0) {
          const pinHits = raycaster.intersectObjects(interactive3DPinsGroupRef.current.children, true);
          if (pinHits.length > 0) {
            let pObj = pinHits[0].object;
            while (pObj && !pObj.userData?.is3DPin && pObj.parent) {
              pObj = pObj.parent;
            }
            if (pObj?.userData?.is3DPin) {
              handlePinClick3D(pObj.userData);
              return;
            }
          }
        }

        // 2. Check if user clicked a 3D component body or the Breadboard
        if (componentsGroupRef.current) {
          const hits = raycaster.intersectObjects(componentsGroupRef.current.children, true);
          if (hits.length > 0) {
            let curr = hits[0].object;
            while (curr && !curr.userData?.compData && !curr.userData?.isBreadboard && curr.parent) {
              curr = curr.parent;
            }
            if (curr?.userData?.isBreadboard) {
              setSelected3DComp({
                id: 'breadboard_main',
                type: 'breadboard',
                label: '830-Point Solderless Breadboard',
                isBreadboard: true,
                val: '830 Tie-Points'
              });
              return;
            }
            if (curr?.userData?.compData) {
              setSelected3DComp(curr.userData.compData);
              return;
            }
          }
        }

        // 3. Left-click empty canvas in FPP mode -> optionally engage Pointer Lock for 360° continuous look
        if (
          e.target === renderer.domElement &&
          physicsRef.current.cameraMode !== 'orbit' &&
          !is3DWiringModeRef.current &&
          !activeModalRef.current &&
          document.pointerLockElement !== renderer.domElement
        ) {
          renderer.domElement.requestPointerLock?.();
        }
      }
    };

    const onMouseMove = (e) => {
      // If pointer lock is active in 3D world, rotate continuously using movementX/Y
      if (renderer && document.pointerLockElement === renderer.domElement) {
        pointerCoordRef.current = { x: 0, y: 0 };
        if (physicsRef.current.cameraMode !== 'orbit' && !activeModalRef.current) {
          const dx = e.movementX || 0;
          const dy = e.movementY || 0;
          const rot = cameraRotation.current;
          rot.y -= dx * 0.0028;
          rot.x = Math.max(-Math.PI / 2.3, Math.min(Math.PI / 2.3, rot.x - dy * 0.0028));
        }
        return;
      }

      if (renderer) {
        const rect = renderer.domElement.getBoundingClientRect();
        pointerCoordRef.current = {
          x: ((e.clientX - rect.left) / rect.width) * 2 - 1,
          y: -((e.clientY - rect.top) / rect.height) * 2 + 1
        };
      }

      // 0. Live Placement Ghost Follower (Mouse hovering to place new component)
      if (pendingPlacementPartRef.current && placementGhostRef.current && camera && renderer) {
        const rect = renderer.domElement.getBoundingClientRect();
        const rx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const ry = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(new THREE.Vector2(rx, ry), camera);
        const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.89);
        const hitPoint = new THREE.Vector3();
        raycaster.ray.intersectPlane(plane, hitPoint);
        if (hitPoint) {
          placementGhostRef.current.visible = true;
          placementGhostRef.current.position.set(hitPoint.x, 0.905, hitPoint.z);
          placementGhostRef.current.rotation.y = ((pendingPlacementPartRef.current.rotation || 0) * Math.PI) / 180;
        }
      }

      // 0b. LIVE DRAG-TO-WIRE TRACKING WITH MAGNETIC PIN SNAPPING
      if (dragWireRef.current.active && camera && renderer) {
        const rect = renderer.domElement.getBoundingClientRect();
        const rx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const ry = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(new THREE.Vector2(rx, ry), camera);
        const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.895);
        const hitPoint = new THREE.Vector3();
        raycaster.ray.intersectPlane(plane, hitPoint);

        if (hitPoint) {
          let closestPin = null;
          let minPinDist = 0.22;
          if (interactive3DPinsGroupRef.current) {
            interactive3DPinsGroupRef.current.children.forEach((child) => {
              if (child.userData?.is3DPin && child.userData.compId !== dragWireRef.current.startPin.compId) {
                const dist = hitPoint.distanceTo(child.userData.pos3D);
                if (dist < minPinDist) {
                  minPinDist = dist;
                  closestPin = child.userData;
                }
              }
            });
          }

          dragWireRef.current.snapPin = closestPin;
          dragWireRef.current.currentHit = closestPin ? closestPin.pos3D.clone() : hitPoint.clone();
          updateLiveWireGeometry(hitPoint, closestPin);

          if (closestPin) {
            setWiringMessage(`🎯 Snap target: ${closestPin.compName} [${closestPin.pinName}]! Release mouse or click to connect.`);
          }
        }
        return; // Don't orbit camera while dragging wire
      }

      // Real-time Dragging of selected component on Tabletop surface (when left mouse held)
      if (isMouseDown.current && is3DDraggingRef.current && selected3DCompRef.current && camera && renderer) {
        const rect = renderer.domElement.getBoundingClientRect();
        const rx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const ry = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(new THREE.Vector2(rx, ry), camera);
        const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.89);
        const hitPoint = new THREE.Vector3();
        raycaster.ray.intersectPlane(plane, hitPoint);
        if (hitPoint) {
          if (selected3DCompRef.current.isBreadboard) {
            setBreadboardOffset((prev) => ({
              ...prev,
              x: Math.max(-1.8, Math.min(1.8, hitPoint.x)),
              z: Math.max(-0.7, Math.min(1.4, hitPoint.z))
            }));
            return;
          }
          const cx = Math.max(-1.9, Math.min(1.9, hitPoint.x));
          const cz = Math.max(-0.6, Math.min(1.3, hitPoint.z));
          const newX = Math.round(((cx + 2.0) / 4.0) * 750 + 25);
          const newY = Math.round(((cz + 0.6) / 1.9) * 400 + 30);
          if (setPlacedComponents) {
            const targetId = selected3DCompRef.current.id;
            setPlacedComponents((prev) =>
              prev.map((c) => (c.id === targetId ? { ...c, x: newX, y: newY } : c))
            );
          }
        }
        return; // Don't rotate camera while dragging component!
      }

      if (physicsRef.current.cameraMode === 'orbit') {
        if (!isMouseDown.current) {
          lastHoverMouseRef.current = null;
          return;
        }
        const dx = e.clientX - mousePos.current.x;
        const dy = e.clientY - mousePos.current.y;
        mousePos.current = { x: e.clientX, y: e.clientY };
        physicsRef.current.orbitTheta -= dx * 0.008;
        physicsRef.current.orbitPhi = Math.max(0.1, Math.min(Math.PI / 2 - 0.05, physicsRef.current.orbitPhi - dy * 0.008));
      } else {
        // Free mouse-look: always rotates camera smoothly as mouse moves over 3D viewport (no left-button hold required)
        const canFreeLook =
          renderer &&
          (e.target === renderer.domElement || isMouseDown.current) &&
          !activeModalRef.current &&
          !is3DWiringModeRef.current &&
          !pendingPlacementPartRef.current &&
          !isRepositioningTableRef.current &&
          !is3DDraggingRef.current &&
          !dragWireRef.current.active;

        if (!canFreeLook) {
          lastHoverMouseRef.current = null;
          return;
        }

        if (!lastHoverMouseRef.current) {
          lastHoverMouseRef.current = { x: e.clientX, y: e.clientY };
          mousePos.current = { x: e.clientX, y: e.clientY };
          return;
        }

        const dx = e.clientX - lastHoverMouseRef.current.x;
        const dy = e.clientY - lastHoverMouseRef.current.y;
        lastHoverMouseRef.current = { x: e.clientX, y: e.clientY };
        mousePos.current = { x: e.clientX, y: e.clientY };

        const rot = cameraRotation.current;
        rot.y -= dx * 0.0038;
        rot.x = Math.max(-Math.PI / 2.3, Math.min(Math.PI / 2.3, rot.x - dy * 0.0038));
      }
    };

    const onWheel = (e) => {
      if (physicsRef.current.cameraMode === 'orbit') {
        e.preventDefault();
        physicsRef.current.orbitRadius = Math.max(1.2, Math.min(5.5, physicsRef.current.orbitRadius + e.deltaY * 0.003));
      }
    };

    const dom = renderer.domElement;
    const onPointerLockChange = () => {
      setIsPointerLocked(document.pointerLockElement === dom);
      lastHoverMouseRef.current = null;
    };
    const onMouseLeaveCanvas = () => {
      lastHoverMouseRef.current = null;
    };

    const onContextMenu = (e) => {
      e.preventDefault();
      if (dragWireRef.current.active) {
        if (dragWireRef.current.waypoints.length > 0) {
          dragWireRef.current.waypoints.pop();
          setWiringMessage(`Removed last waypoint bend. Remaining bends: ${dragWireRef.current.waypoints.length}`);
          updateLiveWireGeometry(dragWireRef.current.currentHit || dragWireRef.current.startPin.pos3D);
        } else {
          dragWireRef.current = { active: false, startPin: null, waypoints: [], currentHit: null, snapPin: null, isDragStarted: false };
          setWire3DStart(null);
          if (liveDragWireMeshRef.current) liveDragWireMeshRef.current.visible = false;
          if (snapHaloMeshRef.current) snapHaloMeshRef.current.visible = false;
          setWiringMessage('Wiring cancelled.');
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    dom.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('mousemove', onMouseMove);
    dom.addEventListener('mouseleave', onMouseLeaveCanvas);
    dom.addEventListener('wheel', onWheel, { passive: false });
    dom.addEventListener('contextmenu', onContextMenu);
    document.addEventListener('pointerlockchange', onPointerLockChange);

    // 11. Physics & Animation Render Loop
    let animId;
    let lastTime = performance.now();

    const animate = (time) => {
      animId = requestAnimationFrame(animate);

      const dt = Math.min((time - lastTime) / 1000, 0.1);
      lastTime = time;

      // Pulse Magnetic Snap Halo when Target Pin is hovered
      if (snapHaloMeshRef.current && snapHaloMeshRef.current.visible) {
        const pulse = 1.0 + Math.sin(time * 0.008) * 0.2;
        snapHaloMeshRef.current.scale.set(pulse, pulse, 1);
      }

      // Update Player Physics Movement
      try {
        if (physicsRef.current) {
          physicsRef.current.updatePlayer(dt, keys.current, cameraRotation.current);
          if (camera) {
            physicsRef.current.updateCamera(camera, cameraRotation.current);
          }
        }
      } catch (err) {
        console.warn('Physics loop error:', err);
      }

      // Check Direct Pointer/Crosshair Aiming at 3D Tabletop Components
      if (camera && componentsGroupRef.current && componentsGroupRef.current.children.length > 0) {
        const raycaster = new THREE.Raycaster();
        const isLocked = document.pointerLockElement === renderer.domElement;
        const isFpp = physicsRef.current?.cameraMode === 'fpp';

        // In FPP mode (or pointer-locked), check center crosshair (0,0) first; if not locked, fallback to cursor pointer
        const primaryPos = (isFpp || isLocked)
          ? new THREE.Vector2(0, 0)
          : new THREE.Vector2(pointerCoordRef.current.x, pointerCoordRef.current.y);

        raycaster.setFromCamera(primaryPos, camera);
        let targetedComp = findComponentFromHits(
          raycaster.intersectObjects(componentsGroupRef.current.children, true),
          5.0
        );

        if (!targetedComp && isFpp && !isLocked) {
          raycaster.setFromCamera(new THREE.Vector2(pointerCoordRef.current.x, pointerCoordRef.current.y), camera);
          targetedComp = findComponentFromHits(
            raycaster.intersectObjects(componentsGroupRef.current.children, true),
            5.0
          );
        }

        if (targetedComp) {
          if (dismissedInspectIdRef.current !== targetedComp.id) {
            if (interactTargetRef.current?.id !== targetedComp.id) {
              interactTargetRef.current = targetedComp;
              setInteractTarget(targetedComp);
            }
          }
        } else {
          if (interactTargetRef.current !== null) {
            interactTargetRef.current = null;
            setInteractTarget(null);
          }
          dismissedInspectIdRef.current = null;
        }
      } else if (interactTargetRef.current !== null) {
        interactTargetRef.current = null;
        setInteractTarget(null);
      }

      // Animate Active Actuators
      if (isRunningRef.current) {
        animatedServosRef.current.forEach((horn, i) => {
          horn.rotation.y = Math.sin(time * 0.005 + i) * 1.2;
        });
        animatedMotorsRef.current.forEach((fan) => {
          fan.rotation.x += dt * 45;
        });

        // Farm irrigation water spray
        if (waterSprayParticlesRef.current) {
          const positions = waterSprayParticlesRef.current.geometry.attributes.position.array;
          for (let i = 1; i < positions.length; i += 3) {
            positions[i] -= dt * 1.8;
            if (positions[i] < 0.1) {
              positions[i] = 0.8 + Math.random() * 0.4;
            }
          }
          waterSprayParticlesRef.current.geometry.attributes.position.needsUpdate = true;
        }
      }

      // Animate Smoke Particles for Damaged Components
      if (componentsGroupRef.current) {
        componentsGroupRef.current.children.forEach((child) => {
          if (child.userData?.isSmoke && child.geometry?.attributes?.position) {
            const pos = child.geometry.attributes.position.array;
            for (let i = 0; i < pos.length; i += 3) {
              pos[i + 1] += dt * 0.22;
              pos[i] += (Math.random() - 0.5) * 0.003;
              if (pos[i + 1] > 1.48) {
                pos[i + 1] = 0.94 + Math.random() * 0.05;
              }
            }
            child.geometry.attributes.position.needsUpdate = true;
          }
        });
      }

      // Atmospheric Weather Animation
      const curWeather = activeWeatherRef.current;
      const isRain = curWeather === 'Rainy';
      const isOvercast = curWeather === 'Rainy' || curWeather === 'Cloudy';

      if (stormCloudsGroupRef.current) {
        stormCloudsGroupRef.current.visible = isOvercast;
        if (isOvercast) {
          stormCloudsGroupRef.current.rotation.y += dt * 0.008;
        }
      }

      if (isRain && rainSystemRef.current) {
        rainSystemRef.current.visible = true;
        const rPos = rainSystemRef.current.geometry.attributes.position.array;
        const fallSpeed = dt * 38.0;
        const windDrift = dt * 1.5;
        for (let i = 0; i < 2800; i++) {
          rPos[i * 6 + 1] -= fallSpeed;
          rPos[i * 6 + 4] -= fallSpeed;
          rPos[i * 6] += windDrift;
          rPos[i * 6 + 3] += windDrift;

          if (rPos[i * 6 + 4] < 0) {
            const ny = 14.5 + Math.random() * 3.5;
            const nx = (Math.random() - 0.5) * 36;
            const nz = (Math.random() - 0.5) * 36;
            rPos[i * 6] = nx;
            rPos[i * 6 + 1] = ny;
            rPos[i * 6 + 2] = nz;
            rPos[i * 6 + 3] = nx + 0.04;
            rPos[i * 6 + 4] = ny - 0.70;
            rPos[i * 6 + 5] = nz;
          }
        }
        rainSystemRef.current.geometry.attributes.position.needsUpdate = true;
      } else if (rainSystemRef.current) {
        rainSystemRef.current.visible = false;
      }

      if (splashSystemRef.current) {
        splashSystemRef.current.forEach((ring) => {
          ring.visible = isRain;
          if (!isRain) return;
          ring.userData.life += dt;
          if (ring.userData.life >= ring.userData.maxLife) {
            ring.userData.life = 0;
            ring.position.x = (Math.random() - 0.5) * 22;
            ring.position.z = (Math.random() - 0.5) * 22;
            ring.scale.set(1, 1, 1);
          } else {
            const prog = ring.userData.life / ring.userData.maxLife;
            const s = 1.0 + prog * 3.2;
            ring.scale.set(s, s, 1);
            ring.material.opacity = Math.max(0, 0.65 * (1.0 - prog));
          }
        });
      }

      // Animate Sun Rays
      const isClean = environmentModeRef.current === 'clean';
      if (lightingRef.current && !isClean) {
        lightingRef.current.animateSunRays(time, dt);
      }

      // Synchronously keep Workbench (and all mounted components/wires) updated when tablePos changes
      if (tableGroupRef.current && tablePosRef.current) {
        tableGroupRef.current.position.set(
          tablePosRef.current.x,
          tablePosRef.current.y - 0.85,
          tablePosRef.current.z - 0.35
        );
      }

      // Render Scene
      renderer.render(scene, camera);
    };

    animId = requestAnimationFrame(animate);

    // Dynamic Viewport Manager
    const updateCanvasDimensions = () => {
      if (!currentMount || !renderer || !camera) return;
      const w = currentMount.clientWidth || window.innerWidth;
      const h = currentMount.clientHeight || window.innerHeight;
      if (w > 0 && h > 0) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, true);
      }
    };

    updateCanvasDimensions();

    const resizeObserver = new ResizeObserver(() => {
      updateCanvasDimensions();
    });
    if (currentMount) {
      resizeObserver.observe(currentMount);
    }
    window.addEventListener('resize', updateCanvasDimensions);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      dom.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('mousemove', onMouseMove);
      dom.removeEventListener('mouseleave', onMouseLeaveCanvas);
      dom.removeEventListener('wheel', onWheel);
      dom.removeEventListener('contextmenu', onContextMenu);
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      if (document.pointerLockElement === dom) {
        document.exitPointerLock?.();
      }
      window.removeEventListener('resize', updateCanvasDimensions);
      resizeObserver.disconnect();
      window.__capture3DTabletopSnapshot = null;
      if (currentMount && renderer.domElement) {
        currentMount.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Update Dynamic Scenario Group (Classroom / Home / Farm / Factory / Road)
  useEffect(() => {
    const envGroup = envGroupRef.current;
    if (!envGroup) return;

    while (envGroup.children.length > 0) {
      envGroup.remove(envGroup.children[0]);
    }

    const scenario = buildEnvironmentScenario(activeScene, {
      isWet: activeWeather === 'Rainy',
      soilMoisture: activeWeather === 'Rainy' ? 85 : 35
    });
    envGroup.add(scenario);

    if (activeScene === 'farm') {
      const sprayCount = 400;
      const sprayGeo = new THREE.BufferGeometry();
      const sprayPositions = new Float32Array(sprayCount * 3);
      for (let i = 0; i < sprayCount * 3; i += 3) {
        sprayPositions[i] = 1.2 + (Math.random() - 0.5) * 0.4;
        sprayPositions[i + 1] = 0.1 + Math.random() * 0.7;
        sprayPositions[i + 2] = -2 + (Math.random() - 0.5) * 0.8;
      }
      sprayGeo.setAttribute('position', new THREE.BufferAttribute(sprayPositions, 3));
      const sprayMat = new THREE.PointsMaterial({
        color: 0x38bdf8,
        size: 0.05,
        transparent: true,
        opacity: 0.8
      });
      const spray = new THREE.Points(sprayGeo, sprayMat);
      envGroup.add(spray);
      waterSprayParticlesRef.current = spray;
    } else {
      waterSprayParticlesRef.current = null;
    }
  }, [activeScene, activeWeather]);

  // Update Dynamic Celestial Lighting & Atmosphere
  useEffect(() => {
    const lighting = lightingRef.current;
    const sim = envSimRef.current;
    if (!lighting || !sim) return;

    lighting.update({
      decimalHour: sim.getDecimalHour(),
      sunlight,
      clouds,
      weather: activeWeather
    });
  }, [sunlight, clouds, timeOfDay, activeWeather]);

  // Re-build 3D Breadboard, Placed Components & Connecting Wires
  useEffect(() => {
    const compGroup = componentsGroupRef.current;
    const wireGroup = wiresGroupRef.current;
    const pinsGroup = interactive3DPinsGroupRef.current;
    if (!compGroup || !wireGroup) return;

    while (compGroup.children.length > 0) compGroup.remove(compGroup.children[0]);
    while (wireGroup.children.length > 0) wireGroup.remove(wireGroup.children[0]);
    if (pinsGroup) {
      while (pinsGroup.children.length > 0) pinsGroup.remove(pinsGroup.children[0]);
    }
    componentsList.current = [];
    animatedServosRef.current = [];
    animatedMotorsRef.current = [];

    if (placedComponents.length === 0 && breadboardOffset.x < -500) {
      const holoGeo = new THREE.BoxGeometry(2.2, 0.02, 1.1);
      const holoMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true });
      const holo = new THREE.Mesh(holoGeo, holoMat);
      holo.position.set(0, 0.92, 0.35);
      compGroup.add(holo);
      return;
    }

    // ── High-Resolution Solderless 830-Point Breadboard ──
    const bbCanvas = document.createElement('canvas');
    bbCanvas.width = 1024;
    bbCanvas.height = 512;
    const bbCtx = bbCanvas.getContext('2d');
    bbCtx.fillStyle = '#f8fafc';
    bbCtx.fillRect(0, 0, 1024, 512);

    bbCtx.fillStyle = '#ef4444';
    bbCtx.fillRect(32, 44, 960, 6);
    bbCtx.fillRect(32, 462, 960, 6);

    bbCtx.fillStyle = '#3b82f6';
    bbCtx.fillRect(32, 76, 960, 6);
    bbCtx.fillRect(32, 430, 960, 6);

    bbCtx.font = 'bold 22px sans-serif';
    bbCtx.fillStyle = '#ef4444';
    bbCtx.fillText('+', 12, 52);
    bbCtx.fillText('+', 1000, 52);
    bbCtx.fillText('+', 12, 470);
    bbCtx.fillText('+', 1000, 470);

    bbCtx.fillStyle = '#3b82f6';
    bbCtx.fillText('—', 12, 84);
    bbCtx.fillText('—', 1000, 84);
    bbCtx.fillText('—', 12, 438);
    bbCtx.fillText('—', 1000, 438);

    bbCtx.fillStyle = '#cbd5e1';
    bbCtx.fillRect(32, 248, 960, 16);

    bbCtx.fillStyle = '#64748b';
    bbCtx.font = 'bold 12px monospace';
    bbCtx.textAlign = 'center';
    let colIdx = 1;
    for (let c = 52; c <= 980; c += 15.5) {
      if (colIdx % 5 === 0 || colIdx === 1) {
        bbCtx.fillText(`${colIdx}`, c + 3, 106);
        bbCtx.fillText(`${colIdx}`, c + 3, 406);
      }
      colIdx++;
    }

    const rowLettersTop = ['A', 'B', 'C', 'D', 'E'];
    const rowLettersBottom = ['F', 'G', 'H', 'I', 'J'];
    bbCtx.font = 'bold 12px sans-serif';
    rowLettersTop.forEach((ltr, i) => {
      bbCtx.fillText(ltr, 20, 134 + i * 22);
    });
    rowLettersBottom.forEach((ltr, i) => {
      bbCtx.fillText(ltr, 20, 286 + i * 22);
    });

    bbCtx.fillStyle = '#1e293b';
    for (let c = 48; c <= 980; c += 15.5) {
      bbCtx.fillRect(c, 28, 7, 7);
      bbCtx.fillRect(c, 92, 7, 7);
      for (let r = 120; r <= 216; r += 24) {
        bbCtx.fillRect(c, r, 7, 7);
      }
      for (let r = 272; r <= 368; r += 24) {
        bbCtx.fillRect(c, r, 7, 7);
      }
      bbCtx.fillRect(c, 412, 7, 7);
      bbCtx.fillRect(c, 476, 7, 7);
    }

    const bbTex = new THREE.CanvasTexture(bbCanvas);

    if (breadboardOffset.x > -500) {
      const bbGroup = new THREE.Group();
      bbGroup.position.set(breadboardOffset.x, 0, breadboardOffset.z);
      bbGroup.rotation.y = breadboardOffset.rot || 0;

      const bbMesh = new THREE.Mesh(
        new THREE.BoxGeometry(1.68, 0.048, 0.68),
        [
          new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 }),
          new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 }),
          new THREE.MeshStandardMaterial({ map: bbTex, roughness: 0.35 }),
          new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 }),
          new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 }),
          new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 })
        ]
      );
      bbMesh.position.set(0.0, 0.895, 0.0);
      bbMesh.castShadow = true;
      bbMesh.receiveShadow = true;
      bbMesh.userData = {
        id: 'breadboard_main',
        type: 'breadboard',
        label: '830-Point Solderless Breadboard',
        isBreadboard: true,
        val: '830 Tie-Points'
      };
      bbGroup.add(bbMesh);

      for (const sx of [-0.85, 0.85]) {
        for (const sz of [-0.15, 0.15]) {
          const tab = new THREE.Mesh(
            new THREE.BoxGeometry(0.02, 0.03, 0.06),
            new THREE.MeshStandardMaterial({ color: 0xe2e8f0 })
          );
          tab.position.set(sx, 0.895, sz);
          tab.userData = {
            id: 'breadboard_main',
            type: 'breadboard',
            label: '830-Point Solderless Breadboard',
            isBreadboard: true
          };
          bbGroup.add(tab);
        }
      }
      compGroup.add(bbGroup);
    }

    // ── Tabletop Line Follower Test Track (Black Electrical Tape Loop) ──
    const hasRobotics = placedComponents.some((c) =>
      ['robot_drive', 'ir_line_tracker', 'l298n_driver'].includes(c.type) || c.category === 'Robotics'
    );
    if (hasRobotics) {
      const trackCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.6, 0.892, 0.35),
        new THREE.Vector3(-1.0, 0.892, 1.05),
        new THREE.Vector3(0.6, 0.892, 1.05),
        new THREE.Vector3(1.5, 0.892, 0.35),
        new THREE.Vector3(0.6, 0.892, -0.35),
        new THREE.Vector3(-1.0, 0.892, -0.35),
      ], true);
      const trackTubeGeo = new THREE.TubeGeometry(trackCurve, 64, 0.024, 6, true);
      const trackMat = new THREE.MeshStandardMaterial({
        color: 0x09090b,
        roughness: 0.95,
        metalness: 0.05
      });
      const trackMesh = new THREE.Mesh(trackTubeGeo, trackMat);
      trackMesh.scale.set(1, 0.1, 1);
      trackMesh.receiveShadow = true;
      compGroup.add(trackMesh);
    }

    const comp3dPosMap = {};
    const pinPosMap = {};
    const breadboardComps = placedComponents.filter(c => 
      !['solar', 'controller', 'multimeter'].includes(c.type)
    );
    let bbIndex = 0;

    placedComponents.forEach((comp) => {
      // Solderless breadboard is rendered as the primary prototyping platform
      if (comp.type === 'breadboard') return;

      let pos3D;
      if (comp.x !== undefined && comp.y !== undefined) {
        const cx = ((comp.x - 25) / 750) * 3.6 - 1.8;
        const cz = ((comp.y - 30) / 400) * 1.6 - 0.5;
        pos3D = new THREE.Vector3(cx, 0.895, cz);
      } else if (comp.type === 'solar') {
        pos3D = new THREE.Vector3(-1.25, 0.90, 0.22);
      } else if (comp.type === 'controller') {
        pos3D = new THREE.Vector3(-0.65, 0.90, 0.35);
      } else if (comp.type === 'multimeter') {
        pos3D = new THREE.Vector3(1.18, 0.90, 0.30);
      } else {
        const total = Math.max(1, breadboardComps.length);
        const startX = -0.50;
        const spanX = 1.0;
        const xOffset = total === 1 ? 0 : startX + (bbIndex / (total - 1)) * spanX;
        pos3D = new THREE.Vector3(xOffset, 0.895, 0.35);
        bbIndex++;
      }

      comp3dPosMap[comp.id] = pos3D;

      componentsList.current.push({
        id: comp.id,
        name: comp.label,
        type: comp.type,
        pos: pos3D
      });

      // Check if this component has been burned/damaged by the Failure Engine
      const isDamaged = failureReport?.damagedComps?.has(comp.id);

      // ── Generate 3D Interactive Terminal Pins ──
      const compPins = get3DComponentPins(comp, pos3D);
      compPins.forEach((p) => {
        pinPosMap[`${comp.id}:${p.id}`] = p.pos;

        if (pinsGroup) {
          const isSelectedStart = wire3DStart?.compId === comp.id && wire3DStart?.pinId === p.id;
          
          // Precision Metallic Terminal Binding Post
          const pinRoot = new THREE.Group();
          pinRoot.position.copy(p.pos);

          // Knurled Base Collar with Pin Color Identity
          const collarMat = new THREE.MeshStandardMaterial({
            color: isSelectedStart ? 0xf59e0b : p.color,
            roughness: 0.35,
            metalness: 0.2
          });
          const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.006, 16), collarMat);
          collar.position.y = -0.003;
          pinRoot.add(collar);

          // Precision Brass/Gold Contact Post
          const postMat = new THREE.MeshStandardMaterial({
            color: isSelectedStart ? 0xfbbf24 : 0xd4af37,
            metalness: 0.9,
            roughness: 0.15,
            emissive: isSelectedStart ? 0xfbbf24 : 0x000000,
            emissiveIntensity: isSelectedStart ? 0.8 : 0.0
          });
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.012, 16), postMat);
          post.position.y = 0.004;
          pinRoot.add(post);

          // Top Terminal Contact
          const contactMat = new THREE.MeshStandardMaterial({
            color: isSelectedStart ? 0xfbbf24 : (p.color === 0x09090b || p.color === 0x18181b ? 0x27272a : p.color),
            emissive: isSelectedStart ? 0xf59e0b : 0x000000,
            emissiveIntensity: isSelectedStart ? 0.9 : 0.0,
            metalness: 0.7,
            roughness: 0.25
          });
          const contact = new THREE.Mesh(new THREE.SphereGeometry(0.007, 12, 12), contactMat);
          contact.position.y = 0.01;
          pinRoot.add(contact);

          // Attach pin user data to group and its children for reliable raycasting & magnetic snap
          const pinData = {
            is3DPin: true,
            compId: comp.id,
            compName: comp.label,
            pinId: p.id,
            pinName: p.name,
            pos3D: p.pos
          };
          pinRoot.userData = pinData;
          collar.userData = pinData;
          post.userData = pinData;
          contact.userData = pinData;

          pinsGroup.add(pinRoot);
        }
      });

      // ── Render Photorealistic 3D Component Models using Detailed3DComponents ──
      const compModel = buildDetailed3DComponent(comp, isDamaged, isRunning, { voltage, current });
      compModel.position.copy(pos3D);
      if (comp.rotation) {
        compModel.rotation.y = (comp.rotation * Math.PI) / 180;
      }
      compGroup.add(compModel);

      // Track active animated actuators (servo horns, motor wheels)
      const servoHorn = compModel.getObjectByName('servo_horn');
      if (servoHorn) animatedServosRef.current.push(servoHorn);

      const motorWheel = compModel.getObjectByName('motor_wheel');
      if (motorWheel) animatedMotorsRef.current.push(motorWheel);

      // ── 3D Selection Halo / Table Boundary Highlight ──
      if (selected3DComp && selected3DComp.id === comp.id) {
        const ringGeo = new THREE.RingGeometry(0.18, 0.22, 24);
        const ringMat = new THREE.MeshBasicMaterial({ 
          color: is3DDragging ? 0xf59e0b : 0x10b981, 
          side: THREE.DoubleSide 
        });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(pos3D.x, pos3D.y + 0.005, pos3D.z);
        compGroup.add(ring);
      }

      // ── Physical Rising Smoke Particle System for Damaged Component ──
      if (isDamaged) {
        const smokeCount = 35;
        const smokeGeo = new THREE.BufferGeometry();
        const smokePositions = new Float32Array(smokeCount * 3);
        for (let i = 0; i < smokeCount; i++) {
          smokePositions[i * 3] = pos3D.x + (Math.random() - 0.5) * 0.08;
          smokePositions[i * 3 + 1] = pos3D.y + 0.04 + Math.random() * 0.38;
          smokePositions[i * 3 + 2] = pos3D.z + (Math.random() - 0.5) * 0.08;
        }
        smokeGeo.setAttribute('position', new THREE.BufferAttribute(smokePositions, 3));
        const smokeMat = new THREE.PointsMaterial({
          color: 0x44403c,
          size: 0.045,
          transparent: true,
          opacity: 0.75
        });
        const smokeMesh = new THREE.Points(smokeGeo, smokeMat);
        smokeMesh.userData = { isSmoke: true };
        compGroup.add(smokeMesh);
      }
    });

    // ── Physical 3D Wires Connecting Component Terminals with Catenary Sag / Custom Waypoints ──
    wires.forEach((wire) => {
      const p1 = pinPosMap[`${wire.fromComp}:${wire.fromPin}`] || comp3dPosMap[wire.fromComp];
      const p2 = pinPosMap[`${wire.toComp}:${wire.toPin}`] || comp3dPosMap[wire.toComp];
      if (!p1 || !p2) return;

      const start = new THREE.Vector3(p1.x, p1.y + 0.012, p1.z);
      const end = new THREE.Vector3(p2.x, p2.y + 0.012, p2.z);

      const points = [start];
      if (wire.waypoints && Array.isArray(wire.waypoints) && wire.waypoints.length > 0) {
        wire.waypoints.forEach((wp) => {
          if (wp.z !== undefined) {
            points.push(new THREE.Vector3(wp.x, (wp.y !== undefined ? wp.y : 0.895) + 0.012, wp.z));
          } else if (wp.x !== undefined && wp.y !== undefined) {
            const cx = ((wp.x - 25) / 750) * 3.6 - 1.8;
            const cz = ((wp.y - 30) / 400) * 1.6 - 0.5;
            points.push(new THREE.Vector3(cx, 0.895 + 0.012, cz));
          }
        });
      } else {
        const dist = start.distanceTo(end);
        const sag = Math.min(0.12, 0.03 + dist * 0.07);
        const mid = new THREE.Vector3(
          (start.x + end.x) / 2,
          Math.max(start.y, end.y) + sag,
          (start.z + end.z) / 2
        );
        points.push(mid);
      }
      points.push(end);

      const curve = new THREE.CatmullRomCurve3(points);
      const segs = Math.max(22, points.length * 12);
      const tubeGeo = new THREE.TubeGeometry(curve, segs, 0.0075, 8, false);
      const tubeMat = new THREE.MeshStandardMaterial({
        color: wire.color === 'red' || wire.color === '#dc2626' ? 0xef4444 : (wire.color === 'blue' || wire.color === '#3b82f6' ? 0x3b82f6 : 0x22c55e),
        roughness: 0.35,
        metalness: 0.2
      });
      const wireMesh = new THREE.Mesh(tubeGeo, tubeMat);
      wireMesh.castShadow = true;
      wireGroup.add(wireMesh);
    });

  }, [placedComponents, wires, voltage, isRunning, failureReport, wire3DStart, is3DWiringMode, breadboardOffset]);

  return (
    <div className="w-full h-full flex overflow-hidden select-none bg-white text-slate-900">
      {/* ── Left Side Component Library Drawer (Exact Same as 2D) ── */}
      <div className="w-64 shrink-0 bg-white border-r border-slate-200 flex flex-col overflow-hidden z-30">
        <CircuitoComponentPicker
          onSelectComponent={handleAddPart3D}
          className="flex-1 min-h-0"
          activeCategory={activeCategory}
          onSelectCategory={setActiveCategory}
          is3D={true}
        />

        {/* Compact Tips */}
        <div className="px-2 py-1.5 bg-slate-50 border-t border-slate-200 text-[9.5px] text-slate-600 font-sans shrink-0 leading-snug">
          <span className="font-bold text-slate-800">3D Tips:</span> Drag pin to wire • Click table to bend • Click part to move/rotate
        </div>
      </div>

      {/* ── Right: 3D Interactive Cyber-Physical Viewport ── */}
      <div ref={mountRef} className="flex-1 min-w-0 h-full relative bg-slate-100 overflow-hidden cursor-crosshair">
        {/* ── Top Left: Camera, Lighting Mode & 3D Interactive Workbench Controls ── */}
        <div className="absolute top-3 left-3 z-30 flex flex-wrap items-center gap-2 bg-white px-3 py-2 rounded-xl border border-slate-200 shadow-sm text-xs font-sans">

          {/* Camera Mode Toggles */}
          <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg border border-slate-200 font-semibold text-[11px]">
            <button
              onClick={() => setCameraMode('fpp')}
              className={`px-2 py-1 rounded border cursor-pointer ${cameraMode === 'fpp' ? 'bg-green-100 text-green-900 border-green-400 font-semibold' : 'bg-transparent text-slate-600 border-transparent hover:text-slate-900'}`}
              title="First-Person View"
            >
              1st Person
            </button>
            <button
              onClick={() => setCameraMode('orbit')}
              className={`px-2 py-1 rounded border cursor-pointer ${cameraMode === 'orbit' ? 'bg-green-100 text-green-900 border-green-400 font-semibold' : 'bg-transparent text-slate-600 border-transparent hover:text-slate-900'}`}
              title="Orbit Workbench Inspection"
            >
              Inspect Orbit
            </button>
          </div>

          {/* 3D Wire Mode Toggle */}
          <button
            onClick={() => {
              setIs3DWiringMode(!is3DWiringMode);
              setWire3DStart(null);
              if (!is3DWiringMode && setEnvironmentMode) {
                setEnvironmentMode('clean');
              }
            }}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
              is3DWiringMode
                ? 'bg-green-100 text-green-900 border-green-400'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
            title="Toggle interactive 3D jumper wiring on table"
          >
            <Cable className="w-3.5 h-3.5" />
            <span>3D Wiring Mode: {is3DWiringMode ? 'ON' : 'OFF'}</span>
          </button>

          {/* Relocate Workbench Anywhere */}
          <button
            onClick={() => {
              setIsRepositioningTable(!isRepositioningTable);
              if (!isRepositioningTable) {
                setWiringMessage('Move Workbench Active: Click anywhere on the ground/terrain to place the workbench!');
              } else {
                setWiringMessage('');
              }
            }}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
              isRepositioningTable
                ? 'bg-green-100 text-green-900 border-green-400'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
            title="Relocate workbench anywhere in the open diorama environment"
          >
            <Move className="w-3.5 h-3.5" />
            <span>{isRepositioningTable ? 'Click Ground to Place' : 'Move Workbench'}</span>
          </button>

          {/* Sample Circuits Quick Loader */}
          <div className="relative">
            <button
              onClick={() => setShowSampleMenu(!showSampleMenu)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                showSampleMenu
                  ? 'bg-green-100 text-green-900 border-green-400'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
              title="Load pre-built working robotics, solar, or breadboard sample circuits"
            >
              <FolderOpen className="w-3.5 h-3.5 text-slate-600" />
              <span>Sample Circuits ▾</span>
            </button>

            {showSampleMenu && (
              <div className="absolute top-full left-0 mt-1.5 w-72 bg-white border border-slate-200 rounded-xl shadow-md p-1.5 z-50 flex flex-col gap-1">
                <div className="text-[10px] font-bold text-slate-500 px-2 py-1 uppercase tracking-wider border-b border-slate-100">
                  Select Pre-Engineered Circuit:
                </div>
                {SAMPLE_CIRCUITS.map((sc) => (
                  <button
                    key={sc.id}
                    onClick={() => handleLoadSampleCircuit(sc)}
                    className="flex flex-col text-left p-2 rounded-lg hover:bg-green-50 cursor-pointer border border-transparent hover:border-green-300"
                  >
                    <span className="font-semibold text-xs text-slate-900 flex items-center gap-1.5">
                      <Play className="w-3 h-3 text-green-700 shrink-0" />
                      {sc.name}
                    </span>
                    <span className="text-[10px] text-slate-500 mt-0.5 leading-tight">
                      {sc.desc}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

        </div>

      {/* ── Active Live Component Placement Banner ── */}
      {pendingPlacementPart && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-40 bg-white border border-green-400 text-slate-900 px-4 py-2 rounded-xl shadow-sm flex items-center gap-3 text-xs font-sans select-none">
          <span className="w-2 h-2 rounded-full bg-green-600 shrink-0" />
          <div className="flex flex-col">
            <span className="font-bold text-green-900 text-xs">
              Placing "{pendingPlacementPart.label}"
            </span>
            <span className="text-slate-600 text-[11px]">
              Move cursor over workbench or breadboard &amp; <b>CLICK to place</b> • Press <kbd className="px-1.5 py-0.5 bg-slate-100 rounded border border-slate-300 text-[10px]">[R]</kbd> to Rotate 90°
            </span>
          </div>
          <button
            onClick={() => {
              setPendingPlacementPart(null);
              if (placementGhostRef.current) placementGhostRef.current.visible = false;
            }}
            className="ml-2 px-2.5 py-1 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded text-[11px] font-semibold cursor-pointer"
          >
            Cancel
          </button>
        </div>
      )}

      {/* ── Active Move Workbench Banner ── */}
      {isRepositioningTable && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-40 bg-white border border-green-400 text-slate-900 px-4 py-2 rounded-xl shadow-sm flex items-center gap-3 text-xs font-sans select-none">
          <span className="w-2 h-2 rounded-full bg-green-600 shrink-0" />
          <div className="flex flex-col">
            <span className="font-bold text-green-900 text-xs">Relocating Workbench Anywhere</span>
            <span className="text-slate-600 text-[11px]">Click anywhere on the open terrain or floor to position your workbench &amp; all mounted circuits!</span>
          </div>
          <button
            onClick={() => setIsRepositioningTable(false)}
            className="ml-2 px-2.5 py-1 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded text-[11px] font-semibold cursor-pointer"
          >
            Cancel
          </button>
        </div>
      )}

      {/* ── Active 3D Drag-to-Wire & Custom Path Toast Banner ── */}
      {wire3DStart && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-40 bg-white border border-green-400 text-slate-900 px-4 py-2 rounded-xl shadow-sm flex items-center gap-3 text-xs font-sans select-none">
          <span className="w-2 h-2 rounded-full bg-green-600 shrink-0" />
          <div className="flex items-center gap-2">
            <span className="font-bold text-green-900">Wiring from:</span>
            <span className="font-mono bg-green-100 border border-green-300 text-green-900 px-2 py-0.5 rounded text-[11px] font-bold">
              {wire3DStart.compName} [{wire3DStart.pinName}]
            </span>
            <span className="text-slate-600">
              → <b>Drag &amp; release on target pin</b> • Click table to drop bends
            </span>
            {dragWireRef.current.waypoints.length > 0 && (
              <span className="px-2 py-0.5 bg-slate-100 border border-slate-300 text-slate-800 rounded font-mono text-[10px] font-bold">
                {dragWireRef.current.waypoints.length} bend{dragWireRef.current.waypoints.length > 1 ? 's' : ''} (Backspace: undo)
              </span>
            )}
          </div>
          <button
            onClick={() => {
              dragWireRef.current = { active: false, startPin: null, waypoints: [], currentHit: null, snapPin: null, isDragStarted: false };
              setWire3DStart(null);
              if (liveDragWireMeshRef.current) liveDragWireMeshRef.current.visible = false;
              if (snapHaloMeshRef.current) snapHaloMeshRef.current.visible = false;
              setWiringMessage('Wiring cancelled.');
            }}
            className="ml-2 px-2.5 py-1 bg-white hover:bg-red-50 text-red-700 rounded-lg text-[11px] font-semibold border border-red-200 cursor-pointer"
          >
            Cancel [Esc]
          </button>
        </div>
      )}

      {/* ── Floating In-World Selected Component HUD Toolbar ── */}
      {selected3DComp && !is3DWiringMode && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-40 bg-white border border-slate-300 text-slate-900 px-3.5 py-1.5 rounded-xl shadow-sm flex items-center gap-2 text-xs font-sans select-none">
          <div className="flex items-center gap-1.5 pr-2 border-r border-slate-200">
            <span className="w-2 h-2 rounded-full bg-green-600" />
            <span className="font-bold text-slate-900 max-w-[140px] truncate">
              {selected3DComp.label || selected3DComp.type}
            </span>
          </div>

          {/* Move / Drag Mode Toggle */}
          <button
            onClick={() => {
              setIs3DDragging(!is3DDragging);
              setWiringMessage(!is3DDragging ? `Drag mode active: Click & drag on workbench to position "${selected3DComp.label}"` : 'Drag mode OFF');
              setTimeout(() => setWiringMessage(''), 2500);
            }}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
              is3DDragging
                ? 'bg-green-100 text-green-900 border-green-400'
                : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-300'
            }`}
            title="Move component across the 3D table surface"
          >
            <Move className="w-3.5 h-3.5" />
            <span>{is3DDragging ? 'Dragging...' : 'Move / Drag'}</span>
          </button>

          {/* Rotate 90° */}
          <button
            onClick={handleRotateSelected3D}
            className="flex items-center gap-1 px-2.5 py-1 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded-lg text-[11px] font-semibold cursor-pointer"
            title="Rotate 90 degrees"
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span>Rotate 90°</span>
          </button>

          {/* Specs / Inspection Modal */}
          <button
            onClick={() => setActiveModal({ name: selected3DComp.label || selected3DComp.type })}
            className="flex items-center gap-1 px-2.5 py-1 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded-lg text-[11px] font-semibold cursor-pointer"
            title="View telemetry & specifications"
          >
            <Info className="w-3.5 h-3.5" />
            <span>Specs</span>
          </button>

          {/* Delete Component */}
          <button
            onClick={handleDeleteSelected3D}
            className="flex items-center gap-1 px-2.5 py-1 bg-white hover:bg-red-50 text-red-700 border border-red-200 rounded-lg text-[11px] font-semibold cursor-pointer"
            title="Delete component and detach connected wires"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete</span>
          </button>

          {/* Deselect 'X' */}
          <button
            onClick={() => { setSelected3DComp(null); setIs3DDragging(false); }}
            className="p-1 text-slate-400 hover:text-slate-800 rounded hover:bg-slate-100 ml-0.5 cursor-pointer"
            title="Deselect"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Status Feedback Toast */}
      {wiringMessage && (
        <div className="absolute top-28 left-1/2 -translate-x-1/2 z-40 bg-white border border-green-400 text-green-900 px-4 py-1.5 rounded-lg shadow-sm text-xs font-mono">
          {wiringMessage}
        </div>
      )}

      {/* ── Center Crosshair & Look Mode Hint (1st Person Mode) ── */}
      {cameraMode === 'fpp' && !is3DWiringMode && !activeModal && (
        <>
          <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 flex items-center justify-center">
            <div
              className={`w-2.5 h-2.5 rounded-full border ${
                interactTarget
                  ? 'bg-green-500 border-green-900'
                  : 'bg-white/80 border-slate-700'
              }`}
            />
          </div>
          <div className="pointer-events-none absolute bottom-14 left-3 z-20 bg-white/95 border border-slate-200 text-slate-700 px-2.5 py-1 rounded-lg text-[10px] font-sans shadow-sm">
            {isPointerLocked ? (
              <span><b className="text-green-800">360° Look Locked</b> • Move mouse to look • <b>WASD</b> Walk • <b>[E]</b> Inspect • <b>[Esc]</b> Free cursor</span>
            ) : (
              <span>Move mouse to look • <b>Click</b> view for 360° lock • <b>WASD</b> Walk • Aim &amp; press <b>[E]</b> to interact</span>
            )}
          </div>
        </>
      )}

      {/* ── Compact Direct Pointer Inspection Chip with Close Option ── */}
      {interactTarget && !is3DWiringMode && !is3DDragging && (
        <div 
          className="absolute top-[54%] left-1/2 -translate-x-1/2 z-30 flex items-center gap-1.5 bg-white px-2.5 py-1 rounded-full border border-green-400 shadow-sm select-none"
        >
          <button
            onClick={() => setActiveModal(interactTarget)}
            className="flex items-center gap-1.5 text-left cursor-pointer group"
            title="Click or press [E] to inspect physical telemetry"
          >
            <span className="w-4 h-4 rounded bg-green-100 text-green-900 font-mono font-bold text-[10px] flex items-center justify-center border border-green-300">
              E
            </span>
            <span className="text-[11px] font-semibold text-slate-800 group-hover:text-green-900 truncate max-w-[170px]">
              Inspect {interactTarget.name || interactTarget.label || interactTarget.type}
            </span>
          </button>
          <div className="w-[1px] h-3 bg-slate-200 mx-0.5" />
          <button
            onClick={(e) => {
              e.stopPropagation();
              dismissedInspectIdRef.current = interactTarget.id;
              setInteractTarget(null);
            }}
            className="p-0.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-800 cursor-pointer"
            title="Dismiss prompt"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* ── Detailed Physical Telemetry Modal ── */}
      {activeModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/35 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-5 shadow-lg text-slate-900 font-sans">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <Cpu className="w-5 h-5 text-green-700" />
                <div>
                  <h3 className="font-bold text-sm text-slate-900">
                    {activeModal.name || activeModal.label || activeModal.type} Physical Telemetry
                  </h3>
                  {(activeModal.category || activeModal.val) && (
                    <p className="text-[11px] text-slate-500 font-mono">
                      {[activeModal.category, activeModal.val].filter(Boolean).join(' • ')}
                    </p>
                  )}
                </div>
              </div>
              <button 
                onClick={() => setActiveModal(null)}
                className="p-1 rounded hover:bg-slate-100 text-slate-400 hover:text-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <p className="text-slate-600">
                Operating under real-time cyber-physical conditions in the <b>{activeScene.toUpperCase()}</b> environment.
              </p>

              <div className="grid grid-cols-2 gap-2 mt-3 font-mono">
                <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200">
                  <div className="text-slate-500 text-[10px]">Bus Voltage:</div>
                  <div className="text-green-800 font-bold text-sm mt-0.5">{voltage.toFixed(2)} V</div>
                </div>
                <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200">
                  <div className="text-slate-500 text-[10px]">Measured Current:</div>
                  <div className="text-slate-900 font-bold text-sm mt-0.5">{current.toFixed(2)} A</div>
                </div>
                <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200">
                  <div className="text-slate-500 text-[10px]">Insolation (Sunlight):</div>
                  <div className="text-slate-900 font-bold text-sm mt-0.5">{sunlight} W/m²</div>
                </div>
                <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200">
                  <div className="text-slate-500 text-[10px]">Ambient Temperature:</div>
                  <div className="text-slate-900 font-bold text-sm mt-0.5">{temperature} °C</div>
                </div>
              </div>

              {Array.isArray(activeModal.pins) && activeModal.pins.length > 0 && (
                <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200">
                  <div className="text-slate-500 text-[10px] font-semibold mb-1.5">Component Pins ({activeModal.pins.length})</div>
                  <div className="flex flex-wrap gap-1.5">
                    {activeModal.pins.map((p) => (
                      <span
                        key={p.id || p.name}
                        className="px-2 py-0.5 rounded bg-white border border-slate-300 text-[10px] font-mono text-slate-800"
                      >
                        {p.name || p.id}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="mt-4 pt-3 border-t border-slate-200 flex justify-between items-center gap-2">
              {!activeModal.isBreadboard && activeModal.id ? (
                <button
                  onClick={() => {
                    setSelected3DComp(activeModal);
                    setActiveModal(null);
                  }}
                  className="px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded-lg text-xs font-semibold cursor-pointer"
                >
                  Select to Move / Rotate
                </button>
              ) : (
                <span />
              )}
              <button
                onClick={() => setActiveModal(null)}
                className="px-4 py-1.5 bg-green-100 hover:bg-green-200 text-green-900 border border-green-400 rounded-lg text-xs font-bold cursor-pointer"
              >
                Close [E / Esc]
              </button>
            </div>
          </div>
        </div>
      )}

      </div>
    </div>
  );
}
