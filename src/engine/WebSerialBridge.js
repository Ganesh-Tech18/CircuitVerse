/**
 * WebSerialBridge.js
 * Hardware-in-the-Loop (HIL) Web Serial API Engine for PIVOT
 * Connects physical microcontrollers (Arduino Uno, ESP32, STM32, Raspberry Pi Pico)
 * to the virtual electronic workbench via real USB Cable bi-directional telemetry.
 */

export class WebSerialBridge {
  constructor() {
    this.port = null;
    this.reader = null;
    this.writer = null;
    this.readableStreamClosed = null;
    this.writableStreamClosed = null;
    this.isConnected = false;
    this.isSimulated = false;
    this.simulationTimer = null;
    
    // Callbacks
    this.onStatusChange = null;
    this.onDataReceived = null;
    this.onDataSent = null;
    this.onError = null;

    // Buffer for assembling serial lines
    this.rxBuffer = '';
  }

  static isSupported() {
    return typeof navigator !== 'undefined' && 'serial' in navigator;
  }

  async connect({ baudRate = 115200 } = {}) {
    if (!WebSerialBridge.isSupported()) {
      throw new Error('Web Serial API is not supported in this browser. Please use Google Chrome, Microsoft Edge, or Opera.');
    }

    try {
      if (this.onStatusChange) this.onStatusChange('connecting', { baudRate });
      
      // Request browser USB serial device picker
      this.port = await navigator.serial.requestPort();
      
      // Open the serial port with configured baud rate
      await this.port.open({ 
        baudRate: parseInt(baudRate, 10),
        dataBits: 8,
        stopBits: 1,
        parity: 'none',
        bufferSize: 4096
      });

      this.isConnected = true;
      this.isSimulated = false;

      // Setup TextEncoder Stream for TX
      const textEncoder = new TextEncoderStream();
      this.writableStreamClosed = textEncoder.readable.pipeTo(this.port.writable);
      this.writer = textEncoder.writable.getWriter();

      if (this.onStatusChange) {
        const info = this.port.getInfo ? this.port.getInfo() : {};
        this.onStatusChange('connected', { 
          baudRate, 
          usbVendorId: info.usbVendorId ? `0x${info.usbVendorId.toString(16)}` : 'USB Device',
          usbProductId: info.usbProductId ? `0x${info.usbProductId.toString(16)}` : 'Microcontroller'
        });
      }

      // Start continuous background read loop
      this._startReadLoop();
      return true;
    } catch (err) {
      this.isConnected = false;
      if (this.onStatusChange) this.onStatusChange('disconnected', { error: err.message });
      if (this.onError) this.onError(err);
      throw err;
    }
  }

  async _startReadLoop() {
    while (this.port && this.port.readable && this.isConnected) {
      try {
        const textDecoder = new TextDecoderStream();
        this.readableStreamClosed = this.port.readable.pipeTo(textDecoder.writable);
        this.reader = textDecoder.readable.getReader();

        while (true) {
          const { value, done } = await this.reader.read();
          if (done) break;
          if (value) {
            this._processIncomingChunk(value);
          }
        }
      } catch (err) {
        if (this.isConnected) {
          console.warn('[HIL Serial Read Error]', err);
        }
        break;
      } finally {
        if (this.reader) {
          try { this.reader.releaseLock(); } catch {}
          this.reader = null;
        }
      }
    }
  }

  _processIncomingChunk(chunk) {
    this.rxBuffer += chunk;
    const lines = this.rxBuffer.split(/\r?\n/);
    // Keep incomplete line chunk in buffer
    this.rxBuffer = lines.pop() || '';

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) continue;
      
