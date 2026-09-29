import React, { useState, useMemo } from 'react';
import { Search, X, Layers, Cpu, Compass, Radio, Zap, Sliders, Check, Plus, Maximize2 } from 'lucide-react';
import { ComponentGraphic, COMPONENT_CATALOG } from './CircuitBuilderProteus';

// Clean neutral category definitions (no rainbow colors)
const BASE_CATEGORIES = [
  { id: 'All', label: 'All' },
  { id: 'Passives', label: 'Passives' },
  { id: 'Semiconductors', label: 'Semicon' },
  { id: 'Sensors', label: 'Sensors' },
  { id: 'Actuators', label: 'Actuators' },
  { id: 'Power', label: 'Power' },
  { id: 'Instruments', label: 'Instruments' },
  { id: 'Controllers', label: 'Controllers' },
  { id: 'Robotics', label: 'Robotics' },
  { id: 'Prototyping', label: 'Breadboard', only3D: true },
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
 * Clean, professional component library UI:
 * - Simple neutral options without AI rainbow styling
 * - Breadboard available exclusively for 3D world
 * - Snappy, solid interactions without bouncing animations
 */
export default function CircuitoComponentPicker({
  onSelectComponent,
  isOpen = true,
  onClose = null,
  onExpand = null,
  isModal = false,
  title = "Component Library",
  subTitle = "Choose your controller, sensors and electronic components.",
  className = "",
  activeCategory = 'All',
  onSelectCategory = null,
  is3D = false
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(() => normalizeCategory(activeCategory));

  React.useEffect(() => {
    if (activeCategory) {
      setSelectedCategory(normalizeCategory(activeCategory));
    }
  }, [activeCategory]);

  // Categories filtered by 2D vs 3D mode (Breadboard is ONLY in 3D)
  const availableCategories = useMemo(() => {
    return BASE_CATEGORIES.filter((c) => !c.only3D || is3D);
  }, [is3D]);

  // If currently selected category is not available in 2D (like Breadboard), reset to All
  React.useEffect(() => {
    if (!is3D && selectedCategory === 'Prototyping') {
      setSelectedCategory('All');
      if (onSelectCategory) onSelectCategory('All');
    }
  }, [is3D, selectedCategory, onSelectCategory]);

  // Filter catalog based on active category, search term, and 2D/3D mode
  const filteredList = useMemo(() => {
    const normSelected = normalizeCategory(selectedCategory);
    return COMPONENT_CATALOG.filter((comp) => {
      // Exclude breadboard from 2D mode completely
      if (!is3D && (comp.type === 'breadboard' || comp.category === 'Prototyping')) {
        return false;
      }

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
  }, [searchTerm, selectedCategory, is3D]);

  const content = (
    <div className={`flex flex-col h-full bg-white dark:bg-[#0b101d] text-slate-800 dark:text-slate-100 font-sans select-none ${className}`}>
      {/* ── Top Brand Banner ── */}
      <div className="p-2.5 bg-slate-900 border-b border-slate-800 text-white shrink-0 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="bg-white text-slate-950 font-bold tracking-wider text-[11px] px-2 py-0.5 rounded">
            COMPONENTS
          </div>
          <span className="text-[11px] font-semibold text-slate-300 hidden sm:inline">
            Parts Library
          </span>
        </div>
        <div className="flex items-center gap-1">
          {onExpand && !isModal && (
            <button
              onClick={onExpand}
              className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              title="Expand to Fullscreen Component Library"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          )}
          {onClose && (
            <button
              onClick={onClose}
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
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
            placeholder="Search components (e.g. Resistor, LED, Sensor, Arduino)..."
            className="w-full pl-9 pr-8 py-2 bg-white dark:bg-[#0e1726] border border-slate-300 dark:border-[#22314e] focus:border-slate-400 dark:focus:border-slate-500 rounded-lg text-xs text-slate-900 dark:text-white placeholder-slate-400 outline-none transition-colors font-medium"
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

        {/* ── Simple, Neutral Category Filter Options (No rainbow colors) ── */}
        <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
          {availableCategories.map((cat) => {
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
                className={`px-2.5 py-1 rounded-md text-[10px] font-semibold border transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-950 dark:border-white shadow-xs'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100 hover:text-slate-900 dark:bg-[#0f1728] dark:text-slate-300 dark:border-[#1e2a44] dark:hover:bg-[#18233a] dark:hover:text-white'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Multi-Column Visual Component Cards Grid (Clean, no bouncy hover) ── */}
      <div className="flex-1 overflow-y-auto p-3 bg-slate-100/60 dark:bg-[#080d19]">
        <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 mb-2 flex items-center justify-between px-1">
          <span>{filteredList.length} Components Available</span>
          <span className="text-[9px] text-slate-600 dark:text-slate-400 font-medium">Click to place on workspace</span>
        </div>

        {filteredList.length === 0 ? (
          <div className="h-48 flex flex-col items-center justify-center text-center p-4 text-slate-400">
            <Search className="w-8 h-8 stroke-1 text-slate-300 dark:text-slate-600 mb-2" />
            <p className="text-xs font-bold text-slate-600 dark:text-slate-300">No components found for "{searchTerm}"</p>
            <p className="text-[10px] text-slate-400 mt-1">Try searching for "Resistor", "Sensor", or "Motor"</p>
          </div>
        ) : (
          <div className={isModal ? "grid grid-cols-2 sm:grid-cols-3 gap-2.5" : "grid grid-cols-2 gap-2"}>
            {filteredList.map((comp) => {
              return (
                <div
                  key={comp.type}
                  onClick={() => onSelectComponent(comp)}
                  className="group relative bg-white dark:bg-[#0e1627] hover:bg-slate-50 dark:hover:bg-[#141f36] border border-slate-200 dark:border-[#1a253c] hover:border-slate-400 dark:hover:border-slate-500 rounded-lg p-2.5 flex flex-col items-center justify-between text-center cursor-pointer transition-colors duration-150"
                  title={`Add ${comp.label} to circuit`}
                >
                  {/* Pin Count Tag */}
                  <span className="absolute top-1.5 left-1.5 text-[8px] font-bold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700/60">
                    {comp.pins?.length || 2}P
                  </span>

                  {/* Centered Graphic Thumbnail */}
                  <div className="w-full h-16 flex items-center justify-center py-1 overflow-hidden">
                    <ComponentGraphic type={comp.type} val={comp.val} width={56} height={34} />
                  </div>

                  {/* Component Title & Subtitle */}
                  <div className="w-full mt-1.5">
                    <div className="text-[11px] font-bold text-slate-800 dark:text-slate-100 leading-tight line-clamp-2 transition-colors">
                      {comp.label}
                    </div>
                    <div className="text-[9px] font-mono text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {comp.val || comp.category}
                    </div>
                  </div>

                  {/* Simple "+ Add" Text */}
                  <div className="mt-2 w-full pt-1 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-center">
                    <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1 group-hover:text-slate-900 dark:group-hover:text-white">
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
          Select any component to place it on the schematic canvas.
        </span>
      </div>
    </div>
  );

  // If used as a modal overlay (e.g. In 3D or expanded view)
  if (isModal) {
    if (!isOpen) return null;
    return (
      <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3">
        <div className="relative w-full max-w-3xl h-[85vh] bg-white dark:bg-[#0b101d] rounded-xl shadow-2xl border border-white/20 overflow-hidden flex flex-col">
          {content}
        </div>
      </div>
    );
  }

  // Otherwise, render inline
  return content;
}
