import React, { useState, useEffect, useRef } from 'react';
import { 
  X, Usb, Cpu, Zap, Activity, Terminal, Copy, Check, RefreshCw, 
  Play, Square, AlertCircle, ArrowDownUp, ShieldCheck, HelpCircle, 
  ExternalLink, ChevronRight, Sliders
} from 'lucide-react';
import { WebSerialBridge } from '../engine/WebSerialBridge';

export default function HardwareInTheLoopModal({
  isOpen = false,
  onClose = null,
  placedComponents = [],
  setPlacedComponents = null,
  wires = [],
  setWires = null,
  telemetry = {}
}) {
  const [bridge] = useState(() => new WebSerialBridge());
  const [connectionStatus, setConnectionStatus] = useState('disconnected'); // 'disconnected' | 'connecting' | 'connected'
  const [deviceInfo, setDeviceInfo] = useState(null);
  const [baudRate, setBaudRate] = useState(115200);
  const [boardType, setBoardType] = useState('arduino_uno'); // 'arduino_uno' | 'esp32'
  const [activeTab, setActiveTab] = useState('sync'); // 'sync' | 'terminal' | 'firmware'
  
  // Real-time telemetry from physical hardware
  const [pinStates, setPinStates] = useState({
    a0: 512,
    a1: 0,
    d2: 0,
    d13: 0,
    temp: 27.2,
    hum: 58.0,
    volt: 2.50
  });

  // Terminal Logs
  const [logs, setLogs] = useState([]);
  const [terminalInput, setTerminalInput] = useState('');
  const [autoScroll, setAutoScroll] = useState(true);
  const [copiedCode, setCopiedCode] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  
  const terminalEndRef = useRef(null);

  // Setup Bridge callbacks
  useEffect(() => {
    bridge.onStatusChange = (status, info) => {
      setConnectionStatus(status);
      setDeviceInfo(info);
      if (status === 'connected') {
        setErrorMessage('');
        addLog(`[SYSTEM] USB Serial Port Connected @ ${info.baudRate} Baud (${info.usbVendorId || 'USB Device'})`);
      } else if (status === 'disconnected') {
        addLog(`[SYSTEM] Serial Port Disconnected.`);
      }
    };

    bridge.onDataReceived = (packet, rawLine) => {
      addLog(`[RX] ${rawLine}`);
      setPinStates((prev) => ({
        ...prev,
        ...packet
      }));
    };

    bridge.onDataSent = (cmd) => {
      addLog(`[TX] ${cmd}`);
    };

    bridge.onError = (err) => {
      setErrorMessage(err.message || 'Serial Communication Error');
      addLog(`[ERROR] ${err.message}`);
    };

    return () => {
      bridge.disconnect();
    };
  }, [bridge]);

  // Auto-scroll terminal
  useEffect(() => {
    if (autoScroll && terminalEndRef.current) {
      terminalEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs, autoScroll]);

  const addLog = (text) => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs((prev) => [...prev.slice(-150), { timestamp, text }]);
  };

  const handleConnectUSB = async () => {
    try {
      setErrorMessage('');
      await bridge.connect({ baudRate });
    } catch (err) {
      setErrorMessage(err.message || 'Failed to open serial port. Ensure your Arduino is plugged in.');
    }
  };

  const handleDisconnectUSB = async () => {
    await bridge.disconnect();
  };

  const handleStartSimulatedHardware = () => {
    setErrorMessage('');
    bridge.startSimulationMode({ boardType, baudRate });
  };

  const handleSendTerminal = (e) => {
    e?.preventDefault();
    if (!terminalInput.trim()) return;
    bridge.send(terminalInput.trim());
    setTerminalInput('');
  };

  const handleToggleDigitalPin = (pin, currentVal) => {
    const nextVal = currentVal ? 0 : 1;
    bridge.send({ [pin]: nextVal });
    setPinStates((prev) => ({ ...prev, [pin]: nextVal }));
  };

  // Arduino C++ Firmware Sketch template
  const arduinoSketch = `// =====================================================================
// PIVOT — HARDWARE-IN-THE-LOOP (HIL) FIRMWARE
// Compatible with: Arduino Uno / Nano / Mega / ESP32 DevKit
// =====================================================================

#define LED_PIN 13
#define SENSOR_PIN A0
#define BUTTON_PIN 2

void setup() {
  Serial.begin(115200);
  pinMode(LED_PIN, OUTPUT);
  pinMode(BUTTON_PIN, INPUT_PULLUP);
}

void loop() {
  // 1. Read Physical Hardware Inputs
  int potValue = analogRead(SENSOR_PIN);
  int buttonState = digitalRead(BUTTON_PIN) == LOW ? 1 : 0;
  float voltage = (potValue * 5.0) / 1023.0;

  // 2. Stream Telemetry to PIVOT Virtual World via USB
  Serial.print("{\\"a0\\":");
  Serial.print(potValue);
  Serial.print(",\\"volt\\":");
  Serial.print(voltage, 2);
  Serial.print(",\\"d2\\":");
  Serial.print(buttonState);
  Serial.println("}");

  // 3. Process Commands from PIVOT Virtual World
  if (Serial.available()) {
    String cmd = Serial.readStringUntil('\\n');
    cmd.trim();
    if (cmd.indexOf("\\"d13\\":1") >= 0 || cmd == "D13:1") {
      digitalWrite(LED_PIN, HIGH);
    } else if (cmd.indexOf("\\"d13\\":0") >= 0 || cmd == "D13:0") {
      digitalWrite(LED_PIN, LOW);
    }
  }

  delay(100); // 10Hz sampling rate
}`;

  const handleCopyFirmware = () => {
    navigator.clipboard.writeText(arduinoSketch);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-md animate-fade-in font-sans">
      <div className="w-full max-w-4xl h-[92vh] max-h-[820px] bg-[#0b101d] border border-cyan-500/40 rounded-2xl shadow-[0_20px_60px_rgba(6,182,212,0.25)] flex flex-col overflow-hidden text-slate-100">
        
        {/* ── Top Header ── */}
        <div className="px-5 py-4 bg-slate-900/90 border-b border-cyan-500/30 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-cyan-500/20 border border-cyan-400/50 flex items-center justify-center text-cyan-300 shadow-[0_0_15px_rgba(6,182,212,0.4)]">
              <Usb className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-extrabold text-white tracking-wide">
                  HARDWARE-IN-THE-LOOP (HIL) BRIDGE
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black tracking-wider uppercase bg-cyan-500/20 text-cyan-300 border border-cyan-400/30">
                  Real USB Link
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Connect real-world physical Arduino or ESP32 to PIVOT via USB Cable
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Live Connection Status Badge */}
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono">
              <span 
                className={`w-2.5 h-2.5 rounded-full ${
                  connectionStatus === 'connected' 
                    ? 'bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.8)] animate-pulse' 
                    : connectionStatus === 'connecting'
                    ? 'bg-amber-400 animate-ping'
                    : 'bg-rose-500'
                }`}
              />
              <span className="capitalize font-semibold text-slate-200">
                {connectionStatus === 'connected' 
                  ? (deviceInfo?.simulated ? 'Simulated USB Link' : 'USB Hardware Connected') 
                  : connectionStatus}
              </span>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
              title="Close HIL Bridge"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* ── Hardware Connection Toolbar ── */}
        <div className="px-5 py-3 bg-[#080d19] border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs shrink-0">
          <div className="flex items-center gap-3 flex-wrap">
            {/* Microcontroller Selection */}
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400 font-medium">Board:</span>
              <select
                value={boardType}
                onChange={(e) => setBoardType(e.target.value)}
                disabled={connectionStatus === 'connected'}
                className="bg-slate-900 border border-slate-700 text-white rounded-lg px-2.5 py-1 text-xs outline-none focus:border-cyan-400 disabled:opacity-60"
              >
                <option value="arduino_uno">Arduino Uno R3 (ATmega328P)</option>
                <option value="esp32">ESP32 DevKit (WiFi / BLE)</option>
                <option value="stm32">STM32 BluePill</option>
                <option value="pico">Raspberry Pi Pico</option>
              </select>
            </div>

            {/* Baud Rate */}
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400 font-medium">Baud:</span>
              <select
                value={baudRate}
                onChange={(e) => setBaudRate(Number(e.target.value))}
                disabled={connectionStatus === 'connected'}
                className="bg-slate-900 border border-slate-700 text-white rounded-lg px-2.5 py-1 text-xs outline-none focus:border-cyan-400 disabled:opacity-60"
              >
                <option value={9600}>9600 bps</option>
                <option value={19200}>19200 bps</option>
                <option value={38400}>38400 bps</option>
                <option value={57600}>57600 bps</option>
                <option value={115200}>115200 bps (Recommended)</option>
              </select>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2">
            {connectionStatus !== 'connected' ? (
              <>
                <button
                  onClick={handleConnectUSB}
                  className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold shadow-[0_0_15px_rgba(6,182,212,0.4)] transition active:scale-95 cursor-pointer"
                  title="Choose USB Port from browser device picker"
                >
                  <Usb className="w-3.5 h-3.5" />
                  <span>Connect USB Port</span>
                </button>
                <button
                  onClick={handleStartSimulatedHardware}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-cyan-500/30 font-semibold transition active:scale-95 cursor-pointer"
                  title="Test HIL synchronization with synthetic hardware stream"
                >
                  <Play className="w-3 h-3 text-cyan-400" />
                  <span>Simulate USB Hardware</span>
                </button>
              </>
            ) : (
              <button
                onClick={handleDisconnectUSB}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/50 font-semibold transition active:scale-95 cursor-pointer"
              >
                <Square className="w-3 h-3 text-rose-400" />
                <span>Disconnect Port</span>
              </button>
            )}
          </div>
        </div>

        {/* Error Alert if any */}
        {errorMessage && (
          <div className="px-5 py-2.5 bg-rose-950/80 border-b border-rose-800 text-rose-200 text-xs flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{errorMessage}</span>
            </div>
            <button
              onClick={() => setErrorMessage('')}
              className="text-rose-400 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* ── Sub Navigation Tabs ── */}
        <div className="px-5 bg-slate-950 border-b border-slate-800 flex items-center gap-4 text-xs font-semibold shrink-0">
          <button
            onClick={() => setActiveTab('sync')}
            className={`py-3 flex items-center gap-1.5 border-b-2 transition ${
              activeTab === 'sync'
                ? 'border-cyan-400 text-cyan-300 font-bold'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>Pin I/O Sync Matrix</span>
          </button>
          <button
            onClick={() => setActiveTab('terminal')}
            className={`py-3 flex items-center gap-1.5 border-b-2 transition ${
              activeTab === 'terminal'
                ? 'border-cyan-400 text-cyan-300 font-bold'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <Terminal className="w-3.5 h-3.5" />
            <span>Serial Console Monitor</span>
          </button>
          <button
            onClick={() => setActiveTab('firmware')}
            className={`py-3 flex items-center gap-1.5 border-b-2 transition ${
              activeTab === 'firmware'
                ? 'border-cyan-400 text-cyan-300 font-bold'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <Cpu className="w-3.5 h-3.5" />
            <span>Flash Arduino Firmware</span>
          </button>
        </div>

        {/* ── Main Tab Contents ── */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* TAB 1: PIN I/O SYNC MATRIX */}
          {activeTab === 'sync' && (
            <div className="space-y-4">
              {/* Architecture Overview Diagram */}
              <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 flex items-center justify-between gap-4 text-xs">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-cyan-950 border border-cyan-800 text-cyan-400 font-bold text-center">
                    <div>REAL WORLD</div>
                    <div className="text-[10px] text-slate-400">Arduino / ESP32</div>
                  </div>
                  <ArrowDownUp className="w-5 h-5 text-cyan-400 rotate-90" />
                  <div className="px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 font-mono text-[11px] text-amber-300">
                    USB Cable · {baudRate} Baud
                  </div>
                  <ArrowDownUp className="w-5 h-5 text-cyan-400 rotate-90" />
                  <div className="p-2 rounded-lg bg-emerald-950 border border-emerald-800 text-emerald-400 font-bold text-center">
                    <div>PIVOT VIRTUAL LAB</div>
                    <div className="text-[10px] text-slate-400">Interactive 3D Circuit</div>
                  </div>
                </div>

                <div className="text-[11px] text-slate-400 max-w-xs text-right hidden sm:block">
                  Turn physical potentiometer or press physical button on your desk to drive 3D actuators in the virtual world!
                </div>
              </div>

              {/* Pin Mapping Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* 1. Physical Analog Sensor -> Virtual Transduction */}
                <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-cyan-400" />
                      <h3 className="font-bold text-sm text-white">Analog Pin A0 (Sensor / Pot)</h3>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 font-mono text-xs">
                      IN: {pinStates.a0 ?? 512} / 1023
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs text-slate-400">
                      <span>Physical Voltage</span>
                      <span className="font-mono text-white font-bold">{pinStates.volt || ((pinStates.a0 * 5) / 1023).toFixed(2)} V</span>
                    </div>
                    <div className="w-full h-3 bg-slate-800 rounded-full overflow-hidden p-0.5">
                      <div 
                        className="h-full bg-gradient-to-r from-cyan-500 to-emerald-400 rounded-full transition-all duration-150"
                        style={{ width: `${Math.min(100, Math.max(0, (pinStates.a0 / 1023) * 100))}%` }}
                      />
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-400">
                    Syncs directly with Virtual Multimeter, Servo angle, and 2D/3D breadboard sensors.
                  </p>
                </div>

                {/* 2. Physical Button D2 -> Virtual Gate */}
                <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-400" />
                      <h3 className="font-bold text-sm text-white">Digital Input D2 (Button)</h3>
                    </div>
                    <span className={`px-2 py-0.5 rounded font-mono text-xs font-bold ${
                      pinStates.d2 ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-400'
                    }`}>
                      {pinStates.d2 ? 'HIGH (1)' : 'LOW (0)'}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-sm transition ${
                      pinStates.d2 ? 'bg-emerald-500 text-slate-950 shadow-[0_0_15px_rgba(16,185,129,0.6)]' : 'bg-slate-800 text-slate-500'
                    }`}>
                      {pinStates.d2 ? 'ON' : 'OFF'}
                    </div>
                    <div className="text-xs text-slate-300">
                      Physical tactile switch or IR barrier trigger state.
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-400">
                    Controls virtual relay coil, robot obstacle trigger, or line follower sensor.
                  </p>
                </div>

                {/* 3. Virtual Button -> Physical Pin D13 Built-in LED */}
                <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-amber-400" />
                      <h3 className="font-bold text-sm text-white">Digital Output D13 (Built-in LED)</h3>
                    </div>
                    <span className={`px-2 py-0.5 rounded font-mono text-xs font-bold ${
                      pinStates.d13 ? 'bg-amber-500/20 text-amber-300' : 'bg-slate-800 text-slate-400'
                    }`}>
                      {pinStates.d13 ? 'ACTIVE (HIGH)' : 'IDLE (LOW)'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs text-slate-300">
                      Click to toggle the real LED on your physical board:
                    </span>
                    <button
                      onClick={() => handleToggleDigitalPin('d13', pinStates.d13)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition active:scale-95 cursor-pointer ${
                        pinStates.d13 
                          ? 'bg-amber-400 text-slate-950 shadow-[0_0_15px_rgba(251,191,36,0.6)]'
                          : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                      }`}
                    >
                      {pinStates.d13 ? 'Turn Off Physical LED' : 'Turn On Physical LED'}
                    </button>
                  </div>

                  <p className="text-[11px] text-slate-400">
                    Sends serial frame <code className="text-cyan-300 font-mono">D13:1\n</code> down the USB cable.
                  </p>
                </div>

                {/* 4. Environmental Sensor (DHT11 / Temperature) */}
                <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-indigo-400" />
                      <h3 className="font-bold text-sm text-white">Physical Sensor Stream (DHT11)</h3>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 font-mono text-xs">
                      Live Telemetry
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="p-2 rounded-lg bg-slate-950 border border-slate-800 text-center">
                      <div className="text-[10px] text-slate-400">Temperature</div>
                      <div className="text-base font-bold text-white font-mono">{pinStates.temp ?? 27.2} °C</div>
                    </div>
                    <div className="p-2 rounded-lg bg-slate-950 border border-slate-800 text-center">
                      <div className="text-[10px] text-slate-400">Relative Humidity</div>
                      <div className="text-base font-bold text-cyan-300 font-mono">{pinStates.hum ?? 58.0} %</div>
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-400">
                    Real physical room climate feeds directly into PIVOT's weather & thermal engines.
                  </p>
                </div>

              </div>
            </div>
          )}

          {/* TAB 2: SERIAL CONSOLE MONITOR */}
          {activeTab === 'terminal' && (
            <div className="flex flex-col h-full space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Real-Time Bi-Directional USB Serial Stream</span>
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={autoScroll} 
                      onChange={(e) => setAutoScroll(e.target.checked)}
                      className="rounded bg-slate-800 border-slate-700 text-cyan-500" 
                    />
                    <span>Auto-scroll</span>
                  </label>
                  <button
                    onClick={() => setLogs([])}
                    className="hover:text-white transition"
                  >
                    Clear Log
                  </button>
                </div>
              </div>

              {/* Terminal Screen */}
              <div className="flex-1 min-h-[300px] max-h-[380px] p-3 rounded-xl bg-slate-950 border border-slate-800 font-mono text-xs overflow-y-auto space-y-1">
                {logs.length === 0 ? (
                  <div className="text-slate-600 text-center py-10">
                    Serial console ready. Connect USB cable or click "Simulate USB Hardware" to view stream.
                  </div>
                ) : (
                  logs.map((item, idx) => (
                    <div key={idx} className="flex gap-2">
                      <span className="text-slate-600 shrink-0">[{item.timestamp}]</span>
                      <span className={
                        item.text.startsWith('[TX]') ? 'text-amber-400' :
                        item.text.startsWith('[RX]') ? 'text-cyan-300' :
                        item.text.startsWith('[ERROR]') ? 'text-rose-400' : 'text-slate-400'
                      }>
                        {item.text}
                      </span>
                    </div>
                  ))
                )}
                <div ref={terminalEndRef} />
              </div>

              {/* Terminal Send Input */}
              <form onSubmit={handleSendTerminal} className="flex gap-2">
                <input
                  type="text"
                  value={terminalInput}
                  onChange={(e) => setTerminalInput(e.target.value)}
                  placeholder="Send command to physical microcontroller (e.g. D13:1, GET:TEMP)..."
                  className="flex-1 bg-slate-900 border border-slate-700 text-white rounded-lg px-3 py-2 text-xs outline-none focus:border-cyan-400 font-mono"
                />
                <button
                  type="submit"
                  disabled={connectionStatus !== 'connected'}
                  className="px-4 py-2 bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-slate-950 font-bold rounded-lg text-xs transition cursor-pointer"
                >
                  Send
                </button>
              </form>
            </div>
          )}

          {/* TAB 3: FIRMWARE SKETCH GENERATOR */}
          {activeTab === 'firmware' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-sm text-white">Arduino & ESP32 Flashing Guide</h3>
                  <p className="text-xs text-slate-400">
                    Upload this standard sketch to your board using Arduino IDE or Arduino CLI, then connect via USB.
                  </p>
                </div>
                <button
                  onClick={handleCopyFirmware}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs transition cursor-pointer shadow"
                >
                  {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedCode ? 'Copied!' : 'Copy Sketch'}</span>
                </button>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 font-mono text-xs text-slate-300 overflow-x-auto max-h-[350px]">
                <pre>{arduinoSketch}</pre>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 text-xs text-slate-400 space-y-2">
                <div className="font-bold text-slate-200">How to flash your board:</div>
                <ol className="list-decimal list-inside space-y-1">
                  <li>Open <b>Arduino IDE</b> and paste the sketch above into a new tab.</li>
                  <li>Connect your Arduino Uno or ESP32 via USB and select the COM port in Tools &gt; Port.</li>
                  <li>Click <b>Upload</b> (Ctrl + U).</li>
                  <li>Return to PIVOT, select <b>115200 Baud</b>, and click <b>Connect USB Port</b>.</li>
                </ol>
              </div>
            </div>
          )}
        </div>

        {/* ── Footer ── */}
        <div className="px-5 py-3 bg-slate-900/90 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400 shrink-0">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Secure Web Serial Sandbox · No external drivers or node servers required</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold transition cursor-pointer"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
}
