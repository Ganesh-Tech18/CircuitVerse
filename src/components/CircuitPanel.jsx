import React, { useState } from 'react';
import { Cpu, Zap, Activity, Usb, CheckCircle2, ShieldAlert } from 'lucide-react';

export default function CircuitPanel({
  ldrLeft,
  ldrRight,
  servoAngle,
  gasLevel,
  buzzerActive,
  ledStatus,
  hilConnected,
  setHilConnected
}) {
  const [selectedMcu, setSelectedMcu] = useState('ESP32');

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl backdrop-blur-md flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <Cpu className="w-5 h-5 text-emerald-400" />
          <h2 className="font-bold text-slate-100 text-sm tracking-wide uppercase">
            Virtual MCU & Pin Monitor
          </h2>
        </div>
        <div className="flex gap-1 bg-slate-800 p-0.5 rounded-lg text-xs font-mono">
          <button
            onClick={() => setSelectedMcu('ESP32')}
            className={`px-2 py-0.5 rounded ${selectedMcu === 'ESP32' ? 'bg-emerald-500 text-slate-950 font-bold' : 'text-slate-400'}`}
          >
            ESP32
          </button>
          <button
            onClick={() => setSelectedMcu('Arduino')}
            className={`px-2 py-0.5 rounded ${selectedMcu === 'Arduino' ? 'bg-cyan-500 text-slate-950 font-bold' : 'text-slate-400'}`}
          >
            Arduino Uno
          </button>
        </div>
      </div>

      {/* Breadboard & MCU Pin Status Cards */}
      <div className="grid grid-cols-2 gap-2 text-xs">
        {/* ADC A0: LDR Left */}
        <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-800 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-[11px]">
            <span>PIN 36 (A0)</span>
            <span className="text-amber-400 font-mono">Analog In</span>
          </div>
          <div className="my-1">
            <span className="text-slate-300 font-medium">LDR Left</span>
            <div className="text-base font-bold font-mono text-amber-300">{ldrLeft} <span className="text-[10px] text-slate-500 font-normal">ADC</span></div>
          </div>
          <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
            <div className="bg-amber-400 h-full transition-all duration-200" style={{ width: `${(ldrLeft / 1023) * 100}%` }} />
          </div>
        </div>

        {/* ADC A1: LDR Right */}
        <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-800 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-[11px]">
            <span>PIN 39 (A1)</span>
            <span className="text-amber-400 font-mono">Analog In</span>
          </div>
          <div className="my-1">
            <span className="text-slate-300 font-medium">LDR Right</span>
            <div className="text-base font-bold font-mono text-amber-300">{ldrRight} <span className="text-[10px] text-slate-500 font-normal">ADC</span></div>
          </div>
          <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
            <div className="bg-amber-400 h-full transition-all duration-200" style={{ width: `${(ldrRight / 1023) * 100}%` }} />
          </div>
        </div>

        {/* PWM D18: Servo Output */}
        <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-800 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-[11px]">
            <span>PIN 18 (PWM)</span>
            <span className="text-cyan-400 font-mono">Actuator</span>
          </div>
          <div className="my-1">
            <span className="text-slate-300 font-medium">Servo Motor</span>
            <div className="text-base font-bold font-mono text-cyan-300">{servoAngle.toFixed(0)}° <span className="text-[10px] text-slate-500 font-normal">Pos</span></div>
          </div>
          <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
            <div className="bg-cyan-400 h-full transition-all duration-200" style={{ width: `${(servoAngle / 180) * 100}%` }} />
          </div>
        </div>

        {/* ADC A2: Gas Sensor */}
        <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-800 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-[11px]">
            <span>PIN 34 (A2)</span>
            <span className="text-rose-400 font-mono">MQ-2 In</span>
          </div>
          <div className="my-1">
            <span className="text-slate-300 font-medium">Gas Sensor</span>
            <div className={`text-base font-bold font-mono ${gasLevel > 400 ? 'text-rose-400' : 'text-emerald-400'}`}>
              {gasLevel} <span className="text-[10px] text-slate-500 font-normal">PPM</span>
            </div>
          </div>
          <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
            <div className={`h-full transition-all duration-200 ${gasLevel > 400 ? 'bg-rose-500' : 'bg-emerald-500'}`} style={{ width: `${(gasLevel / 1000) * 100}%` }} />
          </div>
        </div>
      </div>

      {/* Actuator Status Indicators */}
      <div className="flex items-center justify-between bg-slate-950/80 p-3 rounded-xl border border-slate-800 text-xs">
        <div className="flex items-center gap-2">
          <div className={`w-3 h-3 rounded-full ${ledStatus ? 'bg-emerald-400 shadow-md shadow-emerald-400/50' : 'bg-slate-700'}`} />
          <span className="text-slate-300">D2 Status LED: <span className="font-mono text-emerald-400 font-bold">{ledStatus ? 'BLINKING' : 'OFF'}</span></span>
        </div>
        <div className="flex items-center gap-2">
          <div className={`w-3 h-3 rounded-full ${buzzerActive ? 'bg-rose-500 animate-ping' : 'bg-slate-700'}`} />
          <span className="text-slate-300">D4 Buzzer Alarm: <span className={`font-mono font-bold ${buzzerActive ? 'text-rose-400' : 'text-slate-500'}`}>{buzzerActive ? 'ALARM ON' : 'SILENT'}</span></span>
        </div>
      </div>

      {/* Hardware-in-the-Loop Bridge Box (Matches Slide 3) */}
      <div className="border border-sky-500/30 bg-sky-950/20 rounded-xl p-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className={`p-2 rounded-lg ${hilConnected ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-slate-800 text-slate-400'}`}>
            <Usb className="w-4 h-4" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
              Hardware-in-the-Loop (HIL)
              {hilConnected && <span className="bg-emerald-500/20 text-emerald-400 text-[10px] px-1.5 py-0.2 rounded font-mono font-normal">COM3 : 115200</span>}
            </div>
            <p className="text-[11px] text-slate-400">
              {hilConnected ? 'Real ESP32 driving simulation models in real-time' : 'Simulate physical ESP32 via USB serial bridge'}
            </p>
          </div>
        </div>
        <button
          onClick={() => setHilConnected(!hilConnected)}
          className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
            hilConnected
              ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
              : 'bg-slate-800 hover:bg-slate-700 text-sky-400 border border-sky-500/30'
          }`}
        >
          {hilConnected ? 'Disconnect' : 'Connect USB'}
        </button>
      </div>
    </div>
  );
}
