import React, { useState, useRef, useEffect } from 'react';
import { 
  Play, Trash2, RotateCw, Cpu, CheckCircle2, ArrowRight, Printer,
  ChevronDown, FileText, Camera, Edit3, X, Sliders, Check, Zap, Sparkles
} from 'lucide-react';

// Common presets for variable components
const COMPONENT_VALUE_PRESETS = {
  resistor: ['100Ω', '220Ω', '330Ω', '1kΩ', '4.7kΩ', '10kΩ', '47kΩ', '100kΩ', '1MΩ'],
  capacitor: ['100pF', '10nF', '100nF', '1µF', '10µF', '47µF', '100µF', '470µF', '1000µF'],
  potentiometer: ['1kΩ', '5kΩ', '10kΩ', '20kΩ', '50kΩ', '100kΩ'],
  dc_source: ['3.3V', '5V', '9V', '12V', '24V'],
  solar: ['5W (3V)', '10W (5.2V)', '25W (12V)', '50W (18V)'],
  led: ['Red (1.8V)', 'Green (2.2V)', 'Blue (3.2V)', 'Yellow (2.0V)', 'White (3.3V)'],
  battery: ['3.7V Li-Po', '7.4V 2S', '11.1V 3S', '12V Lead-Acid']
};

export const COMPONENT_CATALOG = [
  // Passives
  { type: 'resistor', label: 'Resistor', category: 'Passives', pins: [{ id: '1', name: '1', x: 0, y: 22 }, { id: '2', name: '2', x: 80, y: 22 }], val: '10kΩ' },
  { type: 'capacitor', label: 'Capacitor', category: 'Passives', pins: [{ id: 'pos', name: '+', x: 0, y: 22 }, { id: 'neg', name: '-', x: 60, y: 22 }], val: '10µF' },
  { type: 'potentiometer', label: 'Potentiometer', category: 'Passives', pins: [{ id: '1', name: '1', x: 0, y: 12 }, { id: 'w', name: 'W', x: 42, y: 44 }, { id: '2', name: '2', x: 84, y: 12 }], val: '10kΩ' },
  
  // Semiconductors
  { type: 'diode', label: 'Diode (1N4007)', category: 'Semiconductors', pins: [{ id: 'a', name: 'A', x: 0, y: 22 }, { id: 'k', name: 'K', x: 64, y: 22 }] },
  { type: 'led', label: 'LED (Green)', category: 'Semiconductors', pins: [{ id: 'anode', name: 'A (+)', x: 0, y: 22 }, { id: 'cathode', name: 'K (-)', x: 64, y: 22 }], val: '2.2V / 20mA' },
  { type: 'transistor_npn', label: 'NPN (BC547)', category: 'Semiconductors', pins: [{ id: 'b', name: 'B', x: 0, y: 25 }, { id: 'c', name: 'C', x: 64, y: 6 }, { id: 'e', name: 'E', x: 64, y: 46 }] },
  { type: 'transistor_pnp', label: 'PNP (BC557)', category: 'Semiconductors', pins: [{ id: 'b', name: 'B', x: 0, y: 25 }, { id: 'e', name: 'E', x: 64, y: 6 }, { id: 'c', name: 'C', x: 64, y: 46 }] },

  // Power & Sources
  { type: 'dc_source', label: 'DC Voltage (5V)', category: 'Power', pins: [{ id: 'pos', name: 'VCC (+)', x: 64, y: 12 }, { id: 'neg', name: 'GND (-)', x: 64, y: 42 }], val: '5.0V DC' },
  { type: 'gnd', label: 'Ground (GND)', category: 'Power', pins: [{ id: 'gnd', name: 'GND', x: 25, y: 0 }] },
  { type: 'solar', label: 'Solar PV Panel (10W)', category: 'Power', pins: [{ id: 'pos', name: 'V+', x: 0, y: 25 }, { id: 'neg', name: 'V-', x: 100, y: 25 }], val: '5.2V / 10W' },
  { type: 'controller', label: 'MPPT Charge Controller', category: 'Power', pins: [
    { id: 'pv_pos', name: 'PV+', x: 0, y: 15 }, { id: 'pv_neg', name: 'PV-', x: 0, y: 45 },
    { id: 'out_pos', name: 'BAT+', x: 125, y: 15 }, { id: 'out_neg', name: 'BAT-', x: 125, y: 45 }
  ], val: '5V Regulated (2A)' },

  // Sensors
  { type: 'ldr_module', label: 'LDR Light Sensor', category: 'Sensors', pins: [
    { id: 'vcc', name: 'VCC', x: 0, y: 12 }, { id: 'gnd', name: 'GND', x: 0, y: 28 }, { id: 'ao', name: 'AO', x: 92, y: 20 }
  ], val: 'Analog (LDR)' },
  { type: 'mq2_sensor', label: 'MQ-2 Gas / Smoke', category: 'Sensors', pins: [
    { id: 'vcc', name: 'VCC', x: 0, y: 12 }, { id: 'gnd', name: 'GND', x: 0, y: 28 }, { id: 'ao', name: 'AO', x: 92, y: 20 }
  ], val: 'Smoke/Gas 5V' },
  { type: 'ultrasonic', label: 'HC-SR04 Ultrasonic', category: 'Sensors', pins: [
    { id: 'vcc', name: 'VCC', x: 0, y: 10 }, { id: 'trig', name: 'TRIG', x: 0, y: 25 }, { id: 'echo', name: 'ECHO', x: 0, y: 40 }, { id: 'gnd', name: 'GND', x: 0, y: 55 }
  ], val: '2cm - 400cm' },
  { type: 'dht11', label: 'DHT11 Temp/Humidity', category: 'Sensors', pins: [
    { id: 'vcc', name: 'VCC', x: 0, y: 15 }, { id: 'data', name: 'DATA', x: 80, y: 25 }, { id: 'gnd', name: 'GND', x: 0, y: 35 }
  ], val: '0-50°C / 20-90%' },

  // Actuators
  { type: 'servo_motor', label: 'SG90 Servo Motor', category: 'Actuators', pins: [
    { id: 'pwm', name: 'SIG (PWM)', x: 0, y: 15 }, { id: 'vcc', name: '5V (Red)', x: 0, y: 30 }, { id: 'gnd', name: 'GND (Brn)', x: 0, y: 45 }
  ], val: '0° - 180°' },
  { type: 'dc_motor', label: 'DC Gear Motor', category: 'Actuators', pins: [{ id: 'm1', name: 'M+', x: 0, y: 22 }, { id: 'm2', name: 'M-', x: 80, y: 22 }], val: '6V / 200RPM' },
  { type: 'relay_module', label: '5V Relay Module', category: 'Actuators', pins: [
    { id: 'vcc', name: 'VCC', x: 0, y: 15 }, { id: 'in', name: 'IN', x: 0, y: 30 }, { id: 'gnd', name: 'GND', x: 0, y: 45 },
    { id: 'com', name: 'COM', x: 100, y: 15 }, { id: 'no', name: 'NO', x: 100, y: 45 }
  ], val: '10A / 250VAC' },
  { type: 'buzzer', label: 'Active Piezo Buzzer', category: 'Actuators', pins: [{ id: 'pos', name: '+', x: 0, y: 20 }, { id: 'neg', name: '-', x: 60, y: 20 }], val: '5V / 2.3kHz' },

  // Instruments
  { type: 'multimeter', label: 'Digital Multimeter', category: 'Instruments', pins: [{ id: 'red', name: 'V/Ω (Red)', x: 20, y: 65 }, { id: 'com', name: 'COM (Blk)', x: 70, y: 65 }], val: 'DC 20V Range' },
  { type: 'oscilloscope', label: '2-CH Oscilloscope', category: 'Instruments', pins: [
    { id: 'ch1', name: 'CH1 In', x: 0, y: 20 }, { id: 'ch2', name: 'CH2 In', x: 0, y: 40 }, { id: 'gnd', name: 'GND', x: 100, y: 30 }
  ], val: '20MHz Dual CH' },

  // Microcontrollers
  { type: 'esp32', label: 'ESP32 NodeMCU DevKit', category: 'Microcontrollers', pins: [
    { id: '3v3', name: '3V3', x: 0, y: 15 }, { id: 'gnd1', name: 'GND', x: 0, y: 30 }, { id: 'd2', name: 'D2 (LED)', x: 0, y: 45 },
    { id: 'd4', name: 'D4', x: 0, y: 60 }, { id: 'd18', name: 'D18 (PWM)', x: 0, y: 75 },
    { id: 'a0', name: 'A0 (VP)', x: 140, y: 15 }, { id: 'a1', name: 'A1 (VN)', x: 140, y: 30 }, { id: 'a2', name: 'A2 (G34)', x: 140, y: 45 },
    { id: 'gnd2', name: 'GND', x: 140, y: 60 }, { id: '5v', name: 'VIN (5V)', x: 140, y: 75 }
  ], val: 'ESP-WROOM-32' },
  { type: 'arduino_uno', label: 'Arduino Uno R3', category: 'Microcontrollers', pins: [
    { id: '5v', name: '5V', x: 0, y: 20 }, { id: '3v3', name: '3V3', x: 0, y: 35 }, { id: 'gnd', name: 'GND', x: 0, y: 50 },
    { id: 'a0', name: 'A0', x: 0, y: 70 }, { id: 'a1', name: 'A1', x: 0, y: 85 },
    { id: 'd13', name: 'D13 (LED)', x: 140, y: 20 }, { id: 'd9', name: 'D9 (~PWM)', x: 140, y: 40 }, { id: 'd8', name: 'D8', x: 140, y: 60 }, { id: 'd4', name: 'D4', x: 140, y: 80 }
  ], val: 'ATmega328P 16MHz' }
];

