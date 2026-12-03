import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const PORT = Number(process.env.PIVOT_BUILD_PORT || 9001);
const MAX_BODY_BYTES = 2 * 1024 * 1024;
const FQBN_REGEX = /^[a-z0-9_.-]+:[a-z0-9_.-]+:[a-z0-9_.-]+(:[a-z0-9_.,=-]+)?$/i;
const CORE_ID_REGEX = /^[a-z0-9_.-]+:[a-z0-9_.-]+$/i;
const LIB_NAME_REGEX = /^[a-zA-Z0-9 _.-]{1,80}$/;
const PORT_REGEX = /^[A-Za-z0-9_./:-]{2,64}$/;
const ALLOWED_EXT = new Set(['.ino', '.cpp', '.c', '.h', '.hpp']);

let cachedCliCmd = null;
let cachedPorts = [];
let lastPortScanAt = 0;

function refreshDetectedPortsInBackground(cmd) {
  const now = Date.now();
  if (now - lastPortScanAt < 5000) return;
  lastPortScanAt = now;
  execFileAsync(cmd, ['board', 'list', '--format', 'json'], { timeout: 6000 })
    .then(({ stdout }) => {
      const parsed = JSON.parse(stdout || '{}');
      const list = parsed.detected_ports || parsed || [];
      cachedPorts = Array.isArray(list) ? list : [];
    })
    .catch(() => {});
}

function scrubSecrets(text = '') {
  return String(text)
    .split('\n')
    .map((line) => {
      if (/(password|wifi_pass|ssid_pass|api[_-]?key|secret|bearer|token)\s*[:=]/i.test(line)) {
        return '[REDACTED SENSITIVE LINE]';
      }
      return line;
    })
    .join('\n');
}

async function resolveArduinoCli() {
  if (cachedCliCmd) return cachedCliCmd;
  const candidates = [
    process.env.ARDUINO_CLI_PATH,
    'arduino-cli',
    'C:\\Program Files\\Arduino CLI\\arduino-cli.exe',
    'C:\\Program Files (x86)\\Arduino CLI\\arduino-cli.exe',
    path.join(os.homedir(), 'AppData', 'Local', 'Programs', 'Arduino CLI', 'arduino-cli.exe'),
    path.join(os.homedir(), 'AppData', 'Local', 'Microsoft', 'WinGet', 'Links', 'arduino-cli.exe'),
    path.join(os.homedir(), 'AppData', 'Local', 'Arduino15', 'arduino-cli.exe'),
    path.join(os.homedir(), 'bin', 'arduino-cli.exe')
  ].filter(Boolean);

  for (const cmd of candidates) {
    try {
      const { stdout } = await execFileAsync(cmd, ['version', '--format', 'json'], { timeout: 6000 });
      const info = JSON.parse(stdout || '{}');
      cachedCliCmd = { cmd, info };
      return cachedCliCmd;
    } catch {
      // Try next candidate
    }
  }
  return null;
}

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Allow-Private-Network': 'true'
};

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json',
    ...CORS_HEADERS
  });
  res.end(body);
}

async function readJsonBody(req) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) {
      throw new Error('Request payload too large');
    }
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}

function sanitizeFileName(rawName, fallback = 'Sketch.ino') {
  const base = path.basename(String(rawName || fallback)).replace(/[^a-zA-Z0-9_.-]/g, '_');
  const ext = path.extname(base).toLowerCase();
  if (!ALLOWED_EXT.has(ext)) {
    return `${base}.ino`;
  }
  return base;
}

function parseCompilerDiagnostics(output = '') {
  const diags = [];
  const regex = /^(?:.*[/\\])?([^/\\:\r\n]+?\.(?:ino|cpp|c|h|hpp)):(\d+):(?:(\d+):)?\s*(fatal error|error|warning|note):\s*(.+)$/gim;
  let match;
  while ((match = regex.exec(output)) !== null) {
    diags.push({
      file: match[1],
      line: Number(match[2]),
      column: Number(match[3] || 1),
      severity: match[4].toLowerCase().includes('warn') ? 'warning' : match[4].toLowerCase().includes('note') ? 'info' : 'error',
      message: scrubSecrets(match[5].trim())
    });
  }
  return diags;
}

