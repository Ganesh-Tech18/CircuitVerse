import React, { useState, useMemo } from 'react';
import { Search, X, Layers, Cpu, Compass, Radio, Zap, Sliders, Check, Plus, Maximize2 } from 'lucide-react';
import { ComponentGraphic, COMPONENT_CATALOG } from './CircuitBuilderProteus';

// Component Category Definitions with authentic pill colors
const CIRCUITO_CATEGORIES = [
  { id: 'All', label: 'All', color: 'bg-slate-100 text-slate-800 border-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700' },
  { id: 'Passives', label: 'Passives', color: 'bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-700' },
  { id: 'Semiconductors', label: 'Semicon', color: 'bg-indigo-50 text-indigo-700 border-indigo-300 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-700' },
  { id: 'Sensors', label: 'Sensors', color: 'bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-700' },
  { id: 'Actuators', label: 'Actuators', color: 'bg-purple-50 text-purple-700 border-purple-300 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-700' },
  { id: 'Power', label: 'Power', color: 'bg-orange-50 text-orange-700 border-orange-300 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-700' },
  { id: 'Instruments', label: 'Instruments', color: 'bg-cyan-50 text-cyan-700 border-cyan-300 dark:bg-cyan-950/60 dark:text-cyan-300 dark:border-cyan-700' },
  { id: 'Controllers', label: 'Controllers', color: 'bg-sky-50 text-sky-700 border-sky-300 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-700' },
  { id: 'Robotics', label: 'Robotics', color: 'bg-rose-50 text-rose-700 border-rose-300 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-700' },
  { id: 'Prototyping', label: 'Breadboard', color: 'bg-teal-50 text-teal-700 border-teal-300 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-700' },
];

export function normalizeCategory(cat) {
  if (!cat) return 'All';
  const c = cat.toLowerCase();
  if (c === 'all') return 'All';
  if (c.includes('passive')) return 'Passives';
  if (c.includes('semicon')) return 'Semiconductors';
  if (c.includes('sensor') || c.includes('input')) return 'Sensors';
  if (c.includes('actuator') || c.includes('output')) return 'Actuators';
  if (c.includes('power')) return 'Power';
  if (c.includes('instrument')) return 'Instruments';
  if (c.includes('control') || c.includes('micro') || c.includes('iot')) return 'Controllers';
  if (c.includes('robot')) return 'Robotics';
  if (c.includes('proto') || c.includes('breadboard')) return 'Prototyping';
  return cat;
}

// Helper to map our component types to standard categories
export function getCircuitoCategory(comp) {
  if (['arduino_uno', 'esp32'].includes(comp.type) || comp.category === 'Microcontrollers' || comp.category === 'Controllers') return 'Controllers';
  if (['multimeter', 'oscilloscope', 'function_generator', 'cro_meter', 'ammeter'].includes(comp.type) || comp.category === 'Instruments') return 'Instruments';
  if (['diode', 'zener_diode', 'bridge_rectifier', 'transistor_npn', 'transistor_pnp', 'jfet_n', 'transistor_bc107', 'mosfet_n'].includes(comp.type) || comp.category === 'Semiconductors') return 'Semiconductors';
  if (['ldr_module', 'mq2_sensor', 'ultrasonic', 'dht11'].includes(comp.type) || comp.category === 'Sensors') return 'Sensors';
  if (['led', 'servo_motor', 'dc_motor', 'relay_module', 'buzzer'].includes(comp.type) || comp.category === 'Actuators') return 'Actuators';
  if (['battery', 'dc_source', 'gnd', 'solar', 'controller', 'battery_7v4', 'ac_source', 'ac_mains', 'vref_source', 'vcc_rail'].includes(comp.type) || comp.category === 'Power') return 'Power';
  if (['l298n_driver', 'ir_line_tracker', 'robot_drive'].includes(comp.type) || comp.category === 'Robotics') return 'Robotics';
  if (['breadboard'].includes(comp.type) || comp.category === 'Prototyping') return 'Prototyping';
  return 'Passives';
}

/**
 * CircuitoComponentPicker
 * Provides an authentic component library UI:
 * - Search for a component...
 * - Colored category pills synced with app category toolbar
 * - Multi-column responsive visual cards with preview SVG, titles, spec tags, and 1-click addition
 */
