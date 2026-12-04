import React, { useState, useEffect } from 'react';
import CircuitBuilderProteus from './components/CircuitBuilderProteus';
import ThreeCharacterWorld from './components/ThreeCharacterWorld';
import CodeCompilerView from './components/CodeCompilerView';
import EnvironmentFloatingHUD from './components/EnvironmentFloatingHUD';
import BottomToolbar from './components/BottomToolbar';
import PrintWiringGuideModal from './components/PrintWiringGuideModal';
import CollaborationModal from './components/CollaborationModal';
import WaveformMonitorModal from './components/WaveformMonitorModal';
import AuthModal from './components/AuthModal';
import SaveCircuitModal from './components/SaveCircuitModal';
import WelcomeModal from './components/WelcomeModal';
import AccountSettingsModal from './components/AccountSettingsModal';
import HardwareInTheLoopModal from './components/HardwareInTheLoopModal';
import { generateProceduralTabletopSnapshot } from './utils/tabletopSnapshotGenerator';
import { EnvironmentSimulation } from './engine/EnvironmentSimulation';
import { 
  GraduationCap, Home, Sprout, Factory, Navigation, 
  MousePointer, Cpu, Radio, Cog, Gauge, Activity, SunMedium, Code, 
  Layers, Box, Sun, Cloud, MapPin, Zap, Settings, Printer, Users, ChevronDown, Sparkles,
  Save, FolderOpen, User, LogOut, HelpCircle, ShieldCheck, Flame, Lightbulb, Usb,
  Undo2, Trash2, AlertTriangle, Volume2, Bot
} from 'lucide-react';
import IndianCostEstimatorModal from './components/IndianCostEstimatorModal';
import SolveForIndiaModal from './components/SolveForIndiaModal';
import AICircuitAssistant from './components/AICircuitAssistant';
import VoiceSettingsModal from './components/VoiceSettingsModal';
import { analyzeCircuitFailures } from './engine/CircuitFailureEngine';
import { getActiveSessionUser } from './utils/authStorage';

// Default pre-wired cyber-physical benchtop lab circuit (Solar + MPPT + LED + Multimeter)
const DEFAULT_PLACED_COMPONENTS = [
  {
    id: 'sol_1',
    type: 'solar',
    label: 'Solar PV Panel (10W)',
    category: 'Power',
    pins: [
      { id: 'pos', name: 'V+', x: 0, y: 24 },
      { id: 'neg', name: 'V-', x: 100, y: 24 }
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
      { id: 'pv_pos', name: 'PV+', x: 0, y: 16 },
      { id: 'pv_neg', name: 'PV-', x: 0, y: 34 },
      { id: 'out_pos', name: 'BAT+', x: 100, y: 16 },
      { id: 'out_neg', name: 'BAT-', x: 100, y: 34 }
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
      { id: 'anode', name: 'A (+)', x: 0, y: 24 },
      { id: 'cathode', name: 'K (-)', x: 100, y: 24 }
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
      { id: 'red', name: 'V/Ω (Red)', x: 25, y: 48 },
      { id: 'com', name: 'COM (Blk)', x: 75, y: 48 }
    ],
    x: 550,
    y: 70,
    rotation: 0
  }
];

