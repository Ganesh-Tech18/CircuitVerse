import React, { useState } from 'react';
import { X, Sparkles, Check, ArrowRight, Zap, Cpu, Sun, ShieldAlert, Car, Droplets, BookOpen, Layers } from 'lucide-react';
import { SOLVE_FOR_INDIA_KITS } from '../utils/indianProblemKits';
import { getTranslation } from '../utils/indianLanguages';

export default function SolveForIndiaModal({
  isOpen,
  onClose,
  onLoadKit,
  currentLang = 'en'
}) {
  const [selectedKitId, setSelectedKitId] = useState(SOLVE_FOR_INDIA_KITS[0].id);

  if (!isOpen) return null;

  const activeKit = SOLVE_FOR_INDIA_KITS.find(k => k.id === selectedKitId) || SOLVE_FOR_INDIA_KITS[0];

  const getKitIcon = (id) => {
    switch (id) {
      case 'kisan_irrigation': return <Droplets className="w-5 h-5 text-emerald-400" />;
      case 'stubble_aqi': return <ShieldAlert className="w-5 h-5 text-amber-400" />;
      case 'railway_kavach': return <Cpu className="w-5 h-5 text-cyan-400" />;
      case 'ev_bms_cooling': return <Car className="w-5 h-5 text-indigo-400" />;
      case 'solar_panchayat': return <Sun className="w-5 h-5 text-yellow-400" />;
      default: return <Zap className="w-5 h-5 text-emerald-400" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-amber-500/30 rounded-2xl w-full max-w-5xl h-[85vh] flex flex-col shadow-2xl overflow-hidden">
        
        {/* Header */}
        <div className="bg-gradient-to-r from-orange-950/60 via-slate-900 to-emerald-950/60 p-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-orange-500/20 border border-orange-500/40 flex items-center justify-center text-xl shadow-lg">
              🇮🇳
            </div>
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                Solve for India — Cyber-Physical Practical Kits
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-gradient-to-r from-orange-500/20 via-white/10 to-emerald-500/20 text-amber-300 border border-amber-500/30">
                  SIH & AICTE Aligned
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Turnkey engineering solutions tackling agriculture, clean energy, rail safety, and pollution
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Layout: Sidebar List & Detail View */}
        <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
          
          {/* Left Sidebar: Kit Selector */}
          <div className="w-full md:w-80 border-r border-slate-800 bg-slate-950/50 p-3 space-y-2 overflow-y-auto">
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider px-2 py-1">
              Select Problem Kit (5)
            </div>

            {SOLVE_FOR_INDIA_KITS.map((kit) => {
              const isSelected = kit.id === selectedKitId;
              return (
                <button
                  key={kit.id}
                  onClick={() => setSelectedKitId(kit.id)}
                  className={`w-full text-left p-3 rounded-xl transition border flex flex-col gap-1.5 ${
                    isSelected
                      ? 'bg-slate-800/90 border-amber-500/50 shadow-md ring-1 ring-amber-500/30'
                      : 'bg-slate-900/60 border-slate-800/80 hover:bg-slate-800/40 text-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {getKitIcon(kit.id)}
                      <span className="font-semibold text-xs text-white line-clamp-1">{kit.shortTitle}</span>
                    </div>
                  </div>
                  <div className="text-[11px] text-slate-400 line-clamp-1">
                    {kit.category}
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1 border-t border-slate-800/60">
                    <span className="text-emerald-400 font-mono font-medium">₹{kit.estimatedCostINR} Est.</span>
                    <span className="text-amber-400/90">{kit.badge.split('/')[0]}</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Detail Pane */}
          <div className="flex-1 p-6 overflow-y-auto space-y-5 bg-slate-900/70">
            
            {/* Header with Title and Action */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
              <div>
                <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs font-semibold mb-2">
                  <Sparkles className="w-3.5 h-3.5" />
                  {activeKit.badge}
                </div>
                <h3 className="text-xl font-bold text-white">{activeKit.title}</h3>
                <p className="text-xs text-slate-400 mt-1">
                  Category: <span className="text-cyan-400">{activeKit.category}</span> | Difficulty: <span className="text-emerald-400">{activeKit.difficulty}</span>
                </p>
              </div>

              <button
                onClick={() => {
                  onLoadKit(activeKit);
                  onClose();
                }}
                className="px-5 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-emerald-950 flex items-center justify-center gap-2 transition hover:scale-105 active:scale-95"
              >
                <Zap className="w-4 h-4 fill-current" />
                {getTranslation(currentLang, 'loadKit')}
              </button>
            </div>

            {/* Problem & Objective */}
            <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-2">
              <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-amber-400" />
                National Problem Statement & Objective
              </h4>
              <p className="text-xs text-slate-300 leading-relaxed">
                {activeKit.objective}
              </p>
            </div>

            {/* Working Principle */}
            <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-2">
              <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                <Cpu className="w-4 h-4 text-cyan-400" />
                Engineering Working Principle
              </h4>
              <p className="text-xs text-slate-300 leading-relaxed">
                {activeKit.workingPrinciple}
              </p>
            </div>

            {/* Included Components & Bill of Materials */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                  <Layers className="w-4 h-4 text-emerald-400" />
                  Included Hardware Components ({activeKit.components.length})
                </h4>
                <span className="text-xs font-mono font-bold text-emerald-400">
                  Total Kit Cost: ₹{activeKit.estimatedCostINR}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {activeKit.bom.map((b, i) => (
                  <div key={i} className="p-2.5 rounded-lg bg-slate-950/40 border border-slate-800/80 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-medium text-white">{b.item}</div>
                      <div className="text-[10px] text-slate-400">Vendor: {b.store}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono text-emerald-400 font-semibold">₹{b.unitPriceINR * b.qty}</div>
                      <div className="text-[10px] text-slate-500">Qty: {b.qty}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Microcontroller Firmware Snippet Preview */}
            <div className="bg-slate-950 rounded-xl border border-slate-800 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-slate-400">Embedded Firmware (C++ / Arduino IDE)</span>
                <span className="text-[11px] text-emerald-400 font-semibold">Pre-compiled for Simulation</span>
              </div>
              <pre className="text-[11px] font-mono text-emerald-300 bg-slate-900/90 p-3 rounded-lg overflow-x-auto max-h-36 border border-slate-800">
                {activeKit.codeSnippet}
              </pre>
            </div>

          </div>

        </div>

      </div>
    </div>
  );
}
