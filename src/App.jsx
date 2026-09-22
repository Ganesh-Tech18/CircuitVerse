import React, { useState, useEffect } from 'react';
import CircuitBuilderProteus from './components/CircuitBuilderProteus';
import ThreeCharacterWorld from './components/ThreeCharacterWorld';
import CodeCompilerView from './components/CodeCompilerView';
import EnvironmentFloatingHUD from './components/EnvironmentFloatingHUD';
import BottomToolbar from './components/BottomToolbar';
import {
  Layers, Box, Code2, Sun, Cloud, Zap,
  ChevronRight, LayoutGrid, Cpu, Radio,
  Cog, Gauge, Activity, SunMedium, Menu
} from 'lucide-react';

/* ─────────────────────────────────────────────
   Left Activity Bar  (VS-Code style, always 56px)
   Shows icon + tooltip for each top-level mode.
───────────────────────────────────────────── */
function ActivityBar({ activeMode, setActiveMode }) {
  const modes = [
    {
      id: 'proteus',
      icon: Layers,
      label: '2D Schematic',
      sub: 'Proteus ISIS',
      color: 'text-sky-400',
      activeBg: 'bg-sky-500/20 border-l-2 border-sky-400',
    },
    {
      id: 'world3d',
      icon: Box,
      label: '3D World',
      sub: 'Playable Character',
      color: 'text-emerald-400',
      activeBg: 'bg-emerald-500/20 border-l-2 border-emerald-400',
    },
    {
      id: 'code',
      icon: Code2,
      label: 'Firmware',
      sub: 'C++ Compiler',
      color: 'text-amber-400',
      activeBg: 'bg-amber-500/20 border-l-2 border-amber-400',
    },
  ];

  return (
    <aside className="w-14 shrink-0 bg-[#0d1117] border-r border-[#1e2736] flex flex-col items-center py-3 gap-1 z-40">
      {/* Brand */}
      <div className="w-8 h-8 mb-3 rounded-lg bg-sky-500/20 border border-sky-500/40 flex items-center justify-center text-sky-400 font-bold text-sm shrink-0">
        ⚡
      </div>

      {modes.map(({ id, icon: Icon, label, sub, color, activeBg }) => {
        const isActive = activeMode === id;
        return (
          <button
            key={id}
            onClick={() => setActiveMode(id)}
            title={`${label} — ${sub}`}
            className={`group relative w-10 h-10 rounded-xl flex flex-col items-center justify-center transition-all ${
              isActive ? activeBg + ' ' + color : 'text-slate-500 hover:text-slate-300 hover:bg-slate-800/60'
            }`}
          >
            <Icon className="w-5 h-5" />
            {/* Tooltip on hover */}
            <span className="absolute left-12 top-1/2 -translate-y-1/2 bg-[#1e2736] text-slate-100 text-[11px] px-2.5 py-1.5 rounded-lg border border-[#2d3a54] whitespace-nowrap shadow-xl opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50 font-sans">
              <span className="font-bold">{label}</span>
              <span className="block text-slate-400 text-[10px]">{sub}</span>
            </span>
          </button>
        );
      })}

      {/* Divider */}
      <div className="w-8 h-px bg-[#1e2736] my-2" />

      {/* Quick info chips at bottom */}
      <div className="mt-auto flex flex-col items-center gap-2 text-[10px] font-mono">
        <div className="w-10 h-10 rounded-xl bg-[#0f1620] border border-[#1e2736] flex flex-col items-center justify-center gap-0.5 text-amber-300" title="Sunlight (W/m²)">
          <Sun className="w-3.5 h-3.5" />
        </div>
        <div className="w-10 h-10 rounded-xl bg-[#0f1620] border border-[#1e2736] flex flex-col items-center justify-center gap-0.5 text-sky-400" title="Clouds">
          <Cloud className="w-3.5 h-3.5" />
        </div>
        <div className="w-10 h-10 rounded-xl bg-[#0f1620] border border-[#1e2736] flex flex-col items-center justify-center gap-0.5 text-emerald-400" title="Voltage">
          <Zap className="w-3.5 h-3.5" />
        </div>
      </div>
    </aside>
  );
}

