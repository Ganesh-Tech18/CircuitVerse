import React, { useState, useEffect } from 'react';
import CircuitBuilderProteus from './components/CircuitBuilderProteus';
import ThreeCharacterWorld from './components/ThreeCharacterWorld';
import CodeCompilerView from './components/CodeCompilerView';
import EnvironmentFloatingHUD from './components/EnvironmentFloatingHUD';
import BottomToolbar from './components/BottomToolbar';
import { Layers, Box, Code, Home, Sun, Cloud, Settings, Compass } from 'lucide-react';

export default function App() {
  // Main view mode: 'proteus' (2D schematic) | 'world3d' (3D Playable Character) | 'code' (Arduino Compiler)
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

  // 2D Proteus Placed Components & Wires (Starts empty so user builds manually!)
  const [placedComponents, setPlacedComponents] = useState([]);
  const [wires, setWires] = useState([]);

  // Weather presets
  useEffect(() => {
    if (activeWeather === 'Sunny') {
      setSunlight(850);
      setClouds(0);
      setTemperature(32);
      setTimeOfDay('10:30 AM');
    } else if (activeWeather === 'Cloudy') {
      setSunlight(400);
      setClouds(65);
      setTemperature(23);
      setTimeOfDay('01:30 PM');
    } else if (activeWeather === 'Evening') {
      setSunlight(250);
      setClouds(10);
      setTemperature(25);
      setTimeOfDay('05:45 PM');
    } else if (activeWeather === 'Rainy') {
      setSunlight(120);
      setClouds(95);
      setTemperature(19);
      setTimeOfDay('11:00 AM');
    } else if (activeWeather === 'Night') {
      setSunlight(0);
      setClouds(5);
      setTemperature(18);
      setTimeOfDay('09:30 PM');
    }
  }, [activeWeather]);

  // Live simulation tick for power telemetry
  useEffect(() => {
    if (!isRunning) return;
    const interval = setInterval(() => {
      const effectiveSun = Math.max(0, sunlight * (1 - clouds / 120));
      const calcV = Number(Math.max(0.2, (effectiveSun / 800) * 5.21).toFixed(2));
      const calcI = Number(Math.max(0.02, calcV * 0.096).toFixed(2));
      const calcP = Number((calcV * calcI).toFixed(2));

      setVoltage(calcV);
      setCurrent(calcI);
      setPower(calcP);
      setHistory((prev) => [...prev.slice(-25), calcV]);
    }, 400);

    return () => clearInterval(interval);
  }, [isRunning, sunlight, clouds]);

  const handleReset = () => {
    setSunlight(800);
    setTemperature(32);
    setClouds(0);
    setTimeOfDay('10:30 AM');
    setActiveWeather('Sunny');
    setVoltage(4.98);
  };

  const handleScreenshot = () => {
    alert('📸 Screenshot captured! Saved to project reports.');
  };

  return (
    <div className="w-screen h-screen overflow-hidden bg-[#090d16] text-slate-100 flex flex-col font-sans select-none">
      {/* Top Navbar */}
      <header className="h-12 bg-[#141926] border-b border-[#222d42] px-4 flex items-center justify-between z-30 shrink-0">
        {/* Brand & Theme */}
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded bg-sky-500/20 border border-sky-500/40 flex items-center justify-center text-sky-400 font-bold text-sm">
            ⚡
          </div>
          <div className="flex items-center gap-2">
            <span className="font-extrabold text-sm tracking-wide text-white">CircuitVerse</span>
            <span className="text-[10px] bg-sky-500/10 text-sky-400 px-2 py-0.5 rounded font-mono border border-sky-500/30">
              SIH26207 • Smart Education
            </span>
          </div>
        </div>

        {/* Mode Switcher Tabs (2D Proteus / 3D Character World / Code Compiler) */}
        <div className="flex items-center bg-[#0d121c] p-1 rounded-xl border border-[#232d42] text-xs font-semibold gap-1">
          <button
            onClick={() => setActiveMode('proteus')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition ${
              activeMode === 'proteus'
                ? 'bg-sky-600 text-white shadow-md font-bold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>1. 2D Proteus Schematic</span>
          </button>

          <button
            onClick={() => setActiveMode('world3d')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition ${
              activeMode === 'world3d'
                ? 'bg-emerald-600 text-white shadow-md font-bold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Box className="w-3.5 h-3.5" />
            <span>2. 3D World (Playable Character)</span>
          </button>

          <button
            onClick={() => setActiveMode('code')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition ${
              activeMode === 'code'
                ? 'bg-amber-600 text-white shadow-md font-bold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Code className="w-3.5 h-3.5" />
            <span>3. Firmware & Compiler</span>
          </button>
        </div>

        {/* Environmental Metadata */}
        <div className="hidden md:flex items-center gap-3 text-xs font-mono text-slate-300">
          <div className="flex items-center gap-1 text-amber-300">
            <Sun className="w-3.5 h-3.5" />
            <span>{timeOfDay}</span>
          </div>
          <div className="flex items-center gap-1 text-sky-400">
            <Cloud className="w-3.5 h-3.5" />
            <span>{temperature}°C</span>
          </div>
          <div className="text-[11px] bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded border border-emerald-500/30">
            V: {voltage.toFixed(2)}V
          </div>
        </div>
      </header>

      {/* Main Content Workspace (100% Fit Screen, Zero Horizontal Scroll) */}
      <main className="flex-1 w-full h-[calc(100vh-48px)] relative overflow-hidden">
        {activeMode === 'proteus' && (
          <CircuitBuilderProteus
            placedComponents={placedComponents}
            setPlacedComponents={setPlacedComponents}
            wires={wires}
            setWires={setWires}
            onExecuteIn3D={() => setActiveMode('world3d')}
          />
        )}

        {activeMode === 'world3d' && (
          <div className="w-full h-full relative overflow-hidden">
            {/* 3D Character World Viewport */}
            <ThreeCharacterWorld
              sunlight={sunlight}
              temperature={temperature}
              clouds={clouds}
              voltage={voltage}
              current={current}
              power={power}
            />

            {/* Floating Environment Controls & Scope View HUD */}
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

            {/* Bottom Weather Presets & Controls */}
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

        {activeMode === 'code' && (
          <CodeCompilerView />
        )}
      </main>
    </div>
  );
}
