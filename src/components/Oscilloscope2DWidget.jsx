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

      // Light laboratory oscilloscope background
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, w, h);

      // Subtle Graticule Grid
      ctx.strokeStyle = '#e2e8f0';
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
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.moveTo(w / 2, 0);
      ctx.lineTo(w / 2, h);
      ctx.stroke();

      const centerY = h / 2;
      const pixelsPerVolt = (rowH) / voltsPerDiv;

      // ── TRACE 1: 2D Theoretical Ideal Waveform (Clean Green #16a34a) ──
      if (mode === 'compare' || mode === 'ch1') {
        ctx.beginPath();
        ctx.strokeStyle = '#16a34a';
        ctx.lineWidth = 2;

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
      }

      // ── TRACE 2: 3D Real-World Cyber-Physical Telemetry (Dark Slate #334155) ──
      if (mode === 'compare' || mode === 'ch2') {
        ctx.beginPath();
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 2;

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
      className="absolute bottom-3 right-3 z-40 bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden font-sans select-none"
      style={{ width: isMinimized ? 'auto' : '340px' }}
    >
      {/* Instrument Header */}
      <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full ${isRunning ? 'bg-green-600' : 'bg-slate-400'}`} />
          <span className="font-bold text-xs text-slate-900 tracking-wide">2D CRO OSCILLOSCOPE</span>
          <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-white text-slate-600 border border-slate-200">
            {isRunning ? 'ACTIVE' : 'STANDBY'}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setIsFrozen(!isFrozen)}
            className={`p-1 rounded text-xs cursor-pointer ${isFrozen ? 'bg-green-100 text-green-900 border border-green-300' : 'text-slate-500 hover:text-slate-900'}`}
            title={isFrozen ? 'Resume Sweep' : 'Hold / Freeze'}
          >
            {isFrozen ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
          </button>
          <button
            onClick={() => setIsMinimized(!isMinimized)}
            className="p-1 rounded text-slate-500 hover:text-slate-900 cursor-pointer"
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
          className="p-2.5 flex items-center gap-3 cursor-pointer hover:bg-slate-50"
        >
          <div className="flex items-center gap-1.5 text-xs font-mono">
            <span className="text-green-800 font-bold">2D: {idealVoltage.toFixed(2)}V</span>
            <span className="text-slate-300">|</span>
            <span className="text-slate-700 font-bold">3D: {realVoltage.toFixed(2)}V</span>
            <span className="text-[10px] px-1 rounded bg-slate-100 text-slate-700 border border-slate-200">
              {deltaPercent}%
            </span>
          </div>
          <span className="text-[10px] text-slate-500 underline">Expand</span>
        </div>
      )}

      {/* Expanded Full Instrument Panel */}
      {!isMinimized && (
        <div className="p-3 space-y-2.5">
          {/* Scope Screen Frame */}
          <div className="relative rounded-lg overflow-hidden border border-slate-300 bg-slate-50">
            <canvas
              ref={canvasRef}
              width={316}
              height={140}
              className="w-full h-[140px] block"
            />
            
            {/* On-Screen Watermark & Channel Legends */}
            <div className="absolute top-1.5 left-2 flex items-center gap-2 pointer-events-none">
              <span className="text-[9px] font-mono font-bold text-green-900 bg-green-100 px-1.5 rounded border border-green-300">
                CH1: 2D Ideal ({idealVoltage.toFixed(2)}V)
              </span>
              <span className="text-[9px] font-mono font-bold text-slate-800 bg-white px-1.5 rounded border border-slate-300">
                CH2: 3D Physical ({realVoltage.toFixed(2)}V)
              </span>
            </div>

            <div className="absolute bottom-1 right-2 text-[8px] font-mono text-slate-500 pointer-events-none">
              {voltsPerDiv}V/div • {timebaseMs}ms/div
            </div>
          </div>

          {/* 2D vs 3D Real-World Comparison Box */}
          <div className="p-2 rounded-lg bg-slate-50 border border-slate-200 text-xs font-mono space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-600">Cyber-Physical Delta:</span>
              <span className={`font-bold px-1.5 py-0.2 rounded border ${
                Number(deltaPercent) < 0 
                  ? 'bg-red-50 text-red-700 border-red-200' 
                  : 'bg-green-100 text-green-900 border-green-300'
              }`}>
                Δ {deltaV >= 0 ? '+' : ''}{deltaV.toFixed(2)} V ({deltaPercent}%)
              </span>
            </div>

            <div className="text-[10px] text-slate-600 flex items-center justify-between pt-0.5 border-t border-slate-200">
              <div className="flex items-center gap-1.5">
                <Thermometer className="w-3 h-3 text-slate-500" />
                <span>{temperature}°C Thermal Drift</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Sun className="w-3 h-3 text-slate-500" />
                <span>{sunlight} W/m²</span>
              </div>
            </div>
          </div>

          {/* Controls Bar */}
          <div className="flex items-center justify-between gap-1.5 pt-1 text-[10px]">
            {/* Mode Selector */}
            <div className="flex rounded-lg bg-slate-100 border border-slate-200 p-0.5 gap-0.5">
              {[
                { id: 'compare', label: 'Compare' },
                { id: 'ch1', label: '2D' },
                { id: 'ch2', label: '3D' }
              ].map((m) => (
                <button
                  key={m.id}
                  onClick={() => setMode(m.id)}
                  className={`px-2 py-0.5 rounded text-[10px] font-semibold border cursor-pointer ${
                    mode === m.id ? 'bg-green-100 text-green-900 border-green-400' : 'bg-transparent text-slate-600 border-transparent hover:text-slate-900'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {/* Signal Type */}
            <div className="flex rounded-lg bg-slate-100 border border-slate-200 p-0.5 gap-0.5">
              {[
                { id: 'solar_dc', label: 'DC' },
                { id: 'ac_sine', label: 'AC' },
                { id: 'pwm', label: 'PWM' }
              ].map((s) => (
                <button
                  key={s.id}
                  onClick={() => setActiveSignal(s.id)}
                  className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border cursor-pointer ${
                    activeSignal === s.id ? 'bg-green-100 text-green-900 border-green-400' : 'bg-transparent text-slate-600 border-transparent hover:text-slate-900'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            {/* Volts/Div Toggle */}
            <button
              onClick={() => setVoltsPerDiv((prev) => (prev === 1 ? 2 : prev === 2 ? 5 : 1))}
              className="px-2 py-1 rounded-lg bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 font-mono text-[10px] font-bold cursor-pointer"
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
