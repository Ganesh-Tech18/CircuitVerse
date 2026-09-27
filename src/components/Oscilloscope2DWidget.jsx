import React, { useState, useEffect, useRef } from 'react';
import { Activity, Minimize2, Maximize2, Zap, Play, Pause, Sun, Cloud, Thermometer, Sliders } from 'lucide-react';

export default function Oscilloscope2DWidget({
  voltage = 0.0,
  current = 0.0,
  isRunning = false,
  temperature = 32,
  sunlight = 800,
  activeWeather = 'Sunny'
}) {
  const [isMinimized, setIsMinimized] = useState(false);
  const [mode, setMode] = useState('compare'); // 'compare' | 'ch1' | 'ch2'
  const [voltsPerDiv, setVoltsPerDiv] = useState(2); // 1, 2, 5 V/div
  const [timebaseMs, setTimebaseMs] = useState(10); // 5, 10, 20 ms/div
  const [isFrozen, setIsFrozen] = useState(false);
  const [activeSignal, setActiveSignal] = useState('solar_dc'); // 'solar_dc' | 'ac_sine' | 'pwm'

  const canvasRef = useRef(null);
  const animationFrameRef = useRef(null);
  const timeRef = useRef(0);

  // Compute 2D Ideal vs 3D Real-World Values:
  // 2D Ideal assumes zero thermal loss and perfect nominal rating (e.g., 5.00 V steady DC)
  const idealVoltage = isRunning ? (activeSignal === 'ac_sine' ? 5.0 : (activeSignal === 'pwm' ? 3.3 : 5.00)) : 0.0;
  
  // 3D Physical includes real-world cyber-physical environmental parameters:
  // Thermal derating (-2mV/°C above 25°C), irradiance scaling (sunlight / 1000 W/m²), load impedance
  const thermalDerating = (temperature - 25) * 0.008;
  const irradianceFactor = Math.min(1.05, Math.max(0.2, sunlight / 1000));
  const realVoltage = isRunning 
    ? Math.max(0, (idealVoltage * (0.85 + 0.15 * irradianceFactor) - thermalDerating))
    : 0.0;

  const deltaV = realVoltage - idealVoltage;
  const deltaPercent = idealVoltage > 0 ? ((deltaV / idealVoltage) * 100).toFixed(1) : '0.0';

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || isMinimized) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let running = true;

    const render = () => {
      if (!isFrozen) {
        timeRef.current += 0.035;
      }
      const t = timeRef.current;
      const w = canvas.width;
      const h = canvas.height;

      // Dark CRT / Phosphor background
      ctx.fillStyle = '#05101a';
      ctx.fillRect(0, 0, w, h);

      // Phosphor Graticule Grid
      ctx.strokeStyle = '#0e3a43';
      ctx.lineWidth = 1;
      const numCols = 10;
      const numRows = 8;
      const colW = w / numCols;
      const rowH = h / numRows;

      for (let x = 0; x <= w; x += colW) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y <= h; y += rowH) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      // Center reference axes
      ctx.strokeStyle = '#1b6370';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.moveTo(w / 2, 0);
      ctx.lineTo(w / 2, h);
      ctx.stroke();

      const centerY = h / 2;
      const pixelsPerVolt = (rowH) / voltsPerDiv;

      // ── TRACE 1: 2D Theoretical Ideal Waveform (Bright Green Phosphor #22c55e) ──
      if (mode === 'compare' || mode === 'ch1') {
        ctx.beginPath();
        ctx.strokeStyle = '#22c55e';
        ctx.lineWidth = 2;
        ctx.shadowColor = '#22c55e';
        ctx.shadowBlur = 6;

        for (let x = 0; x < w; x++) {
          const sampleT = t + (x / w) * (timebaseMs / 2);
          let vSample = 0;

          if (isRunning) {
            if (activeSignal === 'solar_dc') {
              vSample = idealVoltage; // Pure theoretical flat DC
            } else if (activeSignal === 'ac_sine') {
              vSample = idealVoltage * Math.sin(sampleT * 4);
            } else if (activeSignal === 'pwm') {
              vSample = (Math.sin(sampleT * 6) > 0 ? idealVoltage : 0);
            }
          }

          const y = centerY - vSample * pixelsPerVolt;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.shadowBlur = 0;
      }

      // ── TRACE 2: 3D Real-World Cyber-Physical Telemetry (Cyan / Amber Phosphor #38bdf8) ──
      if (mode === 'compare' || mode === 'ch2') {
        ctx.beginPath();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.2;
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 8;

        for (let x = 0; x < w; x++) {
          const sampleT = t + (x / w) * (timebaseMs / 2);
          let vSample = 0;

          if (isRunning) {
            // Realistic ripple + noise from solar radiation & thermal fluctuations
            const microNoise = (Math.sin(sampleT * 37) * 0.04) + (Math.cos(sampleT * 79) * 0.02);
            if (activeSignal === 'solar_dc') {
              vSample = realVoltage + microNoise;
            } else if (activeSignal === 'ac_sine') {
              vSample = realVoltage * Math.sin(sampleT * 4) + microNoise;
            } else if (activeSignal === 'pwm') {
              // Rise/fall RC time-constant slew
              const rawPwm = Math.sin(sampleT * 6);
              const slew = (Math.sin(sampleT * 24) * 0.08);
              vSample = (rawPwm > 0 ? realVoltage : 0) + slew;
            }
          }

          const y = centerY - vSample * pixelsPerVolt;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.shadowBlur = 0;
      }

      if (running) {
        animationFrameRef.current = requestAnimationFrame(render);
      }
    };

    render();

    return () => {
      running = false;
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isMinimized, isFrozen, mode, voltsPerDiv, timebaseMs, isRunning, idealVoltage, realVoltage, activeSignal]);

  return (
    <div 
      className="absolute bottom-3 right-3 z-40 bg-[#09111e]/95 border border-white/30 rounded-2xl shadow-[0_12px_35px_rgba(0,0,0,0.85)] backdrop-blur-md overflow-hidden font-sans select-none animate-fade-in"
      style={{ width: isMinimized ? 'auto' : '340px' }}
    >
      {/* Instrument Header */}
      <div className="px-3 py-2 bg-[#0d1829] border-b border-white/20 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#10b981] animate-pulse" />
          <span className="font-extrabold text-xs text-white tracking-wide">2D CRO OSCILLOSCOPE</span>
          <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-white/10 text-slate-300 border border-white/20">
            {isRunning ? 'ACTIVE ⚡' : 'STANDBY'}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setIsFrozen(!isFrozen)}
            className={`p-1 rounded text-xs transition ${isFrozen ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40' : 'text-slate-400 hover:text-white'}`}
            title={isFrozen ? 'Resume Sweep' : 'Hold / Freeze'}
          >
            {isFrozen ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
          </button>
          <button
            onClick={() => setIsMinimized(!isMinimized)}
            className="p-1 rounded text-slate-400 hover:text-white transition"
            title={isMinimized ? 'Expand CRO' : 'Minimize CRO'}
          >
            {isMinimized ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Minimized Pill View */}
      {isMinimized && (
        <div 
          onClick={() => setIsMinimized(false)}
          className="p-2.5 flex items-center gap-3 cursor-pointer hover:bg-white/5 transition"
        >
          <div className="flex items-center gap-1.5 text-xs font-mono">
            <span className="text-emerald-400 font-bold">2D: {idealVoltage.toFixed(2)}V</span>
            <span className="text-slate-500">|</span>
            <span className="text-sky-400 font-bold">3D: {realVoltage.toFixed(2)}V</span>
            <span className={`text-[10px] px-1 rounded ${Number(deltaPercent) < 0 ? 'bg-rose-500/20 text-rose-300' : 'bg-emerald-500/20 text-emerald-300'}`}>
              {deltaPercent}%
            </span>
          </div>
          <span className="text-[10px] text-slate-400 underline">Expand ↗</span>
        </div>
      )}

      {/* Expanded Full Instrument Panel */}
      {!isMinimized && (
        <div className="p-3 space-y-2.5">
          {/* CRT Screen Frame */}
          <div className="relative rounded-xl overflow-hidden border-2 border-slate-700 shadow-inner bg-black">
            <canvas
              ref={canvasRef}
              width={316}
              height={140}
              className="w-full h-[140px] block"
            />
            
            {/* On-Screen Watermark & Channel Legends */}
            <div className="absolute top-1.5 left-2 flex items-center gap-2 pointer-events-none">
              <span className="text-[9px] font-mono font-bold text-emerald-400 bg-slate-900/80 px-1 rounded border border-emerald-500/30">
                CH1: 2D Ideal ({idealVoltage.toFixed(2)}V)
              </span>
              <span className="text-[9px] font-mono font-bold text-sky-400 bg-slate-900/80 px-1 rounded border border-sky-500/30">
                CH2: 3D Physical ({realVoltage.toFixed(2)}V)
              </span>
            </div>

            <div className="absolute bottom-1 right-2 text-[8px] font-mono text-slate-500 pointer-events-none">
              {voltsPerDiv}V/div • {timebaseMs}ms/div
            </div>
          </div>

          {/* 2D vs 3D Real-World Comparison Box */}
          <div className="p-2 rounded-xl bg-[#070b14] border border-[#1a253c] text-xs font-mono space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-400">Cyber-Physical Delta:</span>
              <span className={`font-bold px-1.5 py-0.2 rounded border ${
                Number(deltaPercent) < 0 
                  ? 'bg-rose-500/15 text-rose-300 border-rose-500/30' 
                  : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
              }`}>
                Δ {deltaV >= 0 ? '+' : ''}{deltaV.toFixed(2)} V ({deltaPercent}%)
              </span>
            </div>

            <div className="text-[10px] text-slate-400 flex items-center justify-between pt-0.5 border-t border-[#131c31]">
              <div className="flex items-center gap-1.5">
                <Thermometer className="w-3 h-3 text-amber-400" />
                <span>{temperature}°C Thermal Drift</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Sun className="w-3 h-3 text-yellow-400" />
                <span>{sunlight} W/m²</span>
              </div>
            </div>
          </div>

          {/* Controls Bar */}
          <div className="flex items-center justify-between gap-1.5 pt-1 text-[10px]">
            {/* Mode Selector */}
            <div className="flex rounded-lg bg-[#070b14] border border-[#1a253c] p-0.5">
              {[
                { id: 'compare', label: 'Compare' },
                { id: 'ch1', label: '2D' },
                { id: 'ch2', label: '3D' }
              ].map((m) => (
                <button
                  key={m.id}
                  onClick={() => setMode(m.id)}
                  className={`px-2 py-0.5 rounded text-[10px] font-semibold transition ${
                    mode === m.id ? 'bg-white text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {/* Signal Type */}
            <div className="flex rounded-lg bg-[#070b14] border border-[#1a253c] p-0.5">
              {[
                { id: 'solar_dc', label: 'DC' },
                { id: 'ac_sine', label: 'AC' },
                { id: 'pwm', label: 'PWM' }
              ].map((s) => (
                <button
                  key={s.id}
                  onClick={() => setActiveSignal(s.id)}
                  className={`px-1.5 py-0.5 rounded text-[10px] font-semibold transition ${
                    activeSignal === s.id ? 'bg-emerald-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            {/* Volts/Div Toggle */}
            <button
              onClick={() => setVoltsPerDiv((prev) => (prev === 1 ? 2 : prev === 2 ? 5 : 1))}
              className="px-2 py-1 rounded-lg bg-[#070b14] hover:bg-[#131c31] border border-[#1a253c] text-slate-300 font-mono text-[10px] font-bold"
              title="Toggle Volts/Div"
            >
              {voltsPerDiv}V/div
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
