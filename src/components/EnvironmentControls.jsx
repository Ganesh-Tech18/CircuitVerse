import React from 'react';
import { Sun, CloudRain, Flame, Wind, Play, RotateCcw, AlertTriangle } from 'lucide-react';

export default function EnvironmentControls({
  sunAngle,
  setSunAngle,
  temperature,
  setTemperature,
  gasLevel,
  setGasLevel,
  isRaining,
  setIsRaining,
  applyScenario
}) {
  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl backdrop-blur-md flex flex-col gap-5">
      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <Wind className="w-5 h-5 text-sky-400" />
          <h2 className="font-bold text-slate-100 text-sm tracking-wide uppercase">
            Live Environment Parameters
          </h2>
        </div>
        <span className="text-[11px] font-mono bg-sky-500/10 text-sky-400 px-2 py-0.5 rounded border border-sky-500/20">
          Physics Engine Active
        </span>
      </div>

      {/* Quick Scenarios (Instant Hackathon Demo Triggers) */}
      <div>
        <label className="text-xs font-semibold text-slate-400 block mb-2">
          Quick Test Scenarios (Preset Triggers)
        </label>
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => applyScenario('clear-noon')}
            className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-amber-300 rounded-lg border border-slate-700 transition"
          >
            <Sun className="w-3.5 h-3.5" />
            Clear Noon (Max Sun)
          </button>
          <button
            onClick={() => applyScenario('rain-storm')}
            className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-blue-300 rounded-lg border border-slate-700 transition"
          >
            <CloudRain className="w-3.5 h-3.5" />
            Rain & Clouds
          </button>
          <button
            onClick={() => applyScenario('gas-leak')}
            className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 rounded-lg border border-rose-800/50 transition"
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            Hazard: Gas Leak
          </button>
          <button
            onClick={() => applyScenario('sunset')}
            className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-orange-300 rounded-lg border border-slate-700 transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Sunset Horizon
          </button>
        </div>
      </div>

      {/* Sliders */}
      <div className="space-y-4">
        {/* Sun Angle / Time of Day */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs font-medium">
            <span className="flex items-center gap-1.5 text-amber-300">
              <Sun className="w-4 h-4" /> Sun Position (Azimuth Angle)
            </span>
            <span className="font-mono text-slate-200">{sunAngle}° ({sunAngle < 60 ? 'Morning' : sunAngle > 120 ? 'Evening' : 'Noon'})</span>
          </div>
          <input
            type="range"
            min="10"
            max="170"
            value={sunAngle}
            onChange={(e) => setSunAngle(Number(e.target.value))}
            className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-400"
          />
          <div className="flex justify-between text-[10px] text-slate-500 font-mono">
            <span>East (Sunrise)</span>
            <span>Zenith (90°)</span>
            <span>West (Sunset)</span>
          </div>
        </div>

        {/* Ambient Temperature */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs font-medium">
            <span className="flex items-center gap-1.5 text-emerald-400">
              <Flame className="w-4 h-4" /> Ambient Temperature
            </span>
            <span className="font-mono text-slate-200">{temperature}°C</span>
          </div>
          <input
            type="range"
            min="15"
            max="60"
            value={temperature}
            onChange={(e) => setTemperature(Number(e.target.value))}
            className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
          />
        </div>

        {/* Gas Level / PPM */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs font-medium">
            <span className="flex items-center gap-1.5 text-rose-400">
              <AlertTriangle className="w-4 h-4" /> Gas Concentration (MQ-2 Input)
            </span>
            <span className="font-mono text-slate-200">{gasLevel} PPM</span>
          </div>
          <input
            type="range"
            min="50"
            max="950"
            value={gasLevel}
            onChange={(e) => setGasLevel(Number(e.target.value))}
            className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-rose-500"
          />
          <div className="flex justify-between text-[10px] text-slate-500 font-mono">
            <span className="text-emerald-500">Normal (&lt;200)</span>
            <span className="text-amber-500">Warning (400)</span>
            <span className="text-rose-500">Hazard (&gt;600)</span>
          </div>
        </div>

        {/* Weather Toggle */}
        <div className="pt-2 border-t border-slate-800 flex items-center justify-between">
          <span className="text-xs text-slate-300 flex items-center gap-1.5">
            <CloudRain className="w-4 h-4 text-blue-400" /> Precipitation / Rain Storm
          </span>
          <button
            onClick={() => setIsRaining(!isRaining)}
            className={`px-3 py-1 text-xs font-semibold rounded-lg transition ${
              isRaining
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/30'
                : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
            }`}
          >
            {isRaining ? 'Active (Rain On)' : 'Inactive (Dry)'}
          </button>
        </div>
      </div>
    </div>
  );
}
