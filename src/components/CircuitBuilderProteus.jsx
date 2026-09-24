import React, { useState, useRef } from 'react';
import { 
  Play, Trash2, RotateCw, Cpu, CheckCircle2, ArrowRight, Printer,
  ChevronDown, FileText, Camera
} from 'lucide-react';

export const COMPONENT_CATALOG = [
  // Passives
  { type: 'resistor', label: 'Resistor', category: 'Passives', pins: [{ id: '1', name: '1', x: 0, y: 20 }, { id: '2', name: '2', x: 80, y: 20 }], val: '10kΩ' },
  { type: 'capacitor', label: 'Capacitor', category: 'Passives', pins: [{ id: 'pos', name: '+', x: 0, y: 20 }, { id: 'neg', name: '-', x: 60, y: 20 }], val: '10µF' },
  { type: 'potentiometer', label: 'Potentiometer', category: 'Passives', pins: [{ id: '1', name: '1', x: 0, y: 10 }, { id: 'w', name: 'W', x: 40, y: 40 }, { id: '2', name: '2', x: 80, y: 10 }], val: '10k' },
  
  // Semiconductors
  { type: 'diode', label: 'Diode (1N4007)', category: 'Semiconductors', pins: [{ id: 'a', name: 'A', x: 0, y: 20 }, { id: 'k', name: 'K', x: 60, y: 20 }] },
  { type: 'led', label: 'LED (Green)', category: 'Semiconductors', pins: [{ id: 'anode', name: 'A (+)', x: 0, y: 20 }, { id: 'cathode', name: 'K (-)', x: 60, y: 20 }] },
  { type: 'transistor_npn', label: 'NPN (BC547)', category: 'Semiconductors', pins: [{ id: 'b', name: 'B', x: 0, y: 25 }, { id: 'c', name: 'C', x: 60, y: 5 }, { id: 'e', name: 'E', x: 60, y: 45 }] },
  { type: 'transistor_pnp', label: 'PNP (BC557)', category: 'Semiconductors', pins: [{ id: 'b', name: 'B', x: 0, y: 25 }, { id: 'e', name: 'E', x: 60, y: 5 }, { id: 'c', name: 'C', x: 60, y: 45 }] },

  // Power & Sources
  { type: 'dc_source', label: 'DC Voltage (5V)', category: 'Power', pins: [{ id: 'pos', name: 'VCC (+)', x: 60, y: 10 }, { id: 'neg', name: 'GND (-)', x: 60, y: 40 }] },
  { type: 'gnd', label: 'Ground (GND)', category: 'Power', pins: [{ id: 'gnd', name: 'GND', x: 25, y: 0 }] },
  { type: 'solar', label: 'Solar PV Panel (10W)', category: 'Power', pins: [{ id: 'pos', name: 'V+', x: 0, y: 25 }, { id: 'neg', name: 'V-', x: 100, y: 25 }] },
  { type: 'controller', label: 'MPPT Charge Controller', category: 'Power', pins: [
    { id: 'pv_pos', name: 'PV+', x: 0, y: 15 }, { id: 'pv_neg', name: 'PV-', x: 0, y: 45 },
    { id: 'out_pos', name: 'BAT+', x: 120, y: 15 }, { id: 'out_neg', name: 'BAT-', x: 120, y: 45 }
  ]},

  // Sensors
  { type: 'ldr_module', label: 'LDR Light Sensor', category: 'Sensors', pins: [
    { id: 'vcc', name: 'VCC', x: 0, y: 12 }, { id: 'gnd', name: 'GND', x: 0, y: 28 }, { id: 'ao', name: 'AO', x: 90, y: 20 }
  ]},
  { type: 'mq2_sensor', label: 'MQ-2 Gas / Smoke', category: 'Sensors', pins: [
    { id: 'vcc', name: 'VCC', x: 0, y: 12 }, { id: 'gnd', name: 'GND', x: 0, y: 28 }, { id: 'ao', name: 'AO', x: 90, y: 20 }
  ]},
  { type: 'ultrasonic', label: 'HC-SR04 Ultrasonic', category: 'Sensors', pins: [
    { id: 'vcc', name: 'VCC', x: 0, y: 10 }, { id: 'trig', name: 'TRIG', x: 0, y: 25 }, { id: 'echo', name: 'ECHO', x: 0, y: 40 }, { id: 'gnd', name: 'GND', x: 0, y: 55 }
  ]},
  { type: 'dht11', label: 'DHT11 Temp/Humidity', category: 'Sensors', pins: [
    { id: 'vcc', name: 'VCC', x: 0, y: 15 }, { id: 'data', name: 'DATA', x: 80, y: 25 }, { id: 'gnd', name: 'GND', x: 0, y: 35 }
  ]},

  // Actuators
  { type: 'servo_motor', label: 'SG90 Servo Motor', category: 'Actuators', pins: [
    { id: 'pwm', name: 'SIG (PWM)', x: 0, y: 15 }, { id: 'vcc', name: '5V (Red)', x: 0, y: 30 }, { id: 'gnd', name: 'GND (Brn)', x: 0, y: 45 }
  ]},
  { type: 'dc_motor', label: 'DC Gear Motor', category: 'Actuators', pins: [{ id: 'm1', name: 'M+', x: 0, y: 20 }, { id: 'm2', name: 'M-', x: 80, y: 20 }] },
  { type: 'relay_module', label: '5V Relay Module', category: 'Actuators', pins: [
    { id: 'vcc', name: 'VCC', x: 0, y: 15 }, { id: 'in', name: 'IN', x: 0, y: 30 }, { id: 'gnd', name: 'GND', x: 0, y: 45 },
    { id: 'com', name: 'COM', x: 100, y: 15 }, { id: 'no', name: 'NO', x: 100, y: 45 }
  ]},
  { type: 'buzzer', label: 'Active Piezo Buzzer', category: 'Actuators', pins: [{ id: 'pos', name: '+', x: 0, y: 20 }, { id: 'neg', name: '-', x: 60, y: 20 }] },

  // Instruments
  { type: 'multimeter', label: 'Digital Multimeter', category: 'Instruments', pins: [{ id: 'red', name: 'V/Ω (Red)', x: 20, y: 65 }, { id: 'com', name: 'COM (Blk)', x: 70, y: 65 }] },
  { type: 'oscilloscope', label: '2-CH Oscilloscope', category: 'Instruments', pins: [
    { id: 'ch1', name: 'CH1 In', x: 0, y: 20 }, { id: 'ch2', name: 'CH2 In', x: 0, y: 40 }, { id: 'gnd', name: 'GND', x: 100, y: 30 }
  ]},

  // Microcontrollers
  { type: 'esp32', label: 'ESP32 NodeMCU DevKit', category: 'Microcontrollers', pins: [
    { id: '3v3', name: '3V3', x: 0, y: 15 }, { id: 'gnd1', name: 'GND', x: 0, y: 30 }, { id: 'd2', name: 'D2 (LED)', x: 0, y: 45 },
    { id: 'd4', name: 'D4', x: 0, y: 60 }, { id: 'd18', name: 'D18 (PWM)', x: 0, y: 75 },
    { id: 'a0', name: 'A0 (VP)', x: 140, y: 15 }, { id: 'a1', name: 'A1 (VN)', x: 140, y: 30 }, { id: 'a2', name: 'A2 (G34)', x: 140, y: 45 },
    { id: 'gnd2', name: 'GND', x: 140, y: 60 }, { id: '5v', name: 'VIN (5V)', x: 140, y: 75 }
  ]},
  { type: 'arduino_uno', label: 'Arduino Uno R3', category: 'Microcontrollers', pins: [
    { id: '5v', name: '5V', x: 0, y: 20 }, { id: '3v3', name: '3V3', x: 0, y: 35 }, { id: 'gnd', name: 'GND', x: 0, y: 50 },
    { id: 'a0', name: 'A0', x: 0, y: 70 }, { id: 'a1', name: 'A1', x: 0, y: 85 },
    { id: 'd13', name: 'D13 (LED)', x: 140, y: 20 }, { id: 'd9', name: 'D9 (~PWM)', x: 140, y: 40 }, { id: 'd8', name: 'D8', x: 140, y: 60 }, { id: 'd4', name: 'D4', x: 140, y: 80 }
  ]}
];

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

  const canvasRef = useRef(null);

  const handleClear = () => {
    if (window.confirm('Clear all placed components?')) {
      setPlacedComponents([]);
      setWires([]);
      setSelectedCompId(null);
      setWiringStart(null);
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
      x: 60 + (placedComponents.length % 4) * 60,
      y: 60 + (placedComponents.length % 4) * 40,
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
        const newWire = {
          id: `wire_${Date.now()}`,
          fromComp: wiringStart.compId,
          fromPin: wiringStart.pinId,
          toComp: compId,
          toPin: pinId,
          color: '#22c55e'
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
  };

  const handleLoadSolarSample = () => {
    const p1 = COMPONENT_CATALOG.find(c => c.type === 'solar');
    const p2 = COMPONENT_CATALOG.find(c => c.type === 'controller');
    const p3 = COMPONENT_CATALOG.find(c => c.type === 'led');
    const p4 = COMPONENT_CATALOG.find(c => c.type === 'multimeter');

    const c1 = { id: 'sol_1', type: p1.type, label: p1.label, category: p1.category, pins: p1.pins, x: 50, y: 90, rotation: 0 };
    const c2 = { id: 'ctrl_1', type: p2.type, label: p2.label, category: p2.category, pins: p2.pins, x: 230, y: 90, rotation: 0 };
    const c3 = { id: 'led_1', type: p3.type, label: p3.label, category: p3.category, pins: p3.pins, x: 420, y: 100, rotation: 0 };
    const c4 = { id: 'm_1', type: p4.type, label: p4.label, category: p4.category, pins: p4.pins, x: 550, y: 70, rotation: 0 };

    setPlacedComponents([c1, c2, c3, c4]);
    setWires([
      { id: 'w1', fromComp: 'sol_1', fromPin: 'pos', toComp: 'ctrl_1', toPin: 'pv_pos', color: '#22c55e' },
      { id: 'w2', fromComp: 'sol_1', fromPin: 'neg', toComp: 'ctrl_1', toPin: 'pv_neg', color: '#22c55e' },
      { id: 'w3', fromComp: 'ctrl_1', fromPin: 'out_pos', toComp: 'led_1', toPin: 'anode', color: '#22c55e' },
      { id: 'w4', fromComp: 'ctrl_1', fromPin: 'out_neg', toComp: 'led_1', toPin: 'cathode', color: '#22c55e' },
      { id: 'w5', fromComp: 'led_1', fromPin: 'anode', toComp: 'm_1', toPin: 'red', color: '#22c55e' },
      { id: 'w6', fromComp: 'led_1', fromPin: 'cathode', toComp: 'm_1', toPin: 'com', color: '#22c55e' },
    ]);
  };

  const categories = ['All', 'Passives', 'Semiconductors', 'Power', 'Sensors', 'Actuators', 'Instruments', 'Microcontrollers'];
  const filteredCatalog = COMPONENT_CATALOG.filter(c => !activeCategory || activeCategory === 'All' || c.category === activeCategory);

  return (
    <div className="w-full h-full flex flex-col bg-[#141923] text-slate-200 select-none overflow-hidden font-mono">
      {/* ── Single Compact Action Bar ── */}
      <div className="h-10 shrink-0 bg-[#1a2235] border-b border-[#2d3a54] px-3 flex items-center justify-between text-xs overflow-hidden">
        <div className="flex items-center gap-2 shrink-0">
          <span className="w-2 h-2 rounded-sm bg-sky-400 shrink-0" />
          <span className="font-bold text-sky-400 shrink-0 text-xs">PROTEUS ISIS SCHEMATIC</span>
          <div className="hidden sm:flex items-center gap-1.5 text-[10px] text-slate-400 bg-[#10141f] px-2 py-0.5 rounded border border-[#2d3a54]">
            <span>Netlist: <b className="text-emerald-400">{wires.length}</b></span>
            <span>|</span>
            <span>Parts: <b className="text-amber-400">{placedComponents.length}</b></span>
          </div>
        </div>

        {/* Toolbar Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={handleRotate}
            disabled={!selectedCompId}
            className="flex items-center gap-1 px-2 py-1 bg-[#253046] hover:bg-[#32415e] disabled:opacity-40 text-slate-200 rounded border border-[#3b4c6e] text-[11px]"
          >
            <RotateCw className="w-3 h-3" />
            <span>Rotate</span>
          </button>
          <button
            onClick={handleDelete}
            disabled={!selectedCompId}
            className="flex items-center gap-1 px-2 py-1 bg-rose-950/60 hover:bg-rose-900/80 disabled:opacity-40 text-rose-300 rounded border border-rose-800 text-[11px]"
          >
            <Trash2 className="w-3 h-3" />
            <span>Delete</span>
          </button>
          <button
            onClick={handleClear}
            className="px-2 py-1 bg-[#253046] hover:bg-[#32415e] text-slate-300 rounded border border-[#3b4c6e] text-[11px]"
          >
            Clear
          </button>
          <button
            onClick={handleLoadSolarSample}
            className="px-2 py-1 bg-[#253046] hover:bg-[#32415e] text-amber-300 rounded border border-[#3b4c6e] text-[11px]"
          >
            Sample
          </button>
          <div className="relative">
            <button
              onClick={() => setIsPrintMenuOpen(!isPrintMenuOpen)}
              className="flex items-center gap-1 px-2.5 py-1 bg-sky-950/80 hover:bg-sky-900 text-sky-300 rounded border border-sky-700/60 text-[11px] shadow transition active:scale-95"
              title="Print Manual / Photo Export"
            >
              <Printer className="w-3 h-3 text-sky-400" />
              <span>Print</span>
              <ChevronDown className="w-2.5 h-2.5 ml-0.5 text-sky-400" />
            </button>

            {isPrintMenuOpen && (
              <div 
                className="absolute right-0 top-full mt-1.5 w-64 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl py-1.5 z-50 text-left font-sans"
                onClick={() => setIsPrintMenuOpen(false)}
              >
                <div className="px-3 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-800">
                  Select Print / Export
                </div>
                <button
                  onClick={() => onOpenPrintModal('2d')}
                  className="w-full px-3 py-2 hover:bg-slate-800 text-left flex items-start gap-2.5 transition"
                >
                  <FileText className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs font-bold text-white">2D Schematic & Hardware Guide</div>
                    <div className="text-[10px] text-slate-400">Connected CAD blueprint, parts list & pinouts</div>
                  </div>
                </button>
                <button
                  onClick={() => onOpenPrintModal('3d')}
                  className="w-full px-3 py-2 hover:bg-slate-800 text-left flex items-start gap-2.5 transition border-t border-slate-800/80"
                >
                  <Camera className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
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
            className="flex items-center gap-1.5 px-3 py-1 bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white font-bold text-xs rounded shadow transition active:scale-95 ml-1"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>EXECUTE IN 3D →</span>
          </button>
        </div>
      </div>

      {/* ── Main Split: Left Catalog | Right Blueprint Canvas ── */}
      <div className="flex-1 flex overflow-hidden min-h-0">
        {/* Left Component Library Drawer (w-56 shrink-0) */}
        <div className="w-56 shrink-0 bg-[#182030] border-r border-[#2d3a54] flex flex-col overflow-hidden">
          <div className="p-2 bg-[#1b2436] border-b border-[#2d3a54] text-[10px] font-bold text-slate-300 flex justify-between items-center">
            <span>DEVICE LIBRARIES</span>
            <span className="text-sky-400">{filteredCatalog.length} Parts</span>
          </div>

          {/* Category Filter Pills */}
          <div className="p-1 border-b border-[#2d3a54] flex flex-wrap gap-1 bg-[#10141f] shrink-0">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-1.5 py-0.5 text-[9px] rounded transition ${
                  (activeCategory || 'All') === cat ? 'bg-sky-600 text-white font-bold' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Component List */}
          <div className="flex-1 overflow-y-auto p-1 space-y-1">
            {filteredCatalog.map((item) => (
              <div
                key={item.type}
                onClick={() => handleAddComponent(item)}
                className="p-1.5 rounded bg-[#101522] hover:bg-[#253046] border border-[#232c40] hover:border-sky-500/60 cursor-pointer transition group"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[11px] text-sky-300 group-hover:text-white truncate">{item.label}</span>
                  <span className="text-[8px] bg-[#1e2638] px-1 py-0.2 rounded text-slate-400">{item.pins.length}P</span>
                </div>
                <div className="text-[9px] text-slate-500 font-sans mt-0.5 flex justify-between">
                  <span>{item.category}</span>
                  <span className="text-emerald-400 group-hover:underline">+ Add</span>
                </div>
              </div>
            ))}
          </div>

          {/* Instructions */}
          <div className="p-2 bg-[#10141f] border-t border-[#2d3a54] text-[9px] text-slate-400 font-sans shrink-0">
            <div>• Click pin (red dot) to wire</div>
            <div>• Drag parts to arrange</div>
          </div>
        </div>

        {/* Right Proteus Canvas Grid (flex-1 min-w-0 overflow-hidden) */}
        <div
          ref={canvasRef}
          onMouseMove={handleCanvasMouseMove}
          onMouseUp={handleCanvasMouseUp}
          onClick={() => { setSelectedCompId(null); setWiringStart(null); }}
          className="flex-1 min-w-0 relative overflow-hidden bg-[#10141f] cursor-crosshair"
          style={{
            backgroundImage: `
              radial-gradient(circle, #384b6e 1px, transparent 1px),
              linear-gradient(to right, rgba(45, 58, 84, 0.2) 1px, transparent 1px),
              linear-gradient(to bottom, rgba(45, 58, 84, 0.2) 1px, transparent 1px)
            `,
            backgroundSize: '20px 20px, 100px 100px, 100px 100px'
          }}
        >
          {/* Canvas Title Watermark */}
          <div className="absolute top-2 left-3 text-[#2d3a54] font-mono text-xs font-bold pointer-events-none select-none">
            PROTEUS SCHEMATIC WORKBENCH • SHEET 1
          </div>

          {/* Render All Components */}
          {placedComponents.map((comp) => {
            const isSelected = selectedCompId === comp.id;
            const w = comp.pins.length > 4 ? 140 : 95;
            const h = comp.pins.length > 4 ? 85 : 45;

            return (
              <div
                key={comp.id}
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
                className={`absolute rounded transition-shadow select-none ${
                  isSelected ? 'ring-2 ring-sky-400 shadow-xl' : ''
                }`}
                style={{
                  left: `${comp.x}px`,
                  top: `${comp.y}px`,
                  width: `${w}px`,
                  height: `${h}px`,
                  transform: `rotate(${comp.rotation}deg)`,
                  backgroundColor: comp.category === 'Microcontrollers' ? '#141e2e' : '#182234',
                  border: isSelected ? '2px solid #38bdf8' : '1.5px solid #4a5d80'
                }}
              >
                {/* Component Label Header */}
                <div className="px-1.5 py-0.5 bg-[#253247] border-b border-[#3b4c6e] text-[9px] font-bold text-sky-200 truncate flex justify-between items-center">
                  <span className="truncate">{comp.label}</span>
                  {comp.val && <span className="text-amber-300 font-mono text-[8px]">{comp.val}</span>}
                </div>

                {/* Body Schematic Symbol */}
                <div className="flex-1 flex items-center justify-center p-1 text-slate-400 text-[9px] font-bold uppercase tracking-wider">
                  {comp.type === 'resistor' && '—[ R ]—'}
                  {comp.type === 'capacitor' && '—||—'}
                  {comp.type === 'transistor_npn' && 'NPN ⇥'}
                  {comp.type === 'transistor_pnp' && 'PNP ⇤'}
                  {comp.type === 'diode' && '—|▷|—'}
                  {comp.type === 'led' && '💡 LED'}
                  {comp.type === 'solar' && '☀️ SOLAR PV'}
                  {comp.type === 'multimeter' && '📊 DMM [V]'}
                  {comp.type === 'esp32' && 'ESP32 MCU'}
                  {comp.type === 'arduino_uno' && 'ARDUINO R3'}
                  {!['resistor', 'capacitor', 'transistor_npn', 'transistor_pnp', 'diode', 'led', 'solar', 'multimeter', 'esp32', 'arduino_uno'].includes(comp.type) && comp.type}
                </div>

                {/* Connection Pins with Terminals */}
                {comp.pins.map((pin) => (
                  <div
                    key={pin.id}
                    onClick={(e) => handlePinClick(comp.id, pin.id, pin.x, pin.y, e)}
                    className="absolute group"
                    style={{ left: `${pin.x - 5}px`, top: `${pin.y - 5}px` }}
                    title={`Pin: ${pin.name}`}
                  >
                    <div className="w-2.5 h-2.5 rounded-full bg-rose-500 border border-white hover:bg-emerald-400 hover:scale-150 transition-transform cursor-pointer shadow" />
                    <span className="absolute -top-3 left-3 text-[8px] bg-black/80 px-1 rounded text-slate-300 opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap z-30">
                      {pin.name}
                    </span>
                  </div>
                ))}
              </div>
            );
          })}

          {/* SVG Canvas overlay for Proteus Manhattan Orthogonal Wires */}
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
                <g key={wire.id}>
                  <path
                    d={pathD}
                    fill="none"
                    stroke={wire.color || '#22c55e'}
                    strokeWidth="2"
                    strokeLinecap="square"
                  />
                  <circle cx={x1} cy={y1} r="3" fill="#22c55e" />
                  <circle cx={x2} cy={y2} r="3" fill="#22c55e" />
                </g>
              );
            })}

            {/* In-progress Rubberband Wire */}
            {wiringStart && (
              <line
                x1={wiringStart.x}
                y1={wiringStart.y}
                x2={mousePos.x}
                y2={mousePos.y}
                stroke="#eab308"
                strokeWidth="2"
                strokeDasharray="4,4"
              />
            )}
          </svg>

          {/* Empty Sheet Placeholder */}
          {placedComponents.length === 0 && (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-500 pointer-events-none p-4">
              <Cpu className="w-10 h-10 mb-2 text-[#2d3a54]" />
              <h3 className="text-sm font-bold text-slate-400">Blank Schematic Sheet</h3>
              <p className="text-[11px] max-w-xs text-center mt-1 text-slate-500 font-sans">
                Click any part in the library to place it, or click "Sample" above. Connect pins with wires, then click "EXECUTE IN 3D"!
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