export default function CircuitoComponentPicker({
  onSelectComponent,
  isOpen = true,
  onClose = null,
  onExpand = null,
  isModal = false,
  title = "Component Library",
  subTitle = "Choose your controller, sensors and electronic components. Automatically generate wiring diagrams and project code",
  className = "",
  activeCategory = 'All',
  onSelectCategory = null
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(() => normalizeCategory(activeCategory));

  React.useEffect(() => {
    if (activeCategory) {
      setSelectedCategory(normalizeCategory(activeCategory));
    }
  }, [activeCategory]);

  // Filter catalog based on active category and live search term
  const filteredList = useMemo(() => {
    const normSelected = normalizeCategory(selectedCategory);
    return COMPONENT_CATALOG.filter((comp) => {
      const cat = getCircuitoCategory(comp);
      const matchesCategory =
        normSelected === 'All' ||
        cat === normSelected ||
        comp.category === normSelected ||
        (normSelected === 'Sensors' && ['ldr_module', 'mq2_sensor', 'ultrasonic', 'dht11', 'ir_line_tracker'].includes(comp.type)) ||
        (normSelected === 'Actuators' && ['led', 'servo_motor', 'dc_motor', 'relay_module', 'buzzer', 'robot_drive'].includes(comp.type)) ||
        (normSelected === 'Power' && ['battery', 'dc_source', 'gnd', 'solar', 'controller', 'battery_7v4', 'ac_source', 'ac_mains', 'vref_source', 'vcc_rail'].includes(comp.type)) ||
        (normSelected === 'Semiconductors' && comp.category === 'Semiconductors') ||
        (normSelected === 'Passives' && (comp.category === 'Passives' || ['resistor', 'capacitor', 'potentiometer', 'transformer'].includes(comp.type)));

      if (!matchesCategory) return false;

      if (!searchTerm.trim()) return true;

      const q = searchTerm.toLowerCase();
      const inLabel = comp.label?.toLowerCase().includes(q);
      const inType = comp.type?.toLowerCase().includes(q);
      const inVal = comp.val?.toLowerCase().includes(q);
      const inCat = comp.category?.toLowerCase().includes(q);
      const inPins = comp.pins?.some((p) => p.name?.toLowerCase().includes(q));

      return inLabel || inType || inVal || inCat || inPins;
    });
  }, [searchTerm, selectedCategory]);

  const content = (
    <div className={`flex flex-col h-full bg-white dark:bg-[#0b101d] text-slate-800 dark:text-slate-100 font-sans select-none ${className}`}>
      {/* ── Top Brand Banner ── */}
      <div className="p-2.5 bg-slate-900 border-b border-slate-800 text-white shrink-0 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="bg-white text-slate-950 font-black tracking-wider text-[11px] px-2 py-0.5 rounded shadow">
            COMPONENTS
          </div>
          <span className="text-[11px] font-bold text-slate-300 hidden sm:inline">
            Interactive Parts Library
          </span>
        </div>
        <div className="flex items-center gap-1">
          {onExpand && !isModal && (
            <button
              onClick={onExpand}
              className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
              title="Expand to Fullscreen Component Library"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          )}
          {onClose && (
            <button
              onClick={onClose}
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
              title="Close Library"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* ── Search Bar Section ── */}
      <div className="p-3 bg-slate-50 dark:bg-[#070b14] border-b border-slate-200 dark:border-[#1a253c] shrink-0">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search for a component (e.g. Arduino, L298N, Servo, LED, Motor)..."
            className="w-full pl-9 pr-8 py-2 bg-white dark:bg-[#0e1726] border border-slate-300 dark:border-[#22314e] focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 outline-none transition shadow-sm font-medium"
            autoFocus={isModal}
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-white"
              title="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* ── Category Filter Pills ── */}
        <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
          {CIRCUITO_CATEGORIES.map((cat) => {
            const isActive = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => {
                  setSelectedCategory(cat.id);
                  if (onSelectCategory) {
                    onSelectCategory(cat.id);
                  }
                }}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-all cursor-pointer ${
                  isActive
                    ? 'bg-cyan-600 text-white border-cyan-500 shadow-sm scale-105'
                    : `${cat.color} hover:brightness-95 hover:scale-102`
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Multi-Column Visual Component Cards Grid ── */}
      <div className="flex-1 overflow-y-auto p-3 bg-slate-100/60 dark:bg-[#080d19]">
        <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 mb-2 flex items-center justify-between px-1">
          <span>{filteredList.length} Components Available</span>
          <span className="text-[9px] text-cyan-600 dark:text-cyan-400">Click to place directly on workspace</span>
        </div>

        {filteredList.length === 0 ? (
          <div className="h-48 flex flex-col items-center justify-center text-center p-4 text-slate-400">
            <Search className="w-8 h-8 stroke-1 text-slate-300 dark:text-slate-600 mb-2" />
            <p className="text-xs font-bold text-slate-600 dark:text-slate-300">No components found for "{searchTerm}"</p>
            <p className="text-[10px] text-slate-400 mt-1">Try searching for "Arduino", "Motor", "Sensor", or "Battery"</p>
          </div>
        ) : (
          <div className={isModal ? "grid grid-cols-2 sm:grid-cols-3 gap-3" : "grid grid-cols-2 gap-2"}>
            {filteredList.map((comp) => {
              return (
                <div
                  key={comp.type}
                  onClick={() => onSelectComponent(comp)}
                  className="group relative bg-white dark:bg-[#0e1627] hover:bg-cyan-50/40 dark:hover:bg-[#15223c] border border-slate-200 dark:border-[#1a253c] hover:border-cyan-500 dark:hover:border-cyan-400 rounded-xl p-2.5 flex flex-col items-center justify-between text-center cursor-pointer transition-all duration-150 hover:shadow-lg hover:shadow-cyan-500/10 hover:-translate-y-0.5 active:scale-95"
                  title={`Add ${comp.label} to circuit`}
                >
                  {/* Category Pill Tag */}
                  <span className="absolute top-1.5 left-1.5 text-[8px] font-bold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700/60">
                    {comp.pins?.length || 2}P
                  </span>

                  {/* Centered Graphic Thumbnail */}
                  <div className="w-full h-16 flex items-center justify-center py-1 overflow-hidden transition-transform group-hover:scale-108">
                    <ComponentGraphic type={comp.type} val={comp.val} width={56} height={34} />
                  </div>

                  {/* Component Title & Subtitle */}
                  <div className="w-full mt-1.5">
                    <div className="text-[11px] font-bold text-slate-800 dark:text-slate-100 leading-tight line-clamp-2 group-hover:text-cyan-600 dark:group-hover:text-cyan-300 transition-colors">
                      {comp.label}
                    </div>
                    <div className="text-[9px] font-mono text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {comp.val || comp.category}
                    </div>
                  </div>

                  {/* Hover "+ Add" Pill Button */}
                  <div className="mt-2 w-full pt-1 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-center">
                    <span className="text-[10px] font-bold text-cyan-600 dark:text-cyan-400 flex items-center gap-1 group-hover:underline">
                      <Plus className="w-3 h-3 stroke-[2.5]" />
                      <span>Add to Circuit</span>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── Footer Banner ── */}
      <div className="p-2.5 bg-slate-50 dark:bg-[#070b14] border-t border-slate-200 dark:border-[#1a253c] text-[10px] text-slate-500 dark:text-slate-400 flex items-center justify-between shrink-0">
        <span className="truncate">
          💡 <b>Tip:</b> Choose your controller, sensors and electronic components to automatically wire them.
        </span>
      </div>
    </div>
  );

  // If used as a modal overlay (e.g. In 3D or expanded view)
  if (isModal) {
    if (!isOpen) return null;
    return (
      <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 animate-fade-in">
        <div className="relative w-full max-w-3xl h-[85vh] bg-white dark:bg-[#0b101d] rounded-2xl shadow-2xl border border-white/20 overflow-hidden flex flex-col">
          {content}
        </div>
      </div>
    );
  }

  // Otherwise, render inline (e.g., inside 2D sidebar or 3D drawer)
  return content;
}
