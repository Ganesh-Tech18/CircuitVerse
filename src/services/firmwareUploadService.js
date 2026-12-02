// Physical Hardware Firmware Uploader Service (esptool-js WebSerial + Companion CLI)
import { ESPLoader, Transport } from 'esptool-js';
import { formatSerialError, isWebSerialSupported } from './usbSerialService';
import { uploadViaCompanionCli } from './arduinoBuildService';

function base64ToUint8Array(base64Str) {
  const binary = atob(base64Str);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function selectEspImageArtifact(artifacts = {}) {
  const keys = Object.keys(artifacts);
  const merged = keys.find((k) => k.endsWith('.merged.bin'));
  if (merged) {
    return { name: merged, data: base64ToUint8Array(artifacts[merged]), address: 0x0 };
  }
  const appBin = keys.find((k) => k.endsWith('.ino.bin') || k.endsWith('.bin'));
  if (appBin) {
    return { name: appBin, data: base64ToUint8Array(artifacts[appBin]), address: 0x10000 };
  }
  return null;
}

export async function flashFirmwareToHardware({
  boardProfile,
  artifacts,
  serialPort,
  companionPortName = '',
  buildServiceUrl,
  onLog,
  onProgress
}) {
  if (!artifacts || Object.keys(artifacts).length === 0) {
    throw new Error('No compiled firmware binary exists. Run "Verify Code" cleanly before flashing hardware.');
  }

  const isEsp = boardProfile?.fqbn?.startsWith('esp32:');

  if (isEsp) {
    if (!isWebSerialSupported()) {
      throw new Error('Browser does not support Web Serial for ESP32 flashing. Use Desktop Chrome or Edge.');
    }
    if (!serialPort) {
      throw new Error('No USB Serial port selected. Click "Connect USB" first and select your ESP32 port.');
    }

    const img = selectEspImageArtifact(artifacts);
    if (!img) {
      throw new Error('Compiled build output did not contain an ESP32 .bin firmware image.');
    }

    onLog?.(`[UPLOAD] Preparing ${img.name} (${img.data.length} bytes) @ 0x${img.address.toString(16)}...`);
    onProgress?.(10);

    // Ensure Web Serial port is closed before Transport takes ownership
    try {
      if (serialPort.readable || serialPort.writable) {
        await serialPort.close();
      }
    } catch {}

    const transport = new Transport(serialPort, true);
    const terminal = {
      clean: () => {},
      writeLine: (line) => onLog?.(`[ESPTOOL] ${line}`),
      write: (chunk) => {
        const cleaned = String(chunk || '').trim();
        if (cleaned) onLog?.(`[ESPTOOL] ${cleaned}`);
      }
    };

    try {
      const loader = new ESPLoader({
        transport,
        baudrate: 115200,
        romBaudrate: 115200,
        terminal
      });
      onLog?.('[UPLOAD] Connecting to ESP32 bootloader (hold BOOT if prompt stalls)...');
      await loader.main();
      onProgress?.(25);

      await loader.writeFlash({
        fileArray: [{ data: img.data, address: img.address }],
        flashSize: 'keep',
        flashMode: 'keep',
        flashFreq: 'keep',
        eraseAll: false,
        compress: true,
        reportProgress: (_idx, written, total) => {
          if (total > 0) {
            const pct = Math.min(98, 25 + Math.round((written / total) * 73));
            onProgress?.(pct);
          }
        }
      });

      await loader.after('hard_reset');
      onProgress?.(100);
      onLog?.(`[UPLOAD OK] Physical flash complete & device reset!`);
      return { ok: true, method: 'esptool-js' };
    } catch (err) {
      throw new Error(`ESP32 flash failed: ${formatSerialError(err)}`);
    } finally {
      try {
        await transport.disconnect();
      } catch {}
    }
  }

  // Non-ESP boards (Uno / Nano / RP2040): upload via Companion Build Service (arduino-cli upload)
  if (!companionPortName) {
    throw new Error(`Select a host COM/tty port for ${boardProfile.name} companion CLI upload.`);
  }
  onProgress?.(35);
  onLog?.(`[UPLOAD] Uploading via companion CLI to ${companionPortName} (${boardProfile.fqbn})...`);
  const res = await uploadViaCompanionCli({
    baseUrl: buildServiceUrl,
    fqbn: boardProfile.fqbn,
    port: companionPortName,
    artifacts
  });
  if (res?.output) onLog?.(res.output);
  if (!res?.ok) {
    throw new Error(res?.error || 'Companion hardware upload failed.');
  }
  onProgress?.(100);
  return { ok: true, method: 'companion-cli' };
}
