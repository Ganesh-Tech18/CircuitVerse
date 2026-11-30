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
      case 'kisan_irrigation': return <Droplets className="w-5 h-5 text-slate-700" />;
      case 'stubble_aqi': return <ShieldAlert className="w-5 h-5 text-slate-700" />;
      case 'railway_kavach': return <Cpu className="w-5 h-5 text-slate-700" />;
      case 'ev_bms_cooling': return <Car className="w-5 h-5 text-slate-700" />;
      case 'solar_panchayat': return <Sun className="w-5 h-5 text-slate-700" />;
      default: return <Zap className="w-5 h-5 text-slate-700" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/35">
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-5xl h-[85vh] flex flex-col shadow-lg overflow-hidden text-slate-900">
        
        {/* Header */}
        <div className="bg-slate-50 p-5 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-xl">
              🇮🇳
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                Solve for India — Cyber-Physical Practical Kits
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-green-100 text-green-900 border border-green-300">
                  SIH &amp; AICTE Aligned
                </span>
              </h2>
              <p className="text-xs text-slate-500">
                Turnkey engineering solutions tackling agriculture, clean energy, rail safety, and pollution
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-200 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Layout: Sidebar List & Detail View */}
        <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
          
          {/* Left Sidebar: Kit Selector */}
          <div className="w-full md:w-80 border-r border-slate-200 bg-slate-50 p-3 space-y-2 overflow-y-auto">
            <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider px-2 py-1">
              Select Problem Kit
            </div>

            {SOLVE_FOR_INDIA_KITS.map((kit) => {
              const isSelected = kit.id === selectedKitId;
              return (
                <button
                  key={kit.id}
                  onClick={() => setSelectedKitId(kit.id)}
                  className={`w-full text-left p-3 rounded-xl border flex flex-col gap-1.5 cursor-pointer ${
                    isSelected
                      ? 'bg-green-100 border-green-400 text-green-950'
                      : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {getKitIcon(kit.id)}
                      <span className="font-semibold text-xs text-slate-900 line-clamp-1">{kit.shortTitle}</span>
                    </div>
                  </div>
                  <div className={`text-[11px] line-clamp-1 ${isSelected ? 'text-green-800' : 'text-slate-500'}`}>
                    {kit.category}
                  </div>
                  <div className={`flex items-center justify-between text-[10px] pt-1 border-t ${isSelected ? 'border-green-300 text-green-900' : 'border-slate-100 text-slate-500'}`}>
                    <span className="font-mono font-semibold">₹{kit.estimatedCostINR} Est.</span>
                    <span>{kit.badge.split('/')[0]}</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Detail Pane */}
          <div className="flex-1 p-6 overflow-y-auto space-y-5 bg-white">
            
            {/* Header with Title and Action */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-green-100 border border-green-300 text-green-900 text-xs font-semibold mb-2">
                  <Sparkles className="w-3.5 h-3.5" />
                  {activeKit.badge}
                </div>
                <h3 className="text-xl font-bold text-slate-900">{activeKit.title}</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Category: <span className="text-slate-900 font-medium">{activeKit.category}</span> | Difficulty: <span className="text-green-800 font-medium">{activeKit.difficulty}</span>
                </p>
              </div>

              <button
                onClick={() => {
                  onLoadKit(activeKit);
                  onClose();
                }}
                className="px-5 py-2.5 bg-green-100 hover:bg-green-200 text-green-900 border border-green-400 font-bold text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer"
              >
                <Zap className="w-4 h-4 fill-current" />
                {getTranslation(currentLang, 'loadKit')}
              </button>
            </div>

            {/* Problem & Objective */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
              <h4 className="text-xs font-semibold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-slate-600" />
                National Problem Statement &amp; Objective
              </h4>
              <p className="text-xs text-slate-700 leading-relaxed">
                {activeKit.objective}
              </p>
            </div>

            {/* Working Principle */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
              <h4 className="text-xs font-semibold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                <Cpu className="w-4 h-4 text-slate-600" />
                Engineering Working Principle
              </h4>
              <p className="text-xs text-slate-700 leading-relaxed">
                {activeKit.workingPrinciple}
              </p>
            </div>

            {/* Included Components & Bill of Materials */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-semibold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                  <Layers className="w-4 h-4 text-green-700" />
                  Included Hardware Components: {activeKit.components.length}
                </h4>
                <span className="text-xs font-mono font-bold text-green-800">
                  Total Kit Cost: ₹{activeKit.estimatedCostINR}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {activeKit.bom.map((b, i) => (
                  <div key={i} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-medium text-slate-900">{b.item}</div>
                      <div className="text-[10px] text-slate-500">Vendor: {b.store}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono text-green-800 font-semibold">₹{b.unitPriceINR * b.qty}</div>
                      <div className="text-[10px] text-slate-500">Qty: {b.qty}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Microcontroller Firmware Snippet Preview */}
            <div className="bg-slate-50 rounded-xl border border-slate-200 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-slate-600">Embedded Firmware C++ Arduino IDE</span>
                <span className="text-[11px] text-green-800 font-semibold">Pre-compiled for Simulation</span>
              </div>
              <pre className="text-[11px] font-mono text-slate-800 bg-white p-3 rounded-lg overflow-x-auto max-h-36 border border-slate-200">
                {activeKit.codeSnippet}
              </pre>
            </div>

          </div>

        </div>

      </div>
    </div>
  );
}
