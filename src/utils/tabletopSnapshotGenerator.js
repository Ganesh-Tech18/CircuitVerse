// High-Resolution 3D Tabletop Laboratory Photo Snapshot Generator
// Produces a realistic 1280x720 isometric laboratory benchtop photograph
// with real placed components, physics-modeled jumper wires, and live telemetry.

// Polyfill roundRect for canvas contexts that lack native support
if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, radii) {
    const r = typeof radii === 'number' ? radii : (Array.isArray(radii) ? radii[0] : 4);
    this.moveTo(x + r, y);
    this.lineTo(x + w - r, y);
    this.quadraticCurveTo(x + w, y, x + w, y + r);
    this.lineTo(x + w, y + h - r);
    this.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    this.lineTo(x + r, y + h);
    this.quadraticCurveTo(x, y + h, x, y + h - r);
    this.lineTo(x, y + r);
    this.quadraticCurveTo(x, y, x + r, y);
    this.closePath();
    return this;
  };
}

export function generateProceduralTabletopSnapshot({
  placedComponents = [],
  wires = [],
  activeScene = 'classroom',
  activeWeather = 'Sunny',
  voltage = 4.98,
  current = 0.48,
  power = 2.40,
  sunlight = 850,
  temperature = 32,
  isRunning = true
} = {}) {
  const width = 1280;
  const height = 720;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // 1. Scene Background & Ambient Atmosphere
  const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
  if (activeScene === 'house') {
    bgGrad.addColorStop(0, '#1e293b');
    bgGrad.addColorStop(0.5, '#334155');
    bgGrad.addColorStop(1, '#0f172a');
  } else if (activeScene === 'farm') {
    bgGrad.addColorStop(0, '#14532d');
    bgGrad.addColorStop(0.5, '#166534');
    bgGrad.addColorStop(1, '#052e16');
  } else if (activeScene === 'factory') {
    bgGrad.addColorStop(0, '#1c1917');
    bgGrad.addColorStop(0.5, '#292524');
    bgGrad.addColorStop(1, '#0c0a09');
  } else {
    // Default: High-Tech Electronics Engineering Laboratory (Classroom)
    bgGrad.addColorStop(0, '#0f172a');
    bgGrad.addColorStop(0.45, '#1e293b');
    bgGrad.addColorStop(1, '#090d16');
  }
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Background Laboratory Architectural Details
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
  ctx.lineWidth = 1;
  for (let y = 40; y < 320; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
  for (let x = 60; x < width; x += 100) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 320);
    ctx.stroke();
  }

  // Whiteboard / Lab Banner in Background
  ctx.fillStyle = '#1e293b';
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(width / 2 - 280, 25, 560, 90, 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 18px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('CIRCUITVERSE CYBER-PHYSICAL WORKBENCH', width / 2, 55);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '12px sans-serif';
  ctx.fillText(
    `EXPERIMENT STATION 01 • SCENE: ${activeScene.toUpperCase()} • STATUS: ${isRunning ? 'ENERGIZED [ACTIVE]' : 'STANDBY [READY]'}`,
    width / 2,
    80
  );

  // Overhead Warm Spotlight Cone illuminating the table
  const spotGrad = ctx.createRadialGradient(width / 2, 420, 40, width / 2, 420, 520);
  spotGrad.addColorStop(0, 'rgba(254, 240, 138, 0.28)');
  spotGrad.addColorStop(0.5, 'rgba(253, 224, 71, 0.12)');
  spotGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = spotGrad;
  ctx.beginPath();
  ctx.ellipse(width / 2, 440, 560, 240, 0, 0, Math.PI * 2);
  ctx.fill();

  // 2. Realistic 3D Workbench (Tabletop)
  const tblBackLeft   = { x: 140, y: 280 };
  const tblBackRight  = { x: 1140, y: 280 };
  const tblFrontRight = { x: 1220, y: 640 };
  const tblFrontLeft  = { x: 60, y: 640 };

  // Table Legs
  ctx.fillStyle = '#0f172a';
  for (const leg of [
    { x: 120, y: 640, w: 28, h: 70 },
    { x: 1130, y: 640, w: 28, h: 70 },
    { x: 200, y: 280, w: 18, h: 180 },
    { x: 1060, y: 280, w: 18, h: 180 }
  ]) {
    ctx.fillRect(leg.x, leg.y, leg.w, leg.h);
  }

  // Table Top Surface (Dark Slate Blue Lab Bench)
  const tableTopGrad = ctx.createLinearGradient(0, 280, 0, 640);
  tableTopGrad.addColorStop(0, '#1e293b');
  tableTopGrad.addColorStop(1, '#0f172a');

  ctx.fillStyle = tableTopGrad;
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(tblBackLeft.x, tblBackLeft.y);
  ctx.lineTo(tblBackRight.x, tblBackRight.y);
  ctx.lineTo(tblFrontRight.x, tblFrontRight.y);
  ctx.lineTo(tblFrontLeft.x, tblFrontLeft.y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Table Front Bevel (3D Edge)
  ctx.fillStyle = '#0b0f19';
  ctx.beginPath();
  ctx.moveTo(tblFrontLeft.x, tblFrontLeft.y);
  ctx.lineTo(tblFrontRight.x, tblFrontRight.y);
  ctx.lineTo(tblFrontRight.x, tblFrontRight.y + 24);
  ctx.lineTo(tblFrontLeft.x, tblFrontLeft.y + 24);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // ESD Blue Anti-Static Work Mat on table
  const matBackLeft   = { x: 200, y: 310 };
  const matBackRight  = { x: 1080, y: 310 };
  const matFrontRight = { x: 1140, y: 610 };
  const matFrontLeft  = { x: 140, y: 610 };

  const matGrad = ctx.createLinearGradient(0, 310, 0, 610);
  matGrad.addColorStop(0, '#0c4a6e');
  matGrad.addColorStop(1, '#0369a1');

  ctx.fillStyle = matGrad;
  ctx.strokeStyle = '#0284c7';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(matBackLeft.x, matBackLeft.y);
  ctx.lineTo(matBackRight.x, matBackRight.y);
  ctx.lineTo(matFrontRight.x, matFrontRight.y);
  ctx.lineTo(matFrontLeft.x, matFrontLeft.y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // ESD Mat Grid lines
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 1;
  for (let i = 1; i <= 6; i++) {
    const t = i / 7;
    const y = 310 + t * 300;
    const x1 = matBackLeft.x + t * (matFrontLeft.x - matBackLeft.x);
    const x2 = matBackRight.x + t * (matFrontRight.x - matBackRight.x);
    ctx.beginPath();
    ctx.moveTo(x1, y);
    ctx.lineTo(x2, y);
    ctx.stroke();
  }

  // Transform 2D Proteus coordinates into 3D isometric Table coordinates
  const map2DTo3D = (px, py) => {
    // Normalizing 2D coordinate space (typical 0 to 700) to mat space
    const normX = Math.max(0, Math.min(1, (px - 30) / 640));
    const normY = Math.max(0, Math.min(1, (py - 30) / 260));

    const y3D = 330 + normY * 240;
    const leftX = matBackLeft.x + normY * (matFrontLeft.x - matBackLeft.x) + 30;
    const rightX = matBackRight.x + normY * (matFrontRight.x - matBackRight.x) - 30;
    const x3D = leftX + normX * (rightX - leftX);

    return { x: x3D, y: y3D };
  };

  // Station Multimeter (Always visible on table right corner)
  const meterPos = { x: 1000, y: 460 };
  ctx.save();
  ctx.translate(meterPos.x, meterPos.y);

  // Meter Drop Shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.beginPath();
  ctx.ellipse(0, 50, 60, 20, 0, 0, Math.PI * 2);
  ctx.fill();

  // Meter Yellow Holster
  ctx.fillStyle = '#eab308';
  ctx.strokeStyle = '#ca8a04';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-45, -60, 90, 115, 12);
  ctx.fill();
  ctx.stroke();

  // Meter Screen (Bright digital LCD display)
  ctx.fillStyle = '#022c22';
  ctx.strokeStyle = '#065f46';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(-36, -50, 72, 38, 4);
  ctx.fill();
  ctx.stroke();

  // Screen Text
  ctx.fillStyle = isRunning ? '#34d399' : '#059669';
  ctx.font = 'bold 15px monospace';
  ctx.textAlign = 'center';
  const displayVoltStr = isRunning ? `${voltage.toFixed(2)} V` : '0.00 V';
  ctx.fillText(displayVoltStr, 0, -26);

  ctx.font = '8px monospace';
  ctx.fillStyle = '#a7f3d0';
  ctx.fillText(isRunning ? 'DC AUTO 600V' : 'STANDBY', 0, -15);

  // Meter Rotary Dial
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(0, 14, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, 14);
  ctx.lineTo(0, 2);
  ctx.stroke();

  // Meter Test Lead Jacks
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.arc(-14, 42, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(14, 42, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Render Placed Components
  const pinCoordinatesMap = {};

  placedComponents.forEach((comp) => {
    const pos = map2DTo3D(comp.x, comp.y);

    // Save pin coordinates for wires
    if (comp.pins) {
      comp.pins.forEach((pin) => {
        pinCoordinatesMap[`${comp.id}_${pin.id}`] = {
          x: pos.x + (pin.x < 50 ? -25 : 25),
          y: pos.y + (pin.y < 30 ? -12 : 12)
        };
      });
    }

    ctx.save();
    ctx.translate(pos.x, pos.y);

    // Component shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.ellipse(0, 24, 48, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    if (comp.type === 'solar') {
      // 3D Tilted Solar Panel
      ctx.fillStyle = '#0284c7';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-55, -20);
      ctx.lineTo(55, -20);
      ctx.lineTo(65, 20);
      ctx.lineTo(-65, 20);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Wafer Cells
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 0.8;
      for (let i = -35; i <= 35; i += 18) {
        ctx.beginPath();
        ctx.moveTo(i * 0.9, -19);
        ctx.lineTo(i * 1.1, 19);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(-58, 0);
      ctx.lineTo(58, 0);
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(comp.val || 'SOLAR PV', 0, 32);

    } else if (comp.type === 'controller') {
      // MPPT Charge Controller Box
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#06b6d4';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-42, -24, 84, 48, 6);
      ctx.fill();
      ctx.stroke();

      // Status LEDs
      ctx.fillStyle = isRunning ? '#10b981' : '#334155';
      ctx.beginPath();
      ctx.arc(-22, -8, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isRunning ? '#06b6d4' : '#334155';
      ctx.beginPath();
      ctx.arc(-10, -8, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('MPPT CONTROLLER', 8, -6);
      ctx.font = '8px monospace';
      ctx.fillStyle = '#94a3b8';
      ctx.fillText(comp.val || '12V 10A', 0, 14);

    } else if (comp.type === 'led') {
      // 3D LED Lamp
      const ledColor = isRunning ? '#22c55e' : '#14532d';
      const ledGlow = isRunning ? 'rgba(34, 197, 94, 0.45)' : 'transparent';

      if (isRunning) {
        const glowGrad = ctx.createRadialGradient(0, -6, 2, 0, -6, 30);
        glowGrad.addColorStop(0, ledGlow);
        glowGrad.addColorStop(1, 'transparent');
        ctx.fillStyle = glowGrad;
        ctx.beginPath();
        ctx.arc(0, -6, 30, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = ledColor;
      ctx.strokeStyle = '#86efac';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, -6, 12, Math.PI, 0, false);
      ctx.lineTo(12, 10);
      ctx.lineTo(-12, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(-6, 10, 3, 10);
      ctx.fillRect(3, 10, 3, 12);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 8px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(comp.label, 0, 30);

    } else if (comp.type === 'esp32' || comp.type === 'arduino_uno') {
      // Microcontroller Board
      ctx.fillStyle = comp.type === 'esp32' ? '#111827' : '#0284c7';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(-45, -28, 90, 56, 4);
      ctx.fill();
      ctx.stroke();

      // Metal Shield / IC
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(-15, -16, 30, 24);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 8px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(comp.type.toUpperCase(), 0, 2);
      ctx.font = '7px sans-serif';
      ctx.fillStyle = '#94a3b8';
      ctx.fillText(comp.label, 0, 36);

    } else {
      // General Electronics Component Block
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#06b6d4';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(-35, -20, 70, 40, 5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 8.5px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(comp.label, 0, 0);
      ctx.font = '7.5px monospace';
      ctx.fillStyle = '#38bdf8';
      ctx.fillText(comp.val || comp.id, 0, 12);
    }

    ctx.restore();
  });

  // Render 3D Physics-modeled Jumper Wires
  wires.forEach((wire, idx) => {
    const p1 = pinCoordinatesMap[`${wire.fromComp}_${wire.fromPin}`];
    const p2 = pinCoordinatesMap[`${wire.toComp}_${wire.toPin}`];
    if (!p1 || !p2) return;

    let wireColor = wire.color || '#22c55e';
    if (!wire.color) {
      const pName = `${wire.fromPin} ${wire.toPin}`.toLowerCase();
      if (pName.includes('vcc') || pName.includes('5v') || pName.includes('pos') || pName.includes('+')) {
        wireColor = '#ef4444';
      } else if (pName.includes('gnd') || pName.includes('neg') || pName.includes('-')) {
        wireColor = '#0f172a';
      }
    }

    // Midpoint sag to simulate realistic real-life hanging cable physics
    const midX = (p1.x + p2.x) / 2;
    const midY = (p1.y + p2.y) / 2 + 25; // Sagging downward

    // Wire Shadow
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y + 12);
    ctx.quadraticCurveTo(midX, midY + 16, p2.x, p2.y + 12);
    ctx.stroke();

    // Wire Body
    ctx.strokeStyle = wireColor;
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.quadraticCurveTo(midX, midY, p2.x, p2.y);
    ctx.stroke();

    // Wire Pin Solder Connectors
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(p1.x, p1.y, 3, 0, Math.PI * 2);
    ctx.arc(p2.x, p2.y, 3, 0, Math.PI * 2);
    ctx.fill();

    // Wire Label
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`W${idx + 1}`, midX, midY - 6);
  });

  // 3. Technical Camera Viewfinder Overlays & Telemetry Watermark
  // Viewfinder Corner Brackets
  ctx.strokeStyle = '#10b981';
  ctx.lineWidth = 2.5;

  // Top-left
  ctx.beginPath();
  ctx.moveTo(40, 70); ctx.lineTo(40, 40); ctx.lineTo(70, 40);
  ctx.stroke();

  // Top-right
  ctx.beginPath();
  ctx.moveTo(width - 40, 70); ctx.lineTo(width - 40, 40); ctx.lineTo(width - 70, 40);
  ctx.stroke();

  // Bottom-left
  ctx.beginPath();
  ctx.moveTo(40, height - 70); ctx.lineTo(40, height - 40); ctx.lineTo(70, height - 40);
  ctx.stroke();

  // Bottom-right
  ctx.beginPath();
  ctx.moveTo(width - 40, height - 70); ctx.lineTo(width - 40, height - 40); ctx.lineTo(width - 70, height - 40);
  ctx.stroke();

  // Bottom Telemetry HUD Stamp
  ctx.fillStyle = 'rgba(7, 11, 20, 0.85)';
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(width - 430, height - 85, 390, 55, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('CAM_TABLETOP_01 // 42° ISOMETRIC PERSPECTIVE', width - 418, height - 64);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '10px monospace';
  ctx.fillText(
    `TELEMETRY: ${isRunning ? `${voltage.toFixed(2)}V` : '0.00V'} • ${current.toFixed(2)}A • ${power.toFixed(2)}W | ${new Date().toLocaleTimeString()}`,
    width - 418,
    height - 45
  );

  return canvas.toDataURL('image/jpeg', 0.95);
}
