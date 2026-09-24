import React, { useState, useEffect } from 'react';
import { 
  Printer, X, Cpu, Zap, AlertTriangle, CheckCircle, Info, ArrowRight, 
  RotateCcw, Sparkles, ShieldAlert, CheckSquare, Layers, FileText, Camera,
  RefreshCw, Sun, Cloud, MapPin, Gauge
} from 'lucide-react';

// Pinout and Hardware Configuration details for all standard components
const PIN_CONFIG_DETAILS = {
  solar: {
    title: 'Solar PV Panel (10W Photovoltaic)',
    category: 'Power Source',
    voltageRating: 'Voc = 6.2V, Vmp = 5.2V DC',
    symbol: '☀️ [PV PANEL]',
    pinout: [
      { name: 'V+ (Positive)', role: 'DC Power (+)', physical: 'Red Lead Wire / Terminal Screw (+)' },
      { name: 'V- (Negative)', role: 'DC Return (GND)', physical: 'Black Lead Wire / Terminal Screw (-)' }
    ],
    tips: 'Connect to Charge Controller PV+ and PV- terminals. Never short terminals together in direct sunlight.'
  },
  controller: {
    title: 'MPPT Solar Charge Controller Module',
    category: 'Power Management',
    voltageRating: 'Input 5V-18V, Output 5V Regulated (Max 2A)',
    symbol: '⚙️ [MPPT CONV]',
    pinout: [
      { name: 'PV+', role: 'Solar Input Positive', physical: 'Terminal 1 (Leftmost Screw Block)' },
      { name: 'PV-', role: 'Solar Input Negative', physical: 'Terminal 2' },
      { name: 'BAT+', role: 'Regulated Output (+5V)', physical: 'Terminal 3 (Output to Load / Battery)' },
      { name: 'BAT-', role: 'Regulated Output (GND)', physical: 'Terminal 4 (System Common Ground)' }
    ],
    tips: 'Always wire load/battery terminals first before connecting the solar panel input to prevent voltage spikes.'
  },
  led: {
    title: '5mm Diffused LED Indicator (Green / Red)',
    category: 'Semiconductor / Output',
    voltageRating: 'Vf = 2.1V - 2.8V, Max If = 20mA',
    symbol: '💡 —|▷|—',
    pinout: [
      { name: 'A (+)', role: 'Anode (Positive Potential)', physical: 'LONGER METAL LEG (Connect to VCC via Resistor)' },
      { name: 'K (-)', role: 'Cathode (Ground Return)', physical: 'SHORTER METAL LEG / Flat Notch on plastic edge' }
    ],
    tips: 'MANDATORY: Always connect a 220Ω - 1kΩ resistor in series. Connecting directly to 5V will burn the diode.'
  },
  multimeter: {
    title: 'Digital Multimeter (Benchtop DMM)',
    category: 'Test & Measurement',
    voltageRating: 'CAT II 600V (Set dial to 20V DC Range)',
    symbol: '📊 [DMM: 4.98V]',
    pinout: [
      { name: 'V/Ω (Red)', role: 'Voltage / Resistance Probe', physical: 'Red Banana Jack (Connect to Test Point)' },
      { name: 'COM (Blk)', role: 'Common Ground Reference', physical: 'Black Banana Jack (Connect to 0V / GND)' }
    ],
    tips: 'Ensure red lead is plugged into V/Ω socket (not 10A current socket) to avoid direct circuit shorts.'
  },
  esp32: {
    title: 'ESP32 NodeMCU DevKit (30-Pin SoC)',
    category: 'Microcontroller / IoT',
    voltageRating: 'Operating: 3.3V Logic (VIN accepts 5V USB)',
    symbol: '💻 [ESP32 SoC]',
    pinout: [
      { name: '3V3', role: 'Regulated 3.3V Output', physical: 'Pin 1 (Top Left Header)' },
      { name: 'GND', role: 'System Ground Rail', physical: 'Pin 2 & Bottom Right Header' },
      { name: 'D2', role: 'GPIO 2 (Onboard Blue LED)', physical: 'Pin 4' },
      { name: 'D4', role: 'GPIO 4 (PWM Output)', physical: 'Pin 5' },
      { name: 'D18', role: 'GPIO 18 (PWM / VSPI SCK)', physical: 'Pin 10' },
      { name: 'A0 (VP)', role: 'ADC1 Channel 0 (Analog In)', physical: 'Pin 3 (Sensor Analog In)' },
      { name: 'VIN (5V)', role: '5V External Power In', physical: 'Bottom Right Header' }
    ],
    tips: 'CAUTION: GPIO pins are NOT 5V tolerant! Maximum allowed input voltage on GPIO pins is strictly 3.3V.'
  },
  arduino_uno: {
    title: 'Arduino Uno R3 (ATmega328P)',
    category: 'Microcontroller',
    voltageRating: 'Operating: 5V TTL (VIN 7V-12V)',
    symbol: '💻 [UNO R3]',
    pinout: [
      { name: '5V', role: 'Regulated 5V Rail', physical: 'Power Header Pin 5V (400mA limit)' },
      { name: '3V3', role: 'Regulated 3.3V Rail', physical: 'Power Header Pin 3.3V (50mA limit)' },
      { name: 'GND', role: 'Ground Reference', physical: 'Power Header 2x GND Pins' },
      { name: 'A0', role: 'Analog Input 0 (0-5V, 10-bit)', physical: 'Analog Header Pin A0' },
      { name: 'D9 (~)', role: 'Digital I/O 9 (PWM Capable)', physical: 'Digital Header Pin 9 (~ symbol)' },
      { name: 'D13', role: 'Digital I/O 13 (Built-in LED)', physical: 'Digital Header Pin 13' }
    ],
    tips: 'Absolute maximum current limit per I/O pin is 40mA. Use transistors/relays to drive motors or high loads.'
  },
  servo_motor: {
    title: 'SG90 Micro Servo Motor (180°)',
    category: 'Actuator',
    voltageRating: '4.8V - 6.0V DC, Peak Current 650mA',
    symbol: '🔄 [SERVO]',
    pinout: [
      { name: 'SIG (PWM)', role: 'Control Signal (50Hz / 1-2ms pulse)', physical: 'ORANGE or YELLOW Wire' },
      { name: '5V (Power)', role: 'DC Supply Voltage (+5V)', physical: 'RED Center Wire' },
      { name: 'GND (Ground)', role: 'Ground Reference', physical: 'BROWN or BLACK Wire' }
    ],
    tips: 'Do not power the servo directly from an MCU GPIO pin; connect 5V to external power bus with shared GND.'
  },
  dc_motor: {
    title: '6V DC Gear Motor',
    category: 'Actuator',
    voltageRating: '3V - 9V DC, Stall Current 1.2A',
    symbol: '⚙️ —( M )—',
    pinout: [
      { name: 'M+ (Pos)', role: 'Motor Terminal A (CW Rotation)', physical: 'Copper Solder Tab 1 (+)' },
      { name: 'M- (Neg)', role: 'Motor Terminal B (CCW Rotation)', physical: 'Copper Solder Tab 2 (-)' }
    ],
    tips: 'Always place a 1N4007 flyback diode in reverse parallel across M+ and M- to absorb inductive kickback.'
  },
  ultrasonic: {
    title: 'HC-SR04 Ultrasonic Distance Sensor',
    category: 'Sensor',
    voltageRating: '5V DC, Operating Current 15mA',
    symbol: '📡 [ULTRASONIC]',
    pinout: [
      { name: 'VCC', role: '5V DC Power Input', physical: 'Pin 1 (Leftmost 4-pin header)' },
      { name: 'TRIG', role: '10µs Ultrasound Trigger Pulse', physical: 'Pin 2' },
      { name: 'ECHO', role: 'Echo Return Pulse (5V TTL)', physical: 'Pin 3 (Use 1k/2k divider for 3.3V ESP32)' },
      { name: 'GND', role: 'Ground Reference', physical: 'Pin 4 (Rightmost)' }
    ],
    tips: 'When interfacing with ESP32 (3.3V), place a 1kΩ / 2kΩ voltage divider on the ECHO pin to drop 5V to 3.3V.'
  },
  mq2_sensor: {
    title: 'MQ-2 Flammable Gas & Smoke Sensor Module',
    category: 'Sensor',
    voltageRating: '5V DC, Heater Power ~800mW',
    symbol: '💨 [MQ-2 GAS]',
    pinout: [
      { name: 'VCC', role: '5V DC Power Supply', physical: 'Header Pin 1 (+5V)' },
      { name: 'GND', role: 'Ground Reference', physical: 'Header Pin 2 (GND)' },
      { name: 'AO', role: 'Analog Voltage Output (0-5V)', physical: 'Header Pin 4 (Analog Out)' }
    ],
    tips: 'Requires 20-30 seconds warm-up time after power-on. Sensor body will feel slightly warm during operation.'
  },
  resistor: {
    title: 'Carbon Film Current-Limiting Resistor (220Ω / 10kΩ)',
    category: 'Passive',
    voltageRating: '1/4 Watt (0.25W), Tolerance ±5%',
    symbol: '—[ R ]—',
    pinout: [
      { name: 'Terminal 1', role: 'Bilateral Lead 1', physical: 'Axial Wire Lead (Non-Polarized)' },
      { name: 'Terminal 2', role: 'Bilateral Lead 2', physical: 'Axial Wire Lead (Non-Polarized)' }
    ],
    tips: 'Resistors are non-polarized and can be plugged into the breadboard in either direction.'
  },
  capacitor: {
    title: 'Electrolytic Filter Capacitor (10µF - 100µF)',
    category: 'Passive',
    voltageRating: '25V DC Maximum Working Voltage',
    symbol: '—||—',
    pinout: [
      { name: 'Pos (+)', role: 'Positive Electrode', physical: 'LONGER LEAD WIRE' },
      { name: 'Neg (-)', role: 'Negative Electrode (GND)', physical: 'SHORTER LEAD / White stripe with (-) on can' }
    ],
    tips: 'DANGER: Highly polarized! Connecting negative lead to positive voltage will cause capacitor to burst.'
  },
  diode: {
    title: '1N4007 Silicon Rectifier / Flyback Diode',
    category: 'Semiconductor',
    voltageRating: '1000V Peak Reverse, 1A Forward Current',
    symbol: '—|▷|—',
    pinout: [
      { name: 'A (Anode)', role: 'Positive Input (Current In)', physical: 'Black Epoxy Body Side' },
      { name: 'K (Cathode)', role: 'Negative Output (Current Out)', physical: 'SILVER / WHITE BAND SIDE' }
    ],
    tips: 'Current only flows from Anode to Cathode (silver ring side). Used across motor coils to suppress back-EMF.'
  }
};

