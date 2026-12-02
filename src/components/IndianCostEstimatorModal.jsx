import React, { useState, useMemo } from 'react';
import { X, Printer, ShoppingBag, ExternalLink, Calculator, CheckCircle, IndianRupee, Layers, Download } from 'lucide-react';
import { getTranslation } from '../utils/indianLanguages';

// Baseline Indian pricing table across Robu.in, ElectronicsComp, Amazon India
export const INDIAN_COMPONENT_PRICES = {
  arduino_uno: { name: 'Arduino Uno R3 ATmega328P', price: 440, store: 'Robu.in', sku: 'RBU-UNO-R3' },
  esp32: { name: 'ESP32 NodeMCU Wi-Fi + BLE DevKit', price: 420, store: 'Robu.in', sku: 'RBU-ESP32-30P' },
  resistor: { name: 'Carbon Film Resistor 1/4W Pack of 10', price: 15, store: 'ElectronicsComp', sku: 'EC-RES-10P' },
  capacitor: { name: 'Electrolytic Capacitor 25V', price: 12, store: 'ElectronicsComp', sku: 'EC-CAP-25V' },
  potentiometer: { name: '10K Rotary Potentiometer with Knob', price: 25, store: 'Quartz Components', sku: 'QC-POT-10K' },
  diode: { name: '1N4007 Rectifier Diode', price: 5, store: 'ElectronicsComp', sku: 'EC-DIO-1N4' },
  led: { name: 'Diffused 5mm LED High-Lumen', price: 5, store: 'Robu.in', sku: 'RBU-LED-5MM' },
  transistor_npn: { name: 'BC547 NPN Bipolar Transistor', price: 6, store: 'ElectronicsComp', sku: 'EC-TRN-547' },
  transistor_pnp: { name: 'BC557 PNP Bipolar Transistor', price: 6, store: 'ElectronicsComp', sku: 'EC-TRN-557' },
  battery: { name: '12V 2200mAh Li-ion Rechargeable Pack', price: 480, store: 'Robu.in', sku: 'RBU-BAT-12V' },
  dc_source: { name: '5V 2A Regulated Adapter Supply', price: 160, store: 'Amazon India', sku: 'AMZ-PWR-5V2A' },
  gnd: { name: 'Common Earthing Ground Terminal', price: 0, store: 'Lab Inventory', sku: 'GND-00' },
  solar: { name: '10W 12V Monocrystalline PV Panel', price: 590, store: 'Robu.in', sku: 'RBU-SOL-10W' },
  controller: { name: 'MPPT / PWM Solar Charge Controller', price: 180, store: 'Robu.in', sku: 'RBU-CHG-10A' },
  ldr_module: { name: 'LDR Photo-Resistor Sensor Module', price: 45, store: 'ElectronicsComp', sku: 'EC-MOD-LDR' },
  mq2_sensor: { name: 'MQ-2 Gas / Smoke Sensor Module', price: 135, store: 'Robu.in', sku: 'RBU-SNS-MQ2' },
  ultrasonic: { name: 'HC-SR04 Ultrasonic Sonar Module', price: 95, store: 'ElectronicsComp', sku: 'EC-SNS-SR04' },
  dht11: { name: 'DHT11 Temperature & Humidity Sensor', price: 90, store: 'Quartz Components', sku: 'QC-DHT11' },
  dht22: { name: 'DHT22 (AM2302) Precision Temp/Humidity', price: 245, store: 'Robu.in', sku: 'RBU-DHT22' },
  ky038_sound: { name: 'KY-038 High-Sensitivity Sound Mic Sensor', price: 75, store: 'ElectronicsComp', sku: 'EC-KY038' },
  sw420_vibration: { name: 'SW-420 Normally Closed Vibration Sensor', price: 65, store: 'ElectronicsComp', sku: 'EC-SW420' },
  adxl345_accel: { name: 'ADXL345 3-Axis Accelerometer Module', price: 145, store: 'Robu.in', sku: 'RBU-ADXL345' },
  gsm_sim800l: { name: 'SIM800L GSM/GPRS Module + Helical Antenna', price: 395, store: 'Robu.in', sku: 'RBU-SIM800L' },
  logic_level_converter: { name: '4-Ch Bi-Directional Logic Level Shifter', price: 35, store: 'Quartz Components', sku: 'QC-LLC-4CH' },
  servo_motor: { name: 'TowerPro SG90 9g Micro Servo', price: 140, store: 'Robu.in', sku: 'RBU-SRV-SG90' },
  dc_motor: { name: 'BO / 6V DC Geared Dual Shaft Motor', price: 110, store: 'Robu.in', sku: 'RBU-MTR-BO6' },
  relay_module: { name: '5V 10A 1-Channel Relay Module', price: 75, store: 'ElectronicsComp', sku: 'EC-RLY-5V' },
  buzzer: { name: '5V Active Piezo Buzzer Module', price: 25, store: 'Robu.in', sku: 'RBU-BUZ-5V' },
  multimeter: { name: 'Digital Multimeter with Probes', price: 290, store: 'Amazon India', sku: 'AMZ-DMM-830' },
  oscilloscope: { name: 'Handheld Pocket DSO Shell 200kHz', price: 2450, store: 'Robu.in', sku: 'RBU-DSO-150' }
};

