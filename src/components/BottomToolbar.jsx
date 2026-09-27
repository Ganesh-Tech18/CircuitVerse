import React, { useState } from 'react';
import { Sun, Cloud, Sunset, CloudRain, Moon, Play, RotateCcw, Camera, Printer, ChevronDown, FileText } from 'lucide-react';

export default function BottomToolbar({
  activeWeather = 'Sunny',
  setActiveWeather,
  isRunning = true,
  setIsRunning,
  onReset,
  onScreenshot,
  onOpenPrintModal
}) {
  const [isPrintMenuOpen, setIsPrintMenuOpen] = useState(false);
  const weatherPresets = [
    { id: 'Sunny', label: 'Sunny', icon: Sun },
    { id: 'Cloudy', label: 'Cloudy', icon: Cloud },
    { id: 'Evening', label: 'Evening', icon: Sunset },
    { id: 'Rainy', label: 'Rainy', icon: CloudRain },
    { id: 'Night', label: 'Night', icon: Moon },
  ];

  return (
    <>
      {/* ── Unified Center Dock: Weather Options in Upside, Instructions in Downside (Both Synced & Centered) ── */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-1.5 select-none pointer-events-auto">
        {/* UPSIDE: Weather Preset Cards */}
        <div className="flex items-center gap-1.5 sm:gap-2 bg-slate-900/90 backdrop-blur-md p-1.5 rounded-2xl border border-slate-700/80 shadow-2xl">
          {weatherPresets.map((w) => {
            const Icon = w.icon;
            const isActive = activeWeather === w.id;
            return (
              <button
                key={w.id}
                onClick={() => setActiveWeather(w.id)}
                className={`flex flex-col items-center justify-center w-14 sm:w-16 h-12 sm:h-13 rounded-xl border transition group cursor-pointer ${
                  isActive
                    ? 'border-orange-500 bg-gradient-to-t from-orange-950/60 to-slate-800 text-orange-300 shadow-md ring-2 ring-orange-500/20'
                    : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                }`}
              >
                <Icon className="w-3.5 sm:w-4 h-3.5 sm:h-4 mb-0.5 group-hover:scale-110 transition-transform" />
                <span className="text-[10px] sm:text-[11px] font-semibold">{w.label}</span>
              </button>
            );
          })}
        </div>

        {/* DOWNSIDE: Keybindings & Controls Instructions (Synced Directly Below) */}
        <div className="hidden md:flex items-center gap-3 bg-slate-950/90 backdrop-blur-md px-3.5 py-1 rounded-xl border border-slate-800 text-[10px] font-mono text-slate-300 shadow-xl whitespace-nowrap">
          <span><b className="text-amber-400">WASD / Arrow Keys</b>: Walk</span>
          <span className="text-slate-600">•</span>
          <span><b className="text-amber-400">Shift</b>: Sprint</span>
          <span className="text-slate-600">•</span>
          <span><b className="text-amber-400">1/2/3</b>: Cam Mode</span>
          <span className="text-slate-600">•</span>
          <span><b className="text-emerald-400">Click</b>: Wire / Inspect</span>
        </div>
      </div>

      {/* ── Action Controls (Bottom Right) ── */}
      <div className="absolute bottom-4 right-4 z-30 flex items-center gap-2.5 bg-slate-900/85 backdrop-blur-md px-4 py-2 rounded-2xl border border-slate-700/70 shadow-2xl select-none pointer-events-auto">
        <button
          onClick={() => setIsRunning(!isRunning)}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl font-bold text-xs shadow-lg transition active:scale-95 ${
            isRunning
              ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-500/20'
              : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
          }`}
        >
          <Play className={`w-3.5 h-3.5 ${isRunning ? 'fill-current' : ''}`} />
          <span>{isRunning ? 'Running' : 'Run'}</span>
        </button>

        <button
          onClick={onReset}
          className="flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold border border-slate-700 transition active:scale-95 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset</span>
        </button>

        <div className="relative">
          <button
            onClick={() => setIsPrintMenuOpen(!isPrintMenuOpen)}
            className="flex items-center gap-1.5 px-3 py-2 bg-orange-950/80 hover:bg-orange-900 text-orange-300 rounded-xl text-xs font-semibold border border-orange-700/60 transition active:scale-95 shadow cursor-pointer"
            title="Print Options"
          >
            <Printer className="w-3.5 h-3.5 text-orange-400" />
            <span>Print</span>
            <ChevronDown className="w-3 h-3 text-orange-400" />
          </button>

          {isPrintMenuOpen && (
            <div 
              className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 w-64 bg-slate-900 border border-orange-500/40 rounded-xl shadow-2xl py-1.5 z-50 text-left"
              onClick={() => setIsPrintMenuOpen(false)}
            >
              <div className="px-3 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-800">
                Select Print / PDF Export
              </div>
              <button
                onClick={() => onOpenPrintModal('2d')}
                className="w-full px-3 py-2 hover:bg-slate-800 text-left flex items-start gap-2.5 transition cursor-pointer"
              >
                <FileText className="w-4 h-4 text-orange-400 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-bold text-white">2D Schematic & Hardware Guide</div>
                  <div className="text-[10px] text-slate-400 font-sans">CAD blueprint, 2D parts list & pinouts</div>
                </div>
              </button>
              <button
                onClick={() => onOpenPrintModal('3d')}
                className="w-full px-3 py-2 hover:bg-slate-800 text-left flex items-start gap-2.5 transition border-t border-slate-800/80 cursor-pointer"
              >
                <Camera className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-bold text-white">3D Tabletop Photo & Report</div>
                  <div className="text-[10px] text-slate-400 font-sans">Bench camera snapshot & telemetry</div>
                </div>
              </button>
            </div>
          )}
        </div>

        <button
          onClick={onScreenshot}
          className="flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold border border-slate-700 transition active:scale-95 cursor-pointer"
        >
          <Camera className="w-3.5 h-3.5" />
          <span>Capture</span>
        </button>
      </div>
    </>
  );
}