export default function PrintWiringGuideModal({
  isOpen,
  onClose,
  initialMode = '2d', // '2d' | '3d'
  tabletopPhoto = null,
  onRetakeTabletopPhoto = null,
  placedComponents = [],
  wires = [],
  onLoadDefaultCircuit = null,
  activeScene = 'classroom',
  sunlight = 800,
  temperature = 32,
  timeOfDay = '10:30 AM',
  activeWeather = 'Sunny',
  voltage = 4.98,
  current = 0.48,
  power = 2.40
}) {
  const [activeTab, setActiveTab] = useState(initialMode || '2d');
  const [showAllComponents, setShowAllComponents] = useState(false);
  const [localPhoto, setLocalPhoto] = useState(tabletopPhoto);

  useEffect(() => {
    if (initialMode) {
      setActiveTab(initialMode);
    }
  }, [initialMode]);

  useEffect(() => {
    setLocalPhoto(tabletopPhoto);
  }, [tabletopPhoto]);

  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleRetakePhoto = () => {
    if (onRetakeTabletopPhoto) {
      const p = onRetakeTabletopPhoto();
      if (p) setLocalPhoto(p);
    } else if (typeof window !== 'undefined' && window.__capture3DTabletopSnapshot) {
      const p = window.__capture3DTabletopSnapshot();
      if (p) setLocalPhoto(p);
    }
  };

  // Build BOM (Bill of Materials)
  const bomMap = {};
  placedComponents.forEach((comp) => {
    if (!bomMap[comp.type]) {
      bomMap[comp.type] = {
        label: comp.label,
        type: comp.type,
        category: comp.category,
        pins: comp.pins?.length || 2,
        val: comp.val || 'Standard Lab Spec',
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
    const fromPin = fromComp?.pins?.find((p) => p.id === wire.fromPin);
    const toPin = toComp?.pins?.find((p) => p.id === wire.toPin);

    let wireType = 'Signal Wire';
    let wireColorName = 'Green';
    let wireColorHex = '#16a34a';
    let wireColorBadge = 'bg-emerald-500 text-white';

    const pNames = `${fromPin?.name || wire.fromPin || ''} ${toPin?.name || wire.toPin || ''}`.toLowerCase();
    if (pNames.includes('vcc') || pNames.includes('5v') || pNames.includes('3v3') || pNames.includes('v+') || pNames.includes('+') || pNames.includes('pos')) {
      wireType = 'Power (+5V / VCC Rail)';
      wireColorName = 'Red';
      wireColorHex = '#dc2626';
      wireColorBadge = 'bg-rose-500 text-white';
    } else if (pNames.includes('gnd') || pNames.includes('neg') || pNames.includes('-') || pNames.includes('com')) {
      wireType = 'Ground (0V Reference GND)';
      wireColorName = 'Black';
      wireColorHex = '#0f172a';
      wireColorBadge = 'bg-slate-900 text-white border border-slate-700';
    } else if (pNames.includes('pwm') || pNames.includes('sig') || pNames.includes('data') || pNames.includes('ao')) {
      wireType = 'Control / PWM Signal';
      wireColorName = 'Yellow / Amber';
      wireColorHex = '#d97706';
      wireColorBadge = 'bg-amber-500 text-slate-950 font-bold';
    }

    const fromLabel = fromComp ? fromComp.label : 'Device A';
    const toLabel = toComp ? toComp.label : 'Device B';
    const fromPinName = fromPin ? fromPin.name : wire.fromPin;
    const toPinName = toPin ? toPin.name : wire.toPin;

    return {
      id: wire.id || `W${idx + 1}`,
      num: idx + 1,
      fromCompId: wire.fromComp,
      toCompId: wire.toComp,
      fromLabel,
      fromPin: fromPinName,
      toLabel,
      toPin: toPinName,
      wireType,
      wireColorName,
      wireColorHex,
      wireColorBadge,
      instruction: `Plug ${wireColorName.toLowerCase()} jumper from [${fromLabel} -> ${fromPinName}] to [${toLabel} -> ${toPinName}]`
    };
  });

  // Unique placed component types for pinout reference
  const placedTypes = Array.from(new Set(placedComponents.map(c => c.type)));
  const coreDisplayTypes = placedTypes.length > 0 
    ? placedTypes 
    : ['solar', 'controller', 'led', 'multimeter', 'esp32', 'arduino_uno', 'servo_motor', 'ultrasonic'];

  const displayedTypes = showAllComponents ? Object.keys(PIN_CONFIG_DETAILS) : coreDisplayTypes;

  // Calculate bounding box for the 2D Schematic SVG view
  let minX = 20, minY = 20, maxX = 680, maxY = 200;
  if (placedComponents.length > 0) {
    const xs = placedComponents.flatMap(c => [c.x, c.x + (c.pins?.length > 4 ? 140 : 100)]);
    const ys = placedComponents.flatMap(c => [c.y, c.y + (c.pins?.length > 4 ? 85 : 55)]);
    minX = Math.max(0, Math.min(...xs) - 40);
    minY = Math.max(0, Math.min(...ys) - 40);
    maxX = Math.max(...xs) + 40;
    maxY = Math.max(...ys) + 40;
  }
  const svgViewWidth = Math.max(680, maxX - minX);
  const svgViewHeight = Math.max(220, maxY - minY);

  return (
    <div id="printable-wiring-modal-backdrop" className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-3 md:p-6 overflow-y-auto">
      <div id="printable-wiring-manual" className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-5xl shadow-2xl text-slate-100 flex flex-col max-h-[94vh] overflow-hidden">
        
        {/* Modal Top Bar (Hidden in Print) */}
        <div className="p-3.5 bg-slate-950 border-b border-slate-800 flex items-center justify-between print-hide shrink-0 flex-wrap gap-2">
          {/* Left Title */}
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-sky-500/20 border border-sky-500/40 flex items-center justify-center text-sky-400">
              <Printer className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-extrabold text-sm text-white">CircuitVerse Lab Export Center</h2>
                <span className="text-[10px] font-mono bg-sky-500/20 text-sky-300 px-2 py-0.5 rounded border border-sky-500/30">
                  SIH26207 • PDF Ready
                </span>
              </div>
              <p className="text-[11px] text-slate-400">Export 2D Schematic Blueprints or 3D Tabletop Photo Lab Reports</p>
            </div>
          </div>

          {/* Center: 2D vs 3D View Switcher Tabs */}
          <div className="flex items-center bg-[#090d16] p-1 rounded-xl border border-slate-800">
            <button
              onClick={() => setActiveTab('2d')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                activeTab === '2d'
                  ? 'bg-sky-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>2D Schematic Manual</span>
            </button>
            <button
              onClick={() => {
                setActiveTab('3d');
                if (!localPhoto) handleRetakePhoto();
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                activeTab === '3d'
                  ? 'bg-emerald-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Camera className="w-3.5 h-3.5" />
              <span>3D Tabletop Photo Report</span>
            </button>
          </div>

          {/* Right Action Buttons */}
          <div className="flex items-center gap-2">
            {activeTab === '3d' && (
              <button
                onClick={handleRetakePhoto}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 text-xs font-bold rounded-xl transition"
                title="Retake 3D Tabletop Snapshot"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Retake Photo</span>
              </button>
            )}

            {activeTab === '2d' && placedComponents.length === 0 && onLoadDefaultCircuit && (
              <button
                onClick={onLoadDefaultCircuit}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-xs font-bold rounded-xl transition"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Load Sample Circuit</span>
              </button>
            )}

            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white text-xs font-bold rounded-xl shadow-lg transition active:scale-95"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / Save PDF</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* ══════════════════════════════════════════════════════════════════════════ */}
        {/* PRINTABLE MANUAL CONTENT AREA (Multi-page A4 PDF output)                   */}
        {/* ══════════════════════════════════════════════════════════════════════════ */}
        <div className="print-scroll-container flex-1 overflow-y-auto p-5 md:p-8 space-y-6 font-sans">
          
          {/* ══════════════════════════════════════════════════════════════════════════ */}
          {/* TAB 1: 2D SCHEMATIC BLUEPRINT & HARDWARE GUIDE                            */}
          {/* ══════════════════════════════════════════════════════════════════════════ */}
          {activeTab === '2d' && (
            <div className="space-y-6">
              {/* Header Banner */}
              <div className="border-b-2 border-sky-500 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xl font-extrabold tracking-tight text-white print:text-black">CircuitVerse</span>
                    <span className="text-[10px] font-mono bg-sky-500/20 text-sky-400 print:text-sky-800 px-2 py-0.5 rounded border border-sky-500/30">
                      SIH26207 • Cyber-Physical Simulation
                    </span>
                  </div>
                  <h1 className="text-base font-bold text-slate-100 print:text-black mt-1">
                    2D SCHEMATIC BLUEPRINT & HARDWARE IMPLEMENTATION MANUAL
                  </h1>
                  <p className="text-xs text-slate-400 print:text-slate-600">
                    Official Technical Schematics, 2D Layer Parts List & Real-Life Breadboard Pinouts
                  </p>
                </div>

                <div className="text-right font-mono text-[11px] text-slate-300 print:text-slate-800 space-y-0.5 shrink-0">
                  <div>Date: <b>{new Date().toLocaleDateString()}</b></div>
                  <div>2D Layer Parts: <b className="text-amber-400 print:text-black">{placedComponents.length} Devices</b></div>
                  <div>Connected Nets: <b className="text-emerald-400 print:text-black">{connections.length} Wires</b></div>
                </div>
              </div>

              {/* SECTION 1: 2D SCHEMATIC DIAGRAM CONNECTED (CAD BLUEPRINT VIEW) */}
              <div className="print-avoid-break bg-slate-950 p-4 rounded-xl border border-slate-800 print:border-slate-400 print:bg-white shadow-sm">
                <div className="flex items-center justify-between mb-3 border-b border-slate-800 print:border-slate-300 pb-2">
                  <div className="flex items-center gap-2 font-bold text-xs text-sky-400 print:text-black uppercase tracking-wider">
                    <Layers className="w-4 h-4 text-sky-400" />
                    <span>1. 2D Layer Connected Schematic Diagram (CAD Blueprint)</span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400 print:text-slate-600">
                    Scale: 1:1 Orthogonal Netlist Routing
                  </span>
                </div>

                {placedComponents.length === 0 ? (
                  <div className="p-8 text-center bg-slate-900/60 rounded-lg border border-slate-800">
                    <p className="text-sm font-semibold text-slate-300 mb-2">No components placed on 2D Workbench.</p>
                    <p className="text-xs text-slate-500 mb-4">Add parts from the Device Library in the 2D layer, or click below to populate the verified baseline circuit.</p>
                    {onLoadDefaultCircuit && (
                      <button
                        onClick={onLoadDefaultCircuit}
                        className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold rounded-xl transition shadow"
                      >
                        ⚡ Load Sample Solar + Sensor Circuit
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="w-full overflow-x-auto rounded-lg border border-slate-800 print:border-slate-300 bg-[#0d121d] print:bg-[#f8fafc] p-2">
                    <svg
                      viewBox={`${minX} ${minY} ${svgViewWidth} ${svgViewHeight}`}
                      className="w-full h-auto max-h-[360px] select-none"
                      style={{ minWidth: '600px' }}
                    >
                      <defs>
                        <pattern id="schematicGrid2" width="20" height="20" patternUnits="userSpaceOnUse">
                          <circle cx="10" cy="10" r="0.75" fill="#334155" opacity="0.4" />
                        </pattern>
                      </defs>

                      <rect x={minX} y={minY} width={svgViewWidth} height={svgViewHeight} fill="url(#schematicGrid2)" />

                      <rect
                        x={minX + 4}
                        y={minY + 4}
                        width={svgViewWidth - 8}
                        height={svgViewHeight - 8}
                        fill="none"
                        stroke="#38bdf8"
                        strokeWidth="1"
                        strokeDasharray="4 2"
                        opacity="0.3"
                      />

                      {/* Wires */}
                      {wires.map((wire, idx) => {
                        const fromComp = placedComponents.find((c) => c.id === wire.fromComp);
                        const toComp = placedComponents.find((c) => c.id === wire.toComp);
                        if (!fromComp || !toComp) return null;

                        const fromPin = fromComp.pins?.find((p) => p.id === wire.fromPin);
                        const toPin = toComp.pins?.find((p) => p.id === wire.toPin);
                        if (!fromPin || !toPin) return null;

                        const x1 = fromComp.x + fromPin.x;
                        const y1 = fromComp.y + fromPin.y;
                        const x2 = toComp.x + toPin.x;
                        const y2 = toComp.y + toPin.y;

                        const midX = (x1 + x2) / 2;
                        const pathD = `M ${x1} ${y1} L ${midX} ${y1} L ${midX} ${y2} L ${x2} ${y2}`;

                        const pNames = `${fromPin.name} ${toPin.name}`.toLowerCase();
                        let strokeColor = '#16a34a';
                        if (pNames.includes('vcc') || pNames.includes('5v') || pNames.includes('pos') || pNames.includes('+') || pNames.includes('3v3')) {
                          strokeColor = '#dc2626';
                        } else if (pNames.includes('gnd') || pNames.includes('neg') || pNames.includes('-') || pNames.includes('com')) {
                          strokeColor = '#1e293b';
                        }

                        return (
                          <g key={wire.id || idx}>
                            <path d={pathD} fill="none" stroke={strokeColor} strokeWidth="4" strokeOpacity="0.25" />
                            <path d={pathD} fill="none" stroke={strokeColor} strokeWidth="2" strokeLinecap="round" />
                            <circle cx={x1} cy={y1} r="3.5" fill={strokeColor} stroke="#ffffff" strokeWidth="1" />
                            <circle cx={x2} cy={y2} r="3.5" fill={strokeColor} stroke="#ffffff" strokeWidth="1" />
                            <text
                              x={midX}
                              y={(y1 + y2) / 2 - 4}
                              fill={strokeColor}
                              fontSize="8"
                              fontFamily="monospace"
                              fontWeight="bold"
                              textAnchor="middle"
                            >
                              W{idx + 1}
                            </text>
                          </g>
                        );
                      })}

                      {/* Components */}
                      {placedComponents.map((comp) => {
                        const w = comp.pins?.length > 4 ? 140 : 95;
                        const h = comp.pins?.length > 4 ? 80 : 45;
                        const isMCU = comp.category === 'Microcontrollers';

                        return (
                          <g key={comp.id} transform={`translate(${comp.x}, ${comp.y})`}>
                            <rect
                              width={w}
                              height={h}
                              rx="4"
                              ry="4"
                              fill={isMCU ? '#0f172a' : '#1e293b'}
                              stroke="#475569"
                              strokeWidth="1.5"
                              className="print:fill-white print:stroke-slate-900"
                            />
                            <rect
                              x="0"
                              y="0"
                              width={w}
                              height="16"
                              rx="3"
                              fill="#334155"
                              className="print:fill-slate-200"
                            />
                            <text
                              x="6"
                              y="11"
                              fill="#ffffff"
                              fontSize="8.5"
                              fontWeight="bold"
                              fontFamily="sans-serif"
                              className="print:fill-black"
                            >
                              {comp.label.length > 18 ? `${comp.label.substring(0, 16)}..` : comp.label}
                            </text>
                            {comp.val && (
                              <text
                                x={w - 6}
                                y="11"
                                fill="#facc15"
                                fontSize="7.5"
                                fontWeight="bold"
                                fontFamily="monospace"
                                textAnchor="end"
                                className="print:fill-black"
                              >
                                {comp.val}
                              </text>
                            )}
                            <text
                              x={w / 2}
                              y={h / 2 + 10}
                              fill="#94a3b8"
                              fontSize="9"
                              fontFamily="monospace"
                              fontWeight="bold"
                              textAnchor="middle"
                              opacity="0.8"
                              className="print:fill-slate-700"
                            >
                              {comp.id.toUpperCase()}
                            </text>
                            {comp.pins?.map((pin) => (
                              <g key={pin.id}>
                                <circle cx={pin.x} cy={pin.y} r="3.5" fill="#ef4444" stroke="#ffffff" strokeWidth="1" />
                                <text
                                  x={pin.x < w / 2 ? pin.x + 6 : pin.x - 6}
                                  y={pin.y + 3}
                                  fill="#e2e8f0"
                                  fontSize="7.5"
                                  fontFamily="monospace"
                                  fontWeight="bold"
                                  textAnchor={pin.x < w / 2 ? 'start' : 'end'}
                                  className="print:fill-black"
                                >
                                  {pin.name}
                                </text>
                              </g>
                            ))}
                          </g>
                        );
                      })}

                      {/* CAD Stamp */}
                      <g transform={`translate(${minX + svgViewWidth - 165}, ${minY + svgViewHeight - 34})`}>
                        <rect width="160" height="30" fill="#0f172a" stroke="#334155" strokeWidth="1" rx="2" className="print:fill-white print:stroke-black" />
                        <text x="6" y="11" fill="#38bdf8" fontSize="7.5" fontWeight="bold" fontFamily="monospace" className="print:fill-black">
                          CAD: PROTEUS ISIS 2D LAYER
                        </text>
                        <text x="6" y="22" fill="#94a3b8" fontSize="6.5" fontFamily="monospace" className="print:fill-black">
                          SHEET: 01/01 • STATUS: VERIFIED
                        </text>
                      </g>
                    </svg>
                  </div>
                )}
              </div>

              {/* SECTION 2: LIST OF COMPONENTS USED IN 2D LAYER */}
              <div className="print-avoid-break">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2 font-bold text-xs text-sky-400 print:text-black uppercase tracking-wider">
                    <FileText className="w-4 h-4 text-sky-400" />
                    <span>2. List of Components Used in 2D Layer</span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400 print:text-slate-600">
                    Total Placed Parts: {placedComponents.length}
                  </span>
                </div>

                <div className="overflow-x-auto rounded-xl border border-slate-800 print:border-slate-300">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-950 text-slate-300 print:bg-slate-100 print:text-black font-semibold border-b border-slate-800 print:border-slate-300">
                      <tr>
                        <th className="p-2.5">Designator ID</th>
                        <th className="p-2.5">Component Name</th>
                        <th className="p-2.5">Category</th>
                        <th className="p-2.5">Schematic Symbol</th>
                        <th className="p-2.5">Active Wired Pins</th>
                        <th className="p-2.5 text-right">Spec / Operating Value</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 print:divide-slate-200 font-mono text-[11px]">
                      {placedComponents.length === 0 ? (
                        <tr>
                          <td colSpan="6" className="p-3 text-center text-slate-500">No components currently placed on 2D Layer.</td>
                        </tr>
                      ) : (
                        placedComponents.map((comp) => {
                          const details = PIN_CONFIG_DETAILS[comp.type];
                          const connectedPinCount = wires.filter(
                            (w) => w.fromComp === comp.id || w.toComp === comp.id
                          ).length;

                          return (
                            <tr key={comp.id} className="hover:bg-slate-800/30 print:hover:bg-transparent">
                              <td className="p-2.5 font-bold text-amber-400 print:text-black">
                                {comp.id.toUpperCase()}
                              </td>
                              <td className="p-2.5 font-sans font-bold text-white print:text-black">
                                {comp.label}
                              </td>
                              <td className="p-2.5 font-sans text-slate-400 print:text-slate-700">
                                {comp.category}
                              </td>
                              <td className="p-2.5 text-sky-300 print:text-black">
                                {details?.symbol || '—[ COMP ]—'}
                              </td>
                              <td className="p-2.5">
                                <span className="px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800 print:bg-slate-100 print:text-black print:border-slate-300 text-[10px]">
                                  {connectedPinCount} / {comp.pins?.length || 2} Pins Wired
                                </span>
                              </td>
                              <td className="p-2.5 text-right font-bold text-slate-200 print:text-black">
                                {comp.val || details?.voltageRating || 'Standard'}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* SECTION 3: NETLIST WIRE CONNECTION CHECKLIST */}
              <div className="print-avoid-break">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2 font-bold text-xs text-emerald-400 print:text-black uppercase tracking-wider">
                    <CheckCircle className="w-4 h-4" />
                    <span>3. Jumper Wire Netlist Table & Breadboard Checklist</span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400 print:text-slate-600">
                    Tick each box during benchtop assembly
                  </span>
                </div>

                {connections.length === 0 ? (
                  <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800 text-xs text-slate-400">
                    No active wires in circuit schematic.
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-slate-800 print:border-slate-300">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-950 text-slate-300 print:bg-slate-100 print:text-black font-semibold border-b border-slate-800 print:border-slate-300">
                        <tr>
                          <th className="p-2.5 w-10 text-center">Verify</th>
                          <th className="p-2.5">Net #</th>
                          <th className="p-2.5">Source Device & Pin</th>
                          <th className="p-2.5">Destination Device & Pin</th>
                          <th className="p-2.5">Electrical Role</th>
                          <th className="p-2.5 text-right">Jumper Color</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60 print:divide-slate-200 font-mono">
                        {connections.map((c) => (
                          <tr key={c.id} className="hover:bg-slate-800/30 print:hover:bg-transparent">
                            <td className="p-2.5 text-center">
                              <span className="inline-block w-4 h-4 border-2 border-slate-500 rounded print:border-black" />
                            </td>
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
                              <span className={`inline-block px-2.5 py-0.5 rounded text-[10px] font-bold ${c.wireColorBadge} print:bg-transparent print:text-black print:border print:border-black`}>
                                {c.wireColorName}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* SECTION 4: VISUAL CIRCUIT CONNECTION DIAGRAM CARDS */}
              <div className="print-avoid-break bg-slate-950 p-4 rounded-xl border border-slate-800 print:border-slate-300 print:bg-slate-50">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2 font-bold text-xs text-sky-400 print:text-black uppercase tracking-wider">
                    <Zap className="w-4 h-4 text-amber-400" />
                    <span>4. Visual Pin-to-Pin Breadboard Wiring Flow</span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400 print:text-slate-600">
                    Direct Jumper Path
                  </span>
                </div>

                {connections.length === 0 ? (
                  <div className="text-xs text-slate-500 text-center py-4">
                    No active connections.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {connections.map((c) => (
                      <div key={c.id} className="print-avoid-break p-3 rounded-lg bg-slate-900 border border-slate-800 print:border-slate-300 print:bg-white flex flex-col justify-between shadow-sm">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex-1">
                            <div className="text-[11px] font-bold text-white print:text-black truncate">{c.fromLabel}</div>
                            <div className="inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-sky-950 text-sky-300 border border-sky-800 print:bg-slate-100 print:text-black">
                              Pin: {c.fromPin}
                            </div>
                          </div>

                          <div className="flex flex-col items-center px-2 shrink-0">
                            <span className="text-[9px] font-mono font-bold text-slate-300 print:text-black">{c.wireColorName} Wire</span>
                            <div className="flex items-center gap-1 my-0.5">
                              <div className="w-8 h-1.5 rounded-full" style={{ backgroundColor: c.wireColorHex }} />
                              <ArrowRight className="w-3.5 h-3.5 text-slate-400 print:text-black" />
                            </div>
                            <span className="text-[8px] font-sans text-slate-400 print:text-slate-600 text-center">{c.wireType}</span>
                          </div>

                          <div className="flex-1 text-right">
                            <div className="text-[11px] font-bold text-white print:text-black truncate">{c.toLabel}</div>
                            <div className="inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-950 text-emerald-300 border border-emerald-800 print:bg-slate-100 print:text-black">
                              Pin: {c.toPin}
                            </div>
                          </div>
                        </div>

                        <div className="mt-2 pt-1.5 border-t border-slate-800/80 print:border-slate-200 text-[10px] font-mono text-slate-400 print:text-slate-700">
                          👉 <b>Wire Action:</b> {c.instruction}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* SECTION 5: PHYSICAL PINOUT CONFIGURATION CARDS */}
              <div className="print-avoid-break">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2 font-bold text-xs text-amber-400 print:text-black uppercase tracking-wider">
                    <Info className="w-4 h-4" />
                    <span>5. Physical Component Pin Configuration & Identification Guide</span>
                  </div>

                  <button
                    onClick={() => setShowAllComponents(!showAllComponents)}
                    className="print-hide text-[11px] px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-sky-300 rounded border border-slate-700 transition"
                  >
                    {showAllComponents ? 'Show Placed Devices Only' : 'Show All Lab Component Pinouts'}
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {displayedTypes.map((type) => {
                    const info = PIN_CONFIG_DETAILS[type];
                    if (!info) return null;

                    return (
                      <div key={type} className="print-avoid-break p-3.5 rounded-xl bg-slate-950 border border-slate-800 print:border-slate-300 print:bg-white flex flex-col justify-between shadow-sm">
                        <div>
                          <div className="font-bold text-xs text-sky-400 print:text-black mb-1.5 flex items-center justify-between border-b border-slate-800 print:border-slate-300 pb-1.5">
                            <span className="truncate">{info.title}</span>
                            <span className="text-[9px] font-mono text-amber-400 print:text-slate-700 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20 shrink-0">
                              {info.category}
                            </span>
                          </div>

                          <div className="text-[10px] text-slate-400 print:text-slate-600 mb-2 font-mono">
                            ⚡ <b>Rating:</b> {info.voltageRating}
                          </div>

                          <div className="space-y-1.5 text-[11px]">
                            {info.pinout.map((p, pidx) => (
                              <div key={pidx} className="flex justify-between items-start gap-2 bg-slate-900/80 print:bg-slate-50 p-1.5 rounded border border-slate-800/40 print:border-slate-200">
                                <div>
                                  <span className="font-mono font-bold text-amber-300 print:text-black">{p.name}</span>
                                  <span className="text-[10px] text-slate-400 print:text-slate-600 block">{p.role}</span>
                                </div>
                                <div className="text-right">
                                  <span className="text-[10px] font-semibold text-emerald-400 print:text-black block">{p.physical}</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="mt-2.5 pt-2 border-t border-slate-800 print:border-slate-200 text-[10px] text-slate-400 print:text-slate-700">
                          💡 <b>Lab Precaution:</b> {info.tips}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* SECTION 6: BILL OF MATERIALS (BOM) */}
              <div className="print-avoid-break">
                <div className="flex items-center gap-2 mb-2 font-bold text-xs text-sky-400 print:text-black uppercase tracking-wider">
                  <Cpu className="w-4 h-4" />
                  <span>6. Bill of Materials (BOM Table)</span>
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
                      {bomList.length === 0 ? (
                        <tr>
                          <td colSpan="6" className="p-3 text-center text-slate-500">No components placed.</td>
                        </tr>
                      ) : (
                        bomList.map((item, i) => (
                          <tr key={i} className="hover:bg-slate-800/30 print:hover:bg-transparent">
                            <td className="p-2 font-mono text-slate-400 print:text-slate-600">{i + 1}</td>
                            <td className="p-2 font-bold text-white print:text-black">{item.label}</td>
                            <td className="p-2 text-slate-400 print:text-slate-700">{item.category}</td>
                            <td className="p-2 font-mono">{item.pins}P</td>
                            <td className="p-2 font-mono text-amber-300 print:text-black">{item.val}</td>
                            <td className="p-2 text-right font-bold text-emerald-400 print:text-black">{item.qty} pcs</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════════════════ */}
          {/* TAB 2: 3D TABLETOP PHOTO & LAB EXPERIMENT REPORT                          */}
          {/* ══════════════════════════════════════════════════════════════════════════ */}
          {activeTab === '3d' && (
            <div className="space-y-6">
              {/* Header Banner */}
              <div className="border-b-2 border-emerald-500 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xl font-extrabold tracking-tight text-white print:text-black">CircuitVerse</span>
                    <span className="text-[10px] font-mono bg-emerald-500/20 text-emerald-400 print:text-emerald-800 px-2 py-0.5 rounded border border-emerald-500/30">
                      SIH26207 • 3D Cyber-Physical Lab
                    </span>
                  </div>
                  <h1 className="text-base font-bold text-slate-100 print:text-black mt-1">
                    3D CYBER-PHYSICAL BENCHTOP LAB EXPERIMENT REPORT
                  </h1>
                  <p className="text-xs text-slate-400 print:text-slate-600">
                    Physical Tabletop Camera Photo & Real-Time Environmental Telemetry Verification
                  </p>
                </div>

                <div className="text-right font-mono text-[11px] text-slate-300 print:text-slate-800 space-y-0.5 shrink-0">
                  <div>Date: <b>{new Date().toLocaleDateString()}</b></div>
                  <div>Environment: <b className="text-amber-400 print:text-black">{activeScene.toUpperCase()} LAB</b></div>
                  <div>Status: <b className="text-emerald-400 print:text-black">LIVE CAPTURE</b></div>
                </div>
              </div>

              {/* SECTION 1: 3D TABLETOP CAMERA PHOTO (HIGH-RESOLUTION WORKBENCH VIEW) */}
              <div className="print-avoid-break bg-slate-950 p-4 rounded-xl border border-slate-800 print:border-slate-400 print:bg-white shadow-sm">
                <div className="flex items-center justify-between mb-3 border-b border-slate-800 print:border-slate-300 pb-2">
                  <div className="flex items-center gap-2 font-bold text-xs text-emerald-400 print:text-black uppercase tracking-wider">
                    <Camera className="w-4 h-4 text-emerald-400" />
                    <span>1. 3D Environment Tabletop Camera Snapshot</span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400 print:text-slate-600">
                    Camera: 42° Isometric Lab Bench View
                  </span>
                </div>

                {/* Tabletop Photo Render */}
                <div className="relative rounded-xl overflow-hidden border-2 border-slate-700 print:border-slate-400 bg-slate-950">
                  {localPhoto ? (
                    <div className="relative">
                      <img 
                        src={localPhoto} 
                        alt="3D Tabletop Camera Snapshot" 
                        className="w-full h-auto object-cover max-h-[460px] block"
                      />
                      {/* Corner Viewfinder Crosshairs */}
                      <div className="absolute top-3 left-3 w-4 h-4 border-t-2 border-l-2 border-emerald-400 print:border-black pointer-events-none" />
                      <div className="absolute top-3 right-3 w-4 h-4 border-t-2 border-r-2 border-emerald-400 print:border-black pointer-events-none" />
                      <div className="absolute bottom-3 left-3 w-4 h-4 border-b-2 border-l-2 border-emerald-400 print:border-black pointer-events-none" />
                      <div className="absolute bottom-3 right-3 w-4 h-4 border-b-2 border-r-2 border-emerald-400 print:border-black pointer-events-none" />

                      {/* Technical Watermark Stamp */}
                      <div className="absolute bottom-3 right-5 bg-black/80 print:bg-white/90 text-white print:text-black font-mono text-[9px] px-2.5 py-1 rounded border border-slate-700 print:border-black backdrop-blur-sm pointer-events-none">
                        CAM_TABLETOP_01 • {new Date().toLocaleTimeString()} • ISO 400
                      </div>
                    </div>
                  ) : (
                    <div className="p-12 text-center flex flex-col items-center justify-center gap-3">
                      <Camera className="w-12 h-12 text-slate-500 animate-pulse" />
                      <p className="text-sm font-semibold text-slate-300">Tabletop camera snapshot ready to capture.</p>
                      <button
                        onClick={handleRetakePhoto}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow transition"
                      >
                        📸 Capture 3D Tabletop Photo Now
                      </button>
                    </div>
                  )}
                </div>

                <div className="mt-2.5 flex items-center justify-between text-[10px] text-slate-400 print:text-slate-600 font-mono">
                  <span>FOV: 42° Perspective • Apparatus Center: (X:0, Y:0.85m, Z:0.4m)</span>
                  <span>Scene: {activeScene.toUpperCase()} • Lighting: {activeWeather}</span>
                </div>
              </div>

              {/* SECTION 2: REAL-TIME ENVIRONMENTAL & ELECTRICAL TELEMETRY */}
              <div className="print-avoid-break">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2 font-bold text-xs text-sky-400 print:text-black uppercase tracking-wider">
                    <Gauge className="w-4 h-4 text-sky-400" />
                    <span>2. Cyber-Physical Environmental & Electrical Telemetry</span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400 print:text-slate-600">
                    Live Sensor Measurements
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 print:border-slate-300 print:bg-white shadow-sm">
                    <div className="text-[10px] text-slate-400 print:text-slate-600 font-mono flex items-center gap-1">
                      <Sun className="w-3.5 h-3.5 text-amber-400" /> Sunlight Irradiance
                    </div>
                    <div className="text-lg font-mono font-extrabold text-amber-400 print:text-black mt-1">
                      {sunlight} <span className="text-xs font-normal text-slate-400 print:text-slate-700">W/m²</span>
                    </div>
                    <div className="text-[9px] text-slate-500 print:text-slate-600 mt-0.5">PV Insolation Level</div>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 print:border-slate-300 print:bg-white shadow-sm">
                    <div className="text-[10px] text-slate-400 print:text-slate-600 font-mono flex items-center gap-1">
                      <Cloud className="w-3.5 h-3.5 text-sky-400" /> Ambient Temp
                    </div>
                    <div className="text-lg font-mono font-extrabold text-sky-300 print:text-black mt-1">
                      {temperature} <span className="text-xs font-normal text-slate-400 print:text-slate-700">°C</span>
                    </div>
                    <div className="text-[9px] text-slate-500 print:text-slate-600 mt-0.5">{activeWeather} ({timeOfDay})</div>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 print:border-slate-300 print:bg-white shadow-sm">
                    <div className="text-[10px] text-slate-400 print:text-slate-600 font-mono flex items-center gap-1">
                      <Zap className="w-3.5 h-3.5 text-emerald-400" /> Measured Voltage
                    </div>
                    <div className="text-lg font-mono font-extrabold text-emerald-400 print:text-black mt-1">
                      {voltage.toFixed(2)} <span className="text-xs font-normal text-slate-400 print:text-slate-700">V</span>
                    </div>
                    <div className="text-[9px] text-slate-500 print:text-slate-600 mt-0.5">DMM Test Point Potential</div>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 print:border-slate-300 print:bg-white shadow-sm">
                    <div className="text-[10px] text-slate-400 print:text-slate-600 font-mono flex items-center gap-1">
                      <Cpu className="w-3.5 h-3.5 text-cyan-400" /> Circuit Power
                    </div>
                    <div className="text-lg font-mono font-extrabold text-cyan-300 print:text-black mt-1">
                      {power.toFixed(2)} <span className="text-xs font-normal text-slate-400 print:text-slate-700">W</span>
                    </div>
                    <div className="text-[9px] text-slate-500 print:text-slate-600 mt-0.5">Current: {current.toFixed(2)} A</div>
                  </div>
                </div>
              </div>

              {/* SECTION 3: 3D TABLETOP APPARATUS & EXPERIMENTAL HARNESS */}
              <div className="print-avoid-break">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2 font-bold text-xs text-amber-400 print:text-black uppercase tracking-wider">
                    <Cpu className="w-4 h-4" />
                    <span>3. Physical 3D Benchtop Apparatus & Component Setup</span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400 print:text-slate-600">
                    Mounted on Laboratory Table
                  </span>
                </div>

                <div className="overflow-x-auto rounded-xl border border-slate-800 print:border-slate-300">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-950 text-slate-300 print:bg-slate-100 print:text-black font-semibold border-b border-slate-800 print:border-slate-300">
                      <tr>
                        <th className="p-2.5">Apparatus Item</th>
                        <th className="p-2.5">3D Physical Location</th>
                        <th className="p-2.5">Operational Function</th>
                        <th className="p-2.5 text-right">Telemetry Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 print:divide-slate-200 font-mono text-[11px]">
                      <tr className="hover:bg-slate-800/30 print:hover:bg-transparent">
                        <td className="p-2.5 font-sans font-bold text-white print:text-black">☀️ Solar PV Panel (10W)</td>
                        <td className="p-2.5 text-slate-400 print:text-slate-700">Lab Window Mount / Tabletop</td>
                        <td className="p-2.5 font-sans text-slate-300 print:text-slate-800">Converts ambient irradiance to DC power</td>
                        <td className="p-2.5 text-right font-bold text-amber-400 print:text-black">{sunlight} W/m² Insolation</td>
                      </tr>
                      <tr className="hover:bg-slate-800/30 print:hover:bg-transparent">
                        <td className="p-2.5 font-sans font-bold text-white print:text-black">⚙️ MPPT Solar Charge Controller</td>
                        <td className="p-2.5 text-slate-400 print:text-slate-700">Workbench Center Stage</td>
                        <td className="p-2.5 font-sans text-slate-300 print:text-slate-800">Buck-boost MPPT regulation & load driving</td>
                        <td className="p-2.5 text-right font-bold text-emerald-400 print:text-black">Regulating 5.0V Rail</td>
                      </tr>
                      <tr className="hover:bg-slate-800/30 print:hover:bg-transparent">
                        <td className="p-2.5 font-sans font-bold text-white print:text-black">💡 Green Diffused LED Load</td>
                        <td className="p-2.5 text-slate-400 print:text-slate-700">Breadboard Terminal Strip</td>
                        <td className="p-2.5 font-sans text-slate-300 print:text-slate-800">Visual optical load indicator with 220Ω resistor</td>
                        <td className="p-2.5 text-right font-bold text-emerald-400 print:text-black">Active & Illuminating</td>
                      </tr>
                      <tr className="hover:bg-slate-800/30 print:hover:bg-transparent">
                        <td className="p-2.5 font-sans font-bold text-white print:text-black">📊 Digital Multimeter (DMM)</td>
                        <td className="p-2.5 text-slate-400 print:text-slate-700">Tabletop Right Station</td>
                        <td className="p-2.5 font-sans text-slate-300 print:text-slate-800">Real-time potential measurement across load</td>
                        <td className="p-2.5 text-right font-bold text-sky-400 print:text-black">{voltage.toFixed(2)} V Readout</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════════════════ */}
          {/* SECTION: REAL-WORLD BENCHTOP SAFETY PROTOCOL (COMMON TO BOTH 2D & 3D)      */}
          {/* ══════════════════════════════════════════════════════════════════════════ */}
          <div className="print-avoid-break p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 print:border-slate-300 print:bg-slate-50">
            <div className="flex items-center gap-2 mb-2 font-bold text-xs text-amber-400 print:text-black uppercase tracking-wider">
              <ShieldAlert className="w-4 h-4" />
              <span>Laboratory Benchtop Electrical Safety & Power-Up Protocol</span>
            </div>
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px] text-slate-300 print:text-slate-800">
              <li className="flex items-start gap-1.5">
                <span className="text-amber-400 font-bold shrink-0">1.</span>
                <span>Power OFF all DC power supplies before making or altering breadboard jumper wires.</span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="text-amber-400 font-bold shrink-0">2.</span>
                <span>Verify polarity: Never connect +5V / VCC directly to 0V / GND without a load resistor.</span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="text-amber-400 font-bold shrink-0">3.</span>
                <span>When driving inductive loads (motors/relays), always install a 1N4007 flyback diode.</span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="text-amber-400 font-bold shrink-0">4.</span>
                <span>Ensure common ground (GND) is shared between external power supplies and MCU boards.</span>
              </li>
            </ul>
          </div>

          {/* ══════════════════════════════════════════════════════════════════════════ */}
          {/* SIGN-OFF VERIFICATION BLOCK (COMMON TO BOTH 2D & 3D)                       */}
          {/* ══════════════════════════════════════════════════════════════════════════ */}
          <div className="print-avoid-break pt-4 border-t-2 border-slate-800 print:border-slate-400 flex justify-between items-end text-xs font-mono text-slate-400 print:text-black">
            <div>
              <div>Student Team: <b>CircuitVerse (SIH 2026 Problem ID: SIH26207)</b></div>
              <div>Verification: <b className="text-emerald-400 print:text-black">✓ Validated Cyber-Physical Simulation & Hardware Pinouts</b></div>
            </div>
            <div className="text-right">
              <div className="h-8 border-b border-dashed border-slate-600 print:border-black w-48 mb-1"></div>
              <div>Evaluator / Instructor Signature</div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
