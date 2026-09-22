import React from 'react';
import { Sun, Flame, Cloud, Clock, TrendingUp } from 'lucide-react';

export default function EnvironmentFloatingHUD({
  sunlight = 800,
  setSunlight,
  temperature = 32,
  setTemperature,
  clouds = 0,
  setClouds,
  timeOfDay = '10:30 AM',
  setTimeOfDay,
  voltage = 4.98,
  current = 0.48,
  history = []
}) {
  // Generate points for SVG oscilloscope
  const pts = history.slice(-20).map((v, i) => {
    const x = (i / 19) * 180;
    const y = 45 - ((v - 1) / 5) * 35;
    return `${x},${Math.max(5, Math.min(42, y))}`;
  }).join(' ');

  return (
    <>
      {/* Top-Left Floating Environment Controls HUD (Matches Screenshot Exactly) */}
      <div className="absolute top-4 left-4 z-20 w-64 bg-slate-900/85 backdrop-blur-md rounded-2xl border border-slate-700/70 p-3.5 shadow-2xl text-xs select-none">
        <h3 className="font-bold text-slate-200 text-xs tracking-wide mb-3 flex items-center gap-1.5">
          <Sun className="w-3.5 h-3.5 text-amber-400" />
          <span>Environment Controls</span>
        </h3>

        <div className="space-y-3">
          {/* Sunlight */}
          <div className="space-y-1">
            <div className="flex justify-between text-[11px]">
              <span className="text-slate-400 flex items-center gap-1">
                <Sun className="w-3 h-3 text-amber-400" /> Sunlight
              </span>
              <span className="font-mono text-amber-300 font-bold">{sunlight} W/m²</span>
            </div>
            <input
              type="range"
              min="0"
              max="1200"
              step="50"
              value={sunlight}
              onChange={(e) => setSunlight(Number(e.target.value))}
              className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-400"
            />
          </div>

          {/* Temperature */}
          <div className="space-y-1">
            <div className="flex justify-between text-[11px]">
              <span className="text-slate-400 flex items-center gap-1">
                <Flame className="w-3 h-3 text-rose-400" /> Temperature
              </span>
              <span className="font-mono text-rose-300 font-bold">{temperature} °C</span>
            </div>
            <input
              type="range"
              min="10"
              max="50"
              value={temperature}
              onChange={(e) => setTemperature(Number(e.target.value))}
              className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-rose-400"
            />
          </div>

          {/* Clouds */}
          <div className="space-y-1">
            <div className="flex justify-between text-[11px]">
              <span className="text-slate-400 flex items-center gap-1">
                <Cloud className="w-3 h-3 text-sky-400" /> Clouds
              </span>
              <span className="font-mono text-sky-300 font-bold">{clouds} %</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              value={clouds}
              onChange={(e) => setClouds(Number(e.target.value))}
              className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-sky-400"
            />
          </div>

          {/* Time of Day */}
          <div className="space-y-1">
            <div className="flex justify-between text-[11px]">
              <span className="text-slate-400 flex items-center gap-1">
                <Clock className="w-3 h-3 text-indigo-400" /> Time of Day
              </span>
              <span className="font-mono text-indigo-300 font-bold">{timeOfDay}</span>
            </div>
            <input
              type="range"
              min="6"
              max="18"
              step="1"
              value={timeOfDay.includes('AM') ? Number(timeOfDay.split(':')[0]) : Number(timeOfDay.split(':')[0]) + 12}
              onChange={(e) => {
                const hour = Number(e.target.value);
                const ampm = hour >= 12 ? 'PM' : 'AM';
                const h12 = hour > 12 ? hour - 12 : hour;
                setTimeOfDay(`${h12}:30 ${ampm}`);
              }}
              className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-400"
            />
          </div>
        </div>
      </div>

      {/* Top-Right Floating Scope View (Oscilloscope on Laptop) */}
      <div className="absolute top-4 right-4 z-20 w-52 max-w-[40vw] bg-slate-900/85 backdrop-blur-md rounded-2xl border border-slate-700/70 p-3 shadow-2xl text-xs select-none">
        <div className="flex items-center justify-between border-b border-slate-800 pb-1.5 mb-2">
          <div className="flex items-center gap-1.5 text-slate-200 font-bold">
            <TrendingUp className="w-3.5 h-3.5 text-sky-400" />
            <span>Scope View</span>
          </div>
          <div className="flex gap-2 text-[10px] font-mono">
            <span className="text-amber-400">● Voltage (V)</span>
            <span className="text-cyan-400">● Current (A)</span>
          </div>
        </div>

        {/* Live SVG Graph */}
        <div className="w-full h-20 bg-slate-950 rounded-xl border border-slate-800/80 relative overflow-hidden flex items-center">
          <div className="absolute inset-0 grid grid-cols-5 grid-rows-3 opacity-15 pointer-events-none">
            <div className="border-r border-b border-sky-400"></div>
            <div className="border-r border-b border-sky-400"></div>
            <div className="border-r border-b border-sky-400"></div>
            <div className="border-r border-b border-sky-400"></div>
            <div className="border-b border-sky-400"></div>
          </div>
          <svg className="w-full h-full" viewBox="0 0 180 50" preserveAspectRatio="none">
            <polyline
              fill="none"
              stroke="#f59e0b"
              strokeWidth="2"
              strokeLinecap="round"
              points={pts}
            />
          </svg>
        </div>
        <div className="flex justify-between text-[10px] text-slate-400 font-mono mt-1">
          <span>0 s</span>
          <span>15 s</span>
          <span>30 s</span>
        </div>
      </div>
    </>
  );
}
