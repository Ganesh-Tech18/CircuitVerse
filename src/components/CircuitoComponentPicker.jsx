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
  if (['diode', 'zener_diode', 'bridge_rectifier', 'transistor_npn', 'transistor_pnp', 'jfet_n', 'transistor_bc107', 'mosfet_n', 'logic_level_converter'].includes(comp.type) || comp.category === 'Semiconductors') return 'Semiconductors';
  if (['ldr_module', 'mq2_sensor', 'ultrasonic', 'dht11', 'dht22', 'ky038_sound', 'sw420_vibration', 'adxl345_accel', 'gsm_sim800l', 'keypad_4x4', 'rfid_rc522', 'vl53l0x_tof', 'mpu6050_imu'].includes(comp.type) || comp.category === 'Sensors') return 'Sensors';
  if (['led', 'servo_motor', 'dc_motor', 'relay_module', 'buzzer', 'lcd_16x2_i2c', 'coin_vibration_motor'].includes(comp.type) || comp.category === 'Actuators') return 'Actuators';
  if (['battery', 'dc_source', 'gnd', 'solar', 'controller', 'battery_7v4', 'ac_source', 'ac_mains', 'vref_source', 'vcc_rail', 'liion_18650', 'tp4056_charger', 'mt3608_boost'].includes(comp.type) || comp.category === 'Power') return 'Power';
  if (['l298n_driver', 'ir_line_tracker', 'robot_drive', 'smart_cane_housing'].includes(comp.type) || comp.category === 'Robotics') return 'Robotics';
  if (['breadboard', 'perfboard', 'jst_connector', 'jumper_wire_pack'].includes(comp.type) || comp.category === 'Prototyping') return 'Prototyping';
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
      // Exclude solderless breadboard from 2D mode (other prototyping parts stay available in 2D & 3D)
      if (!is3D && comp.type === 'breadboard') {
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

  const formatPinsSummary = (pins = []) => {
    if (!pins.length) return 'No pins';
    const names = pins.map((p) => p.name.split(' ')[0]);
    if (names.length <= 4) return names.join(', ');
    return `${names.slice(0, 3).join(', ')} +${names.length - 3}`;
  };

  const content = (
    <div className={`flex flex-col h-full bg-white text-slate-900 font-sans select-none ${className}`}>
      {/* ── Top Compact Header ── */}
      <div className="px-2.5 py-1.5 bg-white border-b border-slate-200 text-slate-900 shrink-0 flex items-center justify-between">
        <span className="bg-green-100 text-green-900 border border-green-300 font-bold tracking-wider text-[10px] px-1.5 py-0.5 rounded">
          PARTS
        </span>
        <div className="flex items-center gap-1 shrink-0">
          {onExpand && !isModal && (
            <button
              onClick={onExpand}
              className="p-1 rounded text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
              title="Expand Component Library"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          )}
          {onClose && (
            <button
              onClick={onClose}
              className="p-1 rounded text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
              title="Close Library"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* ── Compact Search Bar ── */}
      <div className="px-2 py-1.5 bg-slate-50 border-b border-slate-200 shrink-0">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search parts, values, pins..."
            className="w-full pl-7 pr-6 py-1 bg-white border border-slate-300 focus:border-green-500 rounded-md text-[11px] text-slate-900 placeholder-slate-400 outline-none"
            autoFocus={isModal}
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute right-2 top-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
              title="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* ── Compact Component List / Grid with Details ── */}
      <div className="flex-1 overflow-y-auto p-1.5 bg-white">
        {filteredList.length === 0 ? (
          <div className="h-40 flex flex-col items-center justify-center text-center p-3 text-slate-400">
            <Search className="w-6 h-6 stroke-1 text-slate-300 mb-1.5" />
            <p className="text-[11px] font-semibold text-slate-600">No matches for "{searchTerm}"</p>
            <p className="text-[10px] text-slate-400 mt-0.5">Try Resistor, LED, Sensor, or MCU</p>
          </div>
        ) : (
          <div className={isModal ? "grid grid-cols-2 sm:grid-cols-3 gap-1.5 p-1" : "space-y-1"}>
            {filteredList.map((comp) => {
              const pinCount = comp.pins?.length || 0;
              const pinSummary = formatPinsSummary(comp.pins);
              return (
                <button
                  type="button"
                  key={comp.type}
                  onClick={() => onSelectComponent(comp)}
                  className="group w-full text-left bg-white hover:bg-green-50 border border-slate-200 hover:border-green-400 rounded-md px-2 py-1.5 flex items-center gap-2 cursor-pointer"
                  title={`Place ${comp.label} (${comp.val || comp.category}) — Pins: ${pinSummary}`}
                >
                  {/* Small crisp component symbol */}
                  <div className="w-9 h-7 shrink-0 rounded bg-slate-50 border border-slate-200 flex items-center justify-center overflow-hidden">
                    <ComponentGraphic type={comp.type} val={comp.val} width={32} height={20} />
                  </div>

                  {/* Compact Name + Spec & Pinout Detail */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[11px] font-semibold text-slate-900 truncate">
                        {comp.label}
                      </span>
                      <span className="shrink-0 text-[9px] font-mono px-1 py-0.2 rounded bg-slate-100 text-slate-600 border border-slate-200">
                        {pinCount}P
                      </span>
                    </div>
                    <div className="text-[9.5px] text-slate-500 truncate leading-tight mt-0.5">
                      <span className="font-mono text-slate-700">{comp.val || comp.category}</span>
                      {pinCount > 0 && <span className="text-slate-400"> • {pinSummary}</span>}
                    </div>
                  </div>

                  {/* Subtle Add indicator */}
                  <span className="shrink-0 w-5 h-5 rounded flex items-center justify-center text-slate-400 group-hover:bg-green-100 group-hover:text-green-900">
                    <Plus className="w-3 h-3 stroke-[2.5]" />
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );

  // If used as a modal overlay (e.g. In 3D or expanded view)
  if (isModal) {
    if (!isOpen) return null;
    return (
      <div className="fixed inset-0 z-50 bg-slate-900/35 flex items-center justify-center p-3">
        <div className="relative w-full max-w-3xl h-[85vh] bg-white rounded-xl shadow-lg border border-slate-200 overflow-hidden flex flex-col">
          {content}
        </div>
      </div>
    );
  }

  // Otherwise, render inline
  return content;
}
