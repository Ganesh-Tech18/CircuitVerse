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
        <div className="flex items-center gap-1.5 sm:gap-2 bg-white p-1.5 rounded-xl border border-slate-200 shadow-sm">
          {weatherPresets.map((w) => {
            const Icon = w.icon;
            const isActive = activeWeather === w.id;
            return (
              <button
                key={w.id}
                onClick={() => setActiveWeather(w.id)}
                className={`flex flex-col items-center justify-center w-14 sm:w-16 h-12 sm:h-13 rounded-lg border cursor-pointer ${
                  isActive
                    ? 'border-green-400 bg-green-100 text-green-900 font-semibold'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon className="w-3.5 sm:w-4 h-3.5 sm:h-4 mb-0.5" />
                <span className="text-[10px] sm:text-[11px] font-semibold">{w.label}</span>
              </button>
            );
          })}
        </div>

        {/* DOWNSIDE: Keybindings & Controls Instructions (Synced Directly Below) */}
        <div className="hidden md:flex items-center gap-3 bg-white px-3.5 py-1 rounded-lg border border-slate-200 text-[10px] font-mono text-slate-600 shadow-sm whitespace-nowrap">
          <span><b className="text-slate-900">WASD / Arrow Keys</b>: Walk</span>
          <span className="text-slate-300">•</span>
          <span><b className="text-slate-900">Shift</b>: Sprint</span>
          <span className="text-slate-300">•</span>
          <span><b className="text-slate-900">1/2/3</b>: Cam Mode</span>
          <span className="text-slate-300">•</span>
          <span><b className="text-green-800">Click</b>: Wire / Inspect</span>
        </div>
      </div>

      {/* ── Action Controls (Bottom Right) ── */}
      <div className="absolute bottom-4 right-4 z-30 flex items-center gap-2 bg-white px-3.5 py-2 rounded-xl border border-slate-200 shadow-sm select-none pointer-events-auto">
        <button
          onClick={() => setIsRunning(!isRunning)}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg font-semibold text-xs border cursor-pointer ${
            isRunning
              ? 'bg-green-100 border-green-400 text-green-900'
              : 'bg-white hover:bg-slate-50 border-slate-300 text-slate-700'
          }`}
        >
          <Play className={`w-3.5 h-3.5 ${isRunning ? 'fill-current' : ''}`} />
          <span>{isRunning ? 'Running' : 'Run'}</span>
        </button>

        <button
          onClick={onReset}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-semibold border border-slate-300 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset</span>
        </button>

        <div className="relative">
          <button
            onClick={() => setIsPrintMenuOpen(!isPrintMenuOpen)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-semibold border border-slate-300 cursor-pointer"
            title="Print Options"
          >
            <Printer className="w-3.5 h-3.5 text-slate-600" />
            <span>Print</span>
            <ChevronDown className="w-3 h-3 text-slate-500" />
          </button>

          {isPrintMenuOpen && (
            <div 
              className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 w-64 bg-white border border-slate-200 rounded-xl shadow-md py-1.5 z-50 text-left"
              onClick={() => setIsPrintMenuOpen(false)}
            >
              <div className="px-3 py-1 text-[10px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-100">
                Select Print / PDF Export
              </div>
              <button
                onClick={() => onOpenPrintModal('2d')}
                className="w-full px-3 py-2 hover:bg-green-50 text-left flex items-start gap-2.5 cursor-pointer"
              >
                <FileText className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-semibold text-slate-900">2D Schematic &amp; Hardware Guide</div>
                  <div className="text-[10px] text-slate-500 font-sans">CAD blueprint, 2D parts list &amp; pinouts</div>
                </div>
              </button>
              <button
                onClick={() => onOpenPrintModal('3d')}
                className="w-full px-3 py-2 hover:bg-green-50 text-left flex items-start gap-2.5 border-t border-slate-100 cursor-pointer"
              >
                <Camera className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-semibold text-slate-900">3D Tabletop Photo &amp; Report</div>
                  <div className="text-[10px] text-slate-500 font-sans">Bench camera snapshot &amp; telemetry</div>
                </div>
              </button>
            </div>
          )}
        </div>

        <button
          onClick={onScreenshot}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-semibold border border-slate-300 cursor-pointer"
        >
          <Camera className="w-3.5 h-3.5" />
          <span>Capture</span>
        </button>
      </div>
    </>
  );
}
