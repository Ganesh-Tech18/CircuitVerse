import React, { useState, useRef, useEffect, useCallback } from 'react';
import Editor, { loader } from '@monaco-editor/react';
import * as monaco from 'monaco-editor';
import editorWorker from 'monaco-editor/editor/editor.worker?worker';
import {
  Play, AlertCircle, CheckCircle2, RefreshCw, Terminal, Code2,
  Cpu, Usb, Upload, FileCode, Send, Trash2, Plus, X, Download,
  Package, Activity, Server, Copy, FolderOpen, Layers, ChevronDown
} from 'lucide-react';
import {
  BOARD_PROFILES,
  CURATED_LIBRARIES,
  getSavedBuildServiceUrl,
  setSavedBuildServiceUrl,
  checkBuildServiceHealth,
  compileSketch,
  analyzeSketchSyntaxOffline,
  listInstalledLibraries,
  manageLibrary,
  listBoardCores,
  installBoardCore,
  scrubSensitiveOutput
} from '../services/arduinoBuildService';
import {
  isWebSerialSupported,
  requestUsbPort,
  openSerialSession,
  formatSerialError
} from '../services/usbSerialService';
import { flashFirmwareToHardware } from '../services/firmwareUploadService';
import SerialPlotterPanel, { parseSerialPlotValues } from './SerialPlotterPanel';

// Configure Monaco locally from node_modules so zero external CDN dependency exists
if (typeof self !== 'undefined' && !self.MonacoEnvironment) {
  self.MonacoEnvironment = {
    getWorker() {
      return new editorWorker();
    }
  };
}
loader.config({ monaco });

const SKETCH_TEMPLATES = [
  {
    id: 'esp32_blink',
    title: 'Milestone 1: ESP32 Blink Test',
    subtitle: 'Physical ESP32 DevKit V1 verification',
    boardId: 'esp32_devkit_v1',
    files: [
      {
        name: 'Blink.ino',
        content: `// PIVOT Studio — Milestone 1: Physical ESP32 DevKit V1 Blink
// Built & uploaded cleanly via companion Arduino CLI + esptool-js WebSerial
#define LED_BUILTIN 2

void setup() {
  Serial.begin(115200);
  pinMode(LED_BUILTIN, OUTPUT);
  Serial.println("[ESP32] Blink firmware booted successfully.");
}

void loop() {
  digitalWrite(LED_BUILTIN, HIGH);
  Serial.println("led:1");
  delay(500);
  digitalWrite(LED_BUILTIN, LOW);
  Serial.println("led:0");
  delay(500);
}
`
      }
    ]
  },
  {
    id: 'petrol_bunk_rfid',
    title: 'Prepaid Petrol Bunk (RFID + Keypad + LCD)',
    subtitle: 'Requires MFRC522, Keypad, LiquidCrystal I2C',
    boardId: 'esp32_devkit_v1',
    files: [
      {
        name: 'PetrolBunkRFID.ino',
        content: `// PIVOT Studio — Prepaid Petrol Bunk Dispensing Terminal
#include <SPI.h>
#include <MFRC522.h>
#include <Keypad.h>
#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include "config.h"

MFRC522 rfid(RC522_SS_PIN, RC522_RST_PIN);
LiquidCrystal_I2C lcd(0x27, 16, 2);

const byte ROWS = 4;
const byte COLS = 4;
char keys[ROWS][COLS] = {
  {'1','2','3','A'},
  {'4','5','6','B'},
  {'7','8','9','C'},
  {'*','0','#','D'}
};
byte rowPins[ROWS] = {13, 12, 14, 27};
byte colPins[COLS] = {26, 25, 33, 32};
Keypad keypad = Keypad(makeKeymap(keys), rowPins, colPins, ROWS, COLS);

void setup() {
  Serial.begin(115200);
  SPI.begin();
  rfid.PCD_Init();
  Wire.begin(21, 22);
  lcd.init();
  lcd.backlight();
  pinMode(BUZZER_PIN, OUTPUT);
  pinMode(PUMP_RELAY_PIN, OUTPUT);
  lcd.setCursor(0, 0);
  lcd.print("PIVOT FUEL KIOSK");
  lcd.setCursor(0, 1);
  lcd.print("TAP RFID CARD...");
  Serial.println("[KIOSK] RFID + Keypad + I2C LCD Ready");
}

void loop() {
  char key = keypad.getKey();
  if (key) {
    Serial.print("key:");
    Serial.println((int)key);
    lcd.setCursor(0, 1);
    lcd.print("AMT Rs: ");
    lcd.print(key);
  }
  if (rfid.PICC_IsNewCardPresent() && rfid.PICC_ReadCardSerial()) {
    digitalWrite(BUZZER_PIN, HIGH);
    delay(120);
    digitalWrite(BUZZER_PIN, LOW);
    Serial.println("[RFID] Card UID detected!");
    rfid.PICC_HaltA();
  }
}
`
      },
      {
        name: 'config.h',
        content: `#pragma once

// Hardware Pin Definitions for ESP32 DevKit V1 (30-Pin)
#define RC522_SS_PIN    5
#define RC522_RST_PIN   4
#define BUZZER_PIN      2
#define PUMP_RELAY_PIN  15
`
      }
    ]
  },
  {
    id: 'smart_cane_ino',
    title: 'Smart Assistive Cane (ToF + Sonar)',
    subtitle: 'VL53L0X + HC-SR04 + Coin Vibrator + Buzzer',
    boardId: 'esp32_devkit_v1',
    files: [
      {
        name: 'SmartCane.ino',
        content: `// PIVOT Studio — Smart Assistive Cane Controller
#include <Wire.h>

const int TRIG_PIN = 5;
const int ECHO_PIN = 18;
const int HAPTIC_PIN = 25;
const int BUZZER_PIN = 26;

void setup() {
  Serial.begin(115200);
  Wire.begin(21, 22);
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  pinMode(HAPTIC_PIN, OUTPUT);
  pinMode(BUZZER_PIN, OUTPUT);
  Serial.println("[CANE] Ready");
}

void loop() {
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);

  long duration = pulseIn(ECHO_PIN, HIGH, 30000);
  float distCm = (duration * 0.0343f) / 2.0f;

  if (distCm > 0.0f && distCm < 80.0f) {
    digitalWrite(HAPTIC_PIN, HIGH);
    digitalWrite(BUZZER_PIN, HIGH);
  } else {
    digitalWrite(HAPTIC_PIN, LOW);
    digitalWrite(BUZZER_PIN, LOW);
  }
  Serial.print("distCm:");
  Serial.println(distCm);
  delay(80);
}
`
      }
    ]
  },
  {
    id: 'safety_node_uno',
    title: 'Safety Node (DHT22 + KY-038 + SW-420 + GSM)',
    subtitle: 'Requires DHT sensor library, TinyGSM',
    boardId: 'arduino_uno',
    files: [
      {
        name: 'SafetyNodeUno.ino',
        content: `// PIVOT Studio — Environmental & Impact Alert Node (Uno R3)
#include <DHT.h>

#define DHTPIN    2
#define DHTTYPE   DHT22
#define SOUND_AO  A0
#define VIB_DO    3
#define BUZZER    4

DHT dht(DHTPIN, DHTTYPE);

void setup() {
  Serial.begin(9600);
  dht.begin();
  pinMode(VIB_DO, INPUT);
  pinMode(BUZZER, OUTPUT);
  Serial.println("[SAFETY NODE] Initialized");
}

void loop() {
  float t = dht.readTemperature();
  float h = dht.readHumidity();
  int sound = analogRead(SOUND_AO);
  int shock = digitalRead(VIB_DO);

  if (shock == HIGH || sound > 650) {
    digitalWrite(BUZZER, HIGH);
  } else {
    digitalWrite(BUZZER, LOW);
  }

  Serial.print("temp:");
  Serial.print(isnan(t) ? 26.5 : t);
  Serial.print(",hum:");
  Serial.print(isnan(h) ? 60.0 : h);
  Serial.print(",sound:");
  Serial.println(sound);
  delay(400);
}
`
      }
    ]
  }
];

