import React, { useState, useEffect } from 'react';
import ThreeCanvas from './components/ThreeCanvas';
import EnvironmentControls from './components/EnvironmentControls';
import CircuitPanel from './components/CircuitPanel';
import CodeEditor from './components/CodeEditor';
import MetricsDashboard from './components/MetricsDashboard';
import { Layers, Activity, Sparkles, HelpCircle, ExternalLink, Award } from 'lucide-react';

export default function App() {
  // Environmental States
  const [sunAngle, setSunAngle] = useState(85); // 0 to 180 degrees
  const [temperature, setTemperature] = useState(32); // Celsius
  const [gasLevel, setGasLevel] = useState(140); // PPM
  const [isRaining, setIsRaining] = useState(false);

  // Closed Loop Simulated MCU States
  const [servoAngle, setServoAngle] = useState(85);
  const [ldrLeft, setLdrLeft] = useState(620);
  const [ldrRight, setLdrRight] = useState(610);
  const [buzzerActive, setBuzzerActive] = useState(false);
  const [ledStatus, setLedStatus] = useState(true);
  const [hilConnected, setHilConnected] = useState(false);

  // Solar Metrics
  const [voltage, setVoltage] = useState(4.98);
  const [current, setCurrent] = useState(321.4);
  const [power, setPower] = useState(1600);
  const [efficiency, setEfficiency] = useState(94.2);
  const [voltageHistory, setVoltageHistory] = useState([4.9, 4.92, 4.95, 4.98, 4.97, 4.98]);

  // Active View Tab on Right Panel
  const [activeTab, setActiveTab] = useState('environment'); // 'environment' | 'code'

  // Presets
  const applyScenario = (type) => {
    if (type === 'clear-noon') {
      setSunAngle(90);
      setTemperature(35);
      setGasLevel(120);
      setIsRaining(false);
    } else if (type === 'rain-storm') {
      setSunAngle(110);
      setTemperature(22);
      setIsRaining(true);
      setGasLevel(180);
    } else if (type === 'gas-leak') {
      setGasLevel(780);
      setTemperature(42);
    } else if (type === 'sunset') {
      setSunAngle(160);
      setTemperature(26);
      setIsRaining(false);
    }
  };

  // Closed-loop Simulation Physics Engine (runs in real-time)
  useEffect(() => {
    const interval = setInterval(() => {
      // 1. Calculate LDR light intensities based on sun angle relative to panel orientation
      // Solar panel is currently oriented at `servoAngle`
      // Maximum light when sunAngle === servoAngle
      const angleDiff = sunAngle - servoAngle;
      
      // Left LDR receives more light if sun is further left (lower angle)
      // Right LDR receives more light if sun is further right (higher angle)
      const baseIllumination = Math.max(0, Math.sin((sunAngle * Math.PI) / 180));
      const rainFactor = isRaining ? 0.35 : 1.0;

      const calculatedLeft = Math.min(1023, Math.max(50, Math.round((baseIllumination * 850 - angleDiff * 5) * rainFactor)));
      const calculatedRight = Math.min(1023, Math.max(50, Math.round((baseIllumination * 850 + angleDiff * 5) * rainFactor)));

      setLdrLeft(calculatedLeft);
      setLdrRight(calculatedRight);

      // 2. MCU Closed-Loop Servo Controller (Mimicking real Arduino code)
      const delta = calculatedRight - calculatedLeft;
      if (Math.abs(delta) > 8) {
        setServoAngle((prev) => {
          const step = delta > 0 ? 0.8 : -0.8;
          const next = prev + step;
          return Math.max(15, Math.min(165, next));
        });
      }

      // 3. Hazard Alarm Trigger
      if (gasLevel > 400) {
        setBuzzerActive(true);
      } else {
        setBuzzerActive(false);
      }

      // 4. Photovoltaic Output Calculation
      const alignmentCosine = Math.max(0, Math.cos(((sunAngle - servoAngle) * Math.PI) / 180));
      const calcV = Math.max(0.4, (alignmentCosine * 5.12 * rainFactor));
      const calcI = Math.max(10, calcV * 65);
      const calcP = calcV * calcI;
      const calcEff = Math.min(99.2, alignmentCosine * 95 * (isRaining ? 0.4 : 1.0));

      setVoltage(calcV);
      setCurrent(calcI);
      setPower(calcP);
      setEfficiency(calcEff);

      setVoltageHistory((prev) => [...prev.slice(-25), calcV]);
      setLedStatus((prev) => !prev);
    }, 100);

    return () => clearInterval(interval);
  }, [sunAngle, servoAngle, isRaining, gasLevel]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-sky-500/30">
      {/* Top Navbar */}
      <header className="h-16 border-b border-slate-800 bg-slate-900/80 backdrop-blur-md px-6 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-sky-500 to-indigo-600 flex items-center justify-center font-bold text-lg shadow-lg shadow-sky-500/20">
            ⚡
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-lg tracking-tight bg-gradient-to-r from-sky-400 via-indigo-300 to-purple-400 bg-clip-text text-transparent">
                CircuitVerse
              </span>
              <span className="text-[10px] uppercase font-bold tracking-widest bg-sky-500/20 text-sky-400 px-2 py-0.5 rounded-full border border-sky-500/30">
                SIH 2026 • PS ID: SIH26207
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              Open-World Electronics Simulation & Hardware-in-the-Loop Lab
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden md:flex items-center gap-2 bg-slate-800/80 px-3 py-1.5 rounded-xl border border-slate-700/60 text-xs">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-slate-300 font-medium">Physics Engine: <span className="text-emerald-400 font-mono">60 FPS</span></span>
          </div>

          <a
            href="https://sih.gov.in"
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-indigo-600/20 transition"
          >
            <Award className="w-3.5 h-3.5" />
            <span>Smart Education Theme</span>
          </a>
        </div>
      </header>

      {/* Main Workspace Layout */}
      <main className="flex-1 p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 max-w-[1750px] w-full mx-auto">
        {/* Left Column: 3D Viewport + Oscilloscope (7 cols) */}
        <div className="lg:col-span-7 flex flex-col gap-5">
          <div className="flex-1 min-h-[440px] relative">
            <ThreeCanvas
              sunAngle={sunAngle}
              isRaining={isRaining}
              gasLevel={gasLevel}
              servoAngle={servoAngle}
              temperature={temperature}
            />
          </div>
          <MetricsDashboard
            voltage={voltage}
            current={current}
            power={power}
            efficiency={efficiency}
            history={voltageHistory}
          />
        </div>

        {/* Right Column: Controls, Circuit Monitor & Firmware Editor (5 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          {/* Mode Switcher Tabs */}
          <div className="flex bg-slate-900 p-1 rounded-xl border border-slate-800 text-xs font-semibold">
            <button
              onClick={() => setActiveTab('environment')}
              className={`flex-1 py-2 rounded-lg transition ${
                activeTab === 'environment'
                  ? 'bg-gradient-to-r from-sky-600 to-indigo-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              1. Live Environment & Sliders
            </button>
            <button
              onClick={() => setActiveTab('code')}
              className={`flex-1 py-2 rounded-lg transition ${
                activeTab === 'code'
                  ? 'bg-gradient-to-r from-sky-600 to-indigo-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              2. Embedded Firmware (C++)
            </button>
          </div>

          {/* Conditional Display: Environment or Code */}
          {activeTab === 'environment' ? (
            <EnvironmentControls
              sunAngle={sunAngle}
              setSunAngle={setSunAngle}
              temperature={temperature}
              setTemperature={setTemperature}
              gasLevel={gasLevel}
              setGasLevel={setGasLevel}
              isRaining={isRaining}
              setIsRaining={setIsRaining}
              applyScenario={applyScenario}
            />
          ) : (
            <CodeEditor />
          )}

          {/* Virtual MCU & Pin Monitor (Always visible) */}
          <CircuitPanel
            ldrLeft={ldrLeft}
            ldrRight={ldrRight}
            servoAngle={servoAngle}
            gasLevel={gasLevel}
            buzzerActive={buzzerActive}
            ledStatus={ledStatus}
            hilConnected={hilConnected}
            setHilConnected={setHilConnected}
          />
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 bg-slate-950 px-6 py-3 text-center text-xs text-slate-500">
        CircuitVerse • Problem Statement ID SIH26207 • Built for Smart India Hackathon 2026 Evaluation
      </footer>
    </div>
  );
}
