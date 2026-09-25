import React, { useState } from 'react';
import { Plus, Trash2, Play, Eye, Zap, ArrowRight, CheckCircle2, RotateCcw } from 'lucide-react';

export default function CircuitBuilder2D({ 
  placedComponents, 
  setPlacedComponents, 
  wires, 
  setWires, 
  onExecuteIn3D 
}) {
  const [selectedComponent, setSelectedComponent] = useState(null);
  const [wiringStart, setWiringStart] = useState(null);
  const [wireColor, setWireColor] = useState('#ef4444'); // default red

  // Handle placing a component onto the 2D workbench
  const addComponentToBoard = (type, label, defaultProps = {}) => {
    const id = `${type}_${Date.now()}`;
    const newComp = {
      id,
      type,
      label,
      x: 150 + (placedComponents.length % 4) * 110,
      y: 120 + Math.floor(placedComponents.length / 4) * 90,
      rotation: 0,
      props: defaultProps
    };
    setPlacedComponents([...placedComponents, newComp]);
    setSelectedComponent(newComp);
  };

  const removeComponent = (id) => {
    setPlacedComponents(placedComponents.filter(c => c.id !== id));
    setWires(wires.filter(w => w.from.split(':')[0] !== id && w.to.split(':')[0] !== id));
    if (selectedComponent?.id === id) setSelectedComponent(null);
  };

  const startWire = (compId, pinName) => {
    const pinId = `${compId}:${pinName}`;
    if (!wiringStart) {
      setWiringStart(pinId);
    } else {
      if (wiringStart !== pinId) {
        setWires([...wires, { id: `wire_${Date.now()}`, from: wiringStart, to: pinId, color: wireColor }]);
      }
      setWiringStart(null);
    }
  };

  return (
    <div className="relative w-full h-full min-h-[580px] bg-slate-950 rounded-2xl border border-slate-800 shadow-2xl flex flex-col overflow-hidden select-none">
      {/* 2D Builder Top Action Bar */}
      <div className="bg-slate-900/90 border-b border-slate-800 px-5 py-3 flex items-center justify-between z-10">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-sky-400 font-bold text-sm">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse"></span>
            2D Interactive Schematic & Breadboard Assembly Layer
          </div>
          <span className="text-[11px] bg-slate-800 text-slate-400 px-2.5 py-0.5 rounded-full border border-slate-700">
            {placedComponents.length} Components • {wires.length} Wires Connected
          </span>
        </div>

        <div className="flex items-center gap-3">
          {/* Wire Color Picker */}
          <div className="flex items-center gap-1.5 bg-slate-950 px-2.5 py-1 rounded-lg border border-slate-800 text-xs">
            <span className="text-slate-400 text-[11px] mr-1">Wire:</span>
            {['#ef4444', '#0284c7', '#22c55e', '#eab308', '#000000'].map(c => (
              <button
                key={c}
                onClick={() => setWireColor(c)}
                className={`w-4 h-4 rounded-full border transition ${wireColor === c ? 'scale-125 border-white shadow' : 'border-transparent opacity-70'}`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>

          <button
            onClick={onExecuteIn3D}
            className="flex items-center gap-2 px-4 py-1.5 bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white font-bold text-xs rounded-xl shadow-lg shadow-emerald-500/25 transition transform active:scale-95"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Execute In Virtual World (Rooftop Lab)</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main 2D Work Area (Breadboard Surface) */}
      <div className="relative flex-1 bg-[#0f172a] overflow-auto p-6" style={{
        backgroundImage: 'radial-gradient(#1e293b 1px, transparent 1px), radial-gradient(#1e293b 1px, #0b1120 1px)',
        backgroundSize: '24px 24px',
        backgroundPosition: '0 0, 12px 12px'
      }}>
        {/* Breadboard Visual Ground Plate */}
        <div className="w-[820px] h-[400px] mx-auto bg-slate-100 rounded-2xl shadow-2xl border-4 border-slate-300 relative p-4 flex flex-col justify-between">
          {/* Breadboard Label */}
          <div className="flex justify-between items-center text-slate-500 font-mono text-xs border-b border-slate-200 pb-1.5 font-bold">
            <span className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              CIRCUITVERSE VIRTUAL BREADBOARD v2.4
            </span>
            <span>+ POWER RAIL (+) | (-) GND RAIL -</span>
          </div>

          {/* Breadboard Holes Grid Simulation */}
          <div className="grid grid-rows-10 gap-1.5 my-2 opacity-35 pointer-events-none">
            {Array.from({ length: 10 }).map((_, r) => (
              <div key={r} className="flex justify-between">
                {Array.from({ length: 42 }).map((_, c) => (
                  <div key={c} className="w-1.5 h-1.5 rounded-full bg-slate-400"></div>
                ))}
              </div>
            ))}
          </div>

          {/* Placed Components on the Breadboard */}
          {placedComponents.map((comp) => {
            const isSelected = selectedComponent?.id === comp.id;
            return (
              <div
                key={comp.id}
                onClick={() => setSelectedComponent(comp)}
                className={`absolute cursor-pointer rounded-xl p-3 shadow-xl transition-all duration-150 border-2 select-none ${
                  isSelected ? 'border-sky-400 ring-4 ring-sky-500/20 scale-105 z-30' : 'border-slate-700/80 z-20'
                } ${
                  comp.type === 'solar' ? 'bg-gradient-to-br from-blue-900 to-slate-900 text-blue-100 w-44' :
                  comp.type === 'controller' ? 'bg-slate-900 text-cyan-200 w-36' :
                  comp.type === 'multimeter' ? 'bg-amber-400 text-slate-950 font-bold w-36 border-amber-500' :
                  comp.type === 'led' ? 'bg-emerald-950/90 text-emerald-300 w-24' :
                  comp.type === 'esp32' ? 'bg-slate-900 text-emerald-400 w-36 border-emerald-600' :
                  'bg-slate-800 text-slate-100 w-32'
                }`}
                style={{ left: `${comp.x}px`, top: `${comp.y}px` }}
              >
                <div className="flex items-center justify-between mb-1.5 text-xs font-bold">
                  <span>{comp.label}</span>
                  <button
                    onClick={(e) => { e.stopPropagation(); removeComponent(comp.id); }}
                    className="text-slate-400 hover:text-rose-400 p-0.5 rounded"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>

                {/* Component specific visual badge */}
                {comp.type === 'solar' && (
                  <div className="text-[10px] space-y-0.5 font-mono text-blue-200/80">
                    <div>Voc: 6.2V | Isc: 0.65A</div>
                    <div className="text-amber-300 font-bold">P: 2.50 W</div>
                  </div>
                )}
                {comp.type === 'multimeter' && (
                  <div className="bg-slate-950 text-emerald-400 font-mono text-center text-sm py-1 rounded border border-amber-600">
                    4.98 V
                  </div>
                )}
                {comp.type === 'led' && (
                  <div className="flex items-center justify-center gap-1.5 text-[11px] text-emerald-300 font-bold bg-emerald-900/50 py-1 rounded">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
                    ACTIVE ON
                  </div>
                )}
                {comp.type === 'controller' && (
                  <div className="text-[10px] text-cyan-300 font-mono">
                    IN: 5.21V | OUT: 4.98V
                  </div>
                )}

                {/* Connection Pins */}
                <div className="flex justify-between items-center mt-2 pt-1 border-t border-slate-700/50 text-[10px]">
                  <button
                    onClick={(e) => { e.stopPropagation(); startWire(comp.id, 'pin1'); }}
                    className={`px-1.5 py-0.5 rounded font-mono ${wiringStart === `${comp.id}:pin1` ? 'bg-amber-500 text-black font-bold animate-pulse' : 'bg-slate-700 text-slate-200 hover:bg-sky-600'}`}
                  >
                    ● Pin+
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); startWire(comp.id, 'pin2'); }}
                    className={`px-1.5 py-0.5 rounded font-mono ${wiringStart === `${comp.id}:pin2` ? 'bg-amber-500 text-black font-bold animate-pulse' : 'bg-slate-700 text-slate-200 hover:bg-sky-600'}`}
                  >
                    Pin- ●
                  </button>
                </div>
              </div>
            );
          })}

          {/* SVG Canvas overlay for connecting wires */}
          <svg className="absolute inset-0 w-full h-full pointer-events-none z-10">
            {wires.map((wire) => {
              const fromComp = placedComponents.find(c => c.id === wire.from.split(':')[0]);
              const toComp = placedComponents.find(c => c.id === wire.to.split(':')[0]);
              if (!fromComp || !toComp) return null;

              const x1 = fromComp.x + (wire.from.includes('pin1') ? 25 : 95);
              const y1 = fromComp.y + 65;
              const x2 = toComp.x + (wire.to.includes('pin1') ? 25 : 95);
              const y2 = toComp.y + 65;

              // Bezier curve for jumper wire sag
              const mx = (x1 + x2) / 2;
              const my = Math.max(y1, y2) + 35;

              return (
                <g key={wire.id}>
                  <path
                    d={`M ${x1} ${y1} Q ${mx} ${my} ${x2} ${y2}`}
                    fill="none"
                    stroke={wire.color}
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    className="drop-shadow-md"
                  />
                  <circle cx={x1} cy={y1} r="3" fill="#ffffff" />
                  <circle cx={x2} cy={y2} r="3" fill="#ffffff" />
                </g>
              );
            })}
          </svg>

          {/* Instructions banner at bottom of breadboard */}
          <div className="text-center text-slate-500 text-[11px] font-medium border-t border-slate-200 pt-1">
            Tip: Click "● Pin+" on one component and "Pin- ●" on another to run colored jumper wires. Then click "Execute In 3D World" to test in real physics!
          </div>
        </div>
      </div>
    </div>
  );
}
