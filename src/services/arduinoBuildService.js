// Arduino CLI & Isolated Build Service Client for PIVOT Studio

export const DEFAULT_BUILD_SERVICE_URL = 'http://127.0.0.1:3001';

export const BOARD_PROFILES = [
  {
    id: 'esp32_devkit_v1',
    name: 'ESP32 DevKit V1 (WROOM-32)',
    fqbn: 'esp32:esp32:esp32',
    coreId: 'esp32:esp32',
    arch: 'Xtensa LX6 @ 240MHz',
    uploadMethod: 'esptool-webserial',
    defaultBaud: 115200,
    maxFlash: 1310720,
    maxRam: 327680
  },
  {
    id: 'arduino_uno',
    name: 'Uno R3 (ATmega328P)',
    fqbn: 'arduino:avr:uno',
    coreId: 'arduino:avr',
    arch: 'AVR 8-bit @ 16MHz',
    uploadMethod: 'companion-cli',
    defaultBaud: 9600,
    maxFlash: 32256,
    maxRam: 2048
  },
  {
    id: 'arduino_nano',
    name: 'Nano (ATmega328P)',
    fqbn: 'arduino:avr:nano',
    coreId: 'arduino:avr',
    arch: 'AVR 8-bit @ 16MHz',
    uploadMethod: 'companion-cli',
    defaultBaud: 9600,
    maxFlash: 30720,
    maxRam: 2048
  },
  {
    id: 'rp2040_pico',
    name: 'RP2040 Pico Dual-Core',
    fqbn: 'rp2040:rp2040:rpipico',
    coreId: 'rp2040:rp2040',
    arch: 'ARM Cortex-M0+ @ 133MHz',
    uploadMethod: 'companion-cli',
    defaultBaud: 115200,
    maxFlash: 2097152,
    maxRam: 262144
  }
];

export const CURATED_LIBRARIES = [
  { name: 'MFRC522', desc: '13.56MHz RFID Reader SPI driver (RC522)', author: 'GithubCommunity' },
  { name: 'Keypad', desc: '4x4 Matrix Membrane Keypad scanner', author: 'Mark Stanley, Alexander Brevig' },
  { name: 'LiquidCrystal I2C', desc: 'I2C 16x2 & 20x4 Character LCD display driver', author: 'Frank de Brabander' },
  { name: 'DHT sensor library', desc: 'DHT11 & DHT22 (AM2302) temperature/humidity', author: 'Adafruit' },
  { name: 'Adafruit ADXL345', desc: 'ADXL345 3-Axis Digital Accelerometer driver', author: 'Adafruit' },
  { name: 'Adafruit Unified Sensor', desc: 'Common sensor dependency for Adafruit drivers', author: 'Adafruit' },
  { name: 'VL53L0X', desc: 'Laser Time-of-Flight ranging sensor I2C', author: 'Pololu' },
  { name: 'TinyGSM', desc: 'SIM800L / SIM900 GPRS GSM cellular library', author: 'Volodymyr Shymanskyy' }
];

export function getSavedBuildServiceUrl() {
  try {
    return localStorage.getItem('pivot_build_service_url') || DEFAULT_BUILD_SERVICE_URL;
  } catch {
    return DEFAULT_BUILD_SERVICE_URL;
  }
}

export function setSavedBuildServiceUrl(url) {
  try {
    localStorage.setItem('pivot_build_service_url', url || DEFAULT_BUILD_SERVICE_URL);
  } catch {}
}

export function scrubSensitiveOutput(text = '') {
  return String(text)
    .split('\n')
    .map((line) =>
      /(password|wifi_pass|api[_-]?key|secret|bearer|token)\s*[:=]/i.test(line)
        ? '[REDACTED SENSITIVE OUTPUT]'
        : line
    )
    .join('\n');
}