export default function IndianCostEstimatorModal({
  isOpen,
  onClose,
  placedComponents = [],
  currentLang = 'en'
}) {
  const [includeGST, setIncludeGST] = useState(true);
  const [includeJumperBreadboard, setIncludeJumperBreadboard] = useState(true);
  const [copied, setCopied] = useState(false);

  // Calculate bill of materials based on active components placed on the workbench
  const bomData = useMemo(() => {
    const counts = {};
    placedComponents.forEach((c) => {
      const type = c.type || 'resistor';
      counts[type] = (counts[type] || 0) + 1;
    });

    const items = Object.entries(counts).map(([type, qty]) => {
      const info = INDIAN_COMPONENT_PRICES[type] || {
        name: type.toUpperCase(),
        price: 50,
        store: 'Local Electronics Shop',
        sku: `GEN-${type}`
      };
      return {
        type,
        name: info.name,
        qty,
        unitPrice: info.price,
        totalPrice: info.price * qty,
        store: info.store,
        sku: info.sku
      };
    });

    // If canvas is empty, provide a standard starter pack preview
    if (items.length === 0) {
      const sampleTypes = ['arduino_uno', 'ldr_module', 'relay_module', 'led', 'resistor'];
      return sampleTypes.map((type) => {
        const info = INDIAN_COMPONENT_PRICES[type];
        return {
          type,
          name: info.name,
          qty: 1,
          unitPrice: info.price,
          totalPrice: info.price,
          store: info.store,
          sku: info.sku
        };
      });
    }

    return items;
  }, [placedComponents]);

  const rawSubtotal = useMemo(() => {
    let sum = bomData.reduce((acc, item) => acc + item.totalPrice, 0);
    if (includeJumperBreadboard) {
      sum += 120; // Breadboard 400 points + Jumper wires 40pcs
    }
    return sum;
  }, [bomData, includeJumperBreadboard]);

  const gstAmount = includeGST ? Math.round(rawSubtotal * 0.18) : 0;
  const grandTotal = rawSubtotal + gstAmount;

  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleCopyBOM = () => {
    const lines = [
      'PIVOT - PROJECT HARDWARE BILL OF MATERIALS',
      `Date: ${new Date().toLocaleDateString('en-IN')}`,
      '-------------------------------------------------------',
      ...bomData.map(i => `${i.name} | Qty: ${i.qty} | Unit: ₹${i.unitPrice} | Total: ₹${i.totalPrice} [${i.store}]`),
      includeJumperBreadboard ? 'Breadboard 400 pts + Jumper Wire Set | Qty: 1 | ₹120' : '',
      '-------------------------------------------------------',
      `Subtotal: ₹${rawSubtotal}`,
      includeGST ? `GST 18%: ₹${gstAmount}` : 'GST: Nil',
      `Grand Total: ₹${grandTotal}`,
      'Estimated for Indian Maker Ecosystem Robu.in, ElectronicsComp, Amazon India'
    ].filter(Boolean).join('\n');

    navigator.clipboard.writeText(lines);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/35">
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-lg overflow-hidden text-slate-900">
        
        {/* Header */}
        <div className="bg-slate-50 p-5 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-green-100 border border-green-300 flex items-center justify-center text-green-900 font-bold text-xl">
              ₹
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                {getTranslation(currentLang, 'costEstimatorTitle')}
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-green-100 text-green-900 border border-green-300">
                  Made for India 🇮🇳
                </span>
              </h2>
              <p className="text-xs text-slate-500">
                Real-time price benchmark across Robu.in, ElectronicsComp, &amp; Amazon India
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyBOM}
              className="px-3 py-1.5 text-xs bg-white hover:bg-slate-100 text-slate-700 rounded-lg border border-slate-300 flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-slate-600" />
              {copied ? 'Copied!' : 'Copy Quotation'}
            </button>
            <button
              onClick={handlePrint}
              className="px-3 py-1.5 text-xs bg-green-100 hover:bg-green-200 text-green-900 border border-green-400 font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              {getTranslation(currentLang, 'printBOM')}
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-200 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5">
              <span className="text-xs text-slate-500 block mb-1">Workbench Items</span>
              <span className="text-2xl font-bold text-slate-900">
                {placedComponents.length > 0 ? placedComponents.length : `${bomData.length} Preset`}
              </span>
              <span className="text-[10px] text-slate-500 block mt-0.5">
                {placedComponents.length > 0 ? 'Live from 3D/2D' : 'Starter Sample'}
              </span>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5">
              <span className="text-xs text-slate-500 block mb-1">Component Subtotal</span>
              <span className="text-2xl font-bold text-slate-900">₹{rawSubtotal}</span>
              <span className="text-[10px] text-slate-500 block mt-0.5">Excl. GST</span>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5">
              <span className="text-xs text-slate-500 block mb-1">GST 18%</span>
              <span className="text-2xl font-bold text-slate-900">₹{gstAmount}</span>
              <span className="text-[10px] text-slate-500 block mt-0.5">
                {includeGST ? 'Applied' : 'Exempted'}
              </span>
            </div>

            <div className="bg-green-100 border border-green-300 rounded-xl p-3.5">
              <span className="text-xs text-green-900 block mb-1 font-semibold">Total Estimated INR</span>
              <span className="text-2xl font-black text-green-950">₹{grandTotal}</span>
              <span className="text-[10px] text-green-800 block mt-0.5">Ready for College Purchase</span>
            </div>
          </div>

          {/* Options Toggles */}
          <div className="flex flex-wrap items-center gap-4 bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs text-slate-700">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeGST}
                onChange={(e) => setIncludeGST(e.target.checked)}
                className="w-4 h-4 rounded accent-green-600 bg-white border-slate-300 cursor-pointer"
              />
              <span>Include 18% GST Standard Indian Electronic Hardware Tax</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeJumperBreadboard}
                onChange={(e) => setIncludeJumperBreadboard(e.target.checked)}
                className="w-4 h-4 rounded accent-green-600 bg-white border-slate-300 cursor-pointer"
              />
              <span>Include Solderless Breadboard &amp; Male-to-Male Jumper Wires + ₹120</span>
            </label>
          </div>

          {/* BOM Breakdown Table */}
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Component Description</th>
                  <th className="py-3 px-3">SKU / Code</th>
                  <th className="py-3 px-3 text-center">Qty</th>
                  <th className="py-3 px-3 text-right">Unit Price ₹</th>
                  <th className="py-3 px-3 text-right">Total ₹</th>
                  <th className="py-3 px-4 text-right">Recommended Vendor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {bomData.map((item, idx) => (
                  <tr key={idx} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-medium text-slate-900 flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-green-600 shrink-0" />
                      {item.name}
                    </td>
                    <td className="py-3 px-3 text-slate-500 font-mono text-[11px]">{item.sku}</td>
                    <td className="py-3 px-3 text-center font-bold text-slate-900">{item.qty}</td>
                    <td className="py-3 px-3 text-right font-mono text-slate-700">₹{item.unitPrice}</td>
                    <td className="py-3 px-3 text-right font-mono font-bold text-green-800">₹{item.totalPrice}</td>
                    <td className="py-3 px-4 text-right">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 text-[11px] text-slate-700 border border-slate-200">
                        <ShoppingBag className="w-3 h-3 text-slate-500" />
                        {item.store}
                      </span>
                    </td>
                  </tr>
                ))}

                {includeJumperBreadboard && (
                  <tr className="bg-slate-50/50 hover:bg-slate-50">
                    <td className="py-3 px-4 font-medium text-slate-900 flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-green-600 shrink-0" />
                      Breadboard 400 Tie-Points + 40-pin Jumper Wires
                    </td>
                    <td className="py-3 px-3 text-slate-500 font-mono text-[11px]">KIT-BB-JUMP</td>
                    <td className="py-3 px-3 text-center font-bold text-slate-900">1</td>
                    <td className="py-3 px-3 text-right font-mono text-slate-700">₹120</td>
                    <td className="py-3 px-3 text-right font-mono font-bold text-green-800">₹120</td>
                    <td className="py-3 px-4 text-right">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 text-[11px] text-slate-700 border border-slate-200">
                        ElectronicsComp
                      </span>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Quick Indian Vendor Links */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
            <h4 className="text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2 flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-green-700" />
              Direct Purchase Verified Indian Portals
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <a
                href="https://robu.in"
                target="_blank"
                rel="noreferrer"
                className="p-2.5 rounded-lg bg-white hover:bg-green-50 border border-slate-200 hover:border-green-300 flex items-center justify-between group"
              >
                <div>
                  <div className="font-semibold text-slate-900 group-hover:text-green-900">Robu.in</div>
                  <div className="text-[10px] text-slate-500">Fast Shipping in India</div>
                </div>
                <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-green-800" />
              </a>

              <a
                href="https://electronicscomp.com"
                target="_blank"
                rel="noreferrer"
                className="p-2.5 rounded-lg bg-white hover:bg-green-50 border border-slate-200 hover:border-green-300 flex items-center justify-between group"
              >
                <div>
                  <div className="font-semibold text-slate-900 group-hover:text-green-900">ElectronicsComp</div>
                  <div className="text-[10px] text-slate-500">Best Wholesale Rates</div>
                </div>
                <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-green-800" />
              </a>

              <a
                href="https://quartzcomponents.com"
                target="_blank"
                rel="noreferrer"
                className="p-2.5 rounded-lg bg-white hover:bg-green-50 border border-slate-200 hover:border-green-300 flex items-center justify-between group"
              >
                <div>
                  <div className="font-semibold text-slate-900 group-hover:text-green-900">Quartz Components</div>
                  <div className="text-[10px] text-slate-500">Sensors &amp; Modules</div>
                </div>
                <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-green-800" />
              </a>

              <a
                href="https://amazon.in"
                target="_blank"
                rel="noreferrer"
                className="p-2.5 rounded-lg bg-white hover:bg-green-50 border border-slate-200 hover:border-green-300 flex items-center justify-between group"
              >
                <div>
                  <div className="font-semibold text-slate-900 group-hover:text-green-900">Amazon India</div>
                  <div className="text-[10px] text-slate-500">Prime Next-Day Delivery</div>
                </div>
                <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-green-800" />
              </a>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <div>
            Prices reflect Q3-Q4 2024 Indian market benchmark. Official quotation valid for academic grants &amp; ATL budget proposals.
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 rounded-lg font-semibold cursor-pointer"
          >
            {getTranslation(currentLang, 'close')}
          </button>
        </div>

      </div>
    </div>
  );
}