function parseMemoryUsage(output = '') {
  const flashMatch = output.match(/Sketch uses\s+(\d+)\s+bytes.*?Maximum is\s+(\d+)\s+bytes/i);
  const ramMatch = output.match(/Global variables use\s+(\d+)\s+bytes.*?Maximum is\s+(\d+)\s+bytes/i);
  return {
    flashUsed: flashMatch ? Number(flashMatch[1]) : null,
    flashMax: flashMatch ? Number(flashMatch[2]) : null,
    ramUsed: ramMatch ? Number(ramMatch[1]) : null,
    ramMax: ramMatch ? Number(ramMatch[2]) : null
  };
}

async function handleHealth(_req, res) {
  const cli = await resolveArduinoCli();
  if (!cli) {
    return sendJson(res, 200, {
      serviceOnline: true,
      cliInstalled: false,
      message: 'arduino-cli executable was not found on this host.'
    });
  }

  // Trigger non-blocking port refresh so /api/health always responds in <15ms
  refreshDetectedPortsInBackground(cli.cmd);

  return sendJson(res, 200, {
    serviceOnline: true,
    cliInstalled: true,
    version: cli.info?.VersionString || cli.info?.version || 'detected',
    detectedPorts: cachedPorts
  });
}

async function handleCompile(req, res) {
  const cli = await resolveArduinoCli();
  if (!cli) {
    return sendJson(res, 424, {
      ok: false,
      toolchainMissing: true,
      exitCode: 127,
      compilerOutput: '[TOOLCHAIN MISSING] arduino-cli is not installed on the build host. Install arduino-cli & board cores to enable real compilation.',
      diagnostics: []
    });
  }

  const body = await readJsonBody(req);
  const fqbn = String(body.fqbn || '').trim();
  if (!FQBN_REGEX.test(fqbn)) {
    return sendJson(res, 400, { ok: false, error: 'Invalid board FQBN format.' });
  }

  const files = Array.isArray(body.files) ? body.files : [];
  if (files.length === 0) {
    return sendJson(res, 400, { ok: false, error: 'Sketch must contain at least one source file.' });
  }

  const tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'pivot-build-'));
  const sketchName = 'PivotSketch';
  const sketchDir = path.join(tempRoot, sketchName);
  const outDir = path.join(tempRoot, 'out');

  try {
    await fs.mkdir(sketchDir, { recursive: true });
    await fs.mkdir(outDir, { recursive: true });

    let wroteMainIno = false;
    let primaryInoName = 'Sketch.ino';
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      let targetName = sanitizeFileName(f.name, `file_${i}.h`);
      if (targetName.endsWith('.ino') && !wroteMainIno) {
        primaryInoName = targetName;
        // arduino-cli requires primary .ino filename to match sketch directory name
        targetName = `${sketchName}.ino`;
        wroteMainIno = true;
      }
      await fs.writeFile(path.join(sketchDir, targetName), String(f.content || ''), 'utf8');
    }

    if (!wroteMainIno) {
      return sendJson(res, 400, { ok: false, error: 'Sketch must contain at least one .ino file.' });
    }

    let stdout = '';
    let stderr = '';
    let exitCode = 0;
    try {
      const result = await execFileAsync(
        cli.cmd,
        ['compile', '--fqbn', fqbn, '--output-dir', outDir, '--warnings', 'default', sketchDir],
        { timeout: 180000, maxBuffer: 8 * 1024 * 1024 }
      );
      stdout = result.stdout || '';
      stderr = result.stderr || '';
    } catch (err) {
      exitCode = typeof err.code === 'number' ? err.code : 1;
      stdout = err.stdout || '';
      stderr = err.stderr || err.message || 'Compilation failed';
    }

    const remapFileNames = (txt) => txt.replaceAll(`${sketchName}.ino`, primaryInoName);
    const combinedOutput = scrubSecrets(remapFileNames(`${stdout}\n${stderr}`.trim()));
    const diagnostics = parseCompilerDiagnostics(combinedOutput).map((d) => ({
      ...d,
      file: d.file === `${sketchName}.ino` ? primaryInoName : d.file
    }));
    const memory = parseMemoryUsage(combinedOutput);

    if (exitCode !== 0) {
      return sendJson(res, 200, {
        ok: false,
        exitCode,
        compilerOutput: combinedOutput,
        diagnostics,
        memory,
        artifacts: {}
      });
    }

    const outFiles = await fs.readdir(outDir);
    const artifacts = {};
    for (const file of outFiles) {
      if (file.endsWith('.bin') || file.endsWith('.hex')) {
        const bytes = await fs.readFile(path.join(outDir, file));
        artifacts[file] = bytes.toString('base64');
      }
    }

    const hasFirmwareArtifact = Object.keys(artifacts).length > 0;
    if (!hasFirmwareArtifact) {
      return sendJson(res, 200, {
        ok: false,
        exitCode: 1,
        compilerOutput: `${combinedOutput}\n[VERIFY ERROR] Compiler returned 0 but no .bin or .hex firmware artifact was emitted.`,
        diagnostics,
        memory,
        artifacts: {}
      });
    }

    return sendJson(res, 200, {
      ok: true,
      exitCode: 0,
      compilerOutput: combinedOutput,
      diagnostics,
      memory,
      artifacts
    });
  } finally {
    await fs.rm(tempRoot, { recursive: true, force: true }).catch(() => {});
  }
}

