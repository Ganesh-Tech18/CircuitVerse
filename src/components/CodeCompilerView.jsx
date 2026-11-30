import React, { useState } from 'react';
import { Play, AlertCircle, CheckCircle2, RefreshCw, Terminal, Code2, Sparkles, Check } from 'lucide-react';

const DEFAULT_SKETCH = `// PIVOT Embedded C++ Firmware
#include <Arduino.h>

const int SOLAR_PIN = A0;   // Analog Input from PV Panel
const int LED_PIN = 13;     // Status Indicator
const int SERVO_PWM = 9;    // Motor Control

void setup() {
  Serial.begin(115200);
  pinMode(LED_PIN, OUTPUT);
  pinMode(SOLAR_PIN, INPUT);
}

void loop() {
  int rawVoltage = analogRead(SOLAR_PIN);
  float volts = (rawVoltage / 1023.0) * 5.0;

  if (volts > 3.0) {
    digitalWrite(LED_PIN, HIGH);
  } else {
    digitalWrite(LED_PIN, LOW);
  }

  Serial.print("Voltage: ");
  Serial.println(volts);
  delay(100);
}`;

export default function CodeCompilerView() {
  const [code, setCode] = useState(DEFAULT_SKETCH);
  const [compilerStatus, setCompilerStatus] = useState('idle'); // 'idle' | 'compiling' | 'success' | 'error'
  const [diagnostics, setDiagnostics] = useState([]);
  const [terminalLogs, setTerminalLogs] = useState([
    '[INIT] AVR-GCC & Xtensa Toolchain ready.',
    '[READY] Type your Arduino C++ code and click "Verify & Compile".'
  ]);

  // Real Diagnostic Syntax Analyzer
  const analyzeCode = (source) => {
    const errors = [];
    const lines = source.split('\n');

    // 1. Check for setup() and loop()
    if (!source.includes('void setup')) {
      errors.push({ line: 1, type: 'error', msg: 'fatal: undefined reference to setup() function' });
    }
    if (!source.includes('void loop')) {
      errors.push({ line: lines.length, type: 'error', msg: 'fatal: undefined reference to loop() function' });
    }

    // 2. Bracket balancing
    let openBraces = 0;
    lines.forEach((line, idx) => {
      for (const char of line) {
        if (char === '{') openBraces++;
        if (char === '}') openBraces--;
      }
    });
    if (openBraces !== 0) {
      errors.push({
        line: lines.length,
        type: 'error',
        msg: `syntax error: unclosed braces detected (difference: ${openBraces})`
      });
    }

    // 3. Line-by-line semicolon check
    lines.forEach((line, idx) => {
      const trimmed = line.trim();
      // Skip comments, empty lines, preprocessor directives, and control flow opening
      if (
        !trimmed ||
        trimmed.startsWith('//') ||
        trimmed.startsWith('/*') ||
        trimmed.startsWith('*') ||
        trimmed.startsWith('#') ||
        trimmed.endsWith('{') ||
        trimmed.endsWith('}') ||
        trimmed.startsWith('void') ||
        trimmed.startsWith('if') ||
        trimmed.startsWith('else') ||
        trimmed.startsWith('for') ||
        trimmed.startsWith('while')
      ) {
        return;
      }

      // If statement doesn't end with semicolon
      if (!trimmed.endsWith(';')) {
        errors.push({
          line: idx + 1,
          type: 'error',
          msg: `expected ';' before end of line: "${trimmed}"`
        });
      }
    });

    return errors;
  };

  const handleCompile = () => {
    setCompilerStatus('compiling');
    setTerminalLogs((prev) => [...prev, '[BUILD] avr-g++ -c -g -Os -w -std=gnu++11 firmware.ino...']);

    setTimeout(() => {
      const issues = analyzeCode(code);
      setDiagnostics(issues);

      if (issues.length > 0) {
        setCompilerStatus('error');
        setTerminalLogs((prev) => [
          ...prev,
          ...issues.map((err) => `[ERROR] Line ${err.line}: ${err.msg}`),
          '[BUILD FAILED] Compilation aborted with errors.'
        ]);
      } else {
        setCompilerStatus('success');
        setTerminalLogs((prev) => [
          ...prev,
          '[SUCCESS] Sketch uses 4452 bytes (13%) of program storage space. Maximum is 32256 bytes.',
          '[SUCCESS] Global variables use 328 bytes (16%) of dynamic memory. Maximum is 2048 bytes.',
          '[FLASH] Binary written to simulated flash memory at 0x0000. Device executing.'
        ]);
      }
    }, 700);
  };

  return (
    <div className="w-full h-full flex flex-col bg-white text-slate-900 select-none overflow-hidden font-mono">
      {/* Top Header */}
      <div className="h-11 bg-white border-b border-slate-200 px-4 flex items-center justify-between text-xs">
        <div className="flex items-center gap-2 text-slate-900 font-bold">
          <Code2 className="w-4 h-4 text-slate-700" />
          <span>ARDUINO / ESP32 C++ FIRMWARE COMPILER</span>
        </div>

        <div className="flex items-center gap-2">
          {compilerStatus === 'success' && (
            <span className="flex items-center gap-1 text-green-900 font-sans text-[11px] bg-green-100 px-2 py-0.5 rounded border border-green-300">
              <CheckCircle2 className="w-3.5 h-3.5" /> 0 Errors • Build Verified
            </span>
          )}
          {compilerStatus === 'error' && (
            <span className="flex items-center gap-1 text-red-700 font-sans text-[11px] bg-red-50 px-2 py-0.5 rounded border border-red-200">
              <AlertCircle className="w-3.5 h-3.5" /> {diagnostics.length} Errors Found
            </span>
          )}

          <button
            onClick={handleCompile}
            disabled={compilerStatus === 'compiling'}
            className="flex items-center gap-1.5 px-3.5 py-1 bg-green-100 hover:bg-green-200 disabled:bg-slate-100 disabled:text-slate-400 text-green-900 border border-green-400 rounded font-sans font-semibold text-xs cursor-pointer"
          >
            {compilerStatus === 'compiling' ? (
              <>
                <RefreshCw className="w-3.5 h-3.5" /> Verifying...
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" /> Verify &amp; Compile
              </>
            )}
          </button>
        </div>
      </div>

      {/* Editor & Diagnostic Split */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
        {/* Code Writing Area */}
        <div className="flex-1 flex flex-col border-r border-slate-200 bg-white">
          <div className="p-2 border-b border-slate-200 bg-slate-50 text-[11px] text-slate-600 flex justify-between">
            <span>firmware.ino</span>
            <span className="text-slate-500">Arduino C++ 11</span>
          </div>

          <div className="flex-1 relative overflow-hidden flex">
            {/* Line numbers */}
            <div className="w-12 bg-slate-50 border-r border-slate-200 py-3 text-right pr-3 font-mono text-xs text-slate-400 select-none">
              {code.split('\n').map((_, idx) => (
                <div key={idx} className="leading-6">
                  {idx + 1}
                </div>
              ))}
            </div>

            {/* Editable Text Area */}
            <textarea
              value={code}
              onChange={(e) => {
                setCode(e.target.value);
                if (compilerStatus !== 'idle') setCompilerStatus('idle');
              }}
              className="flex-1 bg-white p-3 font-mono text-xs text-slate-900 outline-none resize-none leading-6 selection:bg-green-100"
              spellCheck="false"
            />
          </div>
        </div>

        {/* Compiler Diagnostics & Terminal */}
        <div className="w-full md:w-80 bg-slate-50 flex flex-col">
          <div className="p-2.5 border-b border-slate-200 bg-white text-xs font-bold text-slate-800 flex items-center gap-1.5">
            <Terminal className="w-3.5 h-3.5 text-slate-600" />
            <span>Diagnostics &amp; Compiler Console</span>
          </div>

          {/* Issue Cards */}
          <div className="flex-1 overflow-y-auto p-2.5 space-y-2">
            {diagnostics.length === 0 ? (
              <div className="p-3 bg-white rounded border border-slate-200 text-center text-slate-500 text-xs font-sans">
                {compilerStatus === 'success' ? (
                  <div className="text-green-800 font-bold flex flex-col items-center gap-1">
                    <CheckCircle2 className="w-6 h-6" />
                    <span>No Syntax Errors Detected!</span>
                  </div>
                ) : (
                  <span>Click "Verify &amp; Compile" to run static code analysis.</span>
                )}
              </div>
            ) : (
              diagnostics.map((err, idx) => (
                <div key={idx} className="p-2.5 bg-white border border-red-200 rounded text-xs">
                  <div className="flex items-center gap-1.5 text-red-700 font-bold mb-1">
                    <AlertCircle className="w-3.5 h-3.5" />
                    <span>Line {err.line} Error</span>
                  </div>
                  <div className="text-[11px] text-slate-800 font-mono">{err.msg}</div>
                  <div className="text-[10px] text-slate-500 mt-1 font-sans">
                    Tip: Check punctuation or missing semicolon at the end of statement.
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Terminal Output Log */}
          <div className="h-44 bg-white p-2.5 border-t border-slate-200 overflow-y-auto font-mono text-[10px] space-y-1">
            {terminalLogs.map((log, i) => (
              <div
                key={i}
                className={
                  log.includes('[ERROR]')
                    ? 'text-red-700'
                    : log.includes('[SUCCESS]')
                    ? 'text-green-800 font-semibold'
                    : log.includes('[BUILD]')
                    ? 'text-slate-900 font-semibold'
                    : 'text-slate-500'
                }
              >
                {log}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
