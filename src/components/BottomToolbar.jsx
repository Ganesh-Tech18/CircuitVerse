import React from 'react';
import { Play, RotateCcw, Camera, Sun, Cloud, Moon, CloudRain, Sunset } from 'lucide-react';

export default function BottomToolbar({
  activeWeather,
  setActiveWeather,
  isRunning,
  setIsRunning,
  onReset,
  onScreenshot
}) {
  const weatherPresets = [
    { id: 'Sunny', label: 'Sunny', icon: Sun, bg: 'from-amber-600/40 to-yellow-500/20' },
    { id: 'Cloudy', label: 'Cloudy', icon: Cloud, bg: 'from-slate-600/40 to-sky-700/20' },
    { id: 'Evening', label: 'Evening', icon: Sunset, bg: 'from-orange-700/40 to-rose-900/20' },
    { id: 'Rainy', label: 'Rainy', icon: CloudRain, bg: 'from-blue-900/40 to-slate-900/20' },
    { id: 'Night', label: 'Night', icon: Moon, bg: 'from-indigo-950/60 to-purple-950/20' },
  ];

  return (
    <div className="absolute bottom-4 left-4 right-4 z-30 flex items-end justify-between gap-3 select-none pointer-events-auto flex-wrap">
      {/* Weather Preset Cards (Matches Bottom-Left of Screenshot) */}
      <div className="flex items-center gap-2 bg-slate-900/85 backdrop-blur-md p-1.5 rounded-2xl border border-slate-700/70 shadow-2xl">
        {weatherPresets.map((w) => {
          const Icon = w.icon;
          const isActive = activeWeather === w.id;
          return (
            <button
              key={w.id}
              onClick={() => setActiveWeather(w.id)}
              className={`flex flex-col items-center justify-center w-16 h-14 rounded-xl border transition group cursor-pointer ${
                isActive
                  ? 'border-sky-400 bg-gradient-to-t from-sky-900/60 to-slate-800 text-sky-300 shadow-md ring-2 ring-sky-500/20'
                  : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:border-slate-700 hover:text-slate-200'
              }`}
            >
              <Icon className="w-4 h-4 mb-0.5 group-hover:scale-110 transition-transform" />
              <span className="text-[10px] font-medium">{w.label}</span>
            </button>
          );
        })}
      </div>

      {/* Action Buttons: Run Simulation, Reset, Screenshot (Matches Bottom-Center of Screenshot) */}
      <div className="flex items-center gap-3 bg-slate-900/85 backdrop-blur-md px-4 py-2 rounded-2xl border border-slate-700/70 shadow-2xl">
        <button
          onClick={() => setIsRunning(!isRunning)}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold text-xs shadow-lg transition active:scale-95 ${
            isRunning
              ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-500/20'
              : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
          }`}
        >
          <Play className={`w-3.5 h-3.5 ${isRunning ? 'fill-current' : ''}`} />
          <span>{isRunning ? 'Simulation Running' : 'Run Simulation'}</span>
        </button>

        <button
          onClick={onReset}
          className="flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold border border-slate-700 transition active:scale-95"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset</span>
        </button>

        <button
          onClick={onScreenshot}
          className="flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold border border-slate-700 transition active:scale-95"
        >
          <Camera className="w-3.5 h-3.5" />
          <span>Screenshot</span>
        </button>
      </div>
    </div>
  );
}
