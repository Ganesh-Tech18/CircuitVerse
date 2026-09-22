import React, { useState } from 'react';
import { Code, Play, Check, Terminal, RefreshCw } from 'lucide-react';

const INITIAL_CODE = `// ESP32 Dual-Axis Solar Tracker & Hazard Node
#include <ESP32Servo.h>

const int LDR_LEFT = 36;   // Analog Pin A0
const int LDR_RIGHT = 39;  // Analog Pin A1
const int GAS_MQ2 = 34;    // Analog Pin A2
const int SERVO_PIN = 18;  // PWM Actuator
const int BUZZER = 4;      // Alarm output
const int LED = 2;         // Status indicator

Servo trackerServo;
int currentPos = 90;       // Start at Zenith

void setup() {
  Serial.begin(115200);
  trackerServo.attach(SERVO_PIN);
  pinMode(BUZZER, OUTPUT);
  pinMode(LED, OUTPUT);
  trackerServo.write(currentPos);
}

void loop() {
  int valLeft = analogRead(LDR_LEFT);
  int valRight = analogRead(LDR_RIGHT);
  int gasPpm = analogRead(GAS_MQ2);

  // Closed-loop dynamic tracking
  int delta = valRight - valLeft;
  if (abs(delta) > 15) {
    if (delta > 0 && currentPos < 170) currentPos += 1;
    else if (delta < 0 && currentPos > 10) currentPos -= 1;
    trackerServo.write(currentPos);
  }

  // Safety Hazard Check
  if (gasPpm > 400) {
    digitalWrite(BUZZER, HIGH);
  } else {
    digitalWrite(BUZZER, LOW);
  }
  
  delay(50);
}`;

export default function CodeEditor() {
  const [code, setCode] = useState(INITIAL_CODE);
  const [isCompiling, setIsCompiling] = useState(false);
  const [logs, setLogs] = useState([
    '[SYSTEM] AVR8js / ESP32 Wasm core initialized.',
    '[SYSTEM] Ready. Firmware verified.'
  ]);

  const handleCompile = () => {
    setIsCompiling(true);
    setLogs((prev) => [...prev, '[COMPILER] Running xtensa-esp32-elf-g++ -O2...']);

    setTimeout(() => {
      setIsCompiling(false);
      setLogs((prev) => [
        ...prev,
        '[COMPILER] Compilation Successful! Memory used: 14.2% (186 KB)',
        '[FLASH] Firmware flashed to virtual MCU memory map at 0x10000.'
      ]);
    }, 1200);
  };

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-xl backdrop-blur-md flex flex-col gap-3 font-mono text-xs">
      <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
        <div className="flex items-center gap-2 text-slate-200">
          <Code className="w-4 h-4 text-amber-400" />
          <span className="font-bold tracking-wide">firmware.ino (C++ Arduino / ESP32)</span>
        </div>
        <button
          onClick={handleCompile}
          disabled={isCompiling}
          className="flex items-center gap-1.5 px-3 py-1 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-700 text-white rounded-lg transition font-sans font-semibold text-xs shadow-lg shadow-emerald-500/20"
        >
          {isCompiling ? (
            <>
              <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Compiling...
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5 fill-current" /> Compile & Flash
            </>
          )}
        </button>
      </div>

      {/* Code Textarea with IDE styling */}
      <div className="relative bg-slate-950 rounded-xl p-3 border border-slate-800/80 font-mono text-[11px] leading-relaxed text-slate-300 overflow-hidden">
        <textarea
          value={code}
          onChange={(e) => setCode(e.target.value)}
          rows={11}
          className="w-full bg-transparent resize-none outline-none font-mono text-slate-200 text-xs selection:bg-sky-500/30"
          spellCheck="false"
        />
      </div>

      {/* Compiler Terminal Output */}
      <div className="bg-black/80 rounded-xl p-2.5 border border-slate-800/90 flex flex-col gap-1 text-[10px]">
        <div className="flex items-center gap-1.5 text-slate-400 pb-1 border-b border-slate-800">
          <Terminal className="w-3 h-3 text-cyan-400" />
          <span>MCU Build Output & Serial Monitor (115200 bps)</span>
        </div>
        <div className="h-16 overflow-y-auto space-y-0.5 text-slate-400 font-mono">
          {logs.map((log, idx) => (
            <div
              key={idx}
              className={
                log.includes('Successful')
                  ? 'text-emerald-400 font-bold'
                  : log.includes('COMPILER')
                  ? 'text-cyan-300'
                  : 'text-slate-400'
              }
            >
              {log}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
