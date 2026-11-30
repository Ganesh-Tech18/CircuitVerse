import React, { useState } from 'react';
import { Sun, Flame, Cloud, Clock, TrendingUp, ChevronDown, X } from 'lucide-react';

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
  const [isEnvOpen, setIsEnvOpen] = useState(false);

  // Generate points for SVG oscilloscope
  const pts = history.slice(-20).map((v, i) => {
    const x = (i / 19) * 180;
    const y = 45 - ((v - 1) / 5) * 35;
    return `${x},${Math.max(5, Math.min(42, y))}`;
  }).join(' ');

  return (
    <div className="absolute top-4 right-4 z-20 flex items-start gap-2.5 select-none pointer-events-auto">
      {/* ── Environment Condition Controls (Compact & Collapsible Pill) ── */}
      <div className="relative">
        <button
          onClick={() => setIsEnvOpen(!isEnvOpen)}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs shadow-sm cursor-pointer ${
            isEnvOpen
              ? 'bg-green-100 border-green-400 text-green-900'
              : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50'
          }`}
          title="Toggle Environment Conditions Menu"
        >
          <Sun className="w-3.5 h-3.5 text-slate-600" />
          <span className="font-semibold text-[11px]">Environment</span>
          <span className="text-[10px] text-slate-700 font-mono bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
            {sunlight}W • {temperature}°C
          </span>
          <ChevronDown className={`w-3.5 h-3.5 text-slate-500 ${isEnvOpen ? 'rotate-180' : ''}`} />
        </button>

        {isEnvOpen && (
          <div className="absolute right-0 top-full mt-2 w-64 bg-white rounded-xl border border-slate-200 p-3 shadow-md text-xs z-30 space-y-2.5">
            <div className="flex items-center justify-between pb-1.5 border-b border-slate-100">
              <span className="font-bold text-slate-900 text-[11px] flex items-center gap-1.5">
                <Sun className="w-3.5 h-3.5 text-slate-600" />
                Atmosphere &amp; Weather
              </span>
              <button 
                onClick={() => setIsEnvOpen(false)}
                className="text-slate-400 hover:text-slate-800 p-0.5 rounded cursor-pointer"
                title="Close"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Sunlight */}
            <div className="space-y-1">
              <div className="flex justify-between text-[10px]">
                <span className="text-slate-600 flex items-center gap-1">
                  <Sun className="w-3 h-3 text-slate-500" /> Sunlight
                </span>
                <span className="font-mono text-slate-900 font-bold">{sunlight} W/m²</span>
              </div>
              <input
                type="range"
                min="0"
                max="1200"
                step="50"
                value={sunlight}
                onChange={(e) => setSunlight(Number(e.target.value))}
                className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-green-600"
              />
            </div>

            {/* Temperature */}
            <div className="space-y-1">
              <div className="flex justify-between text-[10px]">
                <span className="text-slate-600 flex items-center gap-1">
                  <Flame className="w-3 h-3 text-slate-500" /> Temperature
                </span>
                <span className="font-mono text-slate-900 font-bold">{temperature} °C</span>
              </div>
              <input
                type="range"
                min="10"
                max="50"
                value={temperature}
                onChange={(e) => setTemperature(Number(e.target.value))}
                className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-green-600"
              />
            </div>

            {/* Clouds */}
            <div className="space-y-1">
              <div className="flex justify-between text-[10px]">
                <span className="text-slate-600 flex items-center gap-1">
                  <Cloud className="w-3 h-3 text-slate-500" /> Clouds
                </span>
                <span className="font-mono text-slate-900 font-bold">{clouds} %</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={clouds}
                onChange={(e) => setClouds(Number(e.target.value))}
                className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-green-600"
              />
            </div>

            {/* Time of Day */}
            <div className="space-y-1">
              <div className="flex justify-between text-[10px]">
                <span className="text-slate-600 flex items-center gap-1">
                  <Clock className="w-3 h-3 text-slate-500" /> Time of Day
                </span>
                <span className="font-mono text-slate-900 font-bold">{timeOfDay}</span>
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
                className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-green-600"
              />
            </div>
          </div>
        )}
      </div>

      {/* ── Top-Right Floating Scope View (Oscilloscope) ── */}
      <div className="w-52 max-w-[40vw] bg-white rounded-xl border border-slate-200 p-3 shadow-sm text-xs select-none">
        <div className="flex items-center justify-between border-b border-slate-100 pb-1.5 mb-2">
          <div className="flex items-center gap-1.5 text-slate-900 font-bold">
            <TrendingUp className="w-3.5 h-3.5 text-slate-600" />
            <span>Scope View</span>
          </div>
          <div className="flex items-center gap-2 text-[10px] font-mono font-bold">
            <span className="text-green-700">{voltage.toFixed(2)}V</span>
            <span className="text-slate-700">{current.toFixed(2)}A</span>
          </div>
        </div>

        {/* Live SVG Graph */}
        <div className="w-full h-20 bg-slate-50 rounded-lg border border-slate-200 relative overflow-hidden flex items-center">
          <div className="absolute inset-0 grid grid-cols-5 grid-rows-3 opacity-50 pointer-events-none">
            <div className="border-r border-b border-slate-200"></div>
            <div className="border-r border-b border-slate-200"></div>
            <div className="border-r border-b border-slate-200"></div>
            <div className="border-r border-b border-slate-200"></div>
            <div className="border-b border-slate-200"></div>
          </div>
          <svg className="w-full h-full" viewBox="0 0 180 50" preserveAspectRatio="none">
            <polyline
              fill="none"
              stroke="#16a34a"
              strokeWidth="2"
              strokeLinecap="round"
              points={pts}
            />
          </svg>
        </div>
        <div className="flex justify-between items-center text-[10px] font-mono mt-1.5 px-0.5">
          <span className="text-slate-500">0 s</span>
          <span className="text-green-900 font-bold bg-green-100 px-1.5 py-0.2 rounded border border-green-300">V: {voltage.toFixed(2)}V</span>
          <span className="text-slate-800 font-bold bg-slate-100 px-1.5 py-0.2 rounded border border-slate-200">I: {current.toFixed(2)}A</span>
          <span className="text-slate-500">30 s</span>
        </div>
      </div>
    </div>
  );
}