const DEFAULT_WIRES = [
  { id: 'w1', fromComp: 'sol_1', fromPin: 'pos', toComp: 'ctrl_1', toPin: 'pv_pos', color: '#ef4444' },
  { id: 'w2', fromComp: 'sol_1', fromPin: 'neg', toComp: 'ctrl_1', toPin: 'pv_neg', color: '#1e293b' },
  { id: 'w3', fromComp: 'ctrl_1', fromPin: 'out_pos', toComp: 'led_1', toPin: 'anode', color: '#f97316' },
  { id: 'w4', fromComp: 'ctrl_1', fromPin: 'out_neg', toComp: 'led_1', toPin: 'cathode', color: '#334155' },
  { id: 'w5', fromComp: 'led_1', fromPin: 'anode', toComp: 'm_1', toPin: 'red', color: '#2563eb' },
  { id: 'w6', fromComp: 'led_1', fromPin: 'cathode', toComp: 'm_1', toPin: 'com', color: '#0d9488' }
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

  // Physical Workbench Focus Lighting ('clean') vs Outdoor Weather Simulation ('outdoor')
  const [environmentMode, setEnvironmentMode] = useState('clean');

  // Real-time Circuit Failure & Real-world Hardware Damage Physics Analysis
  const failureReport = React.useMemo(() => {
    return analyzeCircuitFailures(placedComponents, wires, isRunning ? (voltage || 5.0) : 5.0);
  }, [placedComponents, wires, voltage, isRunning]);

  // Safe Repair Action: Disconnect catastrophic short or isolate burned components
  const handleRepairComponents = () => {
    if (failureReport.isShortCircuit) {
      setWires([]);
    } else if (failureReport.damagedComps && failureReport.damagedComps.length > 0) {
      const damagedIds = new Set(failureReport.damagedComps.map((c) => c.id));
      setWires((prev) => prev.filter((w) => !damagedIds.has(w.fromComp) && !damagedIds.has(w.toComp)));
    }
  };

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
  const [voiceSettings, setVoiceSettings] = useState(() => {
    try {
      const saved = localStorage.getItem('pivot_voice_settings');
      if (saved) {
        return { lang: 'en', locale: 'en-IN', speechEnabled: true, rate: 1.0, ...JSON.parse(saved) };
      }
    } catch {}
    return { lang: 'en', locale: 'en-IN', speechEnabled: true, rate: 1.0 };
  });
  const [currentLang, setCurrentLang] = useState(() => voiceSettings.lang || 'en');
  const [isVoiceSettingsOpen, setIsVoiceSettingsOpen] = useState(false);
  const [isIndiaKitsOpen, setIsIndiaKitsOpen] = useState(false);
  const [isCostEstimatorOpen, setIsCostEstimatorOpen] = useState(false);
  const [isWaveformOpen, setIsWaveformOpen] = useState(false);
  const [isEnvDropdownOpen, setIsEnvDropdownOpen] = useState(false);
  const [isMoreFeaturesOpen, setIsMoreFeaturesOpen] = useState(false);
  const [isHILModalOpen, setIsHILModalOpen] = useState(false);
  const [isAssistantOpen, setIsAssistantOpen] = useState(false);

  // Undo History Stack & Confirmation Dialog State
  const [undoStack, setUndoStack] = useState([]);
  const [confirmDialog, setConfirmDialog] = useState(null);
  const [undoNotice, setUndoNotice] = useState('');
  const [virtualFirmware, setVirtualFirmware] = useState(null);

  const handleDumpToVirtual2D = (fwPayload) => {
    if (!fwPayload) return;
    setVirtualFirmware({
      ...fwPayload,
      flashedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    });
    setIsRunning(true);
    if (fwPayload.switchTo2D) {
      setActiveMode('proteus');
      setActiveTool('select');
    }
    setUndoNotice(`Flashed "${fwPayload.fileName}" to Virtual 2D ${fwPayload.boardName}`);
    setTimeout(() => setUndoNotice(''), 3000);
  };

  const handleUpdateVoiceSettings = (nextSettings) => {
    setVoiceSettings(nextSettings);
    if (nextSettings?.lang) {
      setCurrentLang(nextSettings.lang);
    }
    try {
      localStorage.setItem('pivot_voice_settings', JSON.stringify(nextSettings));
    } catch {}
  };

  const pushUndoSnapshot = (label = 'Change') => {
    const snap = {
      label,
      placedComponents: JSON.parse(JSON.stringify(placedComponents || [])),
      wires: JSON.parse(JSON.stringify(wires || []))
    };
    setUndoStack((prev) => [...prev.slice(-24), snap]);
  };

  const handleUndo = () => {
    setUndoStack((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      setPlacedComponents(last.placedComponents);
      setWires(last.wires);
      setUndoNotice(`Restored previous state (${last.label})`);
      setTimeout(() => setUndoNotice(''), 2500);
      return prev.slice(0, -1);
    });
  };

  const requestConfirm = ({ title, message, confirmLabel = 'Confirm', variant = 'danger', onConfirm }) => {
    setConfirmDialog({ title, message, confirmLabel, variant, onConfirm });
  };

  // User Authentication & Saved Circuits State
  const [user, setUser] = useState(() => getActiveSessionUser());
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [authNotice, setAuthNotice] = useState('');
  const [isWelcomeModalOpen, setIsWelcomeModalOpen] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('pivot_skip_welcome') !== 'true' && localStorage.getItem('circuitverse_skip_welcome') !== 'true';
    }
    return true;
  });
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);

  // Sign out and cleanly reset all user workspace data
  const handleSignOut = () => {
    localStorage.removeItem('pivot_user');
    localStorage.removeItem('circuitverse_user');
    setUser(null);
    setIsUserMenuOpen(false);
    setPlacedComponents([]);
    setWires([]);
    setIsRunning(false);
    setVoltage(0.0);
    setCurrent(0.0);
    setPower(0.0);
    setHistory([0.0, 0.0, 0.0, 0.0, 0.0]);
    setTabletopPhoto(null);
  };

  // Enforce sign-in before saving circuits
  const handleOpenSaveModal = () => {
    if (!user) {
      setAuthNotice('Please sign in or create an account to save circuits to your private profile.');
      setIsAuthModalOpen(true);
      return;
    }
    setIsSaveModalOpen(true);
  };

  const handleLoadIndianKit = (kit) => {
    if (!kit) return;
    const applyKit = () => {
      pushUndoSnapshot(`Replace with ${kit.title || 'Sample Kit'}`);
      setPlacedComponents(kit.components || []);
      setWires(kit.wires || []);
      setIsIndiaKitsOpen(false);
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

    if (placedComponents.length > 0 || wires.length > 0) {
      requestConfirm({
        title: `Load "${kit.title}"?`,
        message: `Loading this sample kit will replace your current circuit (${placedComponents.length} components, ${wires.length} wires). Your previous circuit is saved in Undo history.`,
        confirmLabel: 'Load Sample Kit',
        variant: 'warning',
        onConfirm: applyKit
      });
    } else {
      applyKit();
    }
  };

  // Global Ctrl+Z / Cmd+Z Undo Shortcut
  useEffect(() => {
    const handleGlobalUndo = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        if (undoStack.length > 0) {
          e.preventDefault();
          handleUndo();
        }
      }
    };
    window.addEventListener('keydown', handleGlobalUndo);
    return () => window.removeEventListener('keydown', handleGlobalUndo);
  }, [undoStack]);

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
      a.download = `PIVOT_Tabletop_Snapshot_${Date.now()}.jpg`;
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
    },
    { 
      id: 'code', 
      label: 'Code Writer', 
      icon: Code, 
      action: () => { setActiveTool('code'); setActiveMode('code'); } 
    }
  ];

  const SCENE_OPTIONS = [
    { id: 'classroom', label: 'Classroom', icon: GraduationCap, desc: 'Physics & EE Laboratory' },
    { id: 'house', label: 'House', icon: Home, desc: 'Home Automation & IoT' },
    { id: 'farm', label: 'Farm', icon: Sprout, desc: 'Agri-Tech & Solar Pumps' },
    { id: 'factory', label: 'Factory', icon: Factory, desc: 'Industrial Automation' },
    { id: 'road', label: 'Road', icon: Navigation, desc: 'EV & Smart Infrastructure' },
  ];
  const currentSceneObj = SCENE_OPTIONS.find((s) => s.id === activeScene) || SCENE_OPTIONS[0];
  const CurrentSceneIcon = currentSceneObj.icon;

  return (
    <div className="w-full h-full min-h-screen max-w-[100vw] overflow-x-hidden overflow-y-hidden print:overflow-visible print:h-auto print:min-h-0 print:block print:bg-white print:text-black bg-white text-slate-900 flex flex-col font-sans select-none">
      {/* ── Top Navbar (Hidden in Print, Fits 100% on Screen without overflowing) ── */}
      <header className="h-12 w-full max-w-[100vw] shrink-0 bg-white border-b border-slate-200 px-3 flex items-center justify-between text-xs overflow-visible relative z-40 print:hidden gap-2">
        {/* Brand */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="w-7 h-7 rounded-lg bg-green-100 border border-green-300 flex items-center justify-center text-green-800 font-black text-sm">
            ⚡
          </div>
          <span className="font-bold text-xs sm:text-sm text-slate-900 tracking-tight whitespace-nowrap">
            <span className="font-extrabold text-slate-900 tracking-wide">PIVOT</span> <span className="text-slate-600 font-medium">Electronics Lab</span>
          </span>
        </div>

        {/* Center Cluster: Environment Dropdown + Mode Switcher + More Features Dropdown */}
        <div className="flex items-center gap-2 overflow-visible">
          {/* Select Environment Dropdown */}
          <div className="relative">
            <button
              onClick={() => {
                setIsEnvDropdownOpen(!isEnvDropdownOpen);
                setIsMoreFeaturesOpen(false);
              }}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 text-xs font-semibold cursor-pointer"
              title="Select Simulation Environment"
            >
              <CurrentSceneIcon className="w-3.5 h-3.5 text-slate-600" />
              <span>{currentSceneObj.label}</span>
              <ChevronDown className="w-3 h-3 text-slate-500" />
            </button>

            {isEnvDropdownOpen && (
              <div 
                className="absolute left-0 top-full mt-1.5 w-52 bg-white border border-slate-200 rounded-xl shadow-md py-1.5 z-50 text-left font-sans"
              >
                <div className="px-3 py-1 text-[10px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-100">
                  Select Environment
                </div>
                {SCENE_OPTIONS.map((loc) => {
                  const Icon = loc.icon;
                  const isCur = activeScene === loc.id;
                  return (
                    <button
                      key={loc.id}
                      onClick={() => {
                        setActiveScene(loc.id);
                        setActiveMode('world3d');
                        setIsEnvDropdownOpen(false);
                      }}
                      className={`w-full px-3 py-2 flex items-center justify-between text-left cursor-pointer ${
                        isCur ? 'bg-green-100 text-green-900 font-semibold' : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <Icon className={`w-3.5 h-3.5 ${isCur ? 'text-green-700' : 'text-slate-500'}`} />
                        <div>
                          <div className="text-xs">{loc.label}</div>
                          <div className={`text-[9px] font-normal ${isCur ? 'text-green-700' : 'text-slate-500'}`}>{loc.desc}</div>
                        </div>
                      </div>
                      {isCur && <span className="w-1.5 h-1.5 rounded-full bg-green-600" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Mode Switcher Tabs (2D Circuit Schematic / Virtual World 3D) */}
          <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-xs font-semibold gap-0.5 shrink-0">
            <button
              onClick={() => { setActiveMode('proteus'); setActiveTool('select'); }}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md cursor-pointer border ${
                activeMode === 'proteus'
                  ? 'bg-green-100 text-green-900 border-green-400 font-semibold'
                  : 'bg-transparent text-slate-600 border-transparent hover:text-slate-900'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span className="whitespace-nowrap">2D Circuit Schematic</span>
            </button>
            <button
              onClick={() => { setActiveMode('world3d'); setActiveTool('environment'); }}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md cursor-pointer border ${
                activeMode === 'world3d'
                  ? 'bg-green-100 text-green-900 border-green-400 font-semibold'
                  : 'bg-transparent text-slate-600 border-transparent hover:text-slate-900'
              }`}
            >
              <Box className="w-3.5 h-3.5" />
              <span className="whitespace-nowrap">Virtual World 3D</span>
            </button>
          </div>

          {/* Physical Environment Lighting Mode: Workbench Focus (Clean) vs Outdoor Weather Simulation */}
          <button
            onClick={() => setEnvironmentMode(prev => prev === 'clean' ? 'outdoor' : 'clean')}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
              environmentMode === 'clean'
                ? 'bg-green-100 border-green-400 text-green-900'
                : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
            }`}
            title={
              environmentMode === 'clean'
                ? 'Clean Workbench Lighting: Pure 6500K lamp, no rain or blinding glare for optimal circuit connection'
                : 'Outdoor Weather Simulation: Natural atmospheric lighting, rain, sun rays, and weather shadows'
            }
          >
            {environmentMode === 'clean' ? (
              <>
                <Lightbulb className="w-3.5 h-3.5 text-green-700" />
                <span className="hidden xl:inline">Workbench Focus</span>
              </>
            ) : (
              <>
                <Cloud className="w-3.5 h-3.5 text-slate-600" />
                <span className="hidden xl:inline">Outdoor Weather</span>
              </>
            )}
          </button>

          {/* More Features Dropdown Button (Hardware Cost, Solve for India, Team Collab, Print) */}
          <div className="relative">
            <button
              onClick={() => {
                setIsMoreFeaturesOpen(!isMoreFeaturesOpen);
                setIsEnvDropdownOpen(false);
              }}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 text-xs font-semibold cursor-pointer"
              title="More Engineering Features"
            >
              <Sparkles className="w-3.5 h-3.5 text-slate-600" />
              <span>More Features</span>
              <ChevronDown className="w-3 h-3 text-slate-500" />
            </button>

            {isMoreFeaturesOpen && (
              <div 
                className="absolute left-0 top-full mt-1.5 w-64 bg-white border border-slate-200 rounded-xl shadow-md py-1.5 z-50 text-left font-sans"
              >
                <div className="px-3 py-1 text-[10px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-100">
                  Engineering &amp; Innovation Tools
                </div>
                
                {/* Hardware In The Loop (HIL) Feature */}
                <button
                  onClick={() => {
                    setIsMoreFeaturesOpen(false);
                    setIsHILModalOpen(true);
                  }}
                  className="w-full px-3 py-2.5 hover:bg-green-50 text-left flex items-center gap-2.5 text-slate-800 cursor-pointer border-b border-slate-100"
                >
                  <div className="w-6 h-6 rounded-lg bg-slate-100 border border-slate-300 flex items-center justify-center text-slate-700 shrink-0">
                    <Usb className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                      <span>Hardware In The Loop (HIL)</span>
                      <span className="px-1.5 py-0.2 bg-slate-100 text-slate-700 border border-slate-200 text-[9px] rounded font-mono font-bold">USB</span>
                    </div>
                    <div className="text-[10px] text-slate-500">Connect physical Arduino / ESP32 via USB cable</div>
                  </div>
                </button>

                {/* Hardware Cost Quotation */}
                <button
                  onClick={() => {
                    setIsMoreFeaturesOpen(false);
                    setIsCostEstimatorOpen(true);
                  }}
                  className="w-full px-3 py-2 hover:bg-green-50 text-left flex items-center gap-2.5 text-slate-800 cursor-pointer"
                >
                  <span className="text-slate-600 font-bold font-mono text-sm shrink-0 w-4 text-center">₹</span>
                  <div>
                    <div className="text-xs font-semibold text-slate-900">Hardware Cost Estimator</div>
                    <div className="text-[10px] text-slate-500">Bill of Materials &amp; Indian component rates</div>
                  </div>
                </button>

                {/* Solve for India Kits */}
                <button
                  onClick={() => {
                    setIsMoreFeaturesOpen(false);
                    setIsIndiaKitsOpen(true);
                  }}
                  className="w-full px-3 py-2 hover:bg-green-50 text-left flex items-center gap-2.5 text-slate-800 border-t border-slate-100 cursor-pointer"
                >
                  <span className="text-sm shrink-0 w-4 text-center">🇮🇳</span>
                  <div>
                    <div className="text-xs font-semibold text-slate-900">Solve for India Kits</div>
                    <div className="text-[10px] text-slate-500">Solar pumps, EV telemetry &amp; smart village IoT</div>
                  </div>
                </button>

                {/* Team Collab */}
                <button
                  onClick={() => {
                    setIsMoreFeaturesOpen(false);
                    setIsCollabModalOpen(true);
                  }}
                  className="w-full px-3 py-2 hover:bg-green-50 text-left flex items-center gap-2.5 text-slate-800 border-t border-slate-100 cursor-pointer"
                >
                  <Users className="w-4 h-4 text-slate-600 shrink-0" />
                  <div>
                    <div className="text-xs font-semibold text-slate-900">Team Collaboration</div>
                    <div className="text-[10px] text-slate-500">
                      {isCollabActive ? `Active Room: ${roomCode}` : 'Invite peers with room link'}
                    </div>
                  </div>
                </button>

                {/* Save & Load Circuits */}
                <button
                  onClick={() => {
                    setIsMoreFeaturesOpen(false);
                    handleOpenSaveModal();
                  }}
                  className="w-full px-3 py-2 hover:bg-green-50 text-left flex items-center gap-2.5 text-slate-800 border-t border-slate-100 cursor-pointer"
                >
                  <Save className="w-4 h-4 text-slate-600 shrink-0" />
                  <div>
                    <div className="text-xs font-semibold text-slate-900">Save &amp; Load Circuits</div>
                    <div className="text-[10px] text-slate-500">Save designs, import JSON &amp; manage versions</div>
                  </div>
                </button>

                {/* Account & Security */}
                <button
                  onClick={() => {
                    setIsMoreFeaturesOpen(false);
                    if (user) {
                      setIsAccountModalOpen(true);
                    } else {
                      setIsAuthModalOpen(true);
                    }
                  }}
                  className="w-full px-3 py-2 hover:bg-green-50 text-left flex items-center gap-2.5 text-slate-800 border-t border-slate-100 cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4 text-slate-600 shrink-0" />
                  <div>
                    <div className="text-xs font-semibold text-slate-900">Account &amp; Profile Settings</div>
                    <div className="text-[10px] text-slate-500">Edit username, avatar &amp; account security</div>
                  </div>
                </button>

                {/* Voice & Language Settings */}
                <button
                  onClick={() => {
                    setIsMoreFeaturesOpen(false);
                    setIsVoiceSettingsOpen(true);
                  }}
                  className="w-full px-3 py-2 hover:bg-green-50 text-left flex items-center gap-2.5 text-slate-800 border-t border-slate-100 cursor-pointer"
                >
                  <Volume2 className="w-4 h-4 text-green-700 shrink-0" />
                  <div>
                    <div className="text-xs font-semibold text-slate-900">Voice Assistant &amp; Languages</div>
                    <div className="text-[10px] text-slate-500">Mute toggle, 8 regional languages &amp; speech speed</div>
                  </div>
                </button>

                {/* Print Manual */}
                <button
                  onClick={() => {
                    setIsMoreFeaturesOpen(false);
                    setPrintModalMode('2d');
                    setIsPrintModalOpen(true);
                  }}
                  className="w-full px-3 py-2 hover:bg-green-50 text-left flex items-center gap-2.5 text-slate-800 border-t border-slate-100 cursor-pointer"
                >
                  <Printer className="w-4 h-4 text-slate-600 shrink-0" />
                  <div>
                    <div className="text-xs font-semibold text-slate-900">Print &amp; Blueprint Manual</div>
                    <div className="text-[10px] text-slate-500">CAD schematic, parts list &amp; viva guide</div>
                  </div>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right Action Cluster: Undo + Voice Settings + Waveform Monitor + Save Circuit + Auth Profile */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Global Undo Button */}
          <button
            onClick={handleUndo}
            disabled={undoStack.length === 0}
            className={`flex items-center gap-1 px-2 py-1.5 rounded-lg border font-semibold text-xs ${
              undoStack.length > 0
                ? 'bg-white hover:bg-green-50 text-slate-800 border-slate-300 cursor-pointer'
                : 'bg-slate-50 text-slate-400 border-slate-200 cursor-not-allowed'
            }`}
            title={undoStack.length > 0 ? `Undo last action (${undoStack[undoStack.length - 1]?.label}) [Ctrl+Z]` : 'Nothing to undo'}
          >
            <Undo2 className="w-3.5 h-3.5 text-green-700" />
            <span className="hidden lg:inline">Undo</span>
            {undoStack.length > 0 && (
              <span className="px-1 rounded bg-green-100 text-green-900 font-mono text-[10px] border border-green-300">
                {undoStack.length}
              </span>
            )}
          </button>

          {/* Compact High-Visibility AI Bot Toggle Button (replaces duplicate header Voice button cleanly) */}
          <button
            onClick={() => setIsAssistantOpen((prev) => !prev)}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border font-bold text-xs cursor-pointer shadow-sm ${
              failureReport?.failureAlerts?.length > 0
                ? 'bg-red-600 hover:bg-red-700 text-white border-red-800'
                : isAssistantOpen
                ? 'bg-emerald-800 text-white border-emerald-950'
                : 'bg-emerald-700 hover:bg-emerald-800 text-white border-emerald-900'
            }`}
            title="Open CircuitBot AI Assistant, Diagnostics & Voice Viva Prep"
          >
            <Bot className="w-3.5 h-3.5 shrink-0" />
            <span>{failureReport?.failureAlerts?.length > 0 ? `AI Fault (${failureReport.failureAlerts.length})` : 'AI Bot'}</span>
          </button>
          {/* Waveform Monitor Button */}
          <button
            onClick={() => setIsWaveformOpen(true)}
            className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-semibold text-xs cursor-pointer"
            title="Open Detailed Real-Time Waveform & Oscilloscope Analysis"
          >
            <Activity className="w-3.5 h-3.5 text-green-700" />
            <span className="font-semibold text-xs tracking-wide hidden sm:inline">Waveform Monitor</span>
            <span className="px-1.5 py-0.2 rounded bg-green-100 text-green-900 font-mono text-[10px] sm:text-[11px] border border-green-300">
              {voltage.toFixed(2)} V
            </span>
          </button>

          {/* Quick Save Circuit Button (Requires Sign In) */}
          <button
            onClick={handleOpenSaveModal}
            className="flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-semibold text-xs cursor-pointer"
            title="Save Circuit & Access Stored Projects"
          >
            <Save className="w-3.5 h-3.5 text-slate-600" />
            <span className="hidden md:inline">Save</span>
          </button>

          {/* User Profile / Login Button */}
          {user ? (
            <div className="relative">
              <button
                onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                className="flex items-center gap-1.5 p-1 pr-2 rounded-lg bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 text-xs cursor-pointer"
                title={user.name}
              >
                {user.avatar ? (
                  <img src={user.avatar} alt={user.name} className="w-6 h-6 rounded-md object-cover border border-slate-300" />
                ) : (
                  <div className="w-6 h-6 rounded-md bg-green-100 border border-green-300 flex items-center justify-center text-green-900 font-bold text-[10px]">
                    {user.name ? user.name[0].toUpperCase() : <User className="w-3.5 h-3.5 text-green-800" />}
                  </div>
                )}
                <span className="font-semibold text-xs max-w-[80px] truncate hidden lg:inline">{user.name.split(' ')[0]}</span>
                <span className="w-1.5 h-1.5 rounded-full bg-green-600" />
              </button>

              {isUserMenuOpen && (
                <div className="absolute right-0 top-full mt-1.5 w-56 bg-white border border-slate-200 rounded-xl shadow-md p-2 z-50 text-left font-sans">
                  <div className="px-3 py-2 border-b border-slate-100">
                    <div className="text-xs font-bold text-slate-900 truncate">{user.name}</div>
                    {(user.email || user.phone) && (
                      <div className="text-[11px] text-slate-500 font-mono truncate">{user.email || user.phone}</div>
                    )}
                    <div className={`text-[10px] font-mono flex items-center gap-1 mt-0.5 ${user.isVerified ? 'text-green-700' : 'text-slate-500'}`}>
                      {user.isVerified && <ShieldCheck className="w-3 h-3" />}
                      <span>{user.method || (user.isVerified ? 'Verified Account' : 'Local Profile')}</span>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      setIsUserMenuOpen(false);
                      setIsAccountModalOpen(true);
                    }}
                    className="w-full px-3 py-2 hover:bg-green-50 rounded-lg text-left flex items-center gap-2 text-xs text-slate-700 hover:text-slate-900 mt-1 cursor-pointer"
                  >
                    <User className="w-3.5 h-3.5 text-slate-600" />
                    <span>Account &amp; Avatar Settings</span>
                  </button>

                  <button
                    onClick={() => {
                      setIsUserMenuOpen(false);
                      handleOpenSaveModal();
                    }}
                    className="w-full px-3 py-2 hover:bg-green-50 rounded-lg text-left flex items-center gap-2 text-xs text-slate-700 hover:text-slate-900 mt-0.5 cursor-pointer"
                  >
                    <FolderOpen className="w-3.5 h-3.5 text-slate-600" />
                    <span>My Saved Circuits</span>
                  </button>

                  <button
                    onClick={handleSignOut}
                    className="w-full px-3 py-2 hover:bg-red-50 rounded-lg text-left flex items-center gap-2 text-xs text-red-700 border-t border-slate-100 mt-1 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Log Out</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              onClick={() => setIsAuthModalOpen(true)}
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg bg-green-100 hover:bg-green-200 text-green-900 border border-green-400 font-semibold text-xs cursor-pointer"
              title="Sign in with Mobile OTP, Google, or Email"
            >
              <User className="w-3.5 h-3.5 text-green-800" />
              <span>Sign In</span>
            </button>
          )}

          {/* Welcome / About Lab Info Button */}
          <button
            onClick={() => setIsWelcomeModalOpen(true)}
            className="p-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-600 hover:text-slate-900 cursor-pointer"
            title="About Open-World Lab & Tour"
          >
            <HelpCircle className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Real-time Component Damage & Short Circuit Alert Banner */}
      {failureReport && failureReport.failureAlerts && failureReport.failureAlerts.length > 0 && (
        <div className="bg-red-50 border-b border-red-200 text-red-900 px-4 py-2 flex items-center justify-between z-40 font-sans shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-6 h-6 rounded-lg bg-red-100 border border-red-300 flex items-center justify-center text-red-700 shrink-0">
              <Flame className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-red-900 flex items-center gap-2">
                <span>HARDWARE DAMAGE DETECTED ({failureReport.failureAlerts.length} FAULT{failureReport.failureAlerts.length > 1 ? 'S' : ''})</span>
                <span className="px-1.5 py-0.5 rounded bg-red-100 border border-red-200 text-[10px] text-red-800 font-mono">
                  {failureReport.failureAlerts[0].title}
                </span>
              </div>
              <div className="text-[11px] text-red-700 truncate">
                {failureReport.failureAlerts[0].cause}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0 ml-3">
            <button
              onClick={handleRepairComponents}
              className="px-3 py-1 rounded-lg bg-white hover:bg-red-100 text-red-800 border border-red-300 font-bold text-xs cursor-pointer flex items-center gap-1.5"
            >
              <span>Repair Circuit</span>
            </button>
          </div>
        </div>
      )}

      {/* ── Main Body: Left Vertical Icon Toolbar + Center Workspace (Hidden in Print) ── */}
      <div className="flex-1 flex overflow-hidden min-h-0 w-full max-w-full print:hidden">
        {/* Left Toolbar (Automatically hidden when in full-screen Virtual World) */}
        <aside className={`w-14 shrink-0 bg-white border-r border-slate-200 flex flex-col items-center py-2 gap-1.5 z-30 select-none ${activeMode === 'world3d' ? 'hidden' : 'flex'}`}>
          {leftTools.map((tool) => {
            const Icon = tool.icon;
            const isToolActive = activeTool === tool.id;

            return (
              <button
                key={tool.id}
                onClick={tool.action}
                title={tool.label}
                className={`w-11 h-11 rounded-lg flex flex-col items-center justify-center gap-0.5 border cursor-pointer ${
                  isToolActive
                    ? 'bg-green-100 text-green-900 border-green-400 font-semibold'
                    : 'bg-white text-slate-600 border-transparent hover:text-slate-900 hover:bg-slate-100'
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
              onToggleExecute2D={() => setIsRunning((prev) => !prev)}
              canUndo={undoStack.length > 0}
              onUndo={handleUndo}
              onPushUndo={pushUndoSnapshot}
              requestConfirm={requestConfirm}
              activeCategory={activeCategory}
              setActiveCategory={setActiveCategory}
              onOpenPrintModal={handleOpenPrintModal}
              voltage={voltage}
              current={current}
              isRunning={isRunning}
              temperature={temperature}
              sunlight={sunlight}
              activeWeather={activeWeather}
              failureReport={failureReport}
              onRepairComponents={handleRepairComponents}
              virtualFirmware={virtualFirmware}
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
              setPlacedComponents={setPlacedComponents}
              wires={wires}
              setWires={setWires}
              failureReport={failureReport}
              environmentMode={environmentMode}
              setEnvironmentMode={setEnvironmentMode}
              currentLang={currentLang}
              activeCategory={activeCategory}
              setActiveCategory={setActiveCategory}
              canUndo={undoStack.length > 0}
              onUndo={handleUndo}
              onPushUndo={pushUndoSnapshot}
              requestConfirm={requestConfirm}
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
            <CodeCompilerView
              placedComponents={placedComponents}
              voltage={voltage}
              current={current}
              virtualFirmware={virtualFirmware}
              onDumpToVirtual2D={handleDumpToVirtual2D}
            />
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

      {/* Real-time Detailed Waveform Scope Monitor Modal */}
      <WaveformMonitorModal
        isOpen={isWaveformOpen}
        onClose={() => setIsWaveformOpen(false)}
        voltage={voltage}
        current={current}
        isRunning={isRunning}
      />

      {/* User Authentication Modal (Google, Mobile OTP, Email) */}
      {isAuthModalOpen && (
        <AuthModal
          isOpen={isAuthModalOpen}
          onClose={() => {
            setIsAuthModalOpen(false);
            setAuthNotice('');
          }}
          onLoginSuccess={(userData) => {
            setUser(userData);
            if (authNotice) {
              setIsSaveModalOpen(true);
            }
            setAuthNotice('');
          }}
          initialNotice={authNotice}
        />
      )}

      {/* Save & Load Circuit Projects Modal (Scoped to Account) */}
      <SaveCircuitModal
        isOpen={isSaveModalOpen}
        onClose={() => setIsSaveModalOpen(false)}
        placedComponents={placedComponents}
        setPlacedComponents={setPlacedComponents}
        wires={wires}
        setWires={setWires}
        activeScene={activeScene}
        setActiveScene={setActiveScene}
        voltage={voltage}
        user={user}
      />

      {/* Account Profile & Avatar Settings Modal */}
      {isAccountModalOpen && user && (
        <AccountSettingsModal
          isOpen={isAccountModalOpen}
          onClose={() => setIsAccountModalOpen(false)}
          user={user}
          onUpdateUser={(updated) => setUser(updated)}
        />
      )}

      {/* Startup Welcome Intro Modal */}
      <WelcomeModal
        isOpen={isWelcomeModalOpen}
        onClose={() => setIsWelcomeModalOpen(false)}
        onEnterWorld={() => {
          setActiveMode('proteus');
          setActiveTool('select');
        }}
      />

      {/* Hardware-In-The-Loop (HIL) USB Bridge Modal */}
      <HardwareInTheLoopModal
        isOpen={isHILModalOpen}
        onClose={() => setIsHILModalOpen(false)}
        placedComponents={placedComponents}
        setPlacedComponents={setPlacedComponents}
        wires={wires}
        setWires={setWires}
        telemetry={{ voltage, current, power }}
      />

      {/* Separate Voice Assistant & Multi-Language Settings Modal */}
      <VoiceSettingsModal
        isOpen={isVoiceSettingsOpen}
        onClose={() => setIsVoiceSettingsOpen(false)}
        voiceSettings={voiceSettings}
        onUpdateVoiceSettings={handleUpdateVoiceSettings}
      />

      {/* Global Confirmation Modal for Deletions & Sample Circuit Replacement */}
      {confirmDialog && (
        <div className="fixed inset-0 z-[100] bg-slate-900/40 flex items-center justify-center p-4 font-sans">
          <div className="w-full max-w-md bg-white border border-slate-300 rounded-xl shadow-xl overflow-hidden">
            <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center gap-2.5">
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center border shrink-0 ${
                confirmDialog.variant === 'danger'
                  ? 'bg-red-50 border-red-200 text-red-700'
                  : 'bg-green-100 border-green-400 text-green-900'
              }`}>
                {confirmDialog.variant === 'danger' ? <Trash2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">{confirmDialog.title}</h3>
                <p className="text-[11px] text-slate-500">Previous state will remain available via Undo (Ctrl+Z)</p>
              </div>
            </div>
            <div className="p-4 text-xs text-slate-700 leading-relaxed">
              {confirmDialog.message}
            </div>
            <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
              <button
                onClick={() => setConfirmDialog(null)}
                className="px-3.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 font-semibold text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  const fn = confirmDialog.onConfirm;
                  setConfirmDialog(null);
                  if (fn) fn();
                }}
                className={`px-3.5 py-1.5 rounded-lg font-bold text-xs border cursor-pointer ${
                  confirmDialog.variant === 'danger'
                    ? 'bg-red-600 hover:bg-red-700 text-white border-red-700'
                    : 'bg-green-100 hover:bg-green-200 text-green-900 border-green-400'
                }`}
              >
                {confirmDialog.confirmLabel || 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Undo Restored Toast */}
      {undoNotice && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-[95] bg-white border border-green-400 text-green-900 px-3.5 py-1.5 rounded-lg shadow-sm flex items-center gap-2 text-xs font-semibold font-sans">
          <Undo2 className="w-3.5 h-3.5 text-green-700" />
          <span>{undoNotice}</span>
        </div>
      )}

      {/* Global AI Circuit Assistant Chatbot with Real-time Diagnostics, Voice alerts & Viva practice */}
      <AICircuitAssistant
        isOpen={isAssistantOpen}
        onOpenChange={setIsAssistantOpen}
        placedComponents={placedComponents}
        wires={wires}
        voltage={voltage}
        current={current}
        power={power}
        activeWeather={activeWeather}
        sunlight={sunlight}
        temperature={temperature}
        isRunning={isRunning}
        currentLang={currentLang}
        failureReport={failureReport}
        onRepairComponents={handleRepairComponents}
        voiceSettings={voiceSettings}
        onUpdateVoiceSettings={handleUpdateVoiceSettings}
        onOpenVoiceSettings={() => setIsVoiceSettingsOpen(true)}
      />
    </div>
  );
}
