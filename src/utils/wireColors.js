// Distinct jumper wire colors mapped by pin function and rotating signal palette

const SIGNAL_PALETTE = [
  '#2563eb', // Royal Blue
  '#16a34a', // Emerald Green
  '#f97316', // Orange
  '#9333ea', // Purple
  '#0d9488', // Teal
  '#eab308', // Amber Yellow
  '#db2777', // Magenta
  '#0284c7', // Sky Blue
  '#65a30d', // Lime Green
  '#ea580c'  // Deep Orange
];

/**
 * Picks a realistic, clearly distinguishable color for each jumper wire
 * based on pin roles (VCC=Red, GND=Charcoal/Black, Clock/Data/PWM/Signal=distinct colors)
 */
export function getDistinctWireColor(fromPinName = '', toPinName = '', wireIndex = 0) {
  const combined = `${fromPinName} ${toPinName}`.toLowerCase();

  if (/\b(gnd|ground|com|b-|v-|bat-|in-|out-)\b|\b-\b/.test(combined)) {
    return '#1e293b';
  }
  if (/\b(vcc|5v|3v3|3\.3v|vin|pv\+|b\+|v\+|bat\+|in\+|out\+|7\.4v)\b/.test(combined)) {
    return '#ef4444';
  }
  if (/\b(scl|sck|clk)\b/.test(combined)) {
    return '#9333ea';
  }
  if (/\b(sda|i2c|miso|rx)\b/.test(combined)) {
    return '#2563eb';
  }
  if (/\b(trig|pwm|sig|mosi|tx)\b/.test(combined)) {
    return '#f97316';
  }
  if (/\b(echo|int|irq|rst)\b/.test(combined)) {
    return '#0d9488';
  }

  return SIGNAL_PALETTE[Math.abs(wireIndex) % SIGNAL_PALETTE.length];
}