/* ─────────────────────────────────────────────
   Main App
───────────────────────────────────────────── */
export default function App() {
  const [activeMode, setActiveMode] = useState('proteus');

  // Environmental Parameters
  const [sunlight, setSunlight] = useState(800);
  const [temperature, setTemperature] = useState(32);
  const [clouds, setClouds] = useState(0);
  const [timeOfDay, setTimeOfDay] = useState('10:30 AM');
  const [activeWeather, setActiveWeather] = useState('Sunny');
  const [isRunning, setIsRunning] = useState(true);

  // Electrical Telemetry
  const [voltage, setVoltage] = useState(4.98);
  const [current, setCurrent] = useState(0.48);
  const [power, setPower] = useState(2.40);
  const [history, setHistory] = useState([4.1, 4.3, 4.6, 4.8, 4.95, 4.98]);

  // 2D Proteus State — starts empty (user builds manually)
  const [placedComponents, setPlacedComponents] = useState([]);
  const [wires, setWires] = useState([]);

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

  // Live PV simulation
  useEffect(() => {
    if (!isRunning) return;
    const id = setInterval(() => {
      const eff = Math.max(0, sunlight * (1 - clouds / 120));
      const v = +Math.max(0.2, (eff / 800) * 5.21).toFixed(2);
      const i = +Math.max(0.02, v * 0.096).toFixed(2);
      const p = +(v * i).toFixed(2);
      setVoltage(v); setCurrent(i); setPower(p);
      setHistory(h => [...h.slice(-25), v]);
    }, 400);
    return () => clearInterval(id);
  }, [isRunning, sunlight, clouds]);

  const handleReset = () => {
    setSunlight(800); setTemperature(32); setClouds(0);
    setTimeOfDay('10:30 AM'); setActiveWeather('Sunny'); setVoltage(4.98);
  };

  const handleScreenshot = () => alert('📸 Screenshot captured!');

  /* ── mode labels for the narrow top strip ── */
  const modeLabel = {
    proteus: { label: 'PROTEUS ISIS SCHEMATIC CAPTURE', color: 'text-sky-400', dot: 'bg-sky-400' },
    world3d: { label: '3D OPEN-WORLD  (PLAYABLE CHARACTER)', color: 'text-emerald-400', dot: 'bg-emerald-400' },
    code:    { label: 'FIRMWARE EDITOR & C++ COMPILER', color: 'text-amber-400', dot: 'bg-amber-400' },
  }[activeMode];

  return (
    /* Root: full viewport, no overflow, dark bg */
    <div className="w-screen h-screen overflow-hidden bg-[#090d16] text-slate-100 flex flex-col font-sans select-none">

      {/* ── Top Strip: 36px brand + mode pill + live stats ── */}
      <header className="h-9 shrink-0 bg-[#0d1117] border-b border-[#1e2736] flex items-center px-3 gap-4 z-50">
        {/* Brand name (kept small so tabs don't overflow) */}
        <span className="font-extrabold text-sm text-white tracking-tight shrink-0">CircuitVerse</span>
        <span className="hidden sm:inline text-[10px] bg-sky-500/10 text-sky-400 px-2 py-0.5 rounded font-mono border border-sky-500/20 shrink-0">
          SIH26207
        </span>

        {/* Active mode label pill */}
        <div className="flex items-center gap-1.5 shrink-0">
          <span className={`w-1.5 h-1.5 rounded-full ${modeLabel.dot} animate-pulse`} />
          <span className={`text-[11px] font-mono font-bold ${modeLabel.color}`}>{modeLabel.label}</span>
        </div>

        {/* Spacer */}
        <div className="flex-1 min-w-0" />

        {/* Live telemetry pills — right side, won't overflow because they're at the end */}
        <div className="flex items-center gap-2 shrink-0 text-[11px] font-mono">
          <span className="flex items-center gap-1 text-amber-300">
            <Sun className="w-3 h-3" />{timeOfDay}
          </span>
          <span className="flex items-center gap-1 text-sky-400">
            <Cloud className="w-3 h-3" />{temperature}°C
          </span>
          <span className="bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded border border-emerald-500/20">
            {voltage.toFixed(2)} V
          </span>
        </div>
      </header>

      {/* ── Body: Activity Bar | Main Viewport ── */}
      <div className="flex-1 flex overflow-hidden min-h-0">

        {/* Left VS-Code style Activity Bar (56px, always visible) */}
        <ActivityBar activeMode={activeMode} setActiveMode={setActiveMode} />

        {/* Main Viewport — fills remaining width exactly */}
        <main className="flex-1 min-w-0 h-full overflow-hidden relative">

          {/* ── MODE 1: PROTEUS 2D SCHEMATIC ── */}
          {activeMode === 'proteus' && (
            <div className="w-full h-full overflow-hidden">
              <CircuitBuilderProteus
                placedComponents={placedComponents}
                setPlacedComponents={setPlacedComponents}
                wires={wires}
                setWires={setWires}
                onExecuteIn3D={() => setActiveMode('world3d')}
              />
            </div>
          )}

          {/* ── MODE 2: 3D WORLD (Playable Character) ── */}
          {activeMode === 'world3d' && (
            <div className="w-full h-full relative overflow-hidden">
              <ThreeCharacterWorld
                sunlight={sunlight}
                temperature={temperature}
                clouds={clouds}
                voltage={voltage}
                current={current}
                power={power}
              />
              <EnvironmentFloatingHUD
                sunlight={sunlight}   setSunlight={setSunlight}
                temperature={temperature} setTemperature={setTemperature}
                clouds={clouds}       setClouds={setClouds}
                timeOfDay={timeOfDay} setTimeOfDay={setTimeOfDay}
                voltage={voltage}     current={current}
                history={history}
              />
              <BottomToolbar
                activeWeather={activeWeather}
                setActiveWeather={setActiveWeather}
                isRunning={isRunning}
                setIsRunning={setIsRunning}
                onReset={handleReset}
                onScreenshot={handleScreenshot}
              />
            </div>
          )}

          {/* ── MODE 3: CODE COMPILER ── */}
          {activeMode === 'code' && (
            <div className="w-full h-full overflow-hidden">
              <CodeCompilerView />
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
