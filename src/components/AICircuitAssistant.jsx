import React, { useState, useRef, useEffect } from 'react';
import { 
  Bot, MessageSquare, Send, Sparkles, X, Minimize2, Maximize2, 
  HelpCircle, CheckCircle2, AlertTriangle, Cpu, Zap, ArrowRight, 
  Layers, RefreshCw, Lightbulb, Compass, Mic, MicOff, Volume2, VolumeX,
  GraduationCap, Award, HelpCircle as QuestionIcon
} from 'lucide-react';
import { getTranslation } from '../utils/indianLanguages';

// Curated AICTE & Indian University Engineering Practical Viva-Voce Questions
const VIVA_QUESTIONS = [
  {
    category: 'Basic Electrical (BEEE)',
    question: "What is Ohm's Law and what are its physical limitations?",
    answer: "Ohm's Law states that electric current through a conductor between two points is directly proportional to voltage across the two points (V = I * R), provided temperature and other physical conditions remain constant. Limitations: It does not apply to non-linear devices like diodes, transistors, vacuum tubes, or electrolytes.",
    hint: "Think about constant temperature requirement and non-linear semiconductors."
  },
  {
    category: 'Semiconductor Devices',
    question: "Why does an LED need a series current-limiting resistor?",
    answer: "An LED has very low internal dynamic resistance above its forward voltage threshold (Vf ≈ 1.8V to 3.2V). Without a series resistor, excessive forward current (>30mA) causes thermal runaway and destroys the PN junction immediately.",
    hint: "Ohm's Law formula: R = (Vsupply - Vf) / If."
  },
  {
    category: 'Sensors & IoT',
    question: "How does an LDR (Light Dependent Resistor) sense light intensity?",
    answer: "An LDR uses photoconductivity. When light photons with energy greater than the bandgap fall on cadmium sulfide (CdS), valence electrons are excited into the conduction band, increasing free charge carriers and dropping the electrical resistance from mega-ohms in darkness to a few hundred ohms under bright light.",
    hint: "Dark resistance is very high; light triggers photon-electron excitation."
  },
  {
    category: 'Microcontrollers & Embedded',
    question: "What is the difference between Analog pins and PWM Digital pins on Arduino/ESP32?",
    answer: "Analog pins connect to an internal Analog-to-Digital Converter (ADC) to read variable voltage inputs (0-5V mapped to 0-1023). PWM (Pulse Width Modulation) pins are digital outputs that simulate analog voltage output by rapidly switching between 0V and 5V with varying duty cycles (analogWrite 0-255).",
    hint: "ADC reads inputs; PWM approximates variable output via duty cycle."
  },
  {
    category: 'Power & Energy',
    question: "What is the role of an MPPT Charge Controller in Solar PV setups?",
    answer: "Maximum Power Point Tracking (MPPT) digitally matches the changing electrical characteristics of the solar panel array to optimal battery charging voltage, extracting up to 30% more power than simple PWM controllers, especially during cold or overcast weather.",
    hint: "It finds the peak of the P-V characteristic curve (Vmp * Imp)."
  },
  {
    category: 'Safety & Protection',
    question: "Why is a flyback freewheeling diode placed across a relay coil or DC motor?",
    answer: "When a relay coil or inductive motor is switched off, the collapsing magnetic field induces a high-voltage reverse EMF spike (V = -L * di/dt) that can destroy the switching transistor or microcontroller pin. The flyback diode safely dissipates this stored inductive energy.",
    hint: "Lenz's Law and inductive kickback protection."
  }
];

