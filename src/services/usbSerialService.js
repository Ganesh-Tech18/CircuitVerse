// Web Serial API Service for USB Port Connection, Live Reading & Transmission

export function isWebSerialSupported() {
  return typeof navigator !== 'undefined' && 'serial' in navigator;
}

export function formatSerialError(err) {
  if (!err) return 'Unknown USB serial error.';
  if (err.name === 'NotFoundError') {
    return 'No serial port selected. Plug in your board via USB data cable and try again.';
  }
  if (err.name === 'SecurityError') {
    return 'Browser permission denied for USB Serial access.';
  }
  if (err.name === 'InvalidStateError' || err.name === 'NetworkError') {
    return 'Serial port is busy or disconnected. Close Arduino IDE / VS Code / other serial monitors using this port.';
  }
  return err.message || 'Serial communication failed.';
}

export async function requestUsbPort() {
  if (!isWebSerialSupported()) {
    throw new Error('Web Serial API is not supported in this browser. Use Google Chrome or Microsoft Edge on Desktop.');
  }
  return await navigator.serial.requestPort();
}

export async function openSerialSession(port, baudRate = 115200, { onLine, onError, onDisconnect } = {}) {
  if (!port) throw new Error('No serial port provided.');

  if (!port.readable && !port.writable) {
    await port.open({ baudRate: Number(baudRate) || 115200 });
  }

  let closed = false;
  let reader = null;
  let buffer = '';
  const decoder = new TextDecoder();

  const readLoop = (async () => {
    try {
      while (port.readable && !closed) {
        reader = port.readable.getReader();
        try {
          while (!closed) {
            const { value, done } = await reader.read();
            if (done) break;
            if (value) {
              buffer += decoder.decode(value, { stream: true });
              const lines = buffer.split(/\r?\n/);
              buffer = lines.pop() ?? '';
              lines.forEach((line) => {
                if (line.length > 0) onLine?.(line);
              });
            }
          }
        } finally {
          reader.releaseLock();
          reader = null;
        }
      }
    } catch (err) {
      if (!closed) {
        onError?.(formatSerialError(err));
      }
    } finally {
      if (!closed) {
        onDisconnect?.();
      }
    }
  })();

  const writeLine = async (text) => {
    if (!port.writable) {
      throw new Error('Serial port is not writable.');
    }
    const writer = port.writable.getWriter();
    try {
      const encoded = new TextEncoder().encode(`${text}\r\n`);
      await writer.write(encoded);
    } finally {
      writer.releaseLock();
    }
  };

  const close = async () => {
    closed = true;
    try {
      if (reader) {
        await reader.cancel();
      }
    } catch {}
    await readLoop.catch(() => {});
    try {
      if (port.readable || port.writable) {
        await port.close();
      }
    } catch {}
  };

  return { writeLine, close };
}