// Rich Visual Component Graphic component
export function ComponentGraphic({ type, val, width = 40, height = 24 }) {
  switch (type) {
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
    default:
      return (
        <div className="w-8 h-6 rounded bg-[#1e293b] border border-cyan-500/30 flex items-center justify-center text-[10px] text-cyan-300 font-bold shrink-0">
          ⚡
        </div>
      );
  }
}

export default function CircuitBuilderProteus({
  placedComponents,
  setPlacedComponents,
  wires,
  setWires,
  onExecuteIn3D,
  activeCategory,
  setActiveCategory,
  onOpenPrintModal
}) {
  const [selectedCompId, setSelectedCompId] = useState(null);
  const [wiringStart, setWiringStart] = useState(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [draggedComp, setDraggedComp] = useState(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [isPrintMenuOpen, setIsPrintMenuOpen] = useState(false);

  // Context Menu State for Editing Variable Values (Right Click)
  const [contextMenu, setContextMenu] = useState(null);
  const [editValueText, setEditValueText] = useState('');

  const canvasRef = useRef(null);

  // Keyboard shortcut listener for Rotate (R) and Delete (Del / Backspace)
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Don't trigger shortcuts if user is typing in an input
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedCompId) {
        handleDelete();
      } else if ((e.key === 'r' || e.key === 'R') && selectedCompId) {
        handleRotate();
      } else if (e.key === 'Escape') {
        setSelectedCompId(null);
        setWiringStart(null);
        setContextMenu(null);
        setIsPrintMenuOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedCompId]);

  const handleClear = () => {
    if (window.confirm('Clear all placed components?')) {
      setPlacedComponents([]);
      setWires([]);
      setSelectedCompId(null);
      setWiringStart(null);
      setContextMenu(null);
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

  const handlePinClick = (compId, pinId, pinX, pinY, e) => {
    e.stopPropagation();
    const comp = placedComponents.find((c) => c.id === compId);
    if (!comp) return;

    const absX = comp.x + pinX;
    const absY = comp.y + pinY;

    if (!wiringStart) {
      setWiringStart({ compId, pinId, x: absX, y: absY });
    } else {
      if (wiringStart.compId !== compId || wiringStart.pinId !== pinId) {
        // Auto-assign clean wire color based on pin type
        const startComp = placedComponents.find((c) => c.id === wiringStart.compId);
        const startPin = startComp?.pins?.find((p) => p.id === wiringStart.pinId);
        const endPin = comp.pins?.find((p) => p.id === pinId);
        
        const pinNames = `${startPin?.name || ''} ${endPin?.name || ''}`.toLowerCase();
        let color = '#22c55e'; // Green signal
        if (pinNames.includes('vcc') || pinNames.includes('5v') || pinNames.includes('3v3') || pinNames.includes('pos') || pinNames.includes('+')) {
          color = '#ef4444'; // Red Power
        } else if (pinNames.includes('gnd') || pinNames.includes('neg') || pinNames.includes('-') || pinNames.includes('com')) {
          color = '#0f172a'; // Black Ground
        } else if (pinNames.includes('pwm') || pinNames.includes('sig') || pinNames.includes('data') || pinNames.includes('ao')) {
          color = '#eab308'; // Amber/Yellow
        }

        const newWire = {
          id: `wire_${Date.now()}`,
          fromComp: wiringStart.compId,
          fromPin: wiringStart.pinId,
          toComp: compId,
          toPin: pinId,
          color
        };
        setWires((prev) => [...prev, newWire]);
      }
      setWiringStart(null);
    }
  };

  const handleCanvasMouseMove = (e) => {
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setMousePos({ x, y });

    if (draggedComp) {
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
    setPlacedComponents((prev) => prev.filter((c) => c.id !== selectedCompId));
    setWires((prev) => prev.filter((w) => w.fromComp !== selectedCompId && w.toComp !== selectedCompId));
    setSelectedCompId(null);
    setContextMenu(null);
  };

  const handleDeleteWire = (wireId, e) => {
    e.stopPropagation();
    setWires((prev) => prev.filter((w) => w.id !== wireId));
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
      { id: 'w2', fromComp: 'sol_1', fromPin: 'neg', toComp: 'ctrl_1', toPin: 'pv_neg', color: '#0f172a' },
      { id: 'w3', fromComp: 'ctrl_1', fromPin: 'out_pos', toComp: 'led_1', toPin: 'anode', color: '#ef4444' },
      { id: 'w4', fromComp: 'ctrl_1', fromPin: 'out_neg', toComp: 'led_1', toPin: 'cathode', color: '#0f172a' },
      { id: 'w5', fromComp: 'led_1', fromPin: 'anode', toComp: 'm_1', toPin: 'red', color: '#ef4444' },
      { id: 'w6', fromComp: 'led_1', fromPin: 'cathode', toComp: 'm_1', toPin: 'com', color: '#0f172a' },
    ]);
    setSelectedCompId('sol_1');
  };

  const categories = ['All', 'Passives', 'Semiconductors', 'Power', 'Sensors', 'Actuators', 'Instruments', 'Microcontrollers'];
  const filteredCatalog = COMPONENT_CATALOG.filter(c => !activeCategory || activeCategory === 'All' || c.category === activeCategory);

  const selectedComp = placedComponents.find(c => c.id === selectedCompId);

  return (
    <div className="w-full h-full flex flex-col bg-[#070b14] text-slate-100 select-none overflow-hidden font-sans">
      {/* ── Top Action Bar (Overflow visible for Print dropdown) ── */}
      <div className="h-11 shrink-0 bg-[#0b101d] border-b border-[#1a253c] px-3 flex items-center justify-between text-xs overflow-visible relative z-30">
        <div className="flex items-center gap-2 shrink-0">
          <span className="w-2.5 h-2.5 rounded-sm bg-cyan-400 shadow-[0_0_8px_rgba(6,182,212,0.6)] shrink-0" />
          <span className="font-extrabold text-cyan-400 shrink-0 text-xs tracking-wide">PROTEUS SCHEMATIC WORKBENCH</span>
          <div className="hidden sm:flex items-center gap-1.5 text-[10px] text-slate-400 bg-[#070b14] px-2 py-0.5 rounded border border-[#1a253c]">
            <span>Netlist: <b className="text-emerald-400 font-mono">{wires.length}</b></span>
            <span>|</span>
            <span>Parts: <b className="text-purple-400 font-mono">{placedComponents.length}</b></span>
          </div>
        </div>

        {/* Toolbar Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={handleRotate}
            disabled={!selectedCompId}
            className="flex items-center gap-1 px-2.5 py-1 bg-[#131c31] hover:bg-[#1a253c] disabled:opacity-30 disabled:hover:bg-[#131c31] text-slate-200 rounded-lg border border-[#22314e] text-[11px] transition"
            title="Rotate Component (R)"
          >
            <RotateCw className="w-3 h-3 text-cyan-400" />
            <span>Rotate (R)</span>
          </button>
          <button
            onClick={handleDelete}
            disabled={!selectedCompId}
            className="flex items-center gap-1 px-2.5 py-1 bg-rose-950/60 hover:bg-rose-900/80 disabled:opacity-30 disabled:hover:bg-rose-950/60 text-rose-300 rounded-lg border border-rose-800/80 text-[11px] transition"
            title="Delete Selected Component (Del)"
          >
            <Trash2 className="w-3 h-3" />
            <span>Delete</span>
          </button>
          <button
            onClick={handleClear}
            className="px-2.5 py-1 bg-[#131c31] hover:bg-[#1a253c] text-slate-300 rounded-lg border border-[#22314e] text-[11px] transition"
          >
            Clear
          </button>
          <button
            onClick={handleLoadSolarSample}
            className="px-2.5 py-1 bg-[#131c31] hover:bg-[#1a253c] text-purple-300 rounded-lg border border-purple-500/40 text-[11px] font-semibold transition"
          >
            Sample
          </button>

          {/* Print Selection Dropdown */}
          <div className="relative">
            <button
              onClick={() => setIsPrintMenuOpen(!isPrintMenuOpen)}
              className="flex items-center gap-1 px-3 py-1 bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 rounded-lg border border-cyan-500/40 text-[11px] font-bold shadow transition active:scale-95"
              title="Print Manual / Photo Export"
            >
              <Printer className="w-3 h-3 text-cyan-400" />
              <span>Print</span>
              <ChevronDown className="w-3 h-3 text-cyan-400" />
            </button>

            {isPrintMenuOpen && (
              <div 
                className="absolute right-0 top-full mt-2 w-72 bg-[#0b101d] border border-cyan-500/30 rounded-xl shadow-[0_10px_25px_rgba(0,0,0,0.8)] py-1.5 z-50 text-left font-sans"
              >
                <div className="px-3 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-[#1a253c]">
                  Select Export Document
                </div>
                <button
                  onClick={() => {
                    setIsPrintMenuOpen(false);
                    onOpenPrintModal('2d');
                  }}
                  className="w-full px-3 py-2.5 hover:bg-[#131c31] text-left flex items-start gap-2.5 transition"
                >
                  <FileText className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs font-bold text-white">2D Schematic & Hardware Guide</div>
                    <div className="text-[10px] text-slate-400">CAD blueprint, 2D parts list & pinout manual</div>
                  </div>
                </button>
                <button
                  onClick={() => {
                    setIsPrintMenuOpen(false);
                    onOpenPrintModal('3d');
                  }}
                  className="w-full px-3 py-2.5 hover:bg-[#131c31] text-left flex items-start gap-2.5 transition border-t border-[#1a253c]"
                >
                  <Camera className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs font-bold text-white">3D Tabletop Photo & Report</div>
                    <div className="text-[10px] text-slate-400">Bench camera snapshot & telemetry report</div>
                  </div>
                </button>
              </div>
            )}
          </div>

          {/* Prominent Execute Button */}
          <button
            onClick={onExecuteIn3D}
            className="flex items-center gap-1.5 px-3 py-1 bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white font-bold text-xs rounded-lg shadow-[0_0_12px_rgba(16,185,129,0.35)] transition active:scale-95 ml-1"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>EXECUTE IN 3D →</span>
          </button>
        </div>
      </div>

      {/* ── Main Split: Left Component Library with Graphics | Right Workbench Canvas ── */}
      <div className="flex-1 flex overflow-hidden min-h-0">
        {/* Left Component Library Drawer */}
        <div className="w-64 shrink-0 bg-[#0b101d] border-r border-[#1a253c] flex flex-col overflow-hidden">
          <div className="p-2.5 bg-[#0f172a] border-b border-[#1a253c] text-[11px] font-bold text-slate-300 flex justify-between items-center">
            <span className="text-cyan-400 font-extrabold uppercase tracking-wide">COMPONENT LIBRARY</span>
            <span className="text-[10px] bg-cyan-500/10 text-cyan-300 px-1.5 py-0.5 rounded border border-cyan-500/20 font-mono">
              {filteredCatalog.length} Parts
            </span>
          </div>

          {/* Category Filter Pills */}
          <div className="p-1.5 border-b border-[#1a253c] flex flex-wrap gap-1 bg-[#070b14] shrink-0">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-2 py-0.5 text-[9px] rounded-md transition font-medium ${
                  (activeCategory || 'All') === cat 
                    ? 'bg-cyan-600 text-white font-bold shadow' 
                    : 'text-slate-400 hover:text-slate-200 hover:bg-[#131c31]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Component List with Visual Graphics */}
          <div className="flex-1 overflow-y-auto p-1.5 space-y-1.5">
            {filteredCatalog.map((item) => (
              <div
                key={item.type}
                onClick={() => handleAddComponent(item)}
                className="p-2 rounded-xl bg-[#0e1627] hover:bg-[#152038] border border-[#1a253c] hover:border-cyan-500/60 cursor-pointer transition group flex items-center gap-2.5"
              >
                {/* Visual Component Graphic */}
                <div className="w-12 h-9 rounded-lg bg-[#070b14] border border-[#1e293b] flex items-center justify-center overflow-hidden shrink-0 group-hover:scale-105 transition-transform">
                  <ComponentGraphic type={item.type} val={item.val} width={44} height={26} />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[11px] text-slate-200 group-hover:text-cyan-300 truncate">
                      {item.label}
                    </span>
                    <span className="text-[8px] font-mono bg-[#1a253c] px-1 rounded text-purple-300">
                      {item.pins.length}P
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-400 flex justify-between items-center mt-0.5">
                    <span className="truncate text-slate-400">{item.val || item.category}</span>
                    <span className="text-cyan-400 font-bold group-hover:underline shrink-0">+ Add</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Quick Tips Box */}
          <div className="p-2 bg-[#070b14] border-t border-[#1a253c] text-[10px] text-slate-400 font-sans shrink-0 space-y-0.5">
            <div className="text-cyan-300 font-bold">💡 Quick Shortcuts:</div>
            <div>• <b>Click red pin</b> to start auto-wiring</div>
            <div>• <b>Right click component</b> to change value</div>
            <div>• <b>R key</b> to rotate | <b>Del key</b> to delete</div>
          </div>
        </div>

        {/* Right Workbench Canvas Grid */}
        <div
          ref={canvasRef}
          onMouseMove={handleCanvasMouseMove}
          onMouseUp={handleCanvasMouseUp}
          onClick={() => { 
            setSelectedCompId(null); 
            setWiringStart(null); 
            setContextMenu(null);
            setIsPrintMenuOpen(false);
          }}
          className="flex-1 min-w-0 relative overflow-hidden bg-[#111a2e] cursor-crosshair"
          style={{
            backgroundImage: `
              radial-gradient(circle, #243556 1.2px, transparent 1.2px),
              linear-gradient(to right, rgba(30, 48, 80, 0.25) 1px, transparent 1px),
              linear-gradient(to bottom, rgba(30, 48, 80, 0.25) 1px, transparent 1px)
            `,
            backgroundSize: '20px 20px, 100px 100px, 100px 100px'
          }}
        >
          {/* Canvas Title Watermark */}
          <div className="absolute top-2 left-3 text-[#243556] font-mono text-xs font-bold pointer-events-none select-none">
            PROTEUS SCHEMATIC WORKBENCH • SHEET 1
          </div>

          {/* Floating Action Badge above Selected Component */}
          {selectedComp && (
            <div
              className="absolute z-40 flex items-center gap-1 bg-[#0b101d] border border-cyan-400 rounded-lg p-1 shadow-2xl animate-fade-in pointer-events-auto"
              style={{
                left: `${selectedComp.x}px`,
                top: `${Math.max(10, selectedComp.y - 36)}px`
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={handleRotate}
                className="px-2 py-0.5 bg-[#131c31] hover:bg-[#1a253c] text-cyan-300 rounded text-[10px] font-bold flex items-center gap-1 transition"
                title="Rotate 90 degrees (R)"
              >
                <RotateCw className="w-3 h-3" />
                <span>Rotate</span>
              </button>
              <button
                onClick={(e) => handleOpenContextMenu(selectedComp, e)}
                className="px-2 py-0.5 bg-[#131c31] hover:bg-[#1a253c] text-purple-300 rounded text-[10px] font-bold flex items-center gap-1 transition"
                title="Change Component Value"
              >
                <Edit3 className="w-3 h-3" />
                <span>Value</span>
              </button>
              <button
                onClick={handleDelete}
                className="px-2 py-0.5 bg-rose-950/80 hover:bg-rose-900 text-rose-300 rounded text-[10px] font-bold flex items-center gap-1 transition"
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
            const w = comp.pins.length > 4 ? 145 : 100;
            const h = comp.pins.length > 4 ? 85 : 48;

            return (
              <div
                key={comp.id}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedCompId(comp.id);
                }}
                onContextMenu={(e) => handleOpenContextMenu(comp, e)}
                onMouseDown={(e) => {
                  e.stopPropagation();
                  setSelectedCompId(comp.id);
                  setDraggedComp(comp.id);
                  const rect = canvasRef.current.getBoundingClientRect();
                  setDragOffset({
                    x: e.clientX - rect.left - comp.x,
                    y: e.clientY - rect.top - comp.y
                  });
                }}
                className={`absolute rounded-xl transition-all select-none cursor-move ${
                  isSelected 
                    ? 'ring-2 ring-cyan-400 shadow-[0_0_18px_rgba(6,182,212,0.5)] z-20' 
                    : 'hover:border-cyan-500/60 z-10'
                }`}
                style={{
                  left: `${comp.x}px`,
                  top: `${comp.y}px`,
                  width: `${w}px`,
                  height: `${h}px`,
                  transform: `rotate(${comp.rotation}deg)`,
                  backgroundColor: comp.category === 'Microcontrollers' ? '#0b101d' : '#0e1627',
                  border: isSelected ? '2px solid #22d3ee' : '1.5px solid #243556'
                }}
              >
                {/* Component Label Header */}
                <div className="px-2 py-0.5 bg-[#152038] border-b border-[#243556] text-[9px] font-bold text-slate-200 truncate flex justify-between items-center rounded-t-xl">
                  <span className="truncate">{comp.label}</span>
                  {comp.val && (
                    <span className="text-purple-300 font-mono text-[8px] bg-purple-500/10 px-1 rounded border border-purple-500/20">
                      {comp.val}
                    </span>
                  )}
                </div>

                {/* Body Component Graphic */}
                <div className="flex-1 h-[calc(100%-18px)] flex items-center justify-center p-1">
                  <ComponentGraphic type={comp.type} val={comp.val} width={w - 24} height={h - 22} />
                </div>

                {/* Connection Pins with Terminals */}
                {comp.pins.map((pin) => {
                  const isPinWiringStart = wiringStart?.compId === comp.id && wiringStart?.pinId === pin.id;

                  return (
                    <div
                      key={pin.id}
                      onClick={(e) => handlePinClick(comp.id, pin.id, pin.x, pin.y, e)}
                      className="absolute group z-30"
                      style={{ left: `${pin.x - 5}px`, top: `${pin.y - 5}px` }}
                      title={`Pin: ${pin.name} (Click to wire)`}
                    >
                      <div 
                        className={`w-3 h-3 rounded-full border border-white hover:scale-150 transition-transform cursor-pointer shadow ${
                          isPinWiringStart 
                            ? 'bg-amber-400 ring-2 ring-amber-300 animate-ping' 
                            : 'bg-rose-500 hover:bg-emerald-400'
                        }`} 
                      />
                      <span className="absolute -top-4 left-3 text-[8px] bg-black/90 px-1.5 py-0.5 rounded text-cyan-300 opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap z-40 border border-slate-700">
                        {pin.name}
                      </span>
                    </div>
                  );
                })}
              </div>
            );
          })}

          {/* SVG Canvas overlay for Automatic Manhattan Orthogonal Wires */}
          <svg className="absolute inset-0 w-full h-full pointer-events-none">
            {wires.map((wire) => {
              const fromComp = placedComponents.find((c) => c.id === wire.fromComp);
              const toComp = placedComponents.find((c) => c.id === wire.toComp);
              if (!fromComp || !toComp) return null;

              const fromPin = fromComp.pins.find((p) => p.id === wire.fromPin);
              const toPin = toComp.pins.find((p) => p.id === wire.toPin);
              if (!fromPin || !toPin) return null;

              const x1 = fromComp.x + fromPin.x;
              const y1 = fromComp.y + fromPin.y;
              const x2 = toComp.x + toPin.x;
              const y2 = toComp.y + toPin.y;

              const midX = (x1 + x2) / 2;
              const pathD = `M ${x1} ${y1} L ${midX} ${y1} L ${midX} ${y2} L ${x2} ${y2}`;

              return (
                <g key={wire.id} className="pointer-events-auto cursor-pointer group">
                  {/* Thick Invisible Hover Hit Area */}
                  <path
                    d={pathD}
                    fill="none"
                    stroke="transparent"
                    strokeWidth="10"
                    onClick={(e) => handleDeleteWire(wire.id, e)}
                  />
                  {/* Outer Glow */}
                  <path
                    d={pathD}
                    fill="none"
                    stroke={wire.color || '#22c55e'}
                    strokeWidth="4"
                    strokeOpacity="0.2"
                  />
                  {/* Conductor Line */}
                  <path
                    d={pathD}
                    fill="none"
                    stroke={wire.color || '#22c55e'}
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                  {/* Solder Terminals */}
                  <circle cx={x1} cy={y1} r="3.5" fill={wire.color || '#22c55e'} stroke="#ffffff" strokeWidth="1" />
                  <circle cx={x2} cy={y2} r="3.5" fill={wire.color || '#22c55e'} stroke="#ffffff" strokeWidth="1" />
                </g>
              );
            })}

            {/* Smart In-Progress Automatic Manhattan Wire Route */}
            {wiringStart && (
              <g>
                {(() => {
                  const x1 = wiringStart.x;
                  const y1 = wiringStart.y;
                  const x2 = mousePos.x;
                  const y2 = mousePos.y;
                  const midX = (x1 + x2) / 2;
                  const routePath = `M ${x1} ${y1} L ${midX} ${y1} L ${midX} ${y2} L ${x2} ${y2}`;

                  return (
                    <>
                      <path
                        d={routePath}
                        fill="none"
                        stroke="#06b6d4"
                        strokeWidth="2"
                        strokeDasharray="4 3"
                        className="animate-pulse"
                      />
                      <circle cx={x2} cy={y2} r="4" fill="#06b6d4" stroke="#ffffff" strokeWidth="1" />
                    </>
                  );
                })()}
              </g>
            )}
          </svg>

          {/* Right Click Context Menu to Change Variable Values */}
          {contextMenu && (
            <div
              className="fixed z-50 bg-[#0b101d] border border-cyan-500/40 rounded-2xl shadow-[0_12px_30px_rgba(0,0,0,0.85)] p-3 w-64 text-slate-100 font-sans"
              style={{
                left: `${Math.min(window.innerWidth - 270, contextMenu.x)}px`,
                top: `${Math.min(window.innerHeight - 260, contextMenu.y)}px`
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-[#1a253c] pb-2 mb-2.5">
                <div className="flex items-center gap-1.5 font-bold text-xs text-cyan-400">
                  <Sliders className="w-3.5 h-3.5" />
                  <span>Configure {contextMenu.label}</span>
                </div>
                <button
                  onClick={() => setContextMenu(null)}
                  className="p-1 rounded hover:bg-[#131c31] text-slate-400 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Custom Value Input */}
              <div className="mb-2.5">
                <label className="text-[10px] text-slate-400 block mb-1 font-mono">Component Value / Spec:</label>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={editValueText}
                    onChange={(e) => setEditValueText(e.target.value)}
                    placeholder="e.g. 10kΩ, 10µF, 5V"
                    className="flex-1 px-2.5 py-1.5 bg-[#070b14] border border-[#243556] rounded-lg text-xs font-mono text-cyan-300 focus:outline-none focus:border-cyan-400"
                  />
                  <button
                    onClick={() => handleSaveValue()}
                    className="px-2.5 py-1 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg text-xs font-bold transition flex items-center gap-1"
                  >
                    <Check className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {/* Quick Presets for this component */}
              {COMPONENT_VALUE_PRESETS[contextMenu.type] && (
                <div>
                  <div className="text-[10px] text-slate-400 mb-1.5 font-mono">Quick Presets:</div>
                  <div className="flex flex-wrap gap-1">
                    {COMPONENT_VALUE_PRESETS[contextMenu.type].map((preset) => (
                      <button
                        key={preset}
                        onClick={() => handleSaveValue(preset)}
                        className="px-2 py-0.5 rounded-md bg-[#131c31] hover:bg-cyan-500/20 hover:text-cyan-300 border border-[#22314e] text-[10px] font-mono text-slate-300 transition"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