async function handleUpload(req, res) {
  const cli = await resolveArduinoCli();
  if (!cli) {
    return sendJson(res, 424, {
      ok: false,
      toolchainMissing: true,
      output: '[TOOLCHAIN MISSING] arduino-cli not installed on host.'
    });
  }

  const body = await readJsonBody(req);
  const fqbn = String(body.fqbn || '').trim();
  const port = String(body.port || '').trim();
  if (!FQBN_REGEX.test(fqbn) || !PORT_REGEX.test(port)) {
    return sendJson(res, 400, { ok: false, error: 'Valid board FQBN and COM/serial port are required.' });
  }

  const artifacts = body.artifacts && typeof body.artifacts === 'object' ? body.artifacts : {};
  const entries = Object.entries(artifacts);
  if (entries.length === 0) {
    return sendJson(res, 400, { ok: false, error: 'No verified compiled artifact supplied.' });
  }

  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'pivot-upload-'));
  try {
    for (const [name, b64] of entries) {
      const safeName = path.basename(name).replace(/[^a-zA-Z0-9_.-]/g, '_');
      await fs.writeFile(path.join(tempDir, safeName), Buffer.from(String(b64), 'base64'));
    }

    const { stdout, stderr } = await execFileAsync(
      cli.cmd,
      ['upload', '-p', port, '--fqbn', fqbn, '--input-dir', tempDir],
      { timeout: 60000, maxBuffer: 2 * 1024 * 1024 }
    );
    return sendJson(res, 200, {
      ok: true,
      exitCode: 0,
      output: scrubSecrets(`${stdout}\n${stderr}`.trim())
    });
  } catch (err) {
    return sendJson(res, 200, {
      ok: false,
      exitCode: typeof err.code === 'number' ? err.code : 1,
      output: scrubSecrets(`${err.stdout || ''}\n${err.stderr || err.message || ''}`.trim())
    });
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true }).catch(() => {});
  }
}

async function handleListLibraries(req, res) {
  const cli = await resolveArduinoCli();
  if (!cli) return sendJson(res, 424, { ok: false, toolchainMissing: true, libraries: [] });

  try {
    const url = new URL(req.url, `http://127.0.0.1:${PORT}`);
    const query = url.searchParams.get('q') || '';
    const args = query ? ['lib', 'search', query, '--format', 'json'] : ['lib', 'list', '--format', 'json'];
    const { stdout } = await execFileAsync(cli.cmd, args, { timeout: 15000, maxBuffer: 4 * 1024 * 1024 });
    const parsed = JSON.parse(stdout || '{}');
    const libs = parsed.installed_libraries || parsed.libraries || [];
    return sendJson(res, 200, { ok: true, libraries: libs.slice(0, 40) });
  } catch (err) {
    return sendJson(res, 200, { ok: false, error: err.message, libraries: [] });
  }
}

