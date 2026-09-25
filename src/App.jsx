import React, { useState, useEffect } from 'react';
import CircuitBuilderProteus from './components/CircuitBuilderProteus';
import ThreeCharacterWorld from './components/ThreeCharacterWorld';
import CodeCompilerView from './components/CodeCompilerView';
import EnvironmentFloatingHUD from './components/EnvironmentFloatingHUD';
import BottomToolbar from './components/BottomToolbar';
import PrintWiringGuideModal from './components/PrintWiringGuideModal';
import CollaborationModal from './components/CollaborationModal';
import { generateProceduralTabletopSnapshot } from './utils/tabletopSnapshotGenerator';
import { EnvironmentSimulation } from './engine/EnvironmentSimulation';
import { 
  GraduationCap, Home, Sprout, Factory, Navigation, 
  MousePointer, Cpu, Radio, Cog, Gauge, Activity, SunMedium, Code, 
  Layers, Box, Sun, Cloud, MapPin, Zap, Settings, Printer, Users 
} from 'lucide-react';
import { INDIAN_LANGUAGES, getTranslation } from './utils/indianLanguages';
import IndianCostEstimatorModal from './components/IndianCostEstimatorModal';
import SolveForIndiaModal from './components/SolveForIndiaModal';

// Default pre-wired cyber-physical benchtop lab circuit (Solar + MPPT + LED + Multimeter)
const DEFAULT_PLACED_COMPONENTS = [
  {
    id: 'sol_1',
    type: 'solar',
    label: 'Solar PV Panel (10W)',
    category: 'Power',
    pins: [
      { id: 'pos', name: 'V+', x: 0, y: 25 },
      { id: 'neg', name: 'V-', x: 100, y: 25 }
    ],
    x: 50,
    y: 90,
    rotation: 0
  },
  {
    id: 'ctrl_1',
    type: 'controller',
    label: 'MPPT Charge Controller',
    category: 'Power',
    pins: [
      { id: 'pv_pos', name: 'PV+', x: 0, y: 15 },
      { id: 'pv_neg', name: 'PV-', x: 0, y: 45 },
      { id: 'out_pos', name: 'BAT+', x: 120, y: 15 },
      { id: 'out_neg', name: 'BAT-', x: 120, y: 45 }
    ],
    x: 230,
    y: 90,
    rotation: 0
  },
  {
    id: 'led_1',
    type: 'led',
    label: 'LED (Green)',
    category: 'Semiconductors',
    pins: [
      { id: 'anode', name: 'A (+)', x: 0, y: 20 },
      { id: 'cathode', name: 'K (-)', x: 60, y: 20 }
    ],
    x: 420,
    y: 100,
    rotation: 0
  },
  {
    id: 'm_1',
    type: 'multimeter',
    label: 'Digital Multimeter',
    category: 'Instruments',
    pins: [
      { id: 'red', name: 'V/Ω (Red)', x: 20, y: 65 },
      { id: 'com', name: 'COM (Blk)', x: 70, y: 65 }
    ],
    x: 550,
    y: 70,
    rotation: 0
  }
];

const DEFAULT_WIRES = [
  { id: 'w1', fromComp: 'sol_1', fromPin: 'pos', toComp: 'ctrl_1', toPin: 'pv_pos', color: '#22c55e' },
  { id: 'w2', fromComp: 'sol_1', fromPin: 'neg', toComp: 'ctrl_1', toPin: 'pv_neg', color: '#22c55e' },
  { id: 'w3', fromComp: 'ctrl_1', fromPin: 'out_pos', toComp: 'led_1', toPin: 'anode', color: '#22c55e' },
  { id: 'w4', fromComp: 'ctrl_1', fromPin: 'out_neg', toComp: 'led_1', toPin: 'cathode', color: '#22c55e' },
  { id: 'w5', fromComp: 'led_1', fromPin: 'anode', toComp: 'm_1', toPin: 'red', color: '#22c55e' },
  { id: 'w6', fromComp: 'led_1', fromPin: 'cathode', toComp: 'm_1', toPin: 'com', color: '#22c55e' }
];