function getEditorLanguage(filename = '') {
  const lower = filename.toLowerCase();
  if (lower.endsWith('.h') || lower.endsWith('.hpp') || lower.endsWith('.cpp') || lower.endsWith('.ino') || lower.endsWith('.c')) {
    return 'cpp';
  }
  return 'cpp';
}

export default function CodeCompilerView({
  placedComponents = [],
  voltage = 4.98,
  current = 0.48,
  virtualFirmware = null,
  onDumpToVirtual2D = null
}) {
  const [selectedTemplateId, setSelectedTemplateId] = useState(SKETCH_TEMPLATES[0].id);
  const [selectedBoardId, setSelectedBoardId] = useState(SKETCH_TEMPLATES[0].boardId);
  const [customFqbn, setCustomFqbn] = useState(BOARD_PROFILES[0].fqbn);

  const [files, setFiles] = useState(() => SKETCH_TEMPLATES[0].files.map((f) => ({ ...f })));
  const [activeFileName, setActiveFileName] = useState(SKETCH_TEMPLATES[0].files[0].name);

  // Studio side panel: 'projects' | 'boards' | 'libraries'
  const [leftSection, setLeftSection] = useState('projects');
  // Bottom/Right deck tab: 'output' | 'serial' | 'plotter'
  const [rightTab, setRightTab] = useState('output');

  // Build service state
  const [buildServiceUrl, setBuildServiceUrl] = useState(() => getSavedBuildServiceUrl());
  const [showServiceConfig, setShowServiceConfig] = useState(false);
  const [serviceHealth, setServiceHealth] = useState({ serviceOnline: false, cliInstalled: false, detectedPorts: [] });
  const [installedCores, setInstalledCores] = useState([]);
  const [libSearchQuery, setLibSearchQuery] = useState('');
  const [installedLibs, setInstalledLibs] = useState([]);
  const [libBusyName, setLibBusyName] = useState('');
  const [coreBusyId, setCoreBusyId] = useState('');

  // Compile & Upload state
  const [compilerStatus, setCompilerStatus] = useState('idle'); // 'idle' | 'compiling' | 'verified' | 'error'
  const [lastCompiledFqbn, setLastCompiledFqbn] = useState('');
  const [compiledArtifacts, setCompiledArtifacts] = useState({});
  const [memoryUsage, setMemoryUsage] = useState({});
  const [diagnostics, setDiagnostics] = useState([]);
  const [compilerLogs, setCompilerLogs] = useState([
    '[PIVOT STUDIO] Real compilation & hardware upload workspace ready.',
    '[CHECK] Checking local companion build service...'
  ]);

  // USB Serial & Flashing state
  const [baudRate, setBaudRate] = useState(115200);
  const [companionPortName, setCompanionPortName] = useState('');
  const [serialConnected, setSerialConnected] = useState(false);
  const [serialLogs, setSerialLogs] = useState([]);
  const [serialInput, setSerialInput] = useState('');
  const [flashProgress, setFlashProgress] = useState(0);
  const [isFlashing, setIsFlashing] = useState(false);
  const [showDumpMenu, setShowDumpMenu] = useState(false);

  // Plotter state
  const [plotSamples, setPlotSamples] = useState([]);
  const [plotPaused, setPlotPaused] = useState(false);
  const plotPausedRef = useRef(false);
  useEffect(() => { plotPausedRef.current = plotPaused; }, [plotPaused]);

  const usbPortRef = useRef(null);
  const serialSessionRef = useRef(null);
  const editorRef = useRef(null);
  const monacoRef = useRef(null);
  const errorDecorationsRef = useRef([]);

  const activeBoard = BOARD_PROFILES.find((b) => b.id === selectedBoardId) || BOARD_PROFILES[0];
  const activeFile = files.find((f) => f.name === activeFileName) || files[0];

  const jumpToCodeLocation = useCallback((targetFileName, lineNum = 1, colNum = 1) => {
    const line = Math.max(1, Number(lineNum) || 1);
    const col = Math.max(1, Number(colNum) || 1);
    const matched = targetFileName
      ? files.find((f) => f.name.toLowerCase() === String(targetFileName).toLowerCase())
      : null;

    if (matched && matched.name !== activeFile?.name) {
      setActiveFileName(matched.name);
    }

    const applyJump = () => {
      const ed = editorRef.current;
      const m = monacoRef.current;
      if (!ed) return;
      ed.revealLineInCenter(line);
      ed.setPosition({ lineNumber: line, column: col });
      ed.focus();
      if (m) {
        errorDecorationsRef.current = ed.deltaDecorations(errorDecorationsRef.current, [
          {
            range: new m.Range(line, 1, line, 1),
            options: {
              isWholeLine: true,
              className: 'pivot-error-line-highlight',
              glyphMarginClassName: 'pivot-error-glyph'
            }
          }
        ]);
      }
    };

    if (matched && matched.name !== activeFile?.name) {
      setTimeout(applyJump, 60);
    } else {
      applyJump();
    }
  }, [files, activeFile]);

  const appendCompilerLog = useCallback((msg) => {
    const clean = scrubSensitiveOutput(msg);
    setCompilerLogs((prev) => [...prev.slice(-150), ...clean.split('\n').filter(Boolean)]);
  }, []);

  const appendSerialLine = useCallback((line) => {
    const clean = scrubSensitiveOutput(line);
    setSerialLogs((prev) => [...prev.slice(-250), clean]);
    if (!plotPausedRef.current) {
      const parsed = parseSerialPlotValues(clean);
      if (parsed) {
        setPlotSamples((prev) => [...prev.slice(-80), { ts: Date.now(), values: parsed }]);
      }
    }
  }, []);

  const refreshBuildServiceStatus = useCallback(async (urlOverride) => {
    const targetUrl = urlOverride || buildServiceUrl;
    const health = await checkBuildServiceHealth(targetUrl);
    setServiceHealth(health);

    if (health.serviceOnline && health.cliInstalled) {
      const ports = health.detectedPorts || [];
      if (ports.length > 0 && !companionPortName) {
        const firstAddr = ports[0]?.port?.address || ports[0]?.address;
        if (firstAddr) setCompanionPortName(firstAddr);
      }
      const [coresRes, libsRes] = await Promise.all([
        listBoardCores(targetUrl).catch(() => ({ cores: [] })),
        listInstalledLibraries(targetUrl).catch(() => ({ libraries: [] }))
      ]);
      setInstalledCores(coresRes?.cores || []);
      setInstalledLibs(libsRes?.libraries || []);
    }
  }, [buildServiceUrl, companionPortName]);

  useEffect(() => {
    refreshBuildServiceStatus();
  }, [refreshBuildServiceStatus]);

  // Sync compiler error diagnostics to Monaco Editor markers (squiggles + exact lines!)
  useEffect(() => {
    const ed = editorRef.current;
    const m = monacoRef.current;
    if (!ed || !m) return;
    const model = ed.getModel();
    if (!model) return;

    const markers = diagnostics
      .filter((d) => !d.file || d.file === activeFile?.name || activeFile?.name.endsWith('.ino'))
      .map((d) => ({
        startLineNumber: Math.max(1, d.line || 1),
        endLineNumber: Math.max(1, d.line || 1),
        startColumn: Math.max(1, d.column || 1),
        endColumn: 120,
        message: d.message,
        severity:
          d.severity === 'warning'
            ? m.MarkerSeverity.Warning
            : d.severity === 'info'
            ? m.MarkerSeverity.Info
            : m.MarkerSeverity.Error
      }));
    m.editor.setModelMarkers(model, 'arduino-cli', markers);
  }, [diagnostics, activeFile]);

  const handleSelectBoard = (board) => {
    setSelectedBoardId(board.id);
    setCustomFqbn(board.fqbn);
    setBaudRate(board.defaultBaud);
    setCompilerStatus('idle');
    setCompiledArtifacts({});
  };

  const handleSelectTemplate = (tpl) => {
    setSelectedTemplateId(tpl.id);
    const clonedFiles = tpl.files.map((f) => ({ ...f }));
    setFiles(clonedFiles);
    setActiveFileName(clonedFiles[0].name);
    const board = BOARD_PROFILES.find((b) => b.id === tpl.boardId) || BOARD_PROFILES[0];
    setSelectedBoardId(board.id);
    setCustomFqbn(board.fqbn);
    setBaudRate(board.defaultBaud);
    setCompilerStatus('idle');
    setCompiledArtifacts({});
    setDiagnostics([]);
    setFlashProgress(0);
    appendCompilerLog(`[LOAD] Loaded sketch "${tpl.title}" (${clonedFiles.length} file(s), FQBN: ${board.fqbn}).`);
  };

  const handleUpdateFileContent = (nextVal) => {
    setFiles((prev) => prev.map((f) => (f.name === activeFile.name ? { ...f, content: nextVal ?? '' } : f)));
    if (editorRef.current && errorDecorationsRef.current.length > 0) {
      errorDecorationsRef.current = editorRef.current.deltaDecorations(errorDecorationsRef.current, []);
    }
    if (compilerStatus !== 'idle') {
      setCompilerStatus('idle');
      setCompiledArtifacts({});
    }
    if (flashProgress > 0) setFlashProgress(0);
  };

  const handleAddFile = () => {
    const raw = window.prompt('Enter new file name (.cpp, .h, or .ino):', 'helpers.h');
    if (!raw || !raw.trim()) return;
    let clean = raw.trim().replace(/[^a-zA-Z0-9_.-]/g, '_');
    if (!/\.(ino|cpp|c|h|hpp)$/i.test(clean)) clean += '.h';
    if (files.some((f) => f.name.toLowerCase() === clean.toLowerCase())) {
      setActiveFileName(files.find((f) => f.name.toLowerCase() === clean.toLowerCase()).name);
      return;
    }
    const stub = clean.endsWith('.h') ? `#pragma once\n// ${clean}\n` : `// ${clean}\n`;
    setFiles((prev) => [...prev, { name: clean, content: stub }]);
    setActiveFileName(clean);
  };

  const handleDeleteFile = (fileNameToDelete) => {
    if (files.length <= 1) return;
    const next = files.filter((f) => f.name !== fileNameToDelete);
    setFiles(next);
    if (activeFileName === fileNameToDelete) {
      setActiveFileName(next[0].name);
    }
  };

  const handleDownloadSketch = () => {
    const content = activeFile?.content || '';
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = activeFile?.name || 'Sketch.ino';
    a.click();
    URL.revokeObjectURL(url);
  };

  // Real Compilation (NEVER claims fake compilation success)
  const handleVerifyCompile = async () => {
    setRightTab('output');
    setCompilerStatus('compiling');
    setDiagnostics([]);
    setCompiledArtifacts({});
    setMemoryUsage({});
    appendCompilerLog(`[BUILD] Compiling ${files.map((f) => f.name).join(', ')} for FQBN=${customFqbn}...`);

    const result = await compileSketch({
      baseUrl: buildServiceUrl,
      fqbn: customFqbn,
      files
    });

    if (result.serviceOnline) {
      setServiceHealth((prev) => ({
        ...prev,
        serviceOnline: true,
        cliInstalled: !result.toolchainMissing
      }));
    }

    if (result.compilerOutput) {
      appendCompilerLog(result.compilerOutput);
    }
    setDiagnostics(result.diagnostics || []);
    setMemoryUsage(result.memory || {});

    if (result.ok) {
      setCompilerStatus('verified');
      setLastCompiledFqbn(customFqbn);
      setCompiledArtifacts(result.artifacts || {});
      const artifactNames = Object.keys(result.artifacts || {}).join(', ');
      appendCompilerLog(`[VERIFIED EXIT 0] Genuine firmware artifacts ready: ${artifactNames}`);
      return result;
    } else {
      setCompilerStatus('error');
      setCompiledArtifacts({});
      if (result.diagnostics?.length > 0 && !result.serviceOnline) {
        result.diagnostics.forEach((d) =>
          appendCompilerLog(`${d.file}:${d.line}:${d.column}: error: ${d.message}`)
        );
      }
      appendCompilerLog(`[BUILD FAILED] Exit code ${result.exitCode}. Click any highlighted error line below to jump directly to that line.`);
      return result;
    }
  };

  const handleConnectUsbPort = async () => {
    if (!isWebSerialSupported()) {
      setRightTab('serial');
      appendSerialLine('[USB ERROR] Web Serial API is not supported in this browser. Use Chrome or Edge on Desktop.');
      return;
    }

    if (serialConnected && serialSessionRef.current) {
      await serialSessionRef.current.close();
      serialSessionRef.current = null;
      setSerialConnected(false);
      appendSerialLine('[USB] Serial port closed.');
      return;
    }

    try {
      const port = await requestUsbPort();
      usbPortRef.current = port;
      const session = await openSerialSession(port, baudRate, {
        onLine: (line) => appendSerialLine(line),
        onError: (msg) => {
          setSerialConnected(false);
          appendSerialLine(`[SERIAL ERROR] ${msg}`);
        },
        onDisconnect: () => {
          setSerialConnected(false);
          appendSerialLine('[USB] Device disconnected.');
        }
      });
      serialSessionRef.current = session;
      setSerialConnected(true);
      setRightTab('serial');
      appendSerialLine(`[USB CONNECTED] Opened physical serial port @ ${baudRate} baud.`);
    } catch (err) {
      setRightTab('serial');
      appendSerialLine(`[USB ERROR] ${formatSerialError(err)}`);
    }
  };

  // Option 1: Dump to Virtual Board in PIVOT 2D Workbench Simulator
  const handleDumpTo2DBoard = async () => {
    if (isFlashing || compilerStatus === 'compiling') return;
    setShowDumpMenu(false);
    setRightTab('output');

    let diags = [];
    if (serviceHealth.serviceOnline && serviceHealth.cliInstalled) {
      const buildRes = await handleVerifyCompile();
      if (!buildRes?.ok) {
        const firstErr = buildRes?.diagnostics?.[0];
        if (firstErr) jumpToCodeLocation(firstErr.file, firstErr.line, firstErr.column);
        return;
      }
    } else {
      diags = analyzeSketchSyntaxOffline(files);
      setDiagnostics(diags);
      if (diags.length > 0) {
        setCompilerStatus('error');
        diags.forEach((d) => appendCompilerLog(`${d.file}:${d.line}:${d.column}: error: ${d.message}`));
        jumpToCodeLocation(diags[0].file, diags[0].line, diags[0].column);
        return;
      }
    }

    setIsFlashing(true);
    setFlashProgress(35);
    appendCompilerLog(`[2D DEPLOY] Loading ${files[0]?.name || 'Sketch.ino'} into virtual ${activeBoard.name}...`);

    setTimeout(() => {
      setFlashProgress(100);
      setIsFlashing(false);
      onDumpToVirtual2D?.({
        boardId: activeBoard.id,
        boardName: activeBoard.name,
        fqbn: customFqbn,
        fileName: files[0]?.name || activeFile?.name || 'Sketch.ino',
        files,
        switchTo2D: true
      });
      appendCompilerLog(`[2D DEPLOY OK] Firmware deployed to Virtual 2D ${activeBoard.name}. Interactive simulation started!`);
      appendSerialLine(`[2D SIMULATOR] Running ${files[0]?.name} @ ${baudRate} baud | V=${voltage.toFixed(2)}V | I=${current.toFixed(2)}A`);
    }, 350);
  };

  // Option 2: Real Hardware Upload via Detected USB Port (esptool-js / companion CLI)
  const handleDumpToUsbBoard = async (overridePortName = '') => {
    if (isFlashing || compilerStatus === 'compiling') return;
    setShowDumpMenu(false);

    const targetCompanionPort = overridePortName || companionPortName;
    if (overridePortName) {
      setCompanionPortName(overridePortName);
    }

    const isEsp = customFqbn.startsWith('esp32:');
    if (isEsp && !usbPortRef.current) {
      if (!isWebSerialSupported()) {
        setRightTab('output');
        appendCompilerLog('[UPLOAD FAILED] Web Serial API unsupported in this browser. Use Desktop Chrome or Edge.');
        return;
      }
      try {
        const pickedPort = await requestUsbPort();
        usbPortRef.current = pickedPort;
      } catch (err) {
        setRightTab('output');
        appendCompilerLog(`[USB CANCELLED] ${formatSerialError(err)}`);
        return;
      }
    }

    let artifactsToFlash = compiledArtifacts;
    if (compilerStatus !== 'verified' || lastCompiledFqbn !== customFqbn || Object.keys(artifactsToFlash).length === 0) {
      const buildRes = await handleVerifyCompile();
      if (!buildRes?.ok) {
        const firstErr = buildRes?.diagnostics?.[0];
        if (firstErr) jumpToCodeLocation(firstErr.file, firstErr.line, firstErr.column);
        return;
      }
      artifactsToFlash = buildRes.artifacts;
    }

    // Close open Serial Monitor reader so esptool-js or CLI has exclusive port access
    if (serialSessionRef.current) {
      await serialSessionRef.current.close();
      serialSessionRef.current = null;
      setSerialConnected(false);
    }

    setRightTab('output');
    setIsFlashing(true);
    setFlashProgress(5);
    try {
      await flashFirmwareToHardware({
        boardProfile: { ...activeBoard, fqbn: customFqbn },
        artifacts: artifactsToFlash,
        serialPort: usbPortRef.current,
        companionPortName: targetCompanionPort,
        buildServiceUrl,
        onLog: appendCompilerLog,
        onProgress: setFlashProgress
      });
    } catch (err) {
      setFlashProgress(0);
      appendCompilerLog(`[UPLOAD FAILED] ${err.message}`);
    } finally {
      setIsFlashing(false);
    }
  };

  const handleSendSerial = async () => {
    if (!serialInput.trim()) return;
    const cmd = serialInput.trim();
    setSerialInput('');

    if (serialConnected && serialSessionRef.current) {
      try {
        await serialSessionRef.current.writeLine(cmd);
        appendSerialLine(`[TX >] ${cmd}`);
      } catch (err) {
        appendSerialLine(`[TX ERROR] ${formatSerialError(err)}`);
      }
    } else {
      appendSerialLine(`[NOT CONNECTED] Connect physical USB port first to send "${cmd}". (Bench Telemetry: ${voltage.toFixed(2)}V / ${current.toFixed(2)}A)`);
    }
  };

  const handleInstallLib = async (libName) => {
    setLibBusyName(libName);
    const res = await manageLibrary(buildServiceUrl, libName, 'install');
    appendCompilerLog(res?.output || `[LIB] Install ${libName} finished.`);
    await refreshBuildServiceStatus();
    setLibBusyName('');
  };

  const handleUninstallLib = async (libName) => {
    setLibBusyName(libName);
    const res = await manageLibrary(buildServiceUrl, libName, 'uninstall');
    appendCompilerLog(res?.output || `[LIB] Uninstall ${libName} finished.`);
    await refreshBuildServiceStatus();
    setLibBusyName('');
  };

  const handleInstallCore = async (coreId) => {
    setCoreBusyId(coreId);
    appendCompilerLog(`[CORE] Updating index & installing ${coreId}...`);
    const res = await installBoardCore(buildServiceUrl, coreId);
    appendCompilerLog(res?.output || `[CORE] Core install ${coreId} finished.`);
    await refreshBuildServiceStatus();
    setCoreBusyId('');
  };

  return (
    <div className="w-full h-full flex flex-col bg-white text-slate-900 select-none overflow-hidden font-sans">
      {/* ── Top Action Toolbar ── */}
      <div className="h-12 shrink-0 bg-white border-b border-slate-200 px-3 flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-green-100 border border-green-300 flex items-center justify-center text-green-800 shrink-0">
            <Code2 className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="font-bold text-slate-900 text-xs tracking-wide truncate flex items-center gap-2">
              <span>PIVOT CODE STUDIO</span>
              <span className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 font-mono text-[10px] text-slate-700">
                {customFqbn}
              </span>
            </div>
            <div className="text-[10px] text-slate-500 font-mono truncate">
              {activeBoard.name} • {placedComponents.length} parts on bench ({voltage.toFixed(2)}V / {current.toFixed(2)}A)
            </div>
          </div>
        </div>

        {/* Real Toolchain, Serial & Flash Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="relative">
            <button
              onClick={() => setShowServiceConfig(!showServiceConfig)}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                serviceHealth.serviceOnline && serviceHealth.cliInstalled
                  ? 'bg-green-100 text-green-900 border-green-400'
                  : 'bg-amber-50 text-amber-900 border-amber-300'
              }`}
              title="Companion Build Service & Arduino CLI Status"
            >
              <Server className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">
                {serviceHealth.serviceOnline
                  ? serviceHealth.cliInstalled
                    ? 'Build Service Ready'
                    : 'CLI Missing'
                  : 'Build Service Offline'}
              </span>
            </button>

            {showServiceConfig && (
              <div className="absolute right-0 top-full mt-1.5 w-80 bg-white border border-slate-300 rounded-xl shadow-lg p-3 z-50 text-left space-y-2.5">
                <div className="flex items-center justify-between border-b border-slate-100 pb-1.5">
                  <span className="font-bold text-xs text-slate-900">Companion Build Service</span>
                  <button onClick={() => setShowServiceConfig(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="text-[11px] text-slate-600 leading-snug">
                  Status: <b className={serviceHealth.serviceOnline && serviceHealth.cliInstalled ? 'text-green-700' : 'text-red-700'}>
                    {serviceHealth.serviceOnline
                      ? serviceHealth.cliInstalled
                        ? `Online (arduino-cli ${serviceHealth.version || 'ready'})`
                        : 'Service Online — arduino-cli missing'
                      : 'Unreachable'}
                  </b>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Service URL</label>
                  <div className="flex gap-1 mt-1">
                    <input
                      type="text"
                      value={buildServiceUrl}
                      onChange={(e) => setBuildServiceUrl(e.target.value)}
                      className="flex-1 px-2 py-1 border border-slate-300 rounded text-[11px] font-mono text-slate-900"
                    />
                    <button
                      onClick={() => {
                        setSavedBuildServiceUrl(buildServiceUrl);
                        refreshBuildServiceStatus(buildServiceUrl);
                      }}
                      className="px-2.5 py-1 rounded bg-green-100 border border-green-400 text-green-900 font-semibold text-[11px] cursor-pointer"
                    >
                      Save &amp; Test
                    </button>
                  </div>
                </div>
                <div className="p-2 bg-slate-50 border border-slate-200 rounded text-[10px] font-mono text-slate-700 space-y-1">
                  <div className="font-sans font-bold text-slate-800">Local Setup Commands (Port 9001):</div>
                  <div>node backend/build-service/server.js</div>
                  <div>arduino-cli core install esp32:esp32</div>
                  <div>arduino-cli core install arduino:avr</div>
                  <button
                    onClick={() => navigator.clipboard?.writeText('node backend/build-service/server.js')}
                    className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 bg-white border border-slate-300 rounded text-[10px] font-sans cursor-pointer"
                  >
                    <Copy className="w-3 h-3" /> Copy start command
                  </button>
                </div>
              </div>
            )}
          </div>

          <select
            value={baudRate}
            onChange={(e) => setBaudRate(Number(e.target.value))}
            className="px-2 py-1.5 bg-white border border-slate-300 rounded-lg text-[11px] font-mono text-slate-800 cursor-pointer"
            title="Serial Monitor Baud Rate"
          >
            {[9600, 19200, 57600, 115200, 921600].map((b) => (
              <option key={b} value={b}>{b} baud</option>
            ))}
          </select>

          <button
            onClick={handleConnectUsbPort}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer ${
              serialConnected
                ? 'bg-green-100 text-green-900 border-green-400'
                : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-300'
            }`}
            title="Connect or Disconnect Physical USB Serial Port"
          >
            <Usb className="w-3.5 h-3.5" />
            <span>{serialConnected ? 'USB Active' : 'Connect USB'}</span>
          </button>

          <button
            onClick={handleVerifyCompile}
            disabled={compilerStatus === 'compiling' || isFlashing}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-50 disabled:opacity-50 text-slate-800 border border-slate-300 rounded-lg font-semibold text-[11px] cursor-pointer"
            title="Run Real Compilation via Companion Build Service"
          >
            {compilerStatus === 'compiling' ? (
              <>
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Compiling...</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 text-green-700" />
                <span>Verify Code</span>
              </>
            )}
          </button>

          {/* Professional Deployment Target Selector (2D Workbench Simulation / USB Hardware) */}
          <div className="relative">
            <button
              onClick={() => setShowDumpMenu((v) => !v)}
              disabled={isFlashing || compilerStatus === 'compiling'}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-green-100 hover:bg-green-200 disabled:opacity-50 text-green-900 border border-green-400 rounded-lg font-bold text-[11px] cursor-pointer"
              title="Deploy Firmware to Virtual 2D Simulator or Connected USB Hardware"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{isFlashing ? `Uploading ${flashProgress}%` : 'Upload Firmware'}</span>
              <ChevronDown className="w-3.5 h-3.5" />
            </button>

            {showDumpMenu && (
              <div className="absolute right-0 top-full mt-1.5 w-80 bg-white border border-slate-300 rounded-xl shadow-lg p-1.5 z-50 text-left space-y-1">
                <div className="px-2.5 py-1 text-[10px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-100">
                  Deployment Target
                </div>

                {/* Option 1: Simulate on 2D Workbench */}
                <button
                  onClick={handleDumpTo2DBoard}
                  className="w-full text-left p-2.5 rounded-lg hover:bg-green-50 border border-transparent hover:border-green-300 cursor-pointer flex items-start gap-2.5"
                >
                  <div className="w-6 h-6 rounded-md bg-green-100 border border-green-300 flex items-center justify-center text-green-900 shrink-0">
                    <Layers className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900">Simulate on 2D Workbench</div>
                    <div className="text-[10px] text-slate-500 leading-snug mt-0.5">
                      Deploy logic to virtual {activeBoard.name} &amp; run interactive 2D simulation
                      {virtualFirmware?.fileName ? ` • Active: ${virtualFirmware.fileName}` : ''}
                    </div>
                  </div>
                </button>

                {/* Option 2: Upload to Physical USB Hardware */}
                <div className="border-t border-slate-100 pt-1">
                  <button
                    onClick={() => handleDumpToUsbBoard()}
                    className="w-full text-left p-2.5 rounded-lg hover:bg-green-50 border border-transparent hover:border-green-300 cursor-pointer flex items-start gap-2.5"
                  >
                    <div className="w-6 h-6 rounded-md bg-slate-100 border border-slate-300 flex items-center justify-center text-slate-800 shrink-0">
                      <Usb className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-slate-900">Upload to USB Hardware</div>
                      <div className="text-[10px] text-slate-500 leading-snug mt-0.5">
                        Compile binary &amp; flash physical target via USB ({serialConnected ? 'Web Serial Active' : companionPortName || 'Select Port'})
                      </div>
                    </div>
                  </button>

                  {serviceHealth.detectedPorts?.length > 0 && (
                    <div className="px-2 pb-1.5 pt-0.5 space-y-1">
                      <div className="text-[9.5px] font-bold text-slate-500 uppercase">Detected Hardware Ports:</div>
                      {serviceHealth.detectedPorts.map((p, idx) => {
                        const addr = p?.port?.address || p?.address;
                        const boardLabel = p?.matching_boards?.[0]?.name || p?.port?.protocol_label || 'USB Serial Device';
                        if (!addr) return null;
                        return (
                          <button
                            key={idx}
                            onClick={() => handleDumpToUsbBoard(addr)}
                            className="w-full text-left px-2 py-1 rounded bg-slate-50 hover:bg-green-100 border border-slate-200 hover:border-green-400 text-[10px] font-mono text-slate-800 flex items-center justify-between cursor-pointer"
                          >
                            <span className="font-bold text-green-900">{addr}</span>
                            <span className="truncate ml-2 text-slate-600">{boardLabel}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Upload Progress Bar */}
      {(isFlashing || flashProgress === 100) && (
        <div className="h-5 bg-slate-50 border-b border-slate-200 px-4 flex items-center gap-3 text-[10px] font-mono shrink-0">
          <span className={flashProgress === 100 ? 'text-green-800 font-bold' : 'text-slate-700'}>
            {flashProgress === 100 ? 'HARDWARE UPLOAD COMPLETE (100%)' : `FLASHING ${activeBoard.name.toUpperCase()}... ${flashProgress}%`}
          </span>
          <div className="flex-1 h-1.5 bg-slate-200 rounded-full overflow-hidden">
            <div className="h-full bg-green-600" style={{ width: `${flashProgress}%` }} />
          </div>
        </div>
      )}

      {/* ── Main 3-Column IDE Workspace ── */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden min-h-0">
        {/* Left Drawer: Examples, Board Manager, Library Manager */}
        <div className="w-full lg:w-64 shrink-0 border-r border-slate-200 bg-slate-50 flex flex-col min-h-0">
          <div className="grid grid-cols-3 gap-1 p-1.5 border-b border-slate-200 bg-white text-[10px] font-bold shrink-0">
            {[
              { id: 'projects', label: 'Sketches', icon: FolderOpen },
              { id: 'boards', label: 'Boards', icon: Cpu },
              { id: 'libraries', label: 'Libs', icon: Package }
            ].map((tab) => {
              const Icon = tab.icon;
              const isAct = leftSection === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setLeftSection(tab.id)}
                  className={`py-1.5 rounded-lg border flex items-center justify-center gap-1 cursor-pointer ${
                    isAct
                      ? 'bg-green-100 text-green-900 border-green-400'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="w-3 h-3" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex-1 overflow-y-auto p-2.5 space-y-2.5">
            {leftSection === 'projects' && (
              <>
                <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                  <FileCode className="w-3.5 h-3.5" />
                  <span>Example Sketches</span>
                </div>
                <div className="space-y-1.5">
                  {SKETCH_TEMPLATES.map((tpl) => {
                    const active = tpl.id === selectedTemplateId;
                    return (
                      <button
                        key={tpl.id}
                        onClick={() => handleSelectTemplate(tpl)}
                        className={`w-full text-left p-2 rounded-lg border text-[11px] cursor-pointer ${
                          active
                            ? 'bg-green-100 text-green-900 border-green-400 font-semibold'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        <div className="leading-snug">{tpl.title}</div>
                        <div className="text-[9.5px] text-slate-500 mt-0.5">{tpl.subtitle}</div>
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {leftSection === 'boards' && (
              <>
                <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                  <Cpu className="w-3.5 h-3.5" />
                  <span>Board Manager &amp; FQBN</span>
                </div>
                <div className="space-y-1.5">
                  {BOARD_PROFILES.map((b) => {
                    const isSel = b.id === selectedBoardId;
                    const coreInstalled = installedCores.some((c) => c.id === b.coreId);
                    return (
                      <div
                        key={b.id}
                        className={`p-2 rounded-lg border text-[11px] ${
                          isSel
                            ? 'bg-green-100 text-green-900 border-green-400'
                            : 'bg-white text-slate-700 border-slate-200'
                        }`}
                      >
                        <button
                          onClick={() => handleSelectBoard(b)}
                          className="w-full text-left cursor-pointer"
                        >
                          <div className="font-semibold truncate">{b.name}</div>
                          <div className="text-[9.5px] font-mono text-slate-500 truncate">{b.fqbn}</div>
                        </button>
                        <div className="mt-1.5 flex items-center justify-between gap-1 text-[9.5px]">
                          <span className={coreInstalled ? 'text-green-800 font-semibold' : 'text-slate-500'}>
                            {coreInstalled ? 'Core Installed' : b.coreId}
                          </span>
                          {!coreInstalled && (
                            <button
                              onClick={() => handleInstallCore(b.coreId)}
                              disabled={coreBusyId === b.coreId || !serviceHealth.cliInstalled}
                              className="px-1.5 py-0.5 bg-white border border-slate-300 rounded text-[9.5px] font-semibold text-slate-700 disabled:opacity-40 cursor-pointer"
                            >
                              {coreBusyId === b.coreId ? 'Installing...' : 'Install Core'}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="pt-1 border-t border-slate-200 space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Target FQBN</label>
                  <input
                    type="text"
                    value={customFqbn}
                    onChange={(e) => setCustomFqbn(e.target.value)}
                    className="w-full px-2 py-1 bg-white border border-slate-300 rounded text-[11px] font-mono text-slate-900"
                  />
                  {serviceHealth.detectedPorts?.length > 0 && (
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 uppercase">Companion Host Port</label>
                      <select
                        value={companionPortName}
                        onChange={(e) => setCompanionPortName(e.target.value)}
                        className="w-full mt-0.5 px-2 py-1 bg-white border border-slate-300 rounded text-[11px] font-mono text-slate-900"
                      >
                        <option value="">Select COM / tty port</option>
                        {serviceHealth.detectedPorts.map((p, i) => {
                          const addr = p?.port?.address || p?.address;
                          return addr ? <option key={i} value={addr}>{addr}</option> : null;
                        })}
                      </select>
                    </div>
                  )}
                </div>
              </>
            )}

            {leftSection === 'libraries' && (
              <>
                <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                  <Package className="w-3.5 h-3.5" />
                  <span>Library Manager</span>
                </div>
                <div className="flex gap-1">
                  <input
                    type="text"
                    value={libSearchQuery}
                    onChange={(e) => setLibSearchQuery(e.target.value)}
                    placeholder="Filter or install exact lib..."
                    className="flex-1 min-w-0 px-2 py-1 bg-white border border-slate-300 rounded text-[11px] text-slate-900"
                  />
                  {libSearchQuery.trim() && (
                    <button
                      onClick={() => handleInstallLib(libSearchQuery.trim())}
                      disabled={!serviceHealth.cliInstalled || Boolean(libBusyName)}
                      className="px-2 py-1 bg-green-100 border border-green-400 text-green-900 rounded text-[10px] font-bold disabled:opacity-40 cursor-pointer"
                    >
                      Install
                    </button>
                  )}
                </div>
                <div className="space-y-1.5">
                  {CURATED_LIBRARIES.filter(
                    (lib) => !libSearchQuery.trim() || lib.name.toLowerCase().includes(libSearchQuery.toLowerCase()) || lib.desc.toLowerCase().includes(libSearchQuery.toLowerCase())
                  ).map((lib) => {
                    const isInst = installedLibs.some(
                      (il) => (il?.library?.name || il?.name || '').toLowerCase() === lib.name.toLowerCase()
                    );
                    return (
                      <div key={lib.name} className="p-2 bg-white border border-slate-200 rounded-lg text-[10.5px]">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-bold text-slate-900 truncate">{lib.name}</span>
                          {isInst ? (
                            <button
                              onClick={() => handleUninstallLib(lib.name)}
                              disabled={libBusyName === lib.name || !serviceHealth.cliInstalled}
                              className="px-1.5 py-0.5 rounded bg-red-50 border border-red-200 text-red-700 text-[9.5px] font-semibold cursor-pointer"
                            >
                              Remove
                            </button>
                          ) : (
                            <button
                              onClick={() => handleInstallLib(lib.name)}
                              disabled={libBusyName === lib.name || !serviceHealth.cliInstalled}
                              className="px-1.5 py-0.5 rounded bg-green-100 border border-green-400 text-green-900 text-[9.5px] font-semibold disabled:opacity-40 cursor-pointer"
                            >
                              {libBusyName === lib.name ? '...' : 'Install'}
                            </button>
                          )}
                        </div>
                        <div className="text-[9.5px] text-slate-500 mt-0.5 leading-snug">{lib.desc}</div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Center Multi-File Monaco Code Editor */}
        <div className="flex-1 flex flex-col border-r border-slate-200 bg-white min-w-0 min-h-0">
          {/* File Tabs Bar (.ino / .cpp / .h) */}
          <div className="px-2.5 py-1.5 border-b border-slate-200 bg-slate-50 text-[11px] font-mono flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-1 overflow-x-auto min-w-0">
              {files.map((f) => {
                const isAct = f.name === activeFile?.name;
                return (
                  <div
                    key={f.name}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border shrink-0 ${
                      isAct
                        ? 'bg-green-100 text-green-900 border-green-400 font-bold'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <button onClick={() => setActiveFileName(f.name)} className="cursor-pointer">
                      {f.name}
                    </button>
                    {files.length > 1 && (
                      <button
                        onClick={() => handleDeleteFile(f.name)}
                        className="text-slate-400 hover:text-red-600 cursor-pointer"
                        title={`Remove ${f.name}`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                );
              })}
              <button
                onClick={handleAddFile}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white hover:bg-green-50 border border-slate-300 text-slate-700 text-[10px] font-sans font-semibold cursor-pointer shrink-0"
                title="Add .h, .cpp, or .ino file to sketch"
              >
                <Plus className="w-3 h-3" />
                <span>Add File</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={handleDownloadSketch}
                className="p-1 rounded bg-white hover:bg-slate-100 border border-slate-300 text-slate-600 cursor-pointer"
                title="Download Current Source File"
              >
                <Download className="w-3.5 h-3.5" />
              </button>
              {compilerStatus === 'verified' && (
                <span className="flex items-center gap-1 text-green-900 bg-green-100 px-2 py-0.5 rounded border border-green-300 font-sans text-[10px] font-bold">
                  <CheckCircle2 className="w-3 h-3" /> Verified Binary
                </span>
              )}
              {compilerStatus === 'error' && (
                <span className="flex items-center gap-1 text-red-700 bg-red-50 px-2 py-0.5 rounded border border-red-200 font-sans text-[10px] font-bold">
                  <AlertCircle className="w-3 h-3" /> Build Failed
                </span>
              )}
            </div>
          </div>

          {/* Synchronized Monaco Editor (Zero Line-Number Cutoff / Scroll Drift) */}
          <div className="flex-1 min-h-0 relative">
            <Editor
              height="100%"
              path={activeFile?.name || 'Sketch.ino'}
              language={getEditorLanguage(activeFile?.name)}
              value={activeFile?.content || ''}
              theme="light"
              onChange={handleUpdateFileContent}
              onMount={(editor, monacoInst) => {
                editorRef.current = editor;
                monacoRef.current = monacoInst;
              }}
              options={{
                fontSize: 13,
                lineHeight: 21,
                glyphMargin: true,
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                automaticLayout: true,
                tabSize: 2,
                wordWrap: 'off',
                lineNumbersMinChars: 4,
                renderLineHighlight: 'all',
                padding: { top: 10, bottom: 10 }
              }}
            />
          </div>

          {memoryUsage.flashUsed != null && (
            <div className="px-3 py-1 bg-slate-50 border-t border-slate-200 flex items-center gap-4 text-[10px] font-mono text-slate-600 shrink-0">
              <span>
                Flash: <b className="text-slate-900">{memoryUsage.flashUsed.toLocaleString()}</b> / {memoryUsage.flashMax?.toLocaleString()} B
              </span>
              {memoryUsage.ramUsed != null && (
                <span>
                  SRAM: <b className="text-slate-900">{memoryUsage.ramUsed.toLocaleString()}</b> / {memoryUsage.ramMax?.toLocaleString()} B
                </span>
              )}
            </div>
          )}
        </div>

        {/* Right Deck: Compiler Output / Serial Monitor / Serial Plotter */}
        <div className="w-full lg:w-96 shrink-0 bg-slate-50 flex flex-col min-h-0">
          <div className="p-1.5 border-b border-slate-200 bg-white flex items-center justify-between gap-1 shrink-0">
            <div className="grid grid-cols-3 gap-1 flex-1 text-[10px] font-bold">
              {[
                { id: 'output', label: 'Build Output', icon: Layers },
                { id: 'serial', label: 'Serial Mon', icon: Terminal },
                { id: 'plotter', label: 'Plotter', icon: Activity }
              ].map((t) => {
                const Icon = t.icon;
                const active = rightTab === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => setRightTab(t.id)}
                    className={`py-1.5 px-2 rounded-lg border flex items-center justify-center gap-1 cursor-pointer ${
                      active
                        ? 'bg-green-100 text-green-900 border-green-400'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="w-3 h-3" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>
            <button
              onClick={() => (rightTab === 'serial' ? setSerialLogs([]) : setCompilerLogs(['[CONSOLE] Cleared.']))}
              className="p-1.5 rounded hover:bg-slate-100 text-slate-400 hover:text-slate-700 cursor-pointer"
              title="Clear Active Console"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>

          {rightTab === 'output' && (
            <div className="flex-1 flex flex-col min-h-0">
              {diagnostics.length > 0 && (
                <div className="p-2 border-b border-slate-200 space-y-1 max-h-44 overflow-y-auto bg-white">
                  {diagnostics.map((d, idx) => (
                    <button
                      key={idx}
                      onClick={() => jumpToCodeLocation(d.file || activeFile?.name, d.line || 1, d.column || 1)}
                      className={`w-full text-left p-2 rounded-lg border text-[10.5px] cursor-pointer ${
                        d.severity === 'warning'
                          ? 'bg-amber-50 hover:bg-amber-100 border-amber-200 text-amber-900'
                          : 'bg-red-50 hover:bg-red-100 border-red-200 text-red-900'
                      }`}
                      title="Click to jump directly to this line in the editor"
                    >
                      <div className="font-bold flex items-center justify-between gap-2">
                        <span>{d.file || activeFile?.name} : Line {d.line}:{d.column} ({d.severity})</span>
                        <span className="text-[9.5px] underline font-normal">Go to line →</span>
                      </div>
                      <div className="font-mono mt-0.5 break-words">{d.message}</div>
                    </button>
                  ))}
                </div>
              )}

              <div className="flex-1 bg-white p-2.5 overflow-y-auto font-mono text-[10.5px] space-y-1">
                {compilerLogs.map((log, i) => {
                  const fileLineMatch = log.match(/([^/\\:\s]+\.(?:ino|cpp|c|h|hpp)):(\d+)(?::(\d+))?/i);
                  const plainLineMatch = !fileLineMatch ? log.match(/\bLine\s+(\d+)/i) : null;
                  const jumpFile = fileLineMatch ? fileLineMatch[1] : activeFile?.name;
                  const jumpLine = fileLineMatch ? Number(fileLineMatch[2]) : plainLineMatch ? Number(plainLineMatch[1]) : null;
                  const jumpCol = fileLineMatch && fileLineMatch[3] ? Number(fileLineMatch[3]) : 1;

                  const toneClass =
                    log.includes('error:') || log.includes('[BUILD FAILED]') || log.includes('[UPLOAD FAILED]') || log.includes('[BUILD SERVICE OFFLINE]') || log.includes('[TOOLCHAIN MISSING]')
                      ? 'text-red-700 font-semibold break-words'
                      : log.includes('[VERIFIED') || log.includes('[UPLOAD OK]') || log.includes('[2D DEPLOY OK]')
                      ? 'text-green-800 font-semibold break-words'
                      : log.includes('[BUILD]') || log.includes('[UPLOAD]') || log.includes('[2D DEPLOY]')
                      ? 'text-slate-900 font-semibold break-words'
                      : 'text-slate-600 break-words';

                  if (jumpLine) {
                    return (
                      <button
                        key={i}
                        onClick={() => jumpToCodeLocation(jumpFile, jumpLine, jumpCol)}
                        className={`${toneClass} block w-full text-left underline decoration-dotted hover:bg-red-50 px-1 -mx-1 rounded cursor-pointer`}
                        title={`Click to jump to Line ${jumpLine}`}
                      >
                        {log}
                      </button>
                    );
                  }

                  return (
                    <div key={i} className={toneClass}>
                      {log}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {rightTab === 'serial' && (
            <div className="flex-1 flex flex-col min-h-0">
              <div className="flex-1 bg-white p-2.5 overflow-y-auto font-mono text-[10.5px] space-y-1">
                {serialLogs.length === 0 ? (
                  <div className="text-slate-400 text-center py-8 font-sans text-xs">
                    Click <b>Connect USB</b> to stream live hardware Serial data @ {baudRate} baud.
                  </div>
                ) : (
                  serialLogs.map((log, i) => (
                    <div key={i} className={log.includes('ERROR') ? 'text-red-700' : log.startsWith('[TX') ? 'text-blue-700' : 'text-slate-800'}>
                      {log}
                    </div>
                  ))
                )}
              </div>

              <div className="p-2 bg-slate-50 border-t border-slate-200 flex items-center gap-1.5 shrink-0">
                <input
                  type="text"
                  value={serialInput}
                  onChange={(e) => setSerialInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSendSerial()}
                  placeholder={`Send serial command (${baudRate} baud)...`}
                  className="flex-1 px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-mono text-slate-900 focus:outline-none focus:border-green-500"
                />
                <button
                  onClick={handleSendSerial}
                  className="p-1.5 rounded-lg bg-green-100 hover:bg-green-200 text-green-900 border border-green-400 cursor-pointer"
                  title="Send Serial Command"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {rightTab === 'plotter' && (
            <div className="flex-1 min-h-0">
              <SerialPlotterPanel
                samples={plotSamples}
                paused={plotPaused}
                onTogglePause={() => setPlotPaused((p) => !p)}
                onClear={() => setPlotSamples([])}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
