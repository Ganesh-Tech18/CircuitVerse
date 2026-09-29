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
            <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-[11px] font-medium text-white shadow-sm">
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              <span>Cyber-Physical Simulation Platform</span>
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
              Welcome to <span className="bg-gradient-to-r from-cyan-400 via-sky-300 to-blue-400 bg-clip-text text-transparent">PIVOT</span>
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

          {/* Primary Action Button: Enter your World */}
          <div className="pt-2">
            <button
              onClick={handleEnterWorld}
              className="w-full p-4 rounded-2xl bg-white hover:bg-slate-100 text-slate-950 font-black text-sm transition shadow-[0_0_30px_rgba(255,255,255,0.45)] flex items-center justify-between group active:scale-[0.98] cursor-pointer"
            >
              <div className="flex items-center gap-3.5 text-left">
                <div className="w-11 h-11 rounded-xl bg-slate-950 text-white flex items-center justify-center shadow">
                  <Play className="w-5 h-5 fill-current text-white ml-0.5" />
                </div>
                <div>
                  <div className="text-base font-black text-slate-950 flex items-center gap-2">
                    <span>Enter your World</span>
                    <span className="px-2 py-0.5 rounded-full bg-slate-200 text-slate-800 text-[10px] font-mono font-bold">START</span>
                  </div>
                  <div className="text-xs text-slate-600 font-semibold">Open Interactive 2D Schematic & 3D Virtual Lab</div>
                </div>
              </div>
              <div className="w-9 h-9 rounded-xl bg-slate-100 group-hover:bg-slate-200 flex items-center justify-center transition-colors">
                <ArrowRight className="w-5 h-5 text-slate-950 group-hover:translate-x-1 transition-transform" />
              </div>
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-[#070b14] border-t border-white/10 flex items-center justify-between text-xs text-slate-400">
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={dontShowAgain}
              onChange={(e) => setDontShowAgain(e.target.checked)}
              className="rounded bg-[#0e1726] border-slate-700 text-white focus:ring-0 w-3.5 h-3.5 cursor-pointer"
            />
            <span className="text-[11px] text-slate-400">Don't show this intro on startup</span>
          </label>
        </div>
      </div>
    </div>
  );
}