async function fetchJsonWithTimeout(url, options = {}, timeoutMs = 8000) {
  const ctrl = new AbortController();
  const id = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: ctrl.signal });
    const data = await res.json().catch(() => ({}));
    return { status: res.status, ok: res.ok, data };
  } finally {
    clearTimeout(id);
  }
}

export async function checkBuildServiceHealth(baseUrl = getSavedBuildServiceUrl()) {
  try {
    const { ok, data } = await fetchJsonWithTimeout(`${baseUrl.replace(/\/$/, '')}/api/health`, {}, 3500);
    if (!ok) {
      return { serviceOnline: false, cliInstalled: false, message: 'Build service responded with HTTP error.' };
    }
    return data;
  } catch {
    return {
      serviceOnline: false,
      cliInstalled: false,
      message: `Build service unreachable at ${baseUrl}. Start "node backend/build-service/server.js" or set a valid remote URL.`
    };
  }
}

export async function compileSketch({ baseUrl = getSavedBuildServiceUrl(), fqbn, files }) {
  try {
    const { status, data } = await fetchJsonWithTimeout(
      `${baseUrl.replace(/\/$/, '')}/api/compile`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fqbn, files })
      },
      65000
    );

    if (status === 424 || data?.toolchainMissing) {
      return {
        ok: false,
        serviceOnline: true,
        toolchainMissing: true,
        exitCode: data?.exitCode ?? 127,
        compilerOutput: scrubSensitiveOutput(data?.compilerOutput || 'arduino-cli toolchain not installed on build host.'),
        diagnostics: data?.diagnostics || [],
        artifacts: {}
      };
    }

    return {
      ok: Boolean(data?.ok) && data?.exitCode === 0 && Object.keys(data?.artifacts || {}).length > 0,
      serviceOnline: true,
      toolchainMissing: false,
      exitCode: data?.exitCode ?? (data?.ok ? 0 : 1),
      compilerOutput: scrubSensitiveOutput(data?.compilerOutput || data?.error || ''),
      diagnostics: data?.diagnostics || [],
      memory: data?.memory || {},
      artifacts: data?.artifacts || {}
    };
  } catch (err) {
    return {
      ok: false,
      serviceOnline: false,
      toolchainMissing: false,
      exitCode: -1,
      compilerOutput: `[BUILD SERVICE OFFLINE] Could not reach build service at ${baseUrl} (${err.message}). Real compilation cannot proceed without the backend build service.`,
      diagnostics: [],
      artifacts: {}
    };
  }
}

export async function uploadViaCompanionCli({ baseUrl = getSavedBuildServiceUrl(), fqbn, port, artifacts }) {
  const { data } = await fetchJsonWithTimeout(
    `${baseUrl.replace(/\/$/, '')}/api/upload`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fqbn, port, artifacts })
    },
    65000
  );
  return data;
}

export async function listInstalledLibraries(baseUrl = getSavedBuildServiceUrl(), query = '') {
  const qs = query ? `?q=${encodeURIComponent(query)}` : '';
  const { data } = await fetchJsonWithTimeout(`${baseUrl.replace(/\/$/, '')}/api/libraries${qs}`, {}, 15000);
  return data;
}

export async function manageLibrary(baseUrl = getSavedBuildServiceUrl(), name, action = 'install') {
  const { data } = await fetchJsonWithTimeout(
    `${baseUrl.replace(/\/$/, '')}/api/libraries/${action}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name })
    },
    50000
  );
  return data;
}

export async function listBoardCores(baseUrl = getSavedBuildServiceUrl()) {
  const { data } = await fetchJsonWithTimeout(`${baseUrl.replace(/\/$/, '')}/api/boards`, {}, 10000);
  return data;
}

export async function installBoardCore(baseUrl = getSavedBuildServiceUrl(), coreId) {
  const { data } = await fetchJsonWithTimeout(
    `${baseUrl.replace(/\/$/, '')}/api/boards/install`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ coreId })
    },
    125000
  );
  return data;
}
