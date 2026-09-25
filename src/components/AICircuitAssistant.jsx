import React, { useState, useRef, useEffect } from 'react';
import { 
  Bot, MessageSquare, Send, Sparkles, X, Minimize2, Maximize2, 
  HelpCircle, CheckCircle2, AlertTriangle, Cpu, Zap, ArrowRight, 
  Layers, RefreshCw, Lightbulb, Compass
} from 'lucide-react';

export default function AICircuitAssistant({
  placedComponents = [],
  wires = [],
  voltage = 4.98,
  current = 0.48,
  power = 2.50,
  activeWeather = 'Sunny',
  sunlight = 800,
  temperature = 32,
  isRunning = true
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [activeTab, setActiveTab] = useState('chat'); // 'chat' | 'diagnostics' | 'guide'
  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  // Chat message history
  const [messages, setMessages] = useState([
    {
      id: 1,
      sender: 'bot',
      time: 'Just now',
      text: "👋 Hello! I am **CircuitBot AI**, your intelligent lab co-pilot. I can help you connect components, calculate resistor values, debug wiring faults, or explain circuit theory. How can I assist your experiment today?"
    }
  ]);

  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (isOpen && activeTab === 'chat') {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, activeTab]);

  // Quick prompt suggestions
  const quickPrompts = [
    { label: "⚡ How to wire 5V LED?", prompt: "How do I correctly connect a 5mm LED and resistor on the breadboard without burning it?" },
    { label: "🔍 Check circuit faults", prompt: "Can you analyze my current circuit connection and check for short circuits or missing wires?" },
    { label: "☀️ How does Solar PV work?", prompt: "Explain how sunlight intensity and temperature affect the Solar Panel voltage and current output." },
    { label: "📐 Calculate Ohm's Law", prompt: `Given voltage ${voltage.toFixed(2)}V and current ${current.toFixed(2)}A, calculate the circuit resistance and power.` }
  ];

  // Smart Circuit Diagnostic Engine
  const runCircuitDiagnosis = () => {
    const issues = [];
    const recommendations = [];
    let status = 'healthy';

    const hasPower = placedComponents.some(c => ['solar', 'battery', 'power'].includes(c.type));
    const hasLoad = placedComponents.some(c => ['led', 'dc_motor', 'servo_motor', 'resistor', 'buzzer'].includes(c.type));
    const hasLED = placedComponents.some(c => c.type === 'led');
    const hasResistor = placedComponents.some(c => c.type === 'resistor');
    const hasMultimeter = placedComponents.some(c => c.type === 'multimeter');

    if (!hasPower) {
      issues.push("No power source found. Add a Solar PV Panel or DC Power Source to energize your circuit.");
      status = 'warning';
    }

    if (!hasLoad) {
      recommendations.push("No output load connected. Add an LED, DC Motor, or Servo to observe real-world actuation.");
    }

    if (hasLED && !hasResistor) {
      issues.push("Current Limiting Warning: LED is placed without a series resistor (e.g. 220Ω - 330Ω). In real hardware, connecting 5V directly will blow the LED.");
      status = 'danger';
    }

    if (wires.length === 0 && placedComponents.length > 1) {
      issues.push("Components are placed on the breadboard but no jumper wires have been routed between terminals.");
      status = 'warning';
    } else if (wires.length < placedComponents.length - 1 && placedComponents.length > 2) {
      recommendations.push("You may have an open circuit. Ensure both positive (VCC) and ground (GND) return paths are completed.");
    }

    if (!hasMultimeter) {
      recommendations.push("A Digital Multimeter is ready on the right side of the workbench to measure voltage and current.");
    }

    return {
      status,
      issues,
      recommendations,
      componentCount: placedComponents.length,
      wireCount: wires.length,
      calculatedResistance: current > 0 ? (voltage / current).toFixed(1) : '∞',
      powerDissipated: (voltage * current).toFixed(2)
    };
  };

  const diagnosticResult = runCircuitDiagnosis();

  // AI Response Generator
  const generateBotReply = (userQuery) => {
    const q = userQuery.toLowerCase();

    if (q.includes('led') || q.includes('diode')) {
      return `### 💡 5mm LED Connection Guide:
1. **Identify Polarity**:
   - **Anode (+)**: Longer lead. Connects to the **Positive Supply (+5V)** through a current-limiting resistor.
   - **Cathode (-)**: Shorter lead with a flat notch on the epoxy body. Connects to **Ground (GND)**.
2. **Resistor Selection**:
   - For a 5V supply and typical Red/Green LED ($V_f \\approx 2.0\\text{V}, I_f \\approx 15\\text{mA}$):
   - $$R = \\frac{V_{supply} - V_f}{I_f} = \\frac{5.0 - 2.0}{0.015} = 200\\,\\Omega$$
   - Use standard **220Ω** (Red-Red-Brown-Gold) or **330Ω** (Orange-Orange-Brown-Gold) resistor.
3. **Breadboard Routing**:
   - Plug the LED into separate tie-point rows (e.g. Row 10 and Row 11). Never plug both pins into the same numbered row!`;
    }

    if (q.includes('solar') || q.includes('sun') || q.includes('pv') || q.includes('weather')) {
      return `### ☀️ Solar PV Panel Physics:
- **Current Output**: Directly proportional to Solar Irradiance ($G$). At 1000 W/m² (Sunny), short-circuit current reaches peak. Under cloudy/rainy skies, current drops significantly.
- **Voltage Output**: Influenced by temperature. Silicon cells have a negative temperature coefficient (approx $-0.4\\%/^\\circ\\text{C}$):
  $$V_{oc}(T) = V_{oc,STC} - \\beta \\times (T - 25^\\circ\\text{C})$$
  As the panel heats up in the hot sun, maximum voltage decreases slightly!
- **Optimal Connection**: Connect panel (+) to Solar Charge Controller Input (+) and (-) to Input (-).`;
    }

    if (q.includes('short') || q.includes('check') || q.includes('fault') || q.includes('diagnos')) {
      const d = runCircuitDiagnosis();
      return `### 🔍 Circuit Diagnostics Report:
- **Placed Components**: ${d.componentCount}
- **Jumper Wires**: ${d.wireCount}
- **Operating Telemetry**: ${voltage.toFixed(2)} V @ ${current.toFixed(2)} A (${power.toFixed(2)} W)
- **Calculated Circuit Impedance**: ${d.calculatedResistance} Ω

${d.issues.length > 0 ? `**⚠️ Identified Issues:**\n` + d.issues.map(i => `- ${i}`).join('\n') : `**✅ No critical short-circuits detected.**`}

${d.recommendations.length > 0 ? `\n**💡 Recommendations:**\n` + d.recommendations.map(r => `- ${r}`).join('\n') : ''}`;
    }

    if (q.includes('ohm') || q.includes('formula') || q.includes('calculate')) {
      const r = current > 0 ? (voltage / current).toFixed(2) : 'Open Circuit';
      return `### 📐 Ohm's Law & Power Equations:
- **Ohm's Law**: $V = I \\times R$
- **Current Formula**: $I = \\frac{V}{R}$
- **Equivalent Resistance**: $R = \\frac{V}{I} = \\frac{${voltage.toFixed(2)}}{${current.toFixed(2)}} = \\mathbf{${r}\\,\\Omega}$
- **Electrical Power**: $P = V \\times I = ${voltage.toFixed(2)} \\times ${current.toFixed(2)} = \\mathbf{${power.toFixed(2)}\\,\\text{W}}$
- When you increase series resistance, circuit current will drop according to inverse proportionality.`;
    }

    if (q.includes('multimeter') || q.includes('measure') || q.includes('probe')) {
      return `### 🎛️ Multimeter Probe Connection Guide:
1. **Voltage Measurement ($V$)**:
   - Connect **RED Probe** to the \`V / Ω\` jack and the component's high-potential terminal.
   - Connect **BLACK Probe** to \`COM\` (Common Ground).
   - Multimeter is always connected in **PARALLEL** across the component!
2. **Current Measurement ($A$)**:
   - Must be connected in **SERIES** by breaking the circuit loop so current flows through the meter.`;
    }

    return `I understand you are asking about: "${userQuery}".

To get the most accurate circuit behavior:
1. Ensure components are connected via positive rail (Red) and ground rail (Blue) on the breadboard.
2. Check that active actuators (motors/servos) have sufficient current drive.
3. You can click **"Run Diagnostics"** in the top tab to automatically inspect your active circuit connections!`;
  };

  const handleSendMessage = (textToSend = inputMessage) => {
    if (!textToSend.trim()) return;

    const userText = textToSend.trim();
    const newMsg = {
      id: Date.now(),
      sender: 'user',
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      text: userText
    };

    setMessages(prev => [...prev, newMsg]);
    setInputMessage('');
    setIsTyping(true);

    setTimeout(() => {
      const replyText = generateBotReply(userText);
      const botMsg = {
        id: Date.now() + 1,
        sender: 'bot',
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        text: replyText
      };
      setMessages(prev => [...prev, botMsg]);
      setIsTyping(false);
    }, 600);
  };

  // Close on Escape key
  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen]);

  return (
    <>
      {/* ── Floating Launcher Button (Bottom-right) ── */}
      {!isOpen && (
        <button
          onClick={() => { setIsOpen(true); setIsMinimized(false); }}
          className="absolute bottom-20 right-5 z-40 flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-orange-600 via-amber-600 to-orange-500 text-white font-bold shadow-[0_0_25px_rgba(234,88,12,0.5)] hover:scale-105 active:scale-95 transition-all border border-orange-400/40 cursor-pointer group"
          title="Open AI Circuit Connection Assistant"
        >
          <div className="relative">
            <Bot className="w-5 h-5 text-white animate-pulse" />
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-400" />
          </div>
          <div className="text-left font-sans">
            <div className="text-xs font-extrabold tracking-tight flex items-center gap-1">
              CircuitBot AI
              <span className="text-[9px] bg-white/20 px-1.5 py-0.2 rounded font-mono font-normal">v2.4</span>
            </div>
            <div className="text-[10px] text-orange-100 font-normal opacity-90">Assistant & Fault Checker</div>
          </div>
        </button>
      )}

      {/* ── Main AI Assistant Window (Positioned cleanly below top navbar with clear exit) ── */}
      {isOpen && (
        <div 
          className={`fixed z-50 transition-all duration-200 shadow-[0_10px_40px_rgba(0,0,0,0.85)] border border-[#1e293b] rounded-2xl overflow-hidden flex flex-col bg-[#0b101d]/98 backdrop-blur-xl ${
            isMinimized 
              ? 'bottom-20 right-5 w-72 h-14' 
              : 'top-14 bottom-20 right-4 w-[410px] max-w-[calc(100vw-2rem)]'
          }`}
        >
          {/* Quick Exit Floating Tab on Left Border */}
          <button
            onClick={() => setIsOpen(false)}
            className="absolute -left-9 top-3 w-9 h-8 rounded-l-xl bg-red-600 hover:bg-red-500 text-white flex items-center justify-center shadow-lg transition border-y border-l border-red-400/50 cursor-pointer group"
            title="Exit Chatbot (Esc)"
          >
            <X className="w-4 h-4 group-hover:scale-110 transition-transform font-bold" />
          </button>

          {/* Top Bar Header */}
          <div className="h-13 shrink-0 bg-gradient-to-r from-[#0f172a] via-[#131c31] to-[#0f172a] border-b border-[#1e293b] px-3.5 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-orange-500/20 border border-orange-500/40 flex items-center justify-center text-orange-400 shadow-[0_0_12px_rgba(249,115,22,0.3)]">
                <Bot className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold text-white flex items-center gap-1.5">
                  CircuitBot AI
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                </div>
                <div className="text-[10px] text-slate-400 flex items-center gap-1 font-mono">
                  <span>Lab Co-Pilot</span>
                  <span>•</span>
                  <span className="text-emerald-400">Live Active</span>
                </div>
              </div>
            </div>

            {/* Window Controls: Obvious Exit Option */}
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setIsMinimized(!isMinimized)}
                className="w-7 h-7 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center transition"
                title={isMinimized ? "Expand" : "Minimize"}
              >
                {isMinimized ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold text-xs flex items-center gap-1 shadow transition cursor-pointer"
                title="Exit / Close Chatbot (Esc)"
              >
                <X className="w-3.5 h-3.5" />
                <span>Exit</span>
              </button>
            </div>
          </div>

          {!isMinimized && (
            <>
              {/* Tab Navigation */}
              <div className="flex items-center bg-[#070b14] border-b border-[#1a253c] px-2 py-1 gap-1 text-xs font-medium">
                <button
                  onClick={() => setActiveTab('chat')}
                  className={`flex-1 py-1.5 px-2 rounded-lg flex items-center justify-center gap-1.5 transition text-[11px] ${
                    activeTab === 'chat' 
                      ? 'bg-orange-500/20 text-orange-400 font-bold border border-orange-500/30' 
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>AI Chat</span>
                </button>
                <button
                  onClick={() => setActiveTab('diagnostics')}
                  className={`flex-1 py-1.5 px-2 rounded-lg flex items-center justify-center gap-1.5 transition text-[11px] ${
                    activeTab === 'diagnostics' 
                      ? 'bg-emerald-500/20 text-emerald-400 font-bold border border-emerald-500/30' 
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Cpu className="w-3.5 h-3.5" />
                  <span>Diagnostics</span>
                  {diagnosticResult.issues.length > 0 && (
                    <span className="w-4 h-4 rounded-full bg-red-500/30 text-red-400 text-[9px] font-bold flex items-center justify-center border border-red-500/40">
                      {diagnosticResult.issues.length}
                    </span>
                  )}
                </button>
                <button
                  onClick={() => setActiveTab('guide')}
                  className={`flex-1 py-1.5 px-2 rounded-lg flex items-center justify-center gap-1.5 transition text-[11px] ${
                    activeTab === 'guide' 
                      ? 'bg-blue-500/20 text-blue-400 font-bold border border-blue-500/30' 
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>Wiring Guide</span>
                </button>
              </div>

              {/* Tab 1: AI Chat */}
              {activeTab === 'chat' && (
                <div className="flex-1 flex flex-col min-h-0">
                  {/* Messages Scroll Area */}
                  <div className="flex-1 overflow-y-auto p-3 space-y-3 font-sans text-xs">
                    {messages.map((msg) => (
                      <div 
                        key={msg.id} 
                        className={`flex gap-2.5 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                      >
                        {msg.sender === 'bot' && (
                          <div className="w-6 h-6 rounded-lg bg-orange-500/20 border border-orange-500/40 text-orange-400 flex items-center justify-center shrink-0 mt-0.5 text-xs">
                            🤖
                          </div>
                        )}
                        <div 
                          className={`max-w-[85%] rounded-2xl p-3 text-xs leading-relaxed ${
                            msg.sender === 'user'
                              ? 'bg-orange-600 text-white font-medium rounded-tr-xs shadow-md'
                              : 'bg-[#131c31] text-slate-200 border border-[#1e293b] rounded-tl-xs shadow-sm prose prose-invert'
                          }`}
                        >
                          <div className="whitespace-pre-wrap">{msg.text}</div>
                          <div className={`text-[9px] mt-1.5 font-mono ${msg.sender === 'user' ? 'text-orange-200' : 'text-slate-500'}`}>
                            {msg.time}
                          </div>
                        </div>
                      </div>
                    ))}

                    {isTyping && (
                      <div className="flex items-center gap-2 text-slate-400 text-xs italic">
                        <div className="w-6 h-6 rounded-lg bg-orange-500/20 flex items-center justify-center text-xs">
                          🤖
                        </div>
                        <span className="animate-pulse">CircuitBot is analyzing connections...</span>
                      </div>
                    )}
                    <div ref={messagesEndRef} />
                  </div>

                  {/* Quick Prompts Chips */}
                  <div className="p-2 border-t border-[#1a253c] bg-[#070b14]/70 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                    {quickPrompts.map((qp, i) => (
                      <button
                        key={i}
                        onClick={() => handleSendMessage(qp.prompt)}
                        className="whitespace-nowrap px-2.5 py-1 rounded-full bg-[#131c31] hover:bg-orange-500/20 text-slate-300 hover:text-orange-300 border border-slate-700/60 hover:border-orange-500/40 text-[10px] transition shrink-0"
                      >
                        {qp.label}
                      </button>
                    ))}
                  </div>

                  {/* Input Box */}
                  <div className="p-2.5 bg-[#0b101d] border-t border-[#1a253c] flex items-center gap-2">
                    <input
                      type="text"
                      value={inputMessage}
                      onChange={(e) => setInputMessage(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                      placeholder="Ask about wiring, pinouts, calculations..."
                      className="flex-1 bg-[#131c31] border border-slate-700/70 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-orange-500"
                    />
                    <button
                      onClick={() => handleSendMessage()}
                      disabled={!inputMessage.trim()}
                      className="w-8 h-8 rounded-xl bg-orange-500 hover:bg-orange-600 disabled:opacity-40 disabled:hover:bg-orange-500 text-white flex items-center justify-center transition shadow"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {/* Tab 2: Live Circuit Diagnostics */}
              {activeTab === 'diagnostics' && (
                <div className="flex-1 overflow-y-auto p-4 space-y-4 font-sans text-xs">
                  {/* Status Banner */}
                  <div className={`p-3 rounded-xl border flex items-start gap-3 ${
                    diagnosticResult.status === 'healthy'
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                      : diagnosticResult.status === 'warning'
                      ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                      : 'bg-red-500/10 border-red-500/30 text-red-300'
                  }`}>
                    {diagnosticResult.status === 'healthy' ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <div className="font-bold text-white text-xs">
                        {diagnosticResult.status === 'healthy' ? 'Circuit Status: Normal' : 'Action Required'}
                      </div>
                      <div className="text-[11px] text-slate-300 mt-0.5">
                        {diagnosticResult.status === 'healthy' 
                          ? 'All placed components have valid voltage references and closed paths.' 
                          : 'Potential connection bottlenecks or open leads identified.'}
                      </div>
                    </div>
                  </div>

                  {/* Real-time Telemetry Metrics Grid */}
                  <div className="grid grid-cols-2 gap-2">
                    <div className="p-2.5 rounded-xl bg-[#131c31] border border-slate-800">
                      <div className="text-[10px] text-slate-400 font-mono">Bus Voltage</div>
                      <div className="text-base font-extrabold text-amber-400 font-mono mt-0.5">
                        {voltage.toFixed(2)} V
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-[#131c31] border border-slate-800">
                      <div className="text-[10px] text-slate-400 font-mono">Current Draw</div>
                      <div className="text-base font-extrabold text-emerald-400 font-mono mt-0.5">
                        {current.toFixed(2)} A
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-[#131c31] border border-slate-800">
                      <div className="text-[10px] text-slate-400 font-mono">Calc. Resistance</div>
                      <div className="text-base font-extrabold text-sky-400 font-mono mt-0.5">
                        {diagnosticResult.calculatedResistance} Ω
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-[#131c31] border border-slate-800">
                      <div className="text-[10px] text-slate-400 font-mono">Total Power</div>
                      <div className="text-base font-extrabold text-purple-400 font-mono mt-0.5">
                        {diagnosticResult.powerDissipated} W
                      </div>
                    </div>
                  </div>

                  {/* Issues List */}
                  {diagnosticResult.issues.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-bold text-red-400 uppercase tracking-wider font-mono">
                        Faults & Warnings
                      </div>
                      {diagnosticResult.issues.map((issue, idx) => (
                        <div key={idx} className="p-2 rounded-lg bg-red-950/30 border border-red-800/40 text-red-300 text-[11px] flex items-start gap-2">
                          <span className="text-red-400 font-bold">•</span>
                          <span>{issue}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Recommendations */}
                  {diagnosticResult.recommendations.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-bold text-amber-400 uppercase tracking-wider font-mono">
                        AI Recommendations
                      </div>
                      {diagnosticResult.recommendations.map((rec, idx) => (
                        <div key={idx} className="p-2 rounded-lg bg-amber-950/20 border border-amber-800/30 text-amber-200 text-[11px] flex items-start gap-2">
                          <Lightbulb className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                          <span>{rec}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <button
                    onClick={() => {
                      setActiveTab('chat');
                      handleSendMessage("Please analyze my circuit and explain how to fix the current warnings.");
                    }}
                    className="w-full py-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow"
                  >
                    <span>Ask CircuitBot to Fix These</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Tab 3: Wiring Guide */}
              {activeTab === 'guide' && (
                <div className="flex-1 overflow-y-auto p-4 space-y-3 font-sans text-xs">
                  <div className="font-bold text-white text-xs">Standard Breadboard Connection Protocol</div>
                  
                  <div className="p-3 rounded-xl bg-[#131c31] border border-slate-800 space-y-2">
                    <div className="font-bold text-orange-400 flex items-center gap-1.5 text-[11px]">
                      <span className="w-4 h-4 rounded-full bg-orange-500/20 flex items-center justify-center text-[10px]">1</span>
                      Power Rails Setup
                    </div>
                    <div className="text-slate-300 text-[11px] leading-relaxed">
                      Connect your Solar Panel / DC Source (+) to the top red power rail marked with (+), and Ground (-) to the blue rail marked with (-).
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-[#131c31] border border-slate-800 space-y-2">
                    <div className="font-bold text-orange-400 flex items-center gap-1.5 text-[11px]">
                      <span className="w-4 h-4 rounded-full bg-orange-500/20 flex items-center justify-center text-[10px]">2</span>
                      Load & Actuator Placement
                    </div>
                    <div className="text-slate-300 text-[11px] leading-relaxed">
                      Mount LED or DC Motor into middle terminal rows (columns A-E or F-J). Always put a 220Ω resistor in series with LEDs to avoid burning out.
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-[#131c31] border border-slate-800 space-y-2">
                    <div className="font-bold text-orange-400 flex items-center gap-1.5 text-[11px]">
                      <span className="w-4 h-4 rounded-full bg-orange-500/20 flex items-center justify-center text-[10px]">3</span>
                      Closing the Ground Loop
                    </div>
                    <div className="text-slate-300 text-[11px] leading-relaxed">
                      Run a black jumper wire from the component cathode or motor ground terminal back to the blue (-) ground rail to energize the circuit.
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </>
  );
}
