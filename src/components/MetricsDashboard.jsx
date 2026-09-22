import React from 'react';
import { Gauge, Zap, TrendingUp, SunMedium } from 'lucide-react';

export default function MetricsDashboard({ voltage, current, power, efficiency, history }) {
  // SVG points for mini oscilloscope
  const maxHistory = 20;
  const graphData = history.slice(-maxHistory);
  const minV = 0;
  const maxV = 6.0;

  const points = graphData
    .map((val, idx) => {
      const x = (idx / (maxHistory - 1)) * 260;
      const y = 60 - ((val - minV) / (maxV - minV)) * 50;
      return `${x},${Math.max(5, Math.min(55, y))}`;
    })
    .join(' ');

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-xl backdrop-blur-md flex flex-col gap-3">
      <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-emerald-400" />
          <h2 className="font-bold text-slate-100 text-xs tracking-wide uppercase">
            Real-Time Scope & Power Telemetry
          </h2>
        </div>
        <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
          Sample Rate: 20 Hz
        </span>
      </div>

      {/* Metric Stat Cards */}
      <div className="grid grid-cols-4 gap-2 text-center">
        <div className="bg-slate-950 p-2 rounded-xl border border-slate-800">
          <span className="text-[10px] text-slate-400 uppercase font-medium">Output Volts</span>
          <div className="text-sm font-bold font-mono text-amber-300">{voltage.toFixed(2)} V</div>
        </div>
        <div className="bg-slate-950 p-2 rounded-xl border border-slate-800">
          <span className="text-[10px] text-slate-400 uppercase font-medium">Load Current</span>
          <div className="text-sm font-bold font-mono text-cyan-300">{current.toFixed(1)} mA</div>
        </div>
        <div className="bg-slate-950 p-2 rounded-xl border border-slate-800">
          <span className="text-[10px] text-slate-400 uppercase font-medium">Power Gen</span>
          <div className="text-sm font-bold font-mono text-emerald-300">{power.toFixed(0)} mW</div>
        </div>
        <div className="bg-slate-950 p-2 rounded-xl border border-slate-800">
          <span className="text-[10px] text-slate-400 uppercase font-medium">Tracking Eff.</span>
          <div className="text-sm font-bold font-mono text-purple-300">{efficiency.toFixed(1)}%</div>
        </div>
      </div>

      {/* Mini Oscilloscope Waveform Display */}
      <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800 flex flex-col gap-1">
        <div className="flex justify-between text-[10px] text-slate-400 font-mono">
          <span>Waveform: Solar PV Voltage (t)</span>
          <span className="text-amber-300 font-bold">{voltage.toFixed(2)} V</span>
        </div>
        <div className="w-full h-16 bg-slate-900/60 rounded-lg overflow-hidden relative border border-slate-800/80 flex items-center">
          {/* Oscilloscope Grid Lines */}
          <div className="absolute inset-0 grid grid-cols-6 grid-rows-3 opacity-20 pointer-events-none">
            <div className="border-r border-b border-sky-400"></div>
            <div className="border-r border-b border-sky-400"></div>
            <div className="border-r border-b border-sky-400"></div>
            <div className="border-r border-b border-sky-400"></div>
            <div className="border-r border-b border-sky-400"></div>
            <div className="border-b border-sky-400"></div>
          </div>
          <svg className="w-full h-full" viewBox="0 0 260 60" preserveAspectRatio="none">
            <polyline
              fill="none"
              stroke="#38bdf8"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={points}
            />
          </svg>
        </div>
      </div>
    </div>
  );
}