async function handleInstallLibrary(req, res, action = 'install') {
  const cli = await resolveArduinoCli();
  if (!cli) return sendJson(res, 424, { ok: false, toolchainMissing: true });

  const body = await readJsonBody(req);
  const name = String(body.name || '').trim();
  if (!LIB_NAME_REGEX.test(name)) {
    return sendJson(res, 400, { ok: false, error: 'Invalid library name.' });
  }

  try {
    const { stdout, stderr } = await execFileAsync(cli.cmd, ['lib', action, name], { timeout: 45000 });
    return sendJson(res, 200, { ok: true, output: scrubSecrets(`${stdout}\n${stderr}`.trim()) });
  } catch (err) {
    return sendJson(res, 200, { ok: false, output: scrubSecrets(`${err.stdout || ''}\n${err.stderr || err.message}`.trim()) });
  }
}

async function handleBoards(_req, res) {
  const cli = await resolveArduinoCli();
  if (!cli) return sendJson(res, 424, { ok: false, toolchainMissing: true, cores: [] });

  try {
    const { stdout } = await execFileAsync(cli.cmd, ['core', 'list', '--format', 'json'], { timeout: 10000 });
    const parsed = JSON.parse(stdout || '{}');
    return sendJson(res, 200, { ok: true, cores: parsed.platforms || parsed || [] });
  } catch (err) {
    return sendJson(res, 200, { ok: false, error: err.message, cores: [] });
  }
}

async function handleInstallBoardCore(req, res) {
  const cli = await resolveArduinoCli();
  if (!cli) return sendJson(res, 424, { ok: false, toolchainMissing: true });

  const body = await readJsonBody(req);
  const coreId = String(body.coreId || '').trim();
  if (!CORE_ID_REGEX.test(coreId)) {
    return sendJson(res, 400, { ok: false, error: 'Invalid board core package identifier.' });
  }

  try {
    await execFileAsync(cli.cmd, ['core', 'update-index'], { timeout: 45000 });
    const { stdout, stderr } = await execFileAsync(cli.cmd, ['core', 'install', coreId], { timeout: 120000 });
    return sendJson(res, 200, { ok: true, output: scrubSecrets(`${stdout}\n${stderr}`.trim()) });
  } catch (err) {
    return sendJson(res, 200, { ok: false, output: scrubSecrets(`${err.stdout || ''}\n${err.stderr || err.message}`.trim()) });
  }
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, CORS_HEADERS);
    res.end();
    return;
  }

  try {
    const urlPath = new URL(req.url, `http://127.0.0.1:${PORT}`).pathname;
    if (req.method === 'GET' && (urlPath === '/' || urlPath === '/api/health')) return await handleHealth(req, res);
    if (req.method === 'POST' && urlPath === '/api/compile') return await handleCompile(req, res);
    if (req.method === 'POST' && urlPath === '/api/upload') return await handleUpload(req, res);
    if (req.method === 'GET' && urlPath === '/api/libraries') return await handleListLibraries(req, res);
    if (req.method === 'POST' && urlPath === '/api/libraries/install') return await handleInstallLibrary(req, res, 'install');
    if (req.method === 'POST' && urlPath === '/api/libraries/uninstall') return await handleInstallLibrary(req, res, 'uninstall');
    if (req.method === 'GET' && urlPath === '/api/boards') return await handleBoards(req, res);
    if (req.method === 'POST' && urlPath === '/api/boards/install') return await handleInstallBoardCore(req, res);

    sendJson(res, 404, { ok: false, error: `Unknown endpoint: ${urlPath}` });
  } catch (err) {
    sendJson(res, 500, { ok: false, error: err.message || 'Internal build service error' });
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`[PIVOT Build Service] Listening on http://127.0.0.1:${PORT}`);
});
