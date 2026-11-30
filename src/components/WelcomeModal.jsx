import React, { useState } from 'react';
import { 
  Zap, Box, Layers, Play, Sparkles, ArrowRight, CheckCircle2, 
  X, Activity, Compass, GraduationCap, Users, ShieldCheck 
} from 'lucide-react';

export default function WelcomeModal({ isOpen, onClose, onEnterWorld, onEnter2D, onEnter3D }) {
  const [dontShowAgain, setDontShowAgain] = useState(false);

  if (!isOpen) return null;

  const handleEnterWorld = () => {
    if (dontShowAgain) {
      localStorage.setItem('pivot_skip_welcome', 'true');
      localStorage.setItem('circuitverse_skip_welcome', 'true');
    }
    if (onEnterWorld) {
      onEnterWorld();
    } else if (onEnter2D) {
      onEnter2D();
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/35 font-sans select-none">
      <div 
        className="w-full max-w-2xl bg-white border border-slate-200 rounded-2xl shadow-lg overflow-hidden text-slate-900 flex flex-col relative"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Top Hero */}
        <div className="p-6 pb-4 bg-slate-50 border-b border-slate-200 relative">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-slate-200 text-[11px] font-medium text-slate-700">
              <Sparkles className="w-3.5 h-3.5 text-green-700" />
              <span>Cyber-Physical Simulation Platform</span>
            </div>
            <button 
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-white hover:bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="mt-4">
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              Welcome to <span className="text-green-800">PIVOT</span>
            </h1>
            <p className="text-sm text-slate-600 font-medium mt-1">
              Cyber-Physical Open-World Electronics Lab &amp; Real-Time Simulation Workbench
            </p>
          </div>
        </div>

        {/* Feature Highlights Grid */}
        <div className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <div className="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-700">
                <Layers className="w-4 h-4" />
              </div>
              <h3 className="text-xs font-bold text-slate-900">2D Circuit Schematic</h3>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                Manhattan 90° wiring, perimeter pin edge clamping, and real-time live CRO scope.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <div className="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-700">
                <Box className="w-4 h-4" />
              </div>
              <h3 className="text-xs font-bold text-slate-900">3D Virtual World</h3>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                Classroom, farm, factory &amp; road environments with PBR materials, dynamic weather &amp; sunrays.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <div className="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-700">
                <Activity className="w-4 h-4" />
              </div>
              <h3 className="text-xs font-bold text-slate-900">Waveform &amp; CRO</h3>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                Dual-channel graticule oscilloscope comparing 2D ideal theoretical values with 3D real physics.
              </p>
            </div>
          </div>

          {/* Primary Action Button: Enter your World */}
          <div className="pt-2">
            <button
              onClick={handleEnterWorld}
              className="w-full p-4 rounded-xl bg-green-100 hover:bg-green-200 border border-green-400 text-green-950 font-bold text-sm flex items-center justify-between cursor-pointer"
            >
              <div className="flex items-center gap-3.5 text-left">
                <div className="w-11 h-11 rounded-lg bg-white border border-green-300 text-green-800 flex items-center justify-center">
                  <Play className="w-5 h-5 fill-current ml-0.5" />
                </div>
                <div>
                  <div className="text-base font-black text-green-950 flex items-center gap-2">
                    <span>Enter your World</span>
                    <span className="px-2 py-0.5 rounded-full bg-white border border-green-300 text-green-900 text-[10px] font-mono font-bold">START</span>
                  </div>
                  <div className="text-xs text-green-900 font-medium">Open Interactive 2D Schematic &amp; 3D Virtual Lab</div>
                </div>
              </div>
              <div className="w-9 h-9 rounded-lg bg-white border border-green-300 flex items-center justify-center">
                <ArrowRight className="w-5 h-5 text-green-900" />
              </div>
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={dontShowAgain}
              onChange={(e) => setDontShowAgain(e.target.checked)}
              className="rounded bg-white border-slate-300 accent-green-600 w-3.5 h-3.5 cursor-pointer"
            />
            <span className="text-[11px] text-slate-600">Don't show this intro on startup</span>
          </label>
        </div>
      </div>
    </div>
  );
}