      const parsed = this._parseSerialPacket(line);
      if (this.onDataReceived) {
        this.onDataReceived(parsed, line);
      }
    }
  }

  /**
   * Intelligently parses telemetry from physical microcontrollers:
   * 1. JSON format: {"a0": 512, "d2": 1, "temp": 28.5}
   * 2. Key-Value format: A0:512, D2:1, TEMP:28.5
   * 3. Arduino Serial Print lines: A0=512 or PIN13=HIGH
   */
  _parseSerialPacket(line) {
    // 1. Try JSON
    if (line.startsWith('{') && line.endsWith('}')) {
      try {
        return JSON.parse(line);
      } catch {}
    }

    // 2. Try Key-Value pairs separated by comma or semicolon
    const data = {};
    const pairs = line.split(/[,;\t]/);
    let matchedAny = false;

    for (const pair of pairs) {
      const kv = pair.split(/[:=]/);
      if (kv.length === 2) {
        const key = kv[0].trim().toLowerCase();
        let val = kv[1].trim();
        if (val.toLowerCase() === 'high' || val.toLowerCase() === 'on' || val.toLowerCase() === 'true') {
          val = 1;
        } else if (val.toLowerCase() === 'low' || val.toLowerCase() === 'off' || val.toLowerCase() === 'false') {
          val = 0;
        } else if (!isNaN(Number(val))) {
          val = Number(val);
        }
        data[key] = val;
        matchedAny = true;
      }
    }

    if (matchedAny) return data;

    // 3. Fallback: single number or status
    if (!isNaN(Number(line))) {
      return { val: Number(line) };
    }

    return { raw: line };
  }

  async send(data) {
    if (!this.isConnected) return false;

    const message = typeof data === 'string' ? data : JSON.stringify(data);
    const lineToSend = message.endsWith('\n') ? message : message + '\n';

    if (this.isSimulated) {
      if (this.onDataSent) this.onDataSent(lineToSend.trim());
      return true;
    }

    if (!this.writer) return false;

    try {
      await this.writer.write(lineToSend);
      if (this.onDataSent) this.onDataSent(lineToSend.trim());
      return true;
    } catch (err) {
      console.error('[HIL Serial Write Error]', err);
      if (this.onError) this.onError(err);
      return false;
    }
  }

  async disconnect() {
    this.isConnected = false;
    if (this.simulationTimer) {
      clearInterval(this.simulationTimer);
      this.simulationTimer = null;
    }

    if (this.reader) {
      try { await this.reader.cancel(); } catch {}
      this.reader = null;
    }
    if (this.writer) {
      try { await this.writer.close(); } catch {}
      this.writer = null;
    }
    if (this.port) {
      try { await this.port.close(); } catch {}
      this.port = null;
    }

    if (this.onStatusChange) {
      this.onStatusChange('disconnected', {});
    }
  }

  /**
   * Built-in USB Hardware Simulator
   * Allows testing Hardware-in-the-Loop on any computer without a physical Arduino
   */
  startSimulationMode({ boardType = 'arduino_uno', baudRate = 115200 } = {}) {
    this.disconnect();
    this.isConnected = true;
    this.isSimulated = true;

    if (this.onStatusChange) {
      this.onStatusChange('connected', {
        baudRate,
        usbVendorId: '0x2341 (Arduino SA)',
        usbProductId: boardType === 'esp32' ? '0x1001 (ESP32-S3)' : '0x0043 (Uno R3)',
        simulated: true
      });
    }

    let tick = 0;
    this.simulationTimer = setInterval(() => {
      tick++;
      // Simulate real-time analog wave and sensor telemetry
      const a0Val = Math.round(512 + 350 * Math.sin(tick * 0.15));
      const a1Val = Math.round(200 + 150 * Math.cos(tick * 0.1));
      const d2Val = tick % 8 < 4 ? 1 : 0;
      const d13Val = tick % 4 < 2 ? 1 : 0;
      const tempVal = Number((26.5 + 2.0 * Math.sin(tick * 0.05)).toFixed(1));
      const humVal = Number((55.0 + 5.0 * Math.cos(tick * 0.04)).toFixed(1));

      const telemetryPacket = {
        a0: a0Val,
        a1: a1Val,
        d2: d2Val,
        d13: d13Val,
        temp: tempVal,
        hum: humVal,
        volt: Number((a0Val * 5.0 / 1023).toFixed(2))
      };

      const rawLine = JSON.stringify(telemetryPacket);
      if (this.onDataReceived) {
        this.onDataReceived(telemetryPacket, rawLine);
      }
    }, 250);
  }
}
