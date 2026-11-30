import React, { useState, useEffect, useRef } from 'react';
import { 
  X, Activity, Zap, Play, Pause, Download, Sliders, RefreshCw, 
  BarChart2, Maximize2, Gauge, Clock, Eye 
} from 'lucide-react';

export default function WaveformMonitorModal({
  isOpen,
  onClose,
  voltage = 4.98,
  current = 0.48,
  power = 2.39,
  isRunning = true
}) {
  const [signalType, setSignalType] = useState('dc'); // 'dc' | 'sine' | 'pwm' | 'triangle'
  const [timeDiv, setTimeDiv] = useState(10); // ms per division
  const [voltsDiv, setVoltsDiv] = useState(2); // V per division
  const [pwmDuty, setPwmDuty] = useState(50); // % duty cycle
  const [frequency, setFrequency] = useState(50); // Hz
  const [isFrozen, setIsFrozen] = useState(false);
  const [showCurrentTrace, setShowCurrentTrace] = useState(true);
  const [showPowerTrace, setShowPowerTrace] = useState(true);

  const canvasRef = useRef(null);
  const animFrameRef = useRef(null);
  const timeOffsetRef = useRef(0);

  // Compute live AC and signal statistics
  const vPeak = signalType === 'dc' ? voltage : voltage * 1.414;
  const vRms = signalType === 'dc' ? voltage : voltage;
  const vMin = signalType === 'dc' ? voltage : -voltage * 1.414;
  const iPeak = signalType === 'dc' ? current : current * 1.414;
  const iRms = signalType === 'dc' ? current : current;
  const periodMs = (1000 / frequency).toFixed(1);
  const resistance = current > 0 ? (voltage / current).toFixed(1) : '∞';

  // Real-time Oscilloscope Canvas Renderer
  useEffect(() => {
    if (!isOpen) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let running = true;

    const render = () => {
      if (!isFrozen && isRunning) {
        timeOffsetRef.current += 0.04;
      }

      const w = canvas.width;
      const h = canvas.height;
      const cy = h / 2;

      // 1. Light Graticule Background
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, w, h);

      // 2. Oscilloscope Grid (10 horizontal divs, 8 vertical divs)
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1;
      const xDiv = w / 10;
      const yDiv = h / 8;

      for (let x = 0; x <= w; x += xDiv) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }

      for (let y = 0; y <= h; y += yDiv) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      // Center crosshair axis
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, cy);
      ctx.lineTo(w, cy);
      ctx.moveTo(w / 2, 0);
      ctx.lineTo(w / 2, h);
      ctx.stroke();

      // Tick marks on center axes
      ctx.fillStyle = '#94a3b8';
      for (let x = 0; x <= w; x += xDiv / 5) {
        ctx.fillRect(x - 0.5, cy - 3, 1, 6);
      }
      for (let y = 0; y <= h; y += yDiv / 5) {
        ctx.fillRect(w / 2 - 3, y - 0.5, 6, 1);
      }

      // 3. Waveform Signal Generators
      const vScale = (yDiv / voltsDiv); // pixels per Volt
      const t = timeOffsetRef.current;

      const getVoltageAt = (phase) => {
        if (!isRunning) return 0;
        if (signalType === 'dc') {
          // Slight realistic noise on DC rail
          return voltage + Math.sin(phase * 15) * 0.02;
        } else if (signalType === 'sine') {
          return voltage * Math.sin(phase * 4);
        } else if (signalType === 'pwm') {
          const mod = (phase * 4) % (2 * Math.PI);
          return mod < (2 * Math.PI * (pwmDuty / 100)) ? voltage : 0;
        } else if (signalType === 'triangle') {
          const mod = (phase * 4) % (2 * Math.PI);
          const norm = mod / (2 * Math.PI);
          return voltage * (norm < 0.5 ? (norm * 4 - 1) : ((1 - norm) * 4 - 1));
        }
        return 0;
      };

      // Channel 1: Voltage V(t) (Green)
      ctx.beginPath();
      ctx.strokeStyle = '#16a34a';
      ctx.lineWidth = 2.5;

      for (let x = 0; x < w; x++) {
        const timeFactor = (x / w) * (10 / (timeDiv / 5));
        const val = getVoltageAt(t + timeFactor);
        const y = cy - val * vScale;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Channel 2: Current I(t) (Dark Slate)
      if (showCurrentTrace) {
        const iScale = (yDiv / (voltsDiv * 0.2));
        ctx.beginPath();
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 2;

        for (let x = 0; x < w; x++) {
          const timeFactor = (x / w) * (10 / (timeDiv / 5));
          const vVal = getVoltageAt(t + timeFactor);
          const iVal = current > 0 ? (vVal / (voltage || 1)) * current : 0;
          const y = cy - iVal * iScale;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      // Channel 3: Instantaneous Power P(t) (Muted Gray Dashed)
      if (showPowerTrace) {
        const pScale = (yDiv / (voltsDiv * 1.5));
        ctx.beginPath();
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 2]);

        for (let x = 0; x < w; x++) {
          const timeFactor = (x / w) * (10 / (timeDiv / 5));
          const vVal = getVoltageAt(t + timeFactor);
          const iVal = current > 0 ? (vVal / (voltage || 1)) * current : 0;
          const pVal = Math.max(0, vVal * iVal);
          const y = cy - pVal * pScale;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.setLineDash([]);
      }

      if (running) {
        animFrameRef.current = requestAnimationFrame(render);
      }
    };

    render();

    return () => {
      running = false;
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
      }
    };
  }, [isOpen, signalType, timeDiv, voltsDiv, pwmDuty, frequency, isFrozen, voltage, current, isRunning, showCurrentTrace, showPowerTrace]);

  if (!isOpen) return null;

  const handleExportCSV = () => {
    const rows = [
      ['Time_ms', 'Voltage_V', 'Current_A', 'Power_W'],
      ...Array.from({ length: 100 }, (_, i) => {
        const t = (i * 0.5).toFixed(2);
        const v = (signalType === 'dc' ? voltage : voltage * Math.sin(i * 0.2)).toFixed(3);
        const c = (current > 0 ? (v / (voltage || 1)) * current : 0).toFixed(3);
        const p = (v * c).toFixed(3);
        return [t, v, c, p];
      })
    ];

    const csvContent = 'data:text/csv;charset=utf-8,' + rows.map(e => e.join(',')).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `pivot_waveform_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/35 font-sans">
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-5xl h-[88vh] flex flex-col shadow-lg overflow-hidden text-slate-900">
        
        {/* Header */}
        <div className="bg-slate-50 border-b border-slate-200 px-5 py-3.5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-white border border-slate-200 text-slate-700 flex items-center justify-center font-bold text-sm">
              <Activity className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
                Detailed Real-Time Oscilloscope &amp; Waveform Analyzer
                <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${
                  isRunning
                    ? 'bg-green-100 text-green-900 border-green-300'
                    : 'bg-slate-100 text-slate-600 border-slate-200'
                }`}>
                  {isRunning ? 'LIVE 50Hz' : 'STANDBY'}
                </span>
              </h2>
              <p className="text-[11px] text-slate-500">
                Calibrated Signal Analysis • Dual-Channel Voltage &amp; Current Telemetry
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsFrozen(!isFrozen)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border cursor-pointer ${
                isFrozen 
                  ? 'bg-green-100 text-green-900 border-green-400' 
                  : 'bg-white text-slate-700 hover:bg-slate-100 border-slate-300'
              }`}
            >
              {isFrozen ? <Play className="w-3 h-3 fill-current" /> : <Pause className="w-3 h-3 fill-current" />}
              <span>{isFrozen ? 'Resume Trace' : 'Hold / Freeze'}</span>
            </button>

            <button
              onClick={handleExportCSV}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-green-100 hover:bg-green-200 text-green-900 border border-green-400 flex items-center gap-1.5 cursor-pointer"
              title="Download Waveform Telemetry Data (CSV)"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-200 cursor-pointer"
              title="Close Scope"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Oscilloscope Grid Screen & Controls Container */}
        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden min-h-0">
          
          {/* Main Scope Screen */}
          <div className="flex-1 relative bg-slate-50 p-2 flex flex-col min-h-0 overflow-hidden">
            {/* Legend Overlay at Top Left of Screen */}
            <div className="absolute top-4 left-4 z-20 flex flex-wrap items-center gap-2 text-[10px] font-mono font-bold select-none pointer-events-auto">
              <span className="flex items-center gap-1 px-2 py-0.5 rounded bg-green-100 border border-green-300 text-green-900">
                <span className="w-2 h-2 rounded-full bg-green-600" />
                CH1: V(t) [{voltsDiv}V/div]
              </span>
              <button 
                onClick={() => setShowCurrentTrace(!showCurrentTrace)}
                className={`flex items-center gap-1 px-2 py-0.5 rounded border cursor-pointer ${
                  showCurrentTrace 
                    ? 'bg-white border-slate-400 text-slate-900' 
                    : 'bg-white/70 border-slate-200 text-slate-400'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${showCurrentTrace ? 'bg-slate-700' : 'bg-slate-300'}`} />
                CH2: I(t)
              </button>
              <button 
                onClick={() => setShowPowerTrace(!showPowerTrace)}
                className={`flex items-center gap-1 px-2 py-0.5 rounded border cursor-pointer ${
                  showPowerTrace 
                    ? 'bg-white border-slate-400 text-slate-900' 
                    : 'bg-white/70 border-slate-200 text-slate-400'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${showPowerTrace ? 'bg-slate-500' : 'bg-slate-300'}`} />
                P(t) Instant Power
              </button>
              <span className="px-2 py-0.5 rounded bg-white border border-slate-300 text-slate-700">
                TB: {timeDiv}ms/div
              </span>
            </div>

            {/* Canvas */}
            <div className="flex-1 w-full h-full relative rounded-xl overflow-hidden border border-slate-300 bg-slate-50">
              <canvas
                ref={canvasRef}
                width={850}
                height={460}
                className="w-full h-full object-fill block"
              />
            </div>
          </div>

          {/* Right Control & Telemetry Panel */}
          <div className="w-full lg:w-84 bg-white border-t lg:border-t-0 lg:border-l border-slate-200 p-4 space-y-4 overflow-y-auto shrink-0">
            
            {/* Live Measurements Grid */}
            <div className="space-y-2">
              <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider font-mono">
                Precise Signal Telemetry
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200">
                  <div className="text-[10px] text-slate-500">V(Peak)</div>
                  <div className="text-base font-bold text-green-800 mt-0.5">{vPeak.toFixed(2)} V</div>
                </div>
                <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200">
                  <div className="text-[10px] text-slate-500">V(RMS)</div>
                  <div className="text-base font-bold text-slate-900 mt-0.5">{vRms.toFixed(2)} V</div>
                </div>
                <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200">
                  <div className="text-[10px] text-slate-500">I(RMS) Current</div>
                  <div className="text-base font-bold text-slate-900 mt-0.5">{iRms.toFixed(2)} A</div>
                </div>
                <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200">
                  <div className="text-[10px] text-slate-500">Power Dissipation</div>
                  <div className="text-base font-bold text-slate-900 mt-0.5">{power.toFixed(2)} W</div>
                </div>
                <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200">
                  <div className="text-[10px] text-slate-500">Loop Resistance</div>
                  <div className="text-sm font-bold text-slate-900 mt-0.5">{resistance} Ω</div>
                </div>
                <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200">
                  <div className="text-[10px] text-slate-500">Period (T)</div>
                  <div className="text-sm font-bold text-slate-900 mt-0.5">{periodMs} ms</div>
                </div>
              </div>
            </div>

            {/* Signal Waveform Generator Mode */}
            <div className="space-y-2">
              <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider font-mono">
                Signal Waveform Mode
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  { id: 'dc', label: 'DC Voltage Rail' },
                  { id: 'sine', label: 'AC Sine Wave 50Hz' },
                  { id: 'pwm', label: 'PWM Square Wave' },
                  { id: 'triangle', label: 'Triangle / Ripple' },
                ].map((s) => (
                  <button
                    key={s.id}
                    onClick={() => setSignalType(s.id)}
                    className={`py-2 px-2.5 rounded-lg text-xs font-semibold text-center border cursor-pointer ${
                      signalType === s.id
                        ? 'bg-green-100 text-green-900 font-bold border-green-400'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Scale Adjustments */}
            <div className="space-y-3 bg-slate-50 p-3 rounded-lg border border-slate-200 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-600 font-medium">Volts / Division</span>
                <span className="font-mono text-slate-900 font-bold">{voltsDiv} V/div</span>
              </div>
              <div className="flex gap-1">
                {[1, 2, 5, 10].map(v => (
                  <button
                    key={v}
                    onClick={() => setVoltsDiv(v)}
                    className={`flex-1 py-1 rounded text-[11px] font-mono font-bold border cursor-pointer ${
                      voltsDiv === v 
                        ? 'bg-green-100 text-green-900 border-green-400' 
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    {v}V
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-200">
                <span className="text-slate-600 font-medium">Timebase (Sweep)</span>
                <span className="font-mono text-slate-900 font-bold">{timeDiv} ms/div</span>
              </div>
              <div className="flex gap-1">
                {[2, 5, 10, 20].map(t => (
                  <button
                    key={t}
                    onClick={() => setTimeDiv(t)}
                    className={`flex-1 py-1 rounded text-[11px] font-mono font-bold border cursor-pointer ${
                      timeDiv === t 
                        ? 'bg-green-100 text-green-900 border-green-400' 
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    {t}ms
                  </button>
                ))}
              </div>

              {signalType === 'pwm' && (
                <div className="space-y-1 pt-2 border-t border-slate-200">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-600">PWM Duty Cycle</span>
                    <span className="font-mono text-slate-900 font-bold">{pwmDuty}%</span>
                  </div>
                  <input
                    type="range"
                    min="10"
                    max="90"
                    step="5"
                    value={pwmDuty}
                    onChange={(e) => setPwmDuty(Number(e.target.value))}
                    className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-green-600"
                  />
                </div>
              )}
            </div>

          </div>

        </div>

      </div>
    </div>
  );
}
