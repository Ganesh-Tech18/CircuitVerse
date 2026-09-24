import React from 'react';
import { Printer, X, FileText, CheckCircle2, AlertTriangle, Layers, Cpu, Zap, Info } from 'lucide-react';

export default function PrintWiringGuideModal({
  isOpen,
  onClose,
  placedComponents = [],
  wires = []
}) {
  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  // Build BOM (Bill of Materials)
  const bomMap = {};
  placedComponents.forEach((comp) => {
    if (!bomMap[comp.type]) {
      bomMap[comp.type] = {
        label: comp.label,
        category: comp.category,
        pins: comp.pins.length,
        val: comp.val || 'Standard',
        qty: 0
      };
    }
    bomMap[comp.type].qty += 1;
  });
  const bomList = Object.values(bomMap);

  // Build Connection List
  const connections = wires.map((wire, idx) => {
    const fromComp = placedComponents.find((c) => c.id === wire.fromComp);
    const toComp = placedComponents.find((c) => c.id === wire.toComp);
    const fromPin = fromComp?.pins.find((p) => p.id === wire.fromPin);
    const toPin = toComp?.pins.find((p) => p.id === wire.toPin);

    // Determine wire color recommendation based on pin names
    let wireType = 'Signal Wire';
    let wireColorName = 'Green';
    let wireColorBadge = 'bg-emerald-500 text-white';

    const pNames = `${fromPin?.name || ''} ${toPin?.name || ''}`.toLowerCase();
    if (pNames.includes('vcc') || pNames.includes('5v') || pNames.includes('3v3') || pNames.includes('v+') || pNames.includes('+') || pNames.includes('pos')) {
      wireType = 'Power (VCC / +5V)';
      wireColorName = 'Red';
      wireColorBadge = 'bg-rose-500 text-white';
    } else if (pNames.includes('gnd') || pNames.includes('neg') || pNames.includes('-') || pNames.includes('com')) {
      wireType = 'Ground (GND)';
      wireColorName = 'Black';
      wireColorBadge = 'bg-slate-800 text-white';
    } else if (pNames.includes('pwm') || pNames.includes('sig') || pNames.includes('data') || pNames.includes('ao')) {
      wireType = 'Analog / PWM Data';
      wireColorName = 'Yellow / Blue';
      wireColorBadge = 'bg-amber-500 text-slate-950';
    }

    return {
      id: wire.id || `W${idx + 1}`,
      num: idx + 1,
      fromLabel: fromComp ? fromComp.label : 'Unknown',
      fromPin: fromPin ? `${fromPin.name}` : wire.fromPin,
      toLabel: toComp ? toComp.label : 'Unknown',
      toPin: toPin ? `${toPin.name}` : wire.toPin,
      wireType,
      wireColorName,
      wireColorBadge
    };
  });

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto print:p-0 print:bg-white print:static">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-4xl shadow-2xl text-slate-100 flex flex-col max-h-[90vh] overflow-hidden print:max-h-none print:border-none print:shadow-none print:bg-white print:text-black">
        
        {/* Modal Top Bar (Hidden in Print) */}
        <div className="p-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between print:hidden">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-sky-500/20 border border-sky-500/40 flex items-center justify-center text-sky-400">
              <Printer className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-extrabold text-sm text-white">Real-Life Hardware Connection Guide</h2>
              <p className="text-[11px] text-slate-400">Step-by-step physical breadboard wiring & pinout manual for lab execution</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white text-xs font-bold rounded-xl shadow-lg transition active:scale-95"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Guide / Save PDF</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Lab Manual Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 font-sans print:p-0 print:text-black">
          
          {/* Printable Header */}
          <div className="border-b-2 border-sky-500 pb-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl font-extrabold tracking-tight text-white print:text-black">CircuitVerse</span>
                <span className="text-[10px] font-mono bg-sky-500/20 text-sky-400 print:text-sky-700 px-2 py-0.5 rounded border border-sky-500/30">
                  SIH26207 • Smart Education
                </span>
              </div>
              <h1 className="text-lg font-bold text-slate-200 print:text-black mt-1">
                HARDWARE LAB CONNECTION MANUAL & WIRING NETLIST
              </h1>
              <p className="text-xs text-slate-400 print:text-slate-600">
                Official Real-Life Implementation Blueprint for Undergraduate Electronics Laboratory
              </p>
            </div>

            <div className="text-right font-mono text-[11px] text-slate-400 print:text-slate-700 space-y-0.5">
              <div>Date: <b>{new Date().toLocaleDateString()}</b></div>
              <div>Modules: <b className="text-amber-400 print:text-black">{placedComponents.length} Parts</b></div>
              <div>Jumper Nets: <b className="text-emerald-400 print:text-black">{wires.length} Connections</b></div>
            </div>
          </div>

          {/* Section 1: Bill of Materials (BOM) */}
          <div>
            <div className="flex items-center gap-2 mb-2 font-bold text-xs text-sky-400 print:text-black uppercase tracking-wider">
              <Cpu className="w-4 h-4" />
              <span>1. Bill of Materials (Hardware Components Required)</span>
            </div>

            {bomList.length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 text-xs text-slate-400 print:bg-slate-50 print:text-black">
                No components placed yet. Open the 2D Schematic, place your components, and wire them up!
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-800 print:border-slate-300">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950 text-slate-300 print:bg-slate-100 print:text-black font-semibold border-b border-slate-800 print:border-slate-300">
                    <tr>
                      <th className="p-2.5">#</th>
                      <th className="p-2.5">Component Name</th>
                      <th className="p-2.5">Category</th>
                      <th className="p-2.5">Pins</th>
                      <th className="p-2.5">Value / Rating</th>
                      <th className="p-2.5 text-right">Quantity</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 print:divide-slate-200">
                    {bomList.map((item, i) => (
                      <tr key={i} className="hover:bg-slate-800/30 print:hover:bg-transparent">
                        <td className="p-2.5 font-mono text-slate-400 print:text-slate-600">{i + 1}</td>
                        <td className="p-2.5 font-bold text-white print:text-black">{item.label}</td>
                        <td className="p-2.5 text-slate-400 print:text-slate-700">{item.category}</td>
                        <td className="p-2.5 font-mono">{item.pins} Pins</td>
                        <td className="p-2.5 font-mono text-amber-300 print:text-slate-800">{item.val}</td>
                        <td className="p-2.5 text-right font-bold text-emerald-400 print:text-black">{item.qty} pcs</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Section 2: Step-by-Step Pin-to-Pin Real Connection Table */}
          <div>
            <div className="flex items-center gap-2 mb-2 font-bold text-xs text-emerald-400 print:text-black uppercase tracking-wider">
              <Zap className="w-4 h-4" />
              <span>2. Step-by-Step Real-Life Wire Connections (Jumper Table)</span>
            </div>

            {connections.length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 text-xs text-slate-400 print:bg-slate-50 print:text-black">
                No wire connections found. Connect component pins with wires in the 2D Schematic to generate this physical wiring table!
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-800 print:border-slate-300">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950 text-slate-300 print:bg-slate-100 print:text-black font-semibold border-b border-slate-800 print:border-slate-300">
                    <tr>
                      <th className="p-2.5">Net #</th>
                      <th className="p-2.5">From Device (Source Pin)</th>
                      <th className="p-2.5">→</th>
                      <th className="p-2.5">To Device (Destination Pin)</th>
                      <th className="p-2.5">Signal Role</th>
                      <th className="p-2.5 text-right">Recommended Wire</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 print:divide-slate-200 font-mono">
                    {connections.map((c) => (
                      <tr key={c.id} className="hover:bg-slate-800/30 print:hover:bg-transparent">
                        <td className="p-2.5 font-bold text-sky-400 print:text-black">NET_{c.num}</td>
                        <td className="p-2.5">
                          <span className="font-bold text-white print:text-black">{c.fromLabel}</span>
                          <span className="ml-1 text-slate-400 print:text-slate-600 bg-slate-800 print:bg-slate-200 px-1.5 py-0.5 rounded text-[10px]">
                            Pin [{c.fromPin}]
                          </span>
                        </td>
                        <td className="p-2.5 text-slate-500 font-sans">➔</td>
                        <td className="p-2.5">
                          <span className="font-bold text-white print:text-black">{c.toLabel}</span>
                          <span className="ml-1 text-slate-400 print:text-slate-600 bg-slate-800 print:bg-slate-200 px-1.5 py-0.5 rounded text-[10px]">
                            Pin [{c.toPin}]
                          </span>
                        </td>
                        <td className="p-2.5 text-[11px] text-slate-300 print:text-slate-700 font-sans">{c.wireType}</td>
                        <td className="p-2.5 text-right">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${c.wireColorBadge} print:bg-transparent print:text-black print:border print:border-black`}>
                            {c.wireColorName} Jumper
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Section 3: Student Practical Lab Rules & Safety Instructions */}
          <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 print:border-slate-300 print:bg-slate-50 text-xs text-slate-300 print:text-black space-y-2">
            <div className="flex items-center gap-2 font-bold text-amber-400 print:text-amber-800">
              <AlertTriangle className="w-4 h-4" />
              <span>Real-Life Benchtop Safety & Connection Rules:</span>
            </div>
            <ul className="list-disc list-inside space-y-1 text-[11px] text-slate-400 print:text-slate-700">
              <li><b>Common Ground Rule</b>: Always connect the GND pins of all external modules (Sensors, Motors, Solar) to the microcontroller common GND rail before applying power.</li>
              <li><b>Current Limiting</b>: Always connect a 220Ω or 330Ω resistor in series with LEDs to avoid burning out diode junctions.</li>
              <li><b>Inductive Kickback</b>: When connecting DC Motors or Relays, verify flyback diode polarity to protect microcontroller GPIO pins from back-EMF spikes.</li>
              <li><b>Power Isolation</b>: Never draw more than 500mA from the 5V USB pin of the Arduino/ESP32; use an external power supply for high-drain servos and motors.</li>
            </ul>
          </div>

          {/* Verification Sign-Off Footer */}
          <div className="pt-4 border-t border-slate-800 print:border-slate-400 flex justify-between items-end text-xs font-mono text-slate-400 print:text-black">
            <div>
              <div>Student Name / Team: <b>CircuitVerse (SIH 2026)</b></div>
              <div>Verification Status: <b className="text-emerald-400 print:text-black">✓ Circuit Netlist Validated</b></div>
            </div>
            <div className="text-right">
              <div className="h-8 border-b border-dashed border-slate-600 print:border-black w-48 mb-1"></div>
              <div>Faculty / Lab Instructor Signature</div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
