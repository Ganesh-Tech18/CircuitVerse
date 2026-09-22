import React, { useState } from 'react';
import { Search, Plus } from 'lucide-react';

const COMPONENTS_DATA = [
  { id: 'solar', name: 'Solar Panel', cat: 'Power', icon: '☀️', color: 'border-sky-500/40' },
  { id: 'battery', name: 'Battery 9V', cat: 'Power', icon: '🔋', color: 'border-rose-500/40' },
  { id: 'controller', name: 'Charge Controller', cat: 'Power', icon: '⚡', color: 'border-blue-500/40' },
  { id: 'resistor', name: 'Resistor (220Ω)', cat: 'Passive', icon: '〰️', color: 'border-amber-500/40' },
  { id: 'led', name: 'LED (Green)', cat: 'Active', icon: '💡', color: 'border-emerald-500/40' },
  { id: 'diode', name: 'Diode 1N4007', cat: 'Passive', icon: '▶️', color: 'border-slate-500/40' },
  { id: 'transistor', name: 'Transistor NPN', cat: 'Active', icon: '🔺', color: 'border-purple-500/40' },
  { id: 'motor', name: 'DC Motor', cat: 'Active', icon: '⚙️', color: 'border-cyan-500/40' },
  { id: 'servo', name: 'Servo Motor', cat: 'Active', icon: '🔄', color: 'border-indigo-500/40' },
  { id: 'relay', name: '5V Relay Module', cat: 'Active', icon: '🔌', color: 'border-blue-500/40' },
  { id: 'esp32', name: 'ESP32 NodeMCU', cat: 'Active', icon: '📟', color: 'border-emerald-500/40' },
  { id: 'arduino', name: 'Arduino UNO', cat: 'Active', icon: '💻', color: 'border-cyan-500/40' },
  { id: 'multimeter', name: 'Digital Multimeter', cat: 'Active', icon: '📊', color: 'border-amber-500/40' },
  { id: 'breadboard', name: 'Breadboard', cat: 'Passive', icon: '▦', color: 'border-slate-500/40' },
];

export default function ComponentPalette({ onAddComponent, selectedComponent }) {
  const [activeTab, setActiveTab] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');

  const filteredComponents = COMPONENTS_DATA.filter((c) => {
    const matchCat = activeTab === 'All' || c.cat === activeTab;
    const matchSearch = c.name.toLowerCase().includes(searchTerm.toLowerCase());
    return matchCat && matchSearch;
  });

  return (
    <div className="w-72 bg-slate-900/95 border-l border-slate-800 flex flex-col h-full z-30 select-none backdrop-blur-md">
      {/* Header */}
      <div className="p-3 border-b border-slate-800">
        <h3 className="font-bold text-slate-100 text-xs tracking-wider uppercase mb-2">
          Components Library
        </h3>

        {/* Categories */}
        <div className="grid grid-cols-4 gap-1 bg-slate-950 p-1 rounded-xl text-[11px] font-medium text-slate-400 mb-2">
          {['All', 'Power', 'Passive', 'Active'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`py-1 rounded-lg text-center transition ${
                activeTab === tab ? 'bg-sky-600 text-white font-bold shadow' : 'hover:text-slate-200'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            placeholder="Search components..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-8 pr-3 py-1 text-xs text-slate-200 outline-none focus:border-sky-500"
          />
        </div>
      </div>

      {/* Component Tiles Grid */}
      <div className="flex-1 overflow-y-auto p-3 grid grid-cols-2 gap-2">
        {filteredComponents.map((item) => (
          <button
            key={item.id}
            onClick={() => onAddComponent(item.id, item.name)}
            className="flex flex-col items-center justify-center p-2.5 bg-slate-950 hover:bg-slate-800/80 rounded-xl border border-slate-800 hover:border-sky-500/50 transition group text-center cursor-pointer active:scale-95"
          >
            <span className="text-2xl mb-1 group-hover:scale-110 transition-transform">
              {item.icon}
            </span>
            <span className="text-[11px] font-semibold text-slate-300 group-hover:text-sky-300 truncate w-full">
              {item.name}
            </span>
            <span className="text-[9px] text-slate-500 font-mono mt-0.5">{item.cat}</span>
            <div className="mt-1 flex items-center gap-1 text-[9px] text-emerald-400 opacity-0 group-hover:opacity-100 transition">
              <Plus className="w-2.5 h-2.5" /> Add to Board
            </div>
          </button>
        ))}
      </div>

      {/* Object Properties Inspector (Bottom-Right matching screenshot) */}
      <div className="p-3 border-t border-slate-800 bg-slate-950/80">
        <h4 className="font-bold text-slate-200 text-xs mb-2">Object Properties</h4>
        <div className="bg-slate-900 rounded-xl p-2.5 border border-slate-800 text-[11px] font-mono space-y-1.5">
          <div className="font-sans font-bold text-amber-300">
            {selectedComponent ? selectedComponent.label : 'Solar Panel (PV-10W)'}
          </div>
          <div className="flex justify-between text-slate-400">
            <span>Type:</span>
            <span className="text-slate-200">Monocrystalline</span>
          </div>
          <div className="flex justify-between text-slate-400">
            <span>Max Power:</span>
            <span className="text-slate-200">10 W</span>
          </div>
          <div className="flex justify-between text-slate-400">
            <span>Open Circuit (Voc):</span>
            <span className="text-slate-200">6.2 V</span>
          </div>
          <div className="flex justify-between text-slate-400">
            <span>Short Circuit (Isc):</span>
            <span className="text-slate-200">0.65 A</span>
          </div>
          <div className="flex justify-between text-slate-400">
            <span>Output Voltage:</span>
            <span className="text-emerald-400 font-bold">5.21 V</span>
          </div>
          <div className="flex justify-between text-slate-400">
            <span>Output Power:</span>
            <span className="text-amber-300 font-bold">2.50 W</span>
          </div>
        </div>
      </div>
    </div>
  );
}
