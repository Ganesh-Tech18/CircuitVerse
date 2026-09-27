import React, { useState } from 'react';
import { 
  Zap, Box, Layers, Play, Sparkles, ArrowRight, CheckCircle2, 
  X, Activity, Compass, GraduationCap, Users, ShieldCheck 
} from 'lucide-react';

export default function WelcomeModal({ isOpen, onClose, onEnter2D, onEnter3D }) {
  const [dontShowAgain, setDontShowAgain] = useState(false);

  if (!isOpen) return null;

  const handleSelectMode = (mode) => {
    if (dontShowAgain) {
      localStorage.setItem('circuitverse_skip_welcome', 'true');
    }
    if (mode === '2d') {
      onEnter2D();
    } else {
      onEnter3D();
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-lg animate-fade-in font-sans select-none">
      <div 
        className="w-full max-w-2xl bg-[#09111e] border border-white/30 rounded-3xl shadow-[0_25px_60px_rgba(0,0,0,0.95)] overflow-hidden text-slate-100 flex flex-col relative"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Glow decoration */}
        <div className="absolute -top-24 -left-24 w-60 h-60 bg-white/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-60 h-60 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Modal Top Hero */}
        <div className="p-6 pb-4 bg-gradient-to-b from-[#101b2d] to-[#09111e] border-b border-white/15 relative">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-[11px] font-mono font-bold text-white shadow-sm">
              <Sparkles className="w-3.5 h-3.5 text-white animate-spin" />
              <span>SMART INDIA HACKATHON 2024 • ROUND 2 BENGALURU</span>
            </div>
            <button 
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-slate-300 hover:text-white transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="mt-4">
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-2">
              Welcome to <span className="bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">CircuitVerse</span>
            </h1>
            <p className="text-sm text-slate-300 font-medium mt-1">
              Cyber-Physical Open-World Electronics Lab & Real-Time Simulation Workbench
            </p>
          </div>
        </div>

        {/* Feature Highlights Grid */}
        <div className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-2xl bg-[#0e1726] border border-white/15 space-y-1.5">
              <div className="w-8 h-8 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center text-white">
                <Layers className="w-4 h-4" />
              </div>
              <h3 className="text-xs font-bold text-white">2D Circuit Schematic</h3>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Manhattan 90° wiring, perimeter pin edge clamping, and real-time live CRO scope.
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#0e1726] border border-white/15 space-y-1.5">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-300">
                <Box className="w-4 h-4" />
              </div>
              <h3 className="text-xs font-bold text-white">3D Virtual World</h3>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Classroom, farm, factory & road environments with PBR materials, dynamic weather & sunrays.
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#0e1726] border border-white/15 space-y-1.5">
              <div className="w-8 h-8 rounded-xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-300">
                <Activity className="w-4 h-4" />
              </div>
              <h3 className="text-xs font-bold text-white">Waveform & CRO</h3>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Dual-channel graticule oscilloscope comparing 2D ideal theoretical values with 3D real physics.
              </p>
            </div>
          </div>

          {/* Primary Action Buttons: Enter Studio or Enter World */}
          <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              onClick={() => handleSelectMode('2d')}
              className="p-4 rounded-2xl bg-white hover:bg-slate-100 text-slate-950 font-black text-sm transition shadow-[0_0_25px_rgba(255,255,255,0.4)] flex items-center justify-between group active:scale-95 cursor-pointer"
            >
              <div className="flex items-center gap-3 text-left">
                <div className="w-10 h-10 rounded-xl bg-slate-950 text-white flex items-center justify-center shadow">
                  <Zap className="w-5 h-5 fill-current" />
                </div>
                <div>
                  <div className="text-sm font-extrabold text-slate-950">Enter 2D Circuit Studio</div>
                  <div className="text-[10px] text-slate-600 font-semibold">Start building schematics & wiring</div>
                </div>
              </div>
              <ArrowRight className="w-5 h-5 text-slate-950 group-hover:translate-x-1 transition-transform" />
            </button>

            <button
              onClick={() => handleSelectMode('3d')}
              className="p-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 font-black text-sm transition shadow-[0_0_25px_rgba(16,185,129,0.4)] flex items-center justify-between group active:scale-95 cursor-pointer"
            >
              <div className="flex items-center gap-3 text-left">
                <div className="w-10 h-10 rounded-xl bg-slate-950 text-emerald-400 flex items-center justify-center shadow">
                  <Box className="w-5 h-5 fill-current" />
                </div>
                <div>
                  <div className="text-sm font-extrabold text-slate-950">Enter 3D Virtual World</div>
                  <div className="text-[10px] text-emerald-950 font-semibold">Explore 3D lab & physical testing</div>
                </div>
              </div>
              <ArrowRight className="w-5 h-5 text-slate-950 group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-[#070b14] border-t border-white/10 flex items-center justify-between text-xs text-slate-400">
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={dontShowAgain}
              onChange={(e) => setDontShowAgain(e.target.checked)}
              className="rounded bg-[#0e1726] border-slate-700 text-white focus:ring-0 w-3.5 h-3.5 cursor-pointer"
            />
            <span className="text-[11px] text-slate-400">Don't show this intro on startup</span>
          </label>
          <span className="text-[11px] font-mono text-slate-500">v2.4 Production • Pure White Edition</span>
        </div>
      </div>
    </div>
  );
}