export default function App() {
  // Mode: 'proteus' (2D schematic) | 'world3d' (3D FPP world) | 'code' (Arduino Compiler)
  const [activeMode, setActiveMode] = useState('proteus');
  const [activeScene, setActiveScene] = useState('classroom'); // Default to Classroom Lab!
  const [activeCategory, setActiveCategory] = useState('All');
  const [activeTool, setActiveTool] = useState('select');
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);

  // Environmental Parameters
  const [sunlight, setSunlight] = useState(800);
  const [temperature, setTemperature] = useState(32);
  const [clouds, setClouds] = useState(0);
  const [timeOfDay, setTimeOfDay] = useState('10:30 AM');
  const [activeWeather, setActiveWeather] = useState('Sunny');
  const [isRunning, setIsRunning] = useState(false);

  // Electrical Telemetry (Standby 0.00V until energized via Execute in 3D or Run)
  const [voltage, setVoltage] = useState(0.0);
  const [current, setCurrent] = useState(0.0);
  const [power, setPower] = useState(0.0);
  const [history, setHistory] = useState([0.0, 0.0, 0.0, 0.0, 0.0]);

  // 2D Proteus Placed Components & Wires (Starts fresh and empty so user builds manually!)
  const [placedComponents, setPlacedComponents] = useState([]);
  const [wires, setWires] = useState([]);

  // Print Modal Configuration & 3D Tabletop Snapshot
  const [printModalMode, setPrintModalMode] = useState('2d');
  const [tabletopPhoto, setTabletopPhoto] = useState(null);

  // Multiplayer Collaboration State (Cross-Tab & Shareable Link)
  const [isCollabModalOpen, setIsCollabModalOpen] = useState(false);
  const [roomCode, setRoomCode] = useState(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('room') || 'CIRCUIT-7492';
    }
    return 'CIRCUIT-7492';
  });
  const [isCollabActive, setIsCollabActive] = useState(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return !!params.get('room');
    }
    return false;
  });

  // Regional Indian Language and High-Impact Features State
  const [currentLang, setCurrentLang] = useState('en');
  const [isIndiaKitsOpen, setIsIndiaKitsOpen] = useState(false);
  const [isCostEstimatorOpen, setIsCostEstimatorOpen] = useState(false);

  const handleLoadIndianKit = (kit) => {
    if (!kit) return;
    setPlacedComponents(kit.components || []);
    setWires(kit.wires || []);
    if (kit.scene) setActiveScene(kit.scene);
    if (kit.weather) {
      const formatted = kit.weather.charAt(0).toUpperCase() + kit.weather.slice(1);
      setActiveWeather(formatted);
    }
    setIsRunning(true);
    setVoltage(4.98);
    setCurrent(0.48);
    setPower(2.39);
  };

  const captureAndSetTabletopPhoto = () => {
    let photo = null;
    if (typeof window !== 'undefined' && window.__capture3DTabletopSnapshot) {
      try {
        photo = window.__capture3DTabletopSnapshot();
      } catch (e) {
        console.warn('Snapshot capture error:', e);
      }
    }
    if (!photo) {
      photo = generateProceduralTabletopSnapshot({
        placedComponents,
        wires,
        activeScene,
        activeWeather,
        voltage: isRunning ? voltage : 4.98,
        current: isRunning ? current : 0.48,
        power: isRunning ? power : 2.40,
        sunlight,
        temperature,
        isRunning: true
      });
    }
    setTabletopPhoto(photo);
    return photo;
  };

  const handleOpenPrintModal = (mode = '2d') => {
    setPrintModalMode(mode);
    if (mode === '3d') {
      captureAndSetTabletopPhoto();
    }
    setIsPrintModalOpen(true);
  };

  // Weather presets
  useEffect(() => {
    const presets = {
      Sunny:   { sunlight: 850, clouds: 0,  temperature: 32, timeOfDay: '10:30 AM' },
      Cloudy:  { sunlight: 400, clouds: 65, temperature: 23, timeOfDay: '01:30 PM' },
      Evening: { sunlight: 250, clouds: 10, temperature: 25, timeOfDay: '05:45 PM' },
      Rainy:   { sunlight: 120, clouds: 95, temperature: 19, timeOfDay: '11:00 AM' },
      Night:   { sunlight: 0,   clouds: 5,  temperature: 18, timeOfDay: '09:30 PM' },
    };
    const p = presets[activeWeather];
    if (p) {
      setSunlight(p.sunlight);
      setClouds(p.clouds);
      setTemperature(p.temperature);
      setTimeOfDay(p.timeOfDay);
    }
  }, [activeWeather]);

  // Ensure 3D Canvas resizes to 100% full screen with 0 gap immediately upon mode switch
  useEffect(() => {
    const timer = setTimeout(() => {
      window.dispatchEvent(new Event('resize'));
    }, 50);
    return () => clearTimeout(timer);
  }, [activeMode]);

  // Live simulation tick (Energizes electrical telemetry with physical PV and environmental models)
  useEffect(() => {
    if (!isRunning) {
      setVoltage(0.0);
      setCurrent(0.0);
      setPower(0.0);
      return;
    }
    const sim = new EnvironmentSimulation({ sunlight, temperature, clouds, timeOfDay });
    const interval = setInterval(() => {
      sim.sunlight = sunlight;
      sim.temperature = temperature;
      sim.clouds = clouds;
      sim.timeOfDay = timeOfDay;
      const pv = sim.calculateSolarPVOutput();

      setVoltage(pv.voltage);
      setCurrent(pv.current);
      setPower(pv.power);
      setHistory((prev) => [...prev.slice(-25), pv.voltage]);
    }, 400);

    return () => clearInterval(interval);
  }, [isRunning, sunlight, clouds, temperature, timeOfDay]);

  const handleReset = () => {
    setSunlight(800);
    setTemperature(32);
    setClouds(0);
    setTimeOfDay('10:30 AM');
    setActiveWeather('Sunny');
    setVoltage(0.0);
    setCurrent(0.0);
    setPower(0.0);
    setIsRunning(false);
  };

  const handleScreenshot = () => {
    const photo = captureAndSetTabletopPhoto();
    if (photo) {
      const a = document.createElement('a');
      a.href = photo;
      a.download = `CircuitVerse_Tabletop_Snapshot_${Date.now()}.jpg`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
    handleOpenPrintModal('3d');
  };

  const leftTools = [
    { 
      id: 'select', 
      label: 'Select', 
      icon: MousePointer, 
      action: () => { setActiveTool('select'); setActiveMode('proteus'); setActiveCategory('All'); } 
    },
    { 
      id: 'power', 
      label: 'Power', 
      icon: Zap, 
      action: () => { setActiveTool('power'); setActiveMode('proteus'); setActiveCategory('Power'); } 
    },
    { 
      id: 'passives', 
      label: 'Passives', 
      icon: Layers, 
      action: () => { setActiveTool('passives'); setActiveMode('proteus'); setActiveCategory('Passives'); } 
    },
    { 
      id: 'semiconductors', 
      label: 'Semicon', 
      icon: Cpu, 
      action: () => { setActiveTool('semiconductors'); setActiveMode('proteus'); setActiveCategory('Semiconductors'); } 
    },
    { 
      id: 'sensors', 
      label: 'Sensors', 
      icon: Radio, 
      action: () => { setActiveTool('sensors'); setActiveMode('proteus'); setActiveCategory('Sensors'); } 
    },
    { 
      id: 'actuators', 
      label: 'Actuators', 
      icon: Cog, 
      action: () => { setActiveTool('actuators'); setActiveMode('proteus'); setActiveCategory('Actuators'); } 
    },
    { 
      id: 'instruments', 
      label: 'Instruments', 
      icon: Gauge, 
      action: () => { setActiveTool('instruments'); setActiveMode('proteus'); setActiveCategory('Instruments'); } 
    }
  ];

  return (
    <div className="w-full h-full min-h-screen max-w-full overflow-hidden print:overflow-visible print:h-auto print:min-h-0 print:block print:bg-white print:text-black bg-[#070b14] text-slate-100 flex flex-col font-sans select-none">
      {/* ── Top Navbar (Hidden in Print) ── */}
      <header className="h-12 shrink-0 bg-[#0b101d] border-b border-[#1a253c] px-3 flex items-center justify-between text-xs overflow-hidden z-40 print:hidden">
        {/* Brand */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="w-7 h-7 rounded-lg bg-orange-500/20 border border-orange-500/40 flex items-center justify-center text-orange-400 font-bold text-sm shadow-[0_0_10px_rgba(249,115,22,0.3)]">
            ⚡
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="font-extrabold text-sm text-white tracking-tight">Open-World <span className="text-orange-400">Electronics Lab</span></span>
            <span className="hidden md:inline text-[9px] bg-orange-500/15 text-orange-300 px-2 py-0.5 rounded font-mono border border-orange-500/30">
              CircuitVerse • SIH26207
            </span>
          </div>
        </div>

        {/* Location Selectors (Classroom, House, Farm, Factory, Road) */}
        <div className="hidden lg:flex items-center gap-1 bg-[#070b14] p-0.5 rounded-lg border border-[#1a253c]">
          {[
            { id: 'classroom', label: 'Classroom', icon: GraduationCap },
            { id: 'house', label: 'House', icon: Home },
            { id: 'farm', label: 'Farm', icon: Sprout },
            { id: 'factory', label: 'Factory', icon: Factory },
            { id: 'road', label: 'Road', icon: Navigation },
          ].map((loc) => {
            const Icon = loc.icon;
            const isActive = activeScene === loc.id;
            return (
              <button
                key={loc.id}
                onClick={() => { setActiveScene(loc.id); setActiveMode('world3d'); }}
                className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs transition ${
                  isActive ? 'bg-[#1a253c] text-orange-400 font-semibold' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{loc.label}</span>
              </button>
            );
          })}
        </div>

        {/* Mode Switcher Tabs (2D Proteus / Virtual World / Code) */}
        <div className="flex items-center bg-[#070b14] p-0.5 rounded-lg border border-orange-500/30 text-xs font-semibold gap-0.5 shrink-0">
          <button
            onClick={() => { setActiveMode('proteus'); setActiveTool('select'); }}
            className={`flex items-center gap-1 px-2.5 py-1 rounded transition ${
              activeMode === 'proteus'
                ? 'bg-orange-600 text-white font-bold shadow-[0_0_12px_rgba(234,88,12,0.4)]'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Layers className="w-3 h-3" />
            <span>{getTranslation(currentLang, 'schematicView')}</span>
          </button>
          <button
            onClick={() => { setActiveMode('world3d'); setActiveTool('environment'); }}
            className={`flex items-center gap-1 px-2.5 py-1 rounded transition ${
              activeMode === 'world3d'
                ? 'bg-emerald-600 text-white font-bold shadow-[0_0_12px_rgba(16,185,129,0.4)]'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Box className="w-3 h-3" />
            <span>{getTranslation(currentLang, 'virtualWorldView')}</span>
          </button>
        </div>

        {/* Solve for India Practical Problem Kits Button */}
        <button
          onClick={() => setIsIndiaKitsOpen(true)}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold bg-gradient-to-r from-orange-500/20 via-white/10 to-emerald-500/20 text-amber-300 border border-amber-500/40 hover:scale-105 transition shadow shrink-0"
          title="Practical Cyber-Physical Experiments for Indian Engineering (SIH/AICTE)"
        >
          <span>🇮🇳</span>
          <span className="hidden sm:inline">{getTranslation(currentLang, 'solveForIndia')}</span>
        </button>

        {/* Indian Hardware Cost & BOM Estimator Button */}
        <button
          onClick={() => setIsCostEstimatorOpen(true)}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/35 hover:bg-emerald-500/25 transition shadow shrink-0"
          title="Indian Hardware Cost & BOM Quotation (Robu.in / ElectronicsComp)"
        >
          <span className="font-bold text-emerald-400">₹</span>
          <span className="hidden sm:inline">{getTranslation(currentLang, 'hardwareCost')}</span>
        </button>

        {/* Regional Indian Language Switcher Dropdown */}
        <div className="flex items-center shrink-0">
          <select
            value={currentLang}
            onChange={(e) => setCurrentLang(e.target.value)}
            className="bg-[#070b14] border border-[#1a253c] hover:border-amber-500/40 text-slate-200 text-xs rounded-lg px-2 py-1 outline-none cursor-pointer font-medium"
            title="Switch Language / भाषा चुनें"
          >
            {Object.values(INDIAN_LANGUAGES).map((l) => (
              <option key={l.code} value={l.code} className="bg-slate-900 text-white">
                {l.flag} {l.nativeName}
              </option>
            ))}
          </select>
        </div>

        {/* Multiplayer Collaborative Session Button */}
        <button
          onClick={() => setIsCollabModalOpen(true)}
          className={`hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition shadow ${
            isCollabActive
              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 shadow-[0_0_12px_rgba(16,185,129,0.3)]'
              : 'bg-orange-500/15 text-orange-400 border border-orange-500/30 hover:bg-orange-500/25'
          }`}
          title="Invite peers and collaborate on this circuit simultaneously"
        >
          <Users className="w-3.5 h-3.5" />
          <span>{isCollabActive ? `Room: ${roomCode}` : 'Team Collab'}</span>
          {isCollabActive && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />}
        </button>

        {/* Environmental Metadata Status */}
        <div className="hidden sm:flex items-center gap-2.5 text-[11px] font-mono text-slate-300 shrink-0">
          <span className="flex items-center gap-1 text-amber-300">
            <Sun className="w-3 h-3" /> {timeOfDay}
          </span>
          <span className="flex items-center gap-1 text-orange-400">
            <MapPin className="w-3 h-3" /> Davanagere
          </span>
          <span className="flex items-center gap-1 text-slate-300">
            <Cloud className="w-3 h-3" /> {temperature}°C
          </span>
          <span className="flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-bold font-mono">
            <Zap className="w-3 h-3 text-amber-400" /> {voltage.toFixed(2)} V
          </span>
        </div>
      </header>

      {/* ── Main Body: Left Vertical Icon Toolbar + Center Workspace (Hidden in Print) ── */}
      <div className="flex-1 flex overflow-hidden min-h-0 w-full max-w-full print:hidden">
        {/* Left Toolbar (Automatically hidden when in full-screen Virtual World) */}
        <aside className={`w-14 shrink-0 bg-[#0b101d] border-r border-[#1a253c] flex flex-col items-center py-2 gap-1.5 z-30 select-none ${activeMode === 'world3d' ? 'hidden' : 'flex'}`}>
          {leftTools.map((tool) => {
            const Icon = tool.icon;
            const isToolActive = activeTool === tool.id;

            return (
              <button
                key={tool.id}
                onClick={tool.action}
                title={tool.label}
                className={`w-11 h-11 rounded-xl flex flex-col items-center justify-center gap-0.5 transition ${
                  isToolActive
                    ? 'bg-orange-500/20 text-orange-400 border border-orange-500/40 shadow-[0_0_10px_rgba(249,115,22,0.3)]'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-[#131c31]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="text-[8px] font-sans truncate">{tool.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Center Workspace (100% Fit Screen, flex-1 min-w-0 overflow-hidden) */}
        <main className="flex-1 min-w-0 h-full overflow-hidden relative bg-[#ffffff]">
          {/* MODE 1: 2D PROTEUS SCHEMATIC */}
          <div className={`w-full h-full overflow-hidden ${activeMode === 'proteus' ? 'block' : 'hidden'}`}>
            <CircuitBuilderProteus
              placedComponents={placedComponents}
              setPlacedComponents={setPlacedComponents}
              wires={wires}
              setWires={setWires}
              onExecuteIn3D={() => {
                setIsRunning(true);
                setActiveMode('world3d');
                setActiveTool('power');
              }}
              activeCategory={activeCategory}
              setActiveCategory={setActiveCategory}
              onOpenPrintModal={handleOpenPrintModal}
            />
          </div>

          {/* MODE 2: 3D WORLD WITH CHARACTER (Preserved in DOM so WebGL capture always succeeds) */}
          <div className={activeMode === 'world3d' ? 'w-full h-full relative overflow-hidden' : 'w-[1280px] h-[720px] fixed -left-[99999px] top-0 pointer-events-none opacity-0'}>
            <ThreeCharacterWorld
              activeScene={activeScene}
              sunlight={sunlight}
              temperature={temperature}
              clouds={clouds}
              timeOfDay={timeOfDay}
              activeWeather={activeWeather}
              voltage={voltage}
              current={current}
              power={power}
              isRunning={isRunning}
              placedComponents={placedComponents}
              wires={wires}
              currentLang={currentLang}
            />
            {activeMode === 'world3d' && (
              <>
                <EnvironmentFloatingHUD
                  sunlight={sunlight}
                  setSunlight={setSunlight}
                  temperature={temperature}
                  setTemperature={setTemperature}
                  clouds={clouds}
                  setClouds={setClouds}
                  timeOfDay={timeOfDay}
                  setTimeOfDay={setTimeOfDay}
                  voltage={voltage}
                  current={current}
                  history={history}
                />
                <BottomToolbar
                  activeWeather={activeWeather}
                  setActiveWeather={setActiveWeather}
                  isRunning={isRunning}
                  setIsRunning={setIsRunning}
                  onReset={handleReset}
                  onScreenshot={handleScreenshot}
                  onOpenPrintModal={handleOpenPrintModal}
                />
              </>
            )}
          </div>

          {/* MODE 3: FIRMWARE & DIAGNOSTIC COMPILER */}
          <div className={`w-full h-full overflow-hidden ${activeMode === 'code' ? 'block' : 'hidden'}`}>
            <CodeCompilerView />
          </div>
        </main>
      </div>

      {/* Real-Life Hardware Connection Guide & 3D Tabletop Photo Manual Modal */}
      <PrintWiringGuideModal
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        initialMode={printModalMode}
        tabletopPhoto={tabletopPhoto}
        onRetakeTabletopPhoto={captureAndSetTabletopPhoto}
        placedComponents={placedComponents}
        wires={wires}
        activeScene={activeScene}
        sunlight={sunlight}
        temperature={temperature}
        timeOfDay={timeOfDay}
        activeWeather={activeWeather}
        voltage={voltage}
        current={current}
        power={power}
        onLoadDefaultCircuit={() => {
          setPlacedComponents(DEFAULT_PLACED_COMPONENTS);
          setWires(DEFAULT_WIRES);
        }}
      />

      {/* Real-time Multiplayer Collaboration Invite & Peer Sync Modal */}
      <CollaborationModal
        isOpen={isCollabModalOpen}
        onClose={() => setIsCollabModalOpen(false)}
        placedComponents={placedComponents}
        setPlacedComponents={setPlacedComponents}
        wires={wires}
        setWires={setWires}
        userName="Student"
        roomCode={roomCode}
        setRoomCode={setRoomCode}
        isCollabActive={isCollabActive}
        setIsCollabActive={setIsCollabActive}
      />

      {/* Indian Hardware Cost & BOM Estimator Modal */}
      <IndianCostEstimatorModal
        isOpen={isCostEstimatorOpen}
        onClose={() => setIsCostEstimatorOpen(false)}
        placedComponents={placedComponents}
        currentLang={currentLang}
      />

      {/* Solve for India Practical Problem Kits Modal */}
      <SolveForIndiaModal
        isOpen={isIndiaKitsOpen}
        onClose={() => setIsIndiaKitsOpen(false)}
        onLoadKit={handleLoadIndianKit}
        currentLang={currentLang}
      />
    </div>
  );
}
