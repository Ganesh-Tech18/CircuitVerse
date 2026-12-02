import React, { useMemo } from 'react';
import { Activity, Trash2, Pause, Play } from 'lucide-react';

const CHANNEL_COLORS = ['#16a34a', '#2563eb', '#dc2626', '#d97706', '#9333ea'];

export function parseSerialPlotValues(line = '') {
  const labeledMatches = [...String(line).matchAll(/([A-Za-z_][A-Za-z0-9_]{0,16})\s*[:=]\s*(-?\d+(?:\.\d+)?)/g)];
  if (labeledMatches.length > 0) {
    const out = {};
    labeledMatches.forEach((m) => {
      const val = Number(m[2]);
      if (Number.isFinite(val)) out[m[1]] = val;
    });
    return out;
  }

  const parts = String(line)
    .trim()
    .split(/[\s,;]+/)
    .map((p) => Number(p))
    .filter((n) => Number.isFinite(n));

  if (parts.length > 0 && parts.length <= 5) {
    const out = {};
    parts.forEach((val, idx) => {
      out[`CH${idx + 1}`] = val;
    });
    return out;
  }
  return null;
}

export default function SerialPlotterPanel({
  samples = [],
  paused = false,
  onTogglePause,
  onClear
}) {
  const { channels, minVal, maxVal } = useMemo(() => {
    const keySet = new Set();
    let minV = Infinity;
    let maxV = -Infinity;

    samples.forEach((s) => {
      Object.entries(s.values || {}).forEach(([k, v]) => {
        keySet.add(k);
        if (v < minV) minV = v;
        if (v > maxV) maxV = v;
      });
    });

    if (!Number.isFinite(minV) || !Number.isFinite(maxV)) {
      minV = 0;
      maxV = 100;
    } else if (minV === maxV) {
      minV -= 1;
      maxV += 1;
    }

    return {
      channels: Array.from(keySet).slice(0, 5),
      minVal: minV,
      maxVal: maxV
    };
  }, [samples]);

  const width = 420;
  const height = 190;
  const pad = 16;

  return (
    <div className="h-full flex flex-col bg-white p-2.5">
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200">
        <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-800">
          <Activity className="w-3.5 h-3.5 text-green-700" />
          <span>Live Serial Plotter</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={onTogglePause}
            className="px-2 py-1 rounded bg-white hover:bg-slate-100 border border-slate-300 text-[10px] font-semibold text-slate-700 flex items-center gap-1 cursor-pointer"
          >
            {paused ? <Play className="w-3 h-3 text-green-700" /> : <Pause className="w-3 h-3" />}
            <span>{paused ? 'Resume' : 'Pause'}</span>
          </button>
          <button
            onClick={onClear}
            className="p-1 rounded bg-white hover:bg-slate-100 border border-slate-300 text-slate-500 hover:text-red-700 cursor-pointer"
            title="Clear Plotter Data"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      </div>

      {samples.length === 0 || channels.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center p-4 text-slate-500 text-[11px]">
          <Activity className="w-6 h-6 text-slate-300 mb-1.5" />
          <div className="font-semibold text-slate-700">Waiting for numeric Serial output</div>
          <div className="text-[10px] text-slate-500 mt-1">
            Print values like <code className="px-1 bg-slate-100 rounded">temp:28.4,hum:61</code> or CSV numbers over Serial to graph live waveforms.
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col pt-2 min-h-0">
          <div className="flex flex-wrap gap-2 mb-1.5">
            {channels.map((ch, idx) => {
              const latest = samples[samples.length - 1]?.values?.[ch];
              return (
                <span
                  key={ch}
                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-slate-200 bg-slate-50 text-[10px] font-mono"
                >
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: CHANNEL_COLORS[idx % CHANNEL_COLORS.length] }} />
                  <span className="font-bold text-slate-800">{ch}:</span>
                  <span className="text-slate-600">{latest !== undefined ? latest : '—'}</span>
                </span>
              );
            })}
          </div>

          <div className="flex-1 border border-slate-200 rounded-lg bg-slate-50 p-1 min-h-0">
            <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full">
              {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                const y = pad + t * (height - pad * 2);
                const labelVal = (maxVal - t * (maxVal - minVal)).toFixed(1);
                return (
                  <g key={t}>
                    <line x1={pad} y1={y} x2={width - pad} y2={y} stroke="#e2e8f0" strokeWidth="1" />
                    <text x={pad + 2} y={y - 2} fontSize="8" fill="#64748b" fontFamily="monospace">
                      {labelVal}
                    </text>
                  </g>
                );
              })}

              {channels.map((ch, cIdx) => {
                const pts = samples
                  .map((s, i) => {
                    const v = s.values?.[ch];
                    if (v === undefined) return null;
                    const x = pad + (samples.length <= 1 ? 0 : (i / (samples.length - 1)) * (width - pad * 2));
                    const y = pad + (1 - (v - minVal) / (maxVal - minVal)) * (height - pad * 2);
                    return `${x.toFixed(1)},${y.toFixed(1)}`;
                  })
                  .filter(Boolean)
                  .join(' ');
                return (
                  <polyline
                    key={ch}
                    fill="none"
                    stroke={CHANNEL_COLORS[cIdx % CHANNEL_COLORS.length]}
                    strokeWidth="2"
                    points={pts}
                  />
                );
              })}
            </svg>
          </div>
        </div>
      )}
    </div>
  );
}