export default function AICircuitAssistant({
  placedComponents = [],
  wires = [],
  voltage = 4.98,
  current = 0.48,
  power = 2.50,
  activeWeather = 'Sunny',
  sunlight = 800,
  temperature = 32,
  isRunning = true,
  currentLang = 'en',
  failureReport = null,
  onRepairComponents = null
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [activeTab, setActiveTab] = useState('chat'); // 'chat' | 'diagnostics' | 'viva' | 'guide'
  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  // Voice Interaction State
  const [isListening, setIsListening] = useState(false);
  const [speechEnabled, setSpeechEnabled] = useState(true);
  const recognitionRef = useRef(null);

  // Viva Practice State
  const [currentVivaIdx, setCurrentVivaIdx] = useState(0);
  const [showVivaAnswer, setShowVivaAnswer] = useState(false);

  // Chat message history
  const [messages, setMessages] = useState([
    {
      id: 1,
      sender: 'bot',
      time: 'Just now',
      text: "🙏 **Namaste! I am CircuitBot AI**, your cyber-physical electronics assistant.\n\nI can help you build circuits, debug wiring faults, calculate resistor & power specs, or conduct **AI Viva-Voce Practice** for your university exams. How can I assist you today?"
    }
  ]);

  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (isOpen && activeTab === 'chat') {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, activeTab]);

  // Monitor Circuit Failure Engine and Automatically Dispatch Failure Notification Alert
  const reportedFailuresRef = useRef(new Set());
  useEffect(() => {
    if (!failureReport || !failureReport.failureAlerts || failureReport.failureAlerts.length === 0) {
      reportedFailuresRef.current.clear();
      return;
    }

    failureReport.failureAlerts.forEach((alert) => {
      const alertKey = `${alert.compId}:${alert.failureType}`;
      if (!reportedFailuresRef.current.has(alertKey)) {
        reportedFailuresRef.current.add(alertKey);

        const alertMessage = `🚨 **COMPONENT DAMAGE DETECTED: ${alert.compName}**\n\n` +
          `• **Failure Title**: ${alert.title}\n` +
          `• **Root Cause**: ${alert.reason}\n` +
          `• **Physical Lab Consequence**: ${alert.labConsequence}\n\n` +
          `🛠️ **How to Fix**: ${alert.fixGuide}`;

        const botMsg = {
          id: Date.now() + Math.random(),
          sender: 'bot',
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          text: alertMessage,
          isFailureAlert: true,
          alertData: alert
        };

        setMessages((prev) => [...prev, botMsg]);
        setIsOpen(true);
        setIsMinimized(false);
        setActiveTab('chat');
        speakText(`Warning! ${alert.compName} has burned out due to ${alert.title}. Check chatbot for root cause and fix guide.`);
      }
    });
  }, [failureReport]);

  // Web Speech API: Voice Output (TTS)
  const speakText = (text) => {
    if (!speechEnabled || typeof window === 'undefined' || !window.speechSynthesis) return;
    try {
      window.speechSynthesis.cancel();
      // Clean markdown symbols for natural speech
      const cleanText = text.replace(/[*#$`]/g, '').slice(0, 280);
      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.rate = 1.05;
      utterance.pitch = 1.0;
      window.speechSynthesis.speak(utterance);
    } catch (e) {
      console.warn('Speech synthesis error:', e);
    }
  };

  // Web Speech API: Voice Recognition (STT)
  const toggleVoiceListening = () => {
    if (typeof window === 'undefined') return;
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert("Voice recognition is not supported in this browser. Please use Chrome or Edge.");
      return;
    }

    if (isListening) {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      setIsListening(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      
      // Map language code for recognition
      const langMap = {
        en: 'en-IN',
        hi: 'hi-IN',
        kn: 'kn-IN',
        ta: 'ta-IN',
        te: 'te-IN',
        mr: 'mr-IN'
      };
      recognition.lang = langMap[currentLang] || 'en-IN';

      recognition.onstart = () => {
        setIsListening(true);
      };

      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        setInputMessage(transcript);
        setIsListening(false);
        handleSendMessage(transcript);
      };

      recognition.onerror = (err) => {
        console.warn('Speech recognition error:', err);
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      console.warn('Failed to start speech recognition:', err);
      setIsListening(false);
    }
  };

  // Quick prompt suggestions
  const quickPrompts = [
    { label: "⚡ How to wire 5V LED?", prompt: "How do I correctly connect a 5mm LED and resistor on the breadboard without burning it?" },
    { label: "🔍 Check circuit faults", prompt: "Can you analyze my current circuit connection and check for short circuits or missing wires?" },
    { label: "☀️ How does Solar PV work?", prompt: "Explain how sunlight intensity and temperature affect the Solar Panel voltage and current output." },
    { label: "📐 Calculate Ohm's Law", prompt: `Given voltage ${voltage.toFixed(2)}V and current ${current.toFixed(2)}A, calculate the circuit resistance and power.` },
    { label: "🌾 Kisan Irrigation wiring", prompt: "Explain how the Kisan Urja Soil Moisture sensor triggers the relay and submersible pump." }
  ];

  // Smart Circuit Diagnostic Engine
  const runCircuitDiagnosis = () => {
    const issues = [];
    const recommendations = [];
    let status = 'healthy';

    const hasPower = placedComponents.some(c => ['solar', 'battery', 'power', 'dc_source'].includes(c.type));
    const hasLoad = placedComponents.some(c => ['led', 'dc_motor', 'servo_motor', 'resistor', 'buzzer'].includes(c.type));
    const hasLED = placedComponents.some(c => c.type === 'led');
    const hasResistor = placedComponents.some(c => c.type === 'resistor');
    const hasMultimeter = placedComponents.some(c => c.type === 'multimeter');

    if (!hasPower) {
      issues.push("No power source found. Add a Solar PV Panel or 12V Battery to energize your circuit.");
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
   - **Anode (+)**: Longer lead. Connects to **+5V** through a current-limiting resistor.
   - **Cathode (-)**: Shorter lead with a flat notch. Connects to **Ground (GND)**.
2. **Resistor Selection**:
   - For 5V supply and typical Red/Green LED ($V_f \\approx 2.0\\text{V}, I_f \\approx 15\\text{mA}$):
   - $$R = \\frac{V_{supply} - V_f}{I_f} = \\frac{5.0 - 2.0}{0.015} = 200\\,\\Omega$$
   - Use standard **220Ω** (Red-Red-Brown-Gold) or **330Ω** resistor.`;
    }

    if (q.includes('kisan') || q.includes('irrigation') || q.includes('pump')) {
      return `### 🌾 Kisan Urja Smart Irrigation Architecture:
1. **Sensor**: Soil moisture probe outputs analog voltage (0-5V) to pin **A0**.
2. **Controller Logic**: When analog value exceeds threshold (soil dry), MCU pulls Digital Pin 8 **HIGH**.
3. **Relay Actuation**: The 5V relay energizes, closing the **Normally Open (NO)** contact to complete the 12V submersible pump loop.
4. **Water Conservation**: Automatically shuts off when soil saturation reaches optimal levels!`;
    }

    if (q.includes('solar') || q.includes('sun') || q.includes('pv') || q.includes('weather')) {
      return `### ☀️ Solar PV Panel Physics:
- **Current Output**: Directly proportional to Solar Irradiance ($G$). At 1000 W/m² (Sunny), short-circuit current reaches peak. Under cloudy/rainy skies, current drops significantly.
- **Voltage Output**: Silicon cells have a negative temperature coefficient (approx $-0.4\\%/^\\circ\\text{C}$):
  $$V_{oc}(T) = V_{oc,STC} - \\beta \\times (T - 25^\\circ\\text{C})$$
  As the panel heats up in the hot Indian summer sun, maximum voltage decreases slightly!`;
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
- **Electrical Power**: $P = V \\times I = ${voltage.toFixed(2)} \\times ${current.toFixed(2)} = \\mathbf{${power.toFixed(2)}\\,\\text{W}}$`;
    }

    return `I understand you are asking about: "${userQuery}".

To get the most accurate circuit behavior:
1. Ensure components are connected via positive rail (Red) and ground rail (Blue) on the breadboard.
2. Check that active actuators (motors/servos) have sufficient current drive.
3. You can click **"Diagnostics"** to inspect connection faults, or **"AI Viva Practice"** to prepare for practical exams!`;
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
      speakText(replyText);
    }, 500);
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

  const activeViva = VIVA_QUESTIONS[currentVivaIdx];

  return (
    <>
      {/* ── Floating Launcher Button (Bottom-right) ── */}
      {!isOpen && (
        <button
          onClick={() => { setIsOpen(true); setIsMinimized(false); }}
          className={`absolute bottom-20 right-5 z-40 flex items-center gap-2.5 px-4 py-2.5 rounded-2xl text-white font-bold transition-all border cursor-pointer group shadow-xl active:scale-95 ${
            failureReport?.failureAlerts?.length > 0
              ? 'bg-gradient-to-r from-red-600 via-rose-600 to-amber-600 border-red-400 shadow-[0_0_30px_rgba(239,68,68,0.7)] animate-bounce'
              : 'bg-gradient-to-r from-orange-600 via-amber-600 to-orange-500 border-orange-400/40 shadow-[0_0_25px_rgba(234,88,12,0.5)] hover:scale-105'
          }`}
          title="Open AI Circuit Assistant & Voice Lab"
        >
          <div className="relative">
            <Bot className="w-5 h-5 text-white animate-pulse" />
            <span className={`absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full animate-ping ${failureReport?.failureAlerts?.length > 0 ? 'bg-red-400' : 'bg-emerald-400'}`} />
            <span className={`absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full ${failureReport?.failureAlerts?.length > 0 ? 'bg-red-400' : 'bg-emerald-400'}`} />
          </div>
          <div className="text-left font-sans">
            <div className="text-xs font-extrabold tracking-tight flex items-center gap-1">
              {failureReport?.failureAlerts?.length > 0 ? '🔥 Hardware Damaged!' : 'Namaste CircuitBot'}
              <span className="text-[9px] bg-white/20 px-1.5 py-0.2 rounded font-mono font-normal">
                {failureReport?.failureAlerts?.length > 0 ? `${failureReport.failureAlerts.length} FAULT` : 'AI'}
              </span>
            </div>
            <div className="text-[10px] text-orange-100 font-normal opacity-90">
              {failureReport?.failureAlerts?.length > 0 ? 'Click to inspect root cause' : 'Voice Co-Pilot & Viva Prep'}
            </div>
          </div>
        </button>
      )}

      {/* ── Main AI Assistant Window ── */}
      {isOpen && (
        <div 
          className={`fixed z-50 transition-all duration-200 shadow-[0_10px_40px_rgba(0,0,0,0.85)] border border-orange-500/30 rounded-2xl overflow-hidden flex flex-col bg-[#0b101d]/98 backdrop-blur-xl ${
            isMinimized 
              ? 'bottom-20 right-5 w-72 h-14' 
              : 'top-14 bottom-20 right-4 w-[430px] max-w-[calc(100vw-2rem)]'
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
          <div className="h-13 shrink-0 bg-gradient-to-r from-orange-950/60 via-[#131c31] to-[#0f172a] border-b border-[#1e293b] px-3.5 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-orange-500/20 border border-orange-500/40 flex items-center justify-center text-orange-400 shadow-[0_0_12px_rgba(249,115,22,0.3)]">
                <Bot className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold text-white flex items-center gap-1.5">
                  Namaste CircuitBot AI
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                </div>
                <div className="text-[10px] text-slate-400 flex items-center gap-1 font-mono">
                  <span>Voice Lab Co-Pilot</span>
                  <span>•</span>
                  <span className="text-emerald-400">Online</span>
                </div>
              </div>
            </div>

            {/* Window Controls: Speech Toggle + Minimize + Exit */}
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setSpeechEnabled(!speechEnabled)}
                className={`w-7 h-7 rounded-lg flex items-center justify-center transition ${
                  speechEnabled ? 'text-emerald-400 hover:bg-emerald-500/20' : 'text-slate-500 hover:bg-slate-800'
                }`}
                title={speechEnabled ? "Voice Output Active (Click to Mute)" : "Voice Muted (Click to Unmute)"}
              >
                {speechEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              </button>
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
              {/* Tab Navigation: AI Chat, Diagnostics, Viva Prep, Wiring Guide */}
              <div className="flex items-center bg-[#070b14] border-b border-[#1a253c] px-2 py-1 gap-1 text-xs font-medium">
                <button
                  onClick={() => setActiveTab('chat')}
                  className={`flex-1 py-1.5 px-1.5 rounded-lg flex items-center justify-center gap-1 transition text-[11px] ${
                    activeTab === 'chat' 
                      ? 'bg-orange-500/20 text-orange-400 font-bold border border-orange-500/30' 
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <MessageSquare className="w-3 h-3" />
                  <span>Chat</span>
                </button>

                <button
                  onClick={() => setActiveTab('diagnostics')}
                  className={`flex-1 py-1.5 px-1.5 rounded-lg flex items-center justify-center gap-1 transition text-[11px] ${
                    activeTab === 'diagnostics' 
                      ? 'bg-emerald-500/20 text-emerald-400 font-bold border border-emerald-500/30' 
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Cpu className="w-3 h-3" />
                  <span>Health</span>
                  {diagnosticResult.issues.length > 0 && (
                    <span className="w-3.5 h-3.5 rounded-full bg-red-500/30 text-red-400 text-[8px] font-bold flex items-center justify-center">
                      {diagnosticResult.issues.length}
                    </span>
                  )}
                </button>

                <button
                  onClick={() => setActiveTab('viva')}
                  className={`flex-1 py-1.5 px-1.5 rounded-lg flex items-center justify-center gap-1 transition text-[11px] ${
                    activeTab === 'viva' 
                      ? 'bg-amber-500/20 text-amber-300 font-bold border border-amber-500/30' 
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <GraduationCap className="w-3 h-3 text-amber-400" />
                  <span>AI Viva</span>
                </button>

                <button
                  onClick={() => setActiveTab('guide')}
                  className={`flex-1 py-1.5 px-1.5 rounded-lg flex items-center justify-center gap-1 transition text-[11px] ${
                    activeTab === 'guide' 
                      ? 'bg-blue-500/20 text-blue-400 font-bold border border-blue-500/30' 
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Compass className="w-3 h-3" />
                  <span>Guide</span>
                </button>
              </div>

              {/* Tab 1: AI Chat with Voice */}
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
                        <span className="animate-pulse">CircuitBot is formulating explanation...</span>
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

                  {/* Input Box with Microphone Voice STT */}
                  <div className="p-2.5 bg-[#0b101d] border-t border-[#1a253c] flex items-center gap-2">
                    <input
                      type="text"
                      value={inputMessage}
                      onChange={(e) => setInputMessage(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                      placeholder={isListening ? "Listening... Speak now..." : "Ask in English, Hindi, Kannada, Tamil..."}
                      className={`flex-1 bg-[#131c31] border rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none transition ${
                        isListening ? 'border-red-500 ring-2 ring-red-500/40 animate-pulse' : 'border-slate-700/70 focus:border-orange-500'
                      }`}
                    />

                    {/* Mic Button */}
                    <button
                      onClick={toggleVoiceListening}
                      className={`w-8 h-8 rounded-xl flex items-center justify-center transition shadow ${
                        isListening 
                          ? 'bg-red-600 hover:bg-red-500 text-white animate-bounce' 
                          : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700'
                      }`}
                      title={isListening ? "Stop Listening" : "Speak with Voice (STT)"}
                    >
                      {isListening ? <MicOff className="w-3.5 h-3.5 text-white" /> : <Mic className="w-3.5 h-3.5 text-orange-400" />}
                    </button>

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
                        {diagnosticResult.status === 'healthy' ? 'Circuit Health: Normal' : 'Action Required'}
                      </div>
                      <div className="text-[11px] text-slate-300 mt-0.5">
                        {diagnosticResult.status === 'healthy' 
                          ? 'All placed components have closed paths and active references.' 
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

                  {/* Catastrophic Component Damage Section */}
                  {failureReport && failureReport.failureAlerts && failureReport.failureAlerts.length > 0 && (
                    <div className="p-3 rounded-xl bg-red-950/40 border border-red-500/60 space-y-2.5 animate-pulse-subtle">
                      <div className="flex items-center justify-between">
                        <div className="text-xs font-bold text-red-400 flex items-center gap-1.5 font-mono">
                          <span>🔥 COMPONENT DAMAGE ({failureReport.failureAlerts.length})</span>
                        </div>
                        {onRepairComponents && (
                          <button
                            onClick={onRepairComponents}
                            className="px-2 py-1 bg-red-600 hover:bg-red-500 text-white font-bold text-[10px] rounded-lg transition shadow flex items-center gap-1 cursor-pointer"
                            title="Disconnect shorting wire and repair parts"
                          >
                            <RefreshCw className="w-3 h-3" />
                            <span>Repair / Disconnect</span>
                          </button>
                        )}
                      </div>

                      {failureReport.failureAlerts.map((fa, idx) => (
                        <div key={idx} className="p-2.5 rounded-lg bg-red-900/30 border border-red-700/60 space-y-1 text-xs">
                          <div className="font-bold text-white flex items-center gap-1.5">
                            <span className="text-red-400">💥</span>
                            <span className="text-rose-200">{fa.compName}: {fa.title}</span>
                          </div>
                          <p className="text-[11px] text-red-200"><b>Root Cause:</b> {fa.reason}</p>
                          <p className="text-[10px] text-amber-300"><b>Lab Consequence:</b> {fa.labConsequence}</p>
                          <p className="text-[10px] text-emerald-300"><b>How to Fix:</b> {fa.fixGuide}</p>
                        </div>
                      ))}
                    </div>
                  )}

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
                </div>
              )}

              {/* Tab 3: AI Viva-Voce Practice for Indian Engineering Students */}
              {activeTab === 'viva' && (
                <div className="flex-1 overflow-y-auto p-4 space-y-4 font-sans text-xs">
                  <div className="bg-gradient-to-r from-amber-950/50 to-orange-950/40 border border-amber-500/30 rounded-xl p-3 flex items-center justify-between">
                    <div>
                      <div className="font-bold text-white text-xs flex items-center gap-1.5">
                        <GraduationCap className="w-4 h-4 text-amber-400" />
                        AICTE Engineering Viva-Voce Practice
                      </div>
                      <div className="text-[10px] text-amber-200/80 mt-0.5">
                        Standard oral exam questions asked in university lab assessments
                      </div>
                    </div>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                      Q {currentVivaIdx + 1}/{VIVA_QUESTIONS.length}
                    </span>
                  </div>

                  {/* Question Card */}
                  <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
                    <div className="text-[10px] uppercase font-bold text-cyan-400 tracking-wider">
                      Domain: {activeViva.category}
                    </div>
                    <h4 className="text-sm font-bold text-white leading-snug">
                      "{activeViva.question}"
                    </h4>

                    <div className="text-[11px] text-slate-400 italic bg-slate-950/60 p-2.5 rounded-lg border border-slate-800/80">
                      💡 <strong>Viva Examiner Hint:</strong> {activeViva.hint}
                    </div>

                    {showVivaAnswer ? (
                      <div className="p-3 rounded-lg bg-emerald-950/30 border border-emerald-500/40 space-y-1.5 animate-in fade-in">
                        <div className="text-emerald-400 font-bold text-[11px] flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Model Answer & Technical Rationale:
                        </div>
                        <p className="text-slate-200 text-xs leading-relaxed">
                          {activeViva.answer}
                        </p>
                      </div>
                    ) : (
                      <button
                        onClick={() => {
                          setShowVivaAnswer(true);
                          speakText(activeViva.answer);
                        }}
                        className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-amber-300 rounded-lg border border-slate-700 font-semibold text-xs transition"
                      >
                        Reveal Model Viva Answer
                      </button>
                    )}

                    <div className="flex items-center gap-2 pt-2 border-t border-slate-800">
                      <button
                        onClick={() => {
                          setShowVivaAnswer(false);
                          setCurrentVivaIdx((prev) => (prev - 1 + VIVA_QUESTIONS.length) % VIVA_QUESTIONS.length);
                        }}
                        className="flex-1 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs transition"
                      >
                        Previous Q
                      </button>
                      <button
                        onClick={() => {
                          setShowVivaAnswer(false);
                          setCurrentVivaIdx((prev) => (prev + 1) % VIVA_QUESTIONS.length);
                        }}
                        className="flex-1 py-1.5 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-lg text-xs transition"
                      >
                        Next Viva Question →
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 4: Wiring Guide */}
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
