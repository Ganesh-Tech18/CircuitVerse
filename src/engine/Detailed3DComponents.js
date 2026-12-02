import * as THREE from 'three';

/**
 * Detailed3DComponents.js
 * Generates photorealistic, dimensionally accurate 3D electronic components
 * for PIVOT with realistic materials, top-surface silkscreen names & types,
 * and downward metallic connector pins visibly plugging into breadboard tie-points.
 */

// Procedural canvas texture generator for IC markings, dials, and silkscreen labels
function createSilkscreenCanvas(width, height, drawFn) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.minFilter = THREE.LinearFilter;
  return tex;
}

// Cache generated canvas textures & shared pin geometries for fast 3D rendering
const nameplateTexCache = new Map();
const sharedPinGeoCache = new Map();
const sharedDownwardPinMat = new THREE.MeshStandardMaterial({
  color: 0xd4d4d8,
  metalness: 0.9,
  roughness: 0.2
});

/**
 * Creates high-contrast, photorealistic top silkscreen nameplate for components
 * mentioning Component Name and Type / Spec prominently on top face
 */
function createTopNamePlate(title, subTitle, width = 0.28, length = 0.16, options = {}) {
  const bg = options.bgColor || '#090e1a';
  const border = options.borderColor || '#38bdf8';
  const titleColor = options.titleColor || '#ffffff';
  const subColor = options.subColor || '#38bdf8';
  const cacheKey = `${title}|${subTitle}|${bg}|${border}|${titleColor}|${subColor}`;

  let tex = nameplateTexCache.get(cacheKey);
  if (!tex) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = bg;
    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(4, 4, 504, 248, 16);
    } else {
      ctx.rect(4, 4, 504, 248);
    }
    ctx.fill();

    ctx.strokeStyle = border;
    ctx.lineWidth = 6;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 2;
    ctx.strokeRect(14, 14, 484, 228);

    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(28, 28, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = titleColor;
    ctx.font = '900 34px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText((title || 'COMPONENT').toUpperCase(), 256, 95);

    ctx.fillStyle = subColor;
    ctx.font = 'bold 22px monospace';
    ctx.fillText((subTitle || 'ELECTRONICS MODULE').toUpperCase(), 256, 165);

    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.font = '16px monospace';
    ctx.fillText('PIVOT HARDWARE · RoHS COMPLIANT', 256, 215);

    tex = new THREE.CanvasTexture(canvas);
    tex.minFilter = THREE.LinearFilter;
    nameplateTexCache.set(cacheKey, tex);
  }

  const plateMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, length),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })
  );
  plateMesh.rotation.x = -Math.PI / 2;
  return plateMesh;
}

/**
 * Adds visible downward connector pins extending below the component body
 * directly into the breadboard tie-points (reuses shared geometry & material for high FPS)
 */
function addDownwardPins(group, pinPositions, pinLength = 0.045, pinRadius = 0.0035) {
  const geoKey = `${pinLength}_${pinRadius}`;
  let pinGeo = sharedPinGeoCache.get(geoKey);
  if (!pinGeo) {
    pinGeo = new THREE.CylinderGeometry(pinRadius, pinRadius, pinLength, 6);
    sharedPinGeoCache.set(geoKey, pinGeo);
  }
  pinPositions.forEach(([px, pz]) => {
    const leg = new THREE.Mesh(pinGeo, sharedDownwardPinMat);
    leg.position.set(px, -pinLength / 2 + 0.015, pz);
    group.add(leg);
  });
}

/**
 * Builds photorealistic 3D models for all electronics components
 */
export function buildDetailed3DComponent(comp, isDamaged = false, isRunning = false, telemetry = {}) {
  const root = new THREE.Group();
  root.name = `comp_${comp.id}`;
  root.userData = { compData: comp };

  const voltVal = telemetry.voltage || 5.0;
  const curVal = telemetry.current || 0.42;

  switch (comp.type) {
    // ══════════════════════════════════════════════════════════════════════════
    // 1. ARDUINO UNO R3
    // ══════════════════════════════════════════════════════════════════════════
    case 'arduino_uno': {
      // Italian Turquoise Blue PCB
      const pcbMat = new THREE.MeshStandardMaterial({
        color: isDamaged ? 0x18181b : 0x00878a,
        roughness: 0.35,
        metalness: 0.1
      });
      const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.022, 0.53), pcbMat);
      pcb.position.y = 0.011;
      pcb.castShadow = true;
      root.add(pcb);

      // ATmega328P DIP-28 Microcontroller IC Socket & Chip
      const icBodyMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.6 });
      const icSocket = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.024, 0.09), icBodyMat);
      icSocket.position.set(0.04, 0.025, 0.08);
      root.add(icSocket);

      // IC notch & silver pins
      const pinMat = new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.85, roughness: 0.2 });
      for (let i = -0.15; i <= 0.15; i += 0.022) {
        for (const zOff of [-0.052, 0.052]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.015, 0.012), pinMat);
          leg.position.set(0.04 + i, 0.016, 0.08 + zOff);
          root.add(leg);
        }
      }

      // Silver USB-B Metal Port
      const metalMat = new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.9, roughness: 0.15 });
      const usbPort = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.11, 0.12), metalMat);
      usbPort.position.set(-0.29, 0.065, -0.14);
      usbPort.castShadow = true;
      root.add(usbPort);

      // Black 2.1mm DC Power Barrel Jack
      const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.11, 0.09), icBodyMat);
      barrel.position.set(-0.28, 0.065, 0.17);
      root.add(barrel);
      const barrelHole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.05, 16), metalMat);
      barrelHole.rotation.z = Math.PI / 2;
      barrelHole.position.set(-0.35, 0.065, 0.17);
      root.add(barrelHole);

      // Female Pin Header Rows (Black Plastic Strips)
      const headerMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });
      const topHdr = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.085, 0.028), headerMat);
      topHdr.position.set(0.05, 0.055, -0.235);
      root.add(topHdr);
      const botHdr1 = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.085, 0.028), headerMat);
      botHdr1.position.set(-0.10, 0.055, 0.235);
      root.add(botHdr1);
      const botHdr2 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.085, 0.028), headerMat);
      botHdr2.position.set(0.14, 0.055, 0.235);
      root.add(botHdr2);

      // Top Silkscreen Label Decal
      const namePlate = createTopNamePlate(
        'ARDUINO UNO R3',
        'ATMEGA328P · 16MHZ',
        0.32,
        0.14,
        { borderColor: '#00ffff', bgColor: '#042f2e' }
      );
      namePlate.position.set(0.04, 0.038, -0.05);
      root.add(namePlate);

      // Downward connector header pins for breadboard/shield mounting
      const unoPins = [];
      for (let x = -0.18; x <= 0.28; x += 0.04) {
        unoPins.push([x, -0.235]);
        unoPins.push([x, 0.235]);
      }
      addDownwardPins(root, unoPins, 0.04, 0.0035);

      // 16MHz Crystal Oscillator
      const crystal = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.06, 12), metalMat);
      crystal.rotation.z = Math.PI / 2;
      crystal.position.set(-0.10, 0.03, -0.05);
      root.add(crystal);

      // Reset Button (Red Tactile Cap)
      const rstBase = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.03, 0.05), metalMat);
      rstBase.position.set(-0.27, 0.035, -0.04);
      root.add(rstBase);
      const rstBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.02, 12), new THREE.MeshStandardMaterial({ color: 0xef4444 }));
      rstBtn.position.set(-0.27, 0.055, -0.04);
      root.add(rstBtn);

      // On-board Power LED (Green)
      const onLed = new THREE.Mesh(
        new THREE.BoxGeometry(0.015, 0.015, 0.015),
        new THREE.MeshBasicMaterial({ color: isRunning ? 0x22c55e : 0x14532d })
      );
      onLed.position.set(-0.06, 0.03, 0.03);
      root.add(onLed);
      break;
    }

    // ══════════════════════════════════════════════════════════════════════════
    // 2. ESP32 NODEMCU DEVKIT
    // ══════════════════════════════════════════════════════════════════════════
    case 'esp32': {
      // Matte Black PCB
      const pcbMat = new THREE.MeshStandardMaterial({ color: isDamaged ? 0x18181b : 0x09090b, roughness: 0.4 });
      const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.02, 0.28), pcbMat);
      pcb.position.y = 0.01;
      root.add(pcb);

      // Metal RF Shield Can with PCB Antenna
      const metalMat = new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.85, roughness: 0.2 });
      const rfShield = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.03, 0.20), metalMat);
      rfShield.position.set(0.08, 0.03, 0);
      root.add(rfShield);

      // Gold PCB Meandering Trace Antenna
      const antMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.9, roughness: 0.2 });
      const antenna = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.005, 0.22), antMat);
      antenna.position.set(0.22, 0.022, 0);
      root.add(antenna);

      // Micro-USB Port & Dual Header Rows
      const usb = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.035, 0.07), metalMat);
      usb.position.set(-0.24, 0.03, 0);
      root.add(usb);

      const hdrMat = new THREE.MeshStandardMaterial({ color: 0x18181b });
      for (const hz of [-0.12, 0.12]) {
        const hdr = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.08, 0.025), hdrMat);
        hdr.position.set(0, 0.05, hz);
        root.add(hdr);
      }

      // Top Silkscreen Label Decal
      const namePlate = createTopNamePlate(
        'ESP32 NODEMCU',
        'WIFI + BLE · 240MHZ',
        0.18,
        0.16,
        { borderColor: '#10b981', bgColor: '#022c22' }
      );
      namePlate.position.set(0.08, 0.046, 0);
      root.add(namePlate);

      // Downward Breadboard Pins (Dual Row of 15 Pins)
      const espPins = [];
      for (let x = -0.22; x <= 0.22; x += 0.032) {
        espPins.push([x, -0.12]);
        espPins.push([x, 0.12]);
      }
      addDownwardPins(root, espPins, 0.05, 0.0035);
      break;
    }

    // ══════════════════════════════════════════════════════════════════════════
    // 3. HC-SR04 ULTRASONIC SENSOR
    // ══════════════════════════════════════════════════════════════════════════
    case 'ultrasonic': {
      // Blue PCB
      const pcbMat = new THREE.MeshStandardMaterial({ color: isDamaged ? 0x18181b : 0x0284c7, roughness: 0.35 });
      const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.20, 0.018), pcbMat);
      pcb.position.set(0, 0.10, 0);
      root.add(pcb);

      // Dual Chrome Ultrasonic Transducers (Transmitter & Receiver)
      const chromeMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.9, roughness: 0.15 });
      const grillMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 });

      for (const [tx, label] of [[-0.12, 'T'], [0.12, 'R']]) {
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.12, 24), chromeMat);
        cyl.rotation.x = Math.PI / 2;
        cyl.position.set(tx, 0.10, 0.06);
        cyl.castShadow = true;
        root.add(cyl);

        const grill = new THREE.Mesh(new THREE.CircleGeometry(0.07, 16), grillMat);
        grill.position.set(tx, 0.10, 0.121);
        root.add(grill);
      }

      // Top Silkscreen Label Decal
      const namePlate = createTopNamePlate(
        'HC-SR04 ULTRASONIC',
        'SONAR RANGE: 2-400CM',
        0.36,
        0.08,
        { borderColor: '#38bdf8', bgColor: '#082f49' }
      );
      namePlate.rotation.x = 0; // vertical facing front
      namePlate.position.set(0, 0.18, -0.01);
      root.add(namePlate);

      // 4-Pin Downward Metal Header Pins for Breadboard
      const pinPositions = [-0.06, -0.02, 0.02, 0.06].map(x => [x, 0]);
      addDownwardPins(root, pinPositions, 0.05, 0.0035);
      break;
    }

    // ══════════════════════════════════════════════════════════════════════════
    // 4. DHT11 TEMPERATURE & HUMIDITY SENSOR
    // ══════════════════════════════════════════════════════════════════════════
    case 'dht11': {
      // Perforated Sky-Blue Casing
      const casingMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.45 });
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 0.08), casingMat);
      body.position.set(0, 0.12, 0);
      body.castShadow = true;
      root.add(body);

      // Louver slots
      const slotMat = new THREE.MeshBasicMaterial({ color: 0x0369a1 });
      for (let y = 0.06; y <= 0.18; y += 0.03) {
        const slot = new THREE.Mesh(new THREE.PlaneGeometry(0.10, 0.01), slotMat);
        slot.position.set(0, y, 0.041);
        root.add(slot);
      }

      // Top Silkscreen Label Decal
      const namePlate = createTopNamePlate(
        'DHT11 SENSOR',
        'TEMP & HUMIDITY 5V',
        0.15,
        0.07,
        { borderColor: '#38bdf8', bgColor: '#075985' }
      );
      namePlate.position.set(0, 0.242, 0);
      root.add(namePlate);

      // 3 Downward Metal Breadboard Pins
      addDownwardPins(root, [[-0.04, 0], [0, 0], [0.04, 0]], 0.05, 0.0035);
      break;
    }

    // ══════════════════════════════════════════════════════════════════════════
    // 5. SG90 MICRO SERVO MOTOR
    // ══════════════════════════════════════════════════════════════════════════
    case 'servo_motor': {
      // Translucent Blue Polycarbonate Body
      const servoMat = new THREE.MeshPhysicalMaterial({
        color: 0x0284c7,
        roughness: 0.25,
        transmission: 0.5,
        transparent: true,
        opacity: 0.85
      });
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.22, 0.12), servoMat);
      body.position.set(0, 0.11, 0);
      body.castShadow = true;
      root.add(body);

      // Gearhead top cylinder
      const gearCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.06, 16), servoMat);
      gearCyl.position.set(0.04, 0.24, 0);
      root.add(gearCyl);

      // White Output Spline Horn
      const hornGroup = new THREE.Group();
      hornGroup.position.set(0.04, 0.27, 0);
      hornGroup.name = 'servo_horn';

      const hornMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 });
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 16), hornMat);
      hornGroup.add(hub);

      const arm1 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.016, 0.03), hornMat);
      arm1.position.x = 0.05;
      hornGroup.add(arm1);
      root.add(hornGroup);

      // Top Silkscreen Label Decal
      const namePlate = createTopNamePlate(
        'SG90 MICRO SERVO',
        '5V PWM ACTUATOR 0-180°',
        0.18,
        0.09,
        { borderColor: '#f97316', bgColor: '#431407' }
      );
      namePlate.position.set(-0.02, 0.222, 0);
      root.add(namePlate);

      // Downward 3-Pin Header for Breadboard
      addDownwardPins(root, [[-0.08, -0.03], [-0.08, 0], [-0.08, 0.03]], 0.045, 0.0035);
      break;
    }

    // ══════════════════════════════════════════════════════════════════════════
    // 6. DC TT GEAR MOTOR & WHEEL
    // ══════════════════════════════════════════════════════════════════════════
    case 'dc_motor': {
      // Classic Yellow Polycarbonate Gearbox
      const gearboxMat = new THREE.MeshStandardMaterial({ color: isDamaged ? 0x18181b : 0xfacc15, roughness: 0.4 });
      const gearbox = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.18), gearboxMat);
      gearbox.position.set(0, 0.07, 0);
      gearbox.castShadow = true;
      root.add(gearbox);

      // Silver DC Motor Canister
      const motorCan = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.045, 0.16, 16),
        new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.85, roughness: 0.2 })
      );
      motorCan.rotation.z = Math.PI / 2;
      motorCan.position.set(-0.16, 0.07, 0);
      root.add(motorCan);

      // Rubber Tire & Hub
      const wheelGroup = new THREE.Group();
      wheelGroup.position.set(0.12, 0.07, 0);
      wheelGroup.name = 'motor_wheel';

      const rim = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.09, 0.04, 24),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3 })
      );
      rim.rotation.x = Math.PI / 2;
      wheelGroup.add(rim);

      const tire = new THREE.Mesh(
        new THREE.TorusGeometry(0.09, 0.03, 16, 32),
        new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.85 })
      );
      wheelGroup.add(tire);
      root.add(wheelGroup);

      // Top Silkscreen Label Decal
      const namePlate = createTopNamePlate(
        'TT GEAR MOTOR',
        '6V DC 200RPM DRIVE',
        0.18,
        0.14,
        { borderColor: '#eab308', bgColor: '#422006' }
      );
      namePlate.position.set(0, 0.142, 0);
      root.add(namePlate);

      // Downward Terminal Pins for breadboard
      addDownwardPins(root, [[-0.20, -0.04], [-0.20, 0.04]], 0.05, 0.0035);
      break;
    }

    // ══════════════════════════════════════════════════════════════════════════
    // 7. 5V RELAY MODULE (Songle Blue Cube)
    // ══════════════════════════════════════════════════════════════════════════
    case 'relay_module': {
      // Blue Subminiature Relay Cube
      const relayCubeMat = new THREE.MeshStandardMaterial({
        color: isDamaged ? 0x18181b : 0x0284c7,
        roughness: 0.35
      });
      const cube = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.15, 0.15), relayCubeMat);
      cube.position.set(0, 0.085, 0);
      cube.castShadow = true;
      root.add(cube);

      // Base Black Breakout PCB
      const pcb = new THREE.Mesh(
        new THREE.BoxGeometry(0.26, 0.015, 0.26),
        new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.4 })
      );
      pcb.position.y = 0.0075;
      root.add(pcb);

      // Green Screw Terminal Block (NO/COM/NC)
      const term = new THREE.Mesh(
        new THREE.BoxGeometry(0.09, 0.10, 0.18),
        new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.5 })
      );
      term.position.set(0.08, 0.055, 0);
      root.add(term);

      // Top Silkscreen Label Decal
      const namePlate = createTopNamePlate(
        '5V RELAY MODULE',
        'SONGLE 10A 250VAC',
        0.17,
        0.13,
        { borderColor: '#0284c7', bgColor: '#082f49' }
      );
      namePlate.position.set(0, 0.162, 0);
      root.add(namePlate);

      // Downward Pins for Breadboard
      addDownwardPins(root, [[-0.08, -0.06], [-0.08, 0], [-0.08, 0.06]], 0.045, 0.0035);
      break;
    }

    // ══════════════════════════════════════════════════════════════════════════
    // 8. ACTIVE PIEZO BUZZER
    // ══════════════════════════════════════════════════════════════════════════
    case 'buzzer': {
      // Cylindrical Black Casing
      const bodyMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.5 });
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.09, 24), bodyMat);
      cyl.position.set(0, 0.045, 0);
      cyl.castShadow = true;
      root.add(cyl);

      // Top sound hole aperture
      const holeMat = new THREE.MeshBasicMaterial({ color: 0x09090b });
      const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.01, 16), holeMat);
      hole.position.set(0, 0.091, 0);
      root.add(hole);

      // Top Silkscreen Label Decal
      const namePlate = createTopNamePlate(
        'PIEZO BUZZER',
        'ACTIVE 5V 2.3KHZ',
        0.12,
        0.06,
        { borderColor: '#ef4444', bgColor: '#450a0a' }
      );
      namePlate.position.set(0, 0.092, 0.03);
      root.add(namePlate);

      // 2 Downward Metal Breadboard Pins (+ and -)
      addDownwardPins(root, [[-0.035, 0], [0.035, 0]], 0.05, 0.0035);
      break;
    }

    // ══════════════════════════════════════════════════════════════════════════
    // 9. POTENTIOMETER (Rotary Dial with Breadboard Pins)
    // ══════════════════════════════════════════════════════════════════════════
    case 'potentiometer': {
      // Blue Square/Round Metal Casing
      const casingMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.3, metalness: 0.4 });
      const casing = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.18), casingMat);
      casing.position.set(0, 0.06, 0);
      casing.castShadow = true;
      root.add(casing);

      // Aluminum Threaded Bushing
      const bushMat = new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.9, roughness: 0.2 });
      const bush = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.05, 16), bushMat);
      bush.position.set(0, 0.14, 0);
      root.add(bush);

      // Knurled Rotary Dial Knob with Indicator Arrow
      const knob = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, 0.04, 20),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 })
      );
      knob.position.set(0, 0.18, 0);
      root.add(knob);

      const pointer = new THREE.Mesh(
        new THREE.BoxGeometry(0.015, 0.01, 0.045),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      pointer.position.set(0, 0.201, 0.03);
      root.add(pointer);

      // Top Silkscreen Label Decal
      const namePlate = createTopNamePlate(
        'POTENTIOMETER',
        '10KΩ LINEAR DIAL',
        0.18,
        0.08,
        { borderColor: '#38bdf8', bgColor: '#0c4a6e' }
      );
      namePlate.position.set(0, 0.122, -0.06);
      root.add(namePlate);

      // 3 Downward Metal Breadboard Connector Pins
      addDownwardPins(root, [[-0.05, 0.07], [0, 0.07], [0.05, 0.07]], 0.05, 0.0035);
      break;
    }

    // ══════════════════════════════════════════════════════════════════════════
    // 10. ELECTROLYTIC CAPACITOR
    // ══════════════════════════════════════════════════════════════════════════
    case 'capacitor': {
      // Aluminum Canister Cylinder
      const canMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35 });
      const canister = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.14, 20), canMat);
      canister.position.set(0, 0.07, 0);
      canister.castShadow = true;
      root.add(canister);

      // Silver scored pressure vent on top
      const vent = new THREE.Mesh(
        new THREE.CircleGeometry(0.052, 16),
        new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.9, roughness: 0.15 })
      );
      vent.rotation.x = -Math.PI / 2;
      vent.position.set(0, 0.141, 0);
      root.add(vent);

      // White Negative Stripe Band
      const stripe = new THREE.Mesh(
        new THREE.PlaneGeometry(0.035, 0.13),
        new THREE.MeshBasicMaterial({ color: 0xf8fafc })
      );
      stripe.position.set(0.056, 0.07, 0);
      stripe.rotation.y = Math.PI / 2;
      root.add(stripe);

      // Top Silkscreen Label Decal
      const namePlate = createTopNamePlate(
        'CAPACITOR',
        '100µF 25V RADIAL',
        0.14,
        0.06,
        { borderColor: '#94a3b8', bgColor: '#18181b' }
      );
      namePlate.position.set(0, 0.142, 0);
      root.add(namePlate);

      // 2 Downward Axial Wire Leads into Breadboard
      addDownwardPins(root, [[-0.03, 0], [0.03, 0]], 0.055, 0.0035);
      break;
    }

    // ══════════════════════════════════════════════════════════════════════════
    // 11. DIODE (1N4007)
    // ══════════════════════════════════════════════════════════════════════════
    case 'diode': {
      // DO-41 Black Molded Body
      const bodyMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.4 });
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.09, 16), bodyMat);
      body.rotation.z = Math.PI / 2;
      body.position.set(0, 0.035, 0);
      body.castShadow = true;
      root.add(body);

      // Silver Cathode Band Stripe
      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(0.023, 0.023, 0.016, 16),
        new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.85, roughness: 0.2 })
      );
      band.rotation.z = Math.PI / 2;
      band.position.set(0.025, 0.035, 0);
      root.add(band);

      // Top Silkscreen Label Decal
      const namePlate = createTopNamePlate(
        'DIODE 1N4007',
        '1000V 1A RECTIFIER',
        0.16,
        0.06,
        { borderColor: '#a1a1aa', bgColor: '#09090b' }
      );
      namePlate.position.set(0, 0.06, 0);
      root.add(namePlate);

      // 2 Downward Axial Leads bent into Breadboard
      addDownwardPins(root, [[-0.06, 0], [0.06, 0]], 0.045, 0.0035);
      break;
    }

    // ══════════════════════════════════════════════════════════════════════════
    // 11B. ZENER DIODE (1N4737A 7.5V - DO-35 Glass Package)
    // ══════════════════════════════════════════════════════════════════════════
    case 'zener_diode': {
      // DO-35 Glass Encapsulated Body (Transparent Orange/Amber Glass)
      const glassMat = new THREE.MeshPhysicalMaterial({
        color: isDamaged ? 0x18181b : 0xf97316,
        transmission: 0.6,
        opacity: 0.85,
        transparent: true,
        roughness: 0.1,
        clearcoat: 0.8
      });
      const glassBody = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.07, 16), glassMat);
      glassBody.rotation.z = Math.PI / 2;
      glassBody.position.set(0, 0.035, 0);
      glassBody.castShadow = true;
      root.add(glassBody);

      // Inner Silicon Die & Whisker
      const dieMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.3 });
      const die = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.012, 0.012), dieMat);
      die.position.set(-0.005, 0.035, 0);
      root.add(die);

      // Black Cathode Band Ring
      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(0.019, 0.019, 0.012, 16),
        new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.4 })
      );
      band.rotation.z = Math.PI / 2;
      band.position.set(0.02, 0.035, 0);
      root.add(band);

      // Top Silkscreen Label Decal
      const namePlate = createTopNamePlate(
        'ZENER 1N4737A',
        comp.val || '7.5V 1W REGULATOR',
        0.16,
        0.06,
        { borderColor: '#38bdf8', bgColor: '#082f49', subColor: '#7dd3fc' }
      );
      namePlate.position.set(0, 0.062, 0);
      root.add(namePlate);

      // 2 Downward Axial Leads
      addDownwardPins(root, [[-0.05, 0], [0.05, 0]], 0.045, 0.0035);
      break;
    }

    // ══════════════════════════════════════════════════════════════════════════
    // 11C. FULL-WAVE DIODE BRIDGE RECTIFIER (1B4B42 / DB107 DIP Package)
    // ══════════════════════════════════════════════════════════════════════════
    case 'bridge_rectifier': {
      // Molded Flame-Retardant Epoxy Package (Black with Beveled Index Edge)
      const packMat = new THREE.MeshStandardMaterial({ color: isDamaged ? 0x18181b : 0x0f172a, roughness: 0.35 });
      const pack = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.18), packMat);
      pack.position.set(0, 0.03, 0);
      pack.castShadow = true;
      root.add(pack);

      // Beveled corner notch identifying Pin 1 (+)
      const notch = new THREE.Mesh(
        new THREE.BoxGeometry(0.03, 0.065, 0.03),
        new THREE.MeshBasicMaterial({ color: 0x0284c7 })
      );
      notch.position.set(0.10, 0.03, -0.08);
      root.add(notch);

      // Top Silkscreen Label Decal
      const namePlate = createTopNamePlate(
        'BRIDGE 1B4B42',
        comp.val || 'FULL WAVE 4A 600V',
        0.20,
        0.08,
        { borderColor: '#38bdf8', bgColor: '#090e1a', subColor: '#38bdf8' }
      );
      namePlate.position.set(0, 0.062, 0);
      root.add(namePlate);

      // 4 Downward Connector Pins (~, ~, +, -) visibly plugging into breadboard
      addDownwardPins(root, [[-0.07, -0.05], [-0.07, 0.05], [0.07, -0.05], [0.07, 0.05]], 0.045, 0.0035);
      break;
    }

    // ══════════════════════════════════════════════════════════════════════════
    // 12. TRANSISTOR (BC547 NPN / BC557 PNP - TO-92 Package)
    // ══════════════════════════════════════════════════════════════════════════
    case 'transistor_npn':
    case 'transistor_pnp': {
      const isNpn = comp.type === 'transistor_npn';
      // TO-92 Semi-Cylindrical Black Package
      const packMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.45 });
      const pack = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.08, 16, 1, false, 0, Math.PI), packMat);
      pack.position.set(0, 0.04, 0);
      root.add(pack);

      const flat = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.08, 0.01), packMat);
      flat.position.set(0, 0.04, 0);
      root.add(flat);

      // Top Silkscreen Label Decal
      const namePlate = createTopNamePlate(
        isNpn ? 'NPN BC547' : 'PNP BC557',
        'BJT AMPLIFIER / SWITCH',
        0.14,
        0.06,
        { borderColor: '#10b981', bgColor: '#064e3b' }
      );
      namePlate.position.set(0, 0.082, 0);
      root.add(namePlate);

      // 3 Downward Metal Connector Pins (Collector, Base, Emitter)
      addDownwardPins(root, [[-0.03, 0], [0, 0], [0.03, 0]], 0.05, 0.0035);
      break;
    }

    // ══════════════════════════════════════════════════════════════════════════
    // 12B. BFW10 N-CHANNEL JFET (TO-92 Package)
    // ══════════════════════════════════════════════════════════════════════════
    case 'jfet_n': {
      // TO-92 Semi-Cylindrical Black Epoxy Package
      const packMat = new THREE.MeshStandardMaterial({ color: isDamaged ? 0x18181b : 0x090e1a, roughness: 0.45 });
      const pack = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.08, 16, 1, false, 0, Math.PI), packMat);
      pack.position.set(0, 0.04, 0);
      root.add(pack);

      const flat = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.08, 0.01), packMat);
      flat.position.set(0, 0.04, 0);
      root.add(flat);

      // Top Silkscreen Label Decal
      const namePlate = createTopNamePlate(
        'BFW10 N-JFET',
        '30V 30MA AMPLIFIER',
        0.16,
        0.065,
        { borderColor: '#38bdf8', bgColor: '#082f49', subColor: '#7dd3fc' }
      );
      namePlate.position.set(0, 0.082, 0);
      root.add(namePlate);

      // 3 Downward Metal Connector Pins (Drain, Gate, Source)
      addDownwardPins(root, [[-0.03, 0], [0, 0], [0.03, 0]], 0.05, 0.0035);
      break;
    }

    // ══════════════════════════════════════════════════════════════════════════
    // 12C. BC107BP METAL-CAN NPN TRANSISTOR (TO-18 Metal Package)
    // ══════════════════════════════════════════════════════════════════════════
    case 'transistor_bc107': {
      // TO-18 Polished Nickel/Chrome Cylindrical Metal Can
      const metalCanMat = new THREE.MeshStandardMaterial({
        color: isDamaged ? 0x27272a : 0xd4d4d8,
        metalness: 0.95,
        roughness: 0.18
      });
      const can = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.055, 24), metalCanMat);
      can.position.set(0, 0.045, 0);
      can.castShadow = true;
      root.add(can);

      // Base Flange Rim
      const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.01, 24), metalCanMat);
      flange.position.set(0, 0.018, 0);
      root.add(flange);

      // Emitter Index Protrusion Tab on Rim
      const tab = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.008, 0.012), metalCanMat);
      tab.position.set(-0.048, 0.018, 0.02);
      root.add(tab);

      // Top Silkscreen Label Decal
      const namePlate = createTopNamePlate(
        'BC107BP NPN',
        'TO-18 METAL CAN',
        0.16,
        0.065,
        { borderColor: '#cbd5e1', bgColor: '#18181b', titleColor: '#f8fafc', subColor: '#38bdf8' }
      );
      namePlate.position.set(0, 0.075, 0);
      root.add(namePlate);

      // 3 Downward Golden/Nickel Leads into Breadboard
      addDownwardPins(root, [[-0.03, 0], [0, 0.02], [0.03, 0]], 0.05, 0.0035);
      break;
    }

    // ══════════════════════════════════════════════════════════════════════════
    // 12D. 2N7000 N-CHANNEL MOSFET (TO-92 Package)
    // ══════════════════════════════════════════════════════════════════════════
    case 'mosfet_n': {
      // TO-92 Semi-Cylindrical Package
      const packMat = new THREE.MeshStandardMaterial({ color: isDamaged ? 0x18181b : 0x111827, roughness: 0.45 });
      const pack = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.08, 16, 1, false, 0, Math.PI), packMat);
      pack.position.set(0, 0.04, 0);
      root.add(pack);

      const flat = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.08, 0.01), packMat);
      flat.position.set(0, 0.04, 0);
      root.add(flat);

      // Top Silkscreen Label Decal
      const namePlate = createTopNamePlate(
        '2N7000 MOSFET',
        'N-CH 60V 200MA',
        0.16,
        0.065,
        { borderColor: '#818cf8', bgColor: '#1e1b4b', subColor: '#a5b4fc' }
      );
      namePlate.position.set(0, 0.082, 0);
      root.add(namePlate);

      // 3 Downward Metal Connector Pins (Drain, Gate, Source)
      addDownwardPins(root, [[-0.03, 0], [0, 0], [0.03, 0]], 0.05, 0.0035);
      break;
    }

    // ══════════════════════════════════════════════════════════════════════════
    // 13. LDR LIGHT SENSOR MODULE
    // ══════════════════════════════════════════════════════════════════════════
    case 'ldr_module': {
      // Breakout PCB
      const pcbMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 });
      const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.02, 0.16), pcbMat);
      pcb.position.y = 0.01;
      root.add(pcb);

      // CdS Photoresistor Face Disc
      const cdsMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.6 });
      const cds = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 16), cdsMat);
      cds.position.set(-0.06, 0.025, 0);
      root.add(cds);

      // Trimmer potentiometer
      const pot = new THREE.Mesh(
        new THREE.BoxGeometry(0.05, 0.04, 0.05),
        new THREE.MeshStandardMaterial({ color: 0x22c55e })
      );
      pot.position.set(0.04, 0.03, 0);
      root.add(pot);

      // Top Silkscreen Label Decal
      const namePlate = createTopNamePlate(
        'LDR LIGHT SENSOR',
        'PHOTORESISTOR ANALOG',
        0.22,
        0.09,
        { borderColor: '#f59e0b', bgColor: '#451a03' }
      );
      namePlate.position.set(0, 0.03, 0);
      root.add(namePlate);

      // 3 Downward Breadboard Header Pins
      addDownwardPins(root, [[0.10, -0.04], [0.10, 0], [0.10, 0.04]], 0.045, 0.0035);
      break;
    }

    // ══════════════════════════════════════════════════════════════════════════
    // 14. MQ-2 GAS & SMOKE SENSOR
    // ══════════════════════════════════════════════════════════════════════════
    case 'mq2_sensor': {
      // Blue Octagonal PCB
      const pcbMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 });
      const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.02, 0.22), pcbMat);
      pcb.position.y = 0.01;
      root.add(pcb);

      // Stainless Steel Mesh Cylinder Dome
      const meshMat = new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.9, roughness: 0.2 });
      const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.08, 20), meshMat);
      dome.position.set(-0.03, 0.05, 0);
      dome.castShadow = true;
      root.add(dome);

      // Top Silkscreen Label Decal
      const namePlate = createTopNamePlate(
        'MQ-2 GAS / SMOKE',
        'AIR QUALITY ANALOG',
        0.22,
        0.08,
        { borderColor: '#f97316', bgColor: '#431407' }
      );
      namePlate.position.set(0, 0.025, 0.07);
      root.add(namePlate);

      // 4 Downward Breadboard Header Pins
      addDownwardPins(root, [[0.10, -0.06], [0.10, -0.02], [0.10, 0.02], [0.10, 0.06]], 0.045, 0.0035);
      break;
    }

    // ══════════════════════════════════════════════════════════════════════════
    // 15. LED (With Top Nameplate & Downward Breadboard Pins)
    // ══════════════════════════════════════════════════════════════════════════
    case 'led': {
      const ledColorHex = comp.val?.includes('Red') ? 0xef4444 :
                          comp.val?.includes('Blue') ? 0x3b82f6 :
                          comp.val?.includes('Yellow') ? 0xeab308 : 0x22c55e;

      // Base Rim with Cathode Flat Spot
      const baseRim = new THREE.Mesh(
        new THREE.CylinderGeometry(0.042, 0.045, 0.02, 20),
        new THREE.MeshPhysicalMaterial({
          color: isDamaged ? 0x18181b : ledColorHex,
          transmission: 0.65,
          opacity: 0.9,
          transparent: true,
          roughness: 0.15
        })
      );
      baseRim.position.y = 0.01;
      root.add(baseRim);

      // Epoxy Dome Capsule
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.04, 20, 20, 0, Math.PI * 2, 0, Math.PI / 2),
        new THREE.MeshPhysicalMaterial({
          color: isDamaged ? 0x18181b : ledColorHex,
          transmission: 0.75,
          opacity: 0.95,
          transparent: true,
          roughness: 0.1
        })
      );
      dome.position.y = 0.06;
      root.add(dome);

      // Top Silkscreen Label Decal
      const namePlate = createTopNamePlate(
        'LED 5MM',
        '2.2V / 20MA INDICATOR',
        0.14,
        0.055,
        { borderColor: '#22c55e', bgColor: '#052e16' }
      );
      namePlate.position.set(0, 0.105, 0);
      root.add(namePlate);

      // Downward Metal Wire Leads plugging into Breadboard (Anode & Cathode)
      addDownwardPins(root, [[-0.025, 0], [0.025, 0]], 0.05, 0.0035);

      // Dynamic Photometric Light Emission
      if (isRunning && !isDamaged) {
        const glow = new THREE.PointLight(ledColorHex, 1.8, 1.5, 2.0);
        glow.position.set(0, 0.08, 0);
        root.add(glow);
      }
      break;
    }

    // ══════════════════════════════════════════════════════════════════════════
    // 16. RESISTOR (With Top Nameplate & Downward Breadboard Pins)
    // ══════════════════════════════════════════════════════════════════════════
    case 'resistor': {
      // Ceramic Body
      const bodyMat = new THREE.MeshStandardMaterial({
        color: isDamaged ? 0x1c1917 : 0xe2d9c8,
        roughness: 0.5
      });
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.10, 16), bodyMat);
      body.rotation.z = Math.PI / 2;
      body.position.set(0, 0.035, 0);
      body.castShadow = true;
      root.add(body);

      // 4 Color Bands (Brown, Black, Orange, Gold for 10kΩ)
      const bandColors = [0x78350f, 0x000000, 0xf97316, 0xf59e0b];
      bandColors.forEach((bColor, idx) => {
        const band = new THREE.Mesh(
          new THREE.CylinderGeometry(0.019, 0.019, 0.012, 16),
          new THREE.MeshStandardMaterial({ color: bColor, roughness: 0.3 })
        );
        band.rotation.z = Math.PI / 2;
        band.position.set(-0.038 + idx * 0.024, 0.035, 0);
        root.add(band);
      });

      // Top Silkscreen Label Decal
      const namePlate = createTopNamePlate(
        '10KΩ RESISTOR',
        '1/4W 5% METAL FILM',
        0.15,
        0.055,
        { borderColor: '#38bdf8', bgColor: '#082f49' }
      );
      namePlate.position.set(0, 0.058, 0);
      root.add(namePlate);

      // Axial Copper Leads bent 90° into breadboard
      addDownwardPins(root, [[-0.085, 0], [0.085, 0]], 0.045, 0.0035);
      break;
    }

    // ══════════════════════════════════════════════════════════════════════════
    // 17. DIGITAL MULTIMETER
    // ══════════════════════════════════════════════════════════════════════════
    case 'multimeter': {
      // Rugged Yellow Rubber Holster
      const holsterMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 });
      const dmmBody = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.10, 0.44), holsterMat);
      dmmBody.position.set(0, 0.05, 0);
      dmmBody.castShadow = true;
      root.add(dmmBody);

      // Dark Gray Faceplate
      const faceMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.4 });
      const face = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.02, 0.40), faceMat);
      face.position.set(0, 0.105, 0);
      root.add(face);

      // Digital 7-Segment LCD Screen
      const lcdCanvas = document.createElement('canvas');
      lcdCanvas.width = 256;
      lcdCanvas.height = 128;
      const lcdCtx = lcdCanvas.getContext('2d');
      lcdCtx.fillStyle = '#6b7280';
      lcdCtx.fillRect(0, 0, 256, 128);
      lcdCtx.fillStyle = '#111827';
      lcdCtx.font = 'bold 54px monospace';
      lcdCtx.textAlign = 'center';
      const dispText = isRunning ? `${voltVal.toFixed(2)} V` : '0.00 V';
      lcdCtx.fillText(dispText, 128, 80);
      lcdCtx.font = '18px sans-serif';
      lcdCtx.fillText('AUTO DC VOLTS', 128, 115);

      const lcdTex = new THREE.CanvasTexture(lcdCanvas);
      const lcd = new THREE.Mesh(
        new THREE.PlaneGeometry(0.22, 0.11),
        new THREE.MeshBasicMaterial({ map: lcdTex })
      );
      lcd.rotation.x = -Math.PI / 2;
      lcd.position.set(0, 0.118, -0.10);
      root.add(lcd);

      // Top Silkscreen Label Decal
      const namePlate = createTopNamePlate(
        'DIGITAL MULTIMETER',
        'DC 20V RANGE · AUTO',
        0.24,
        0.07,
        { borderColor: '#facc15', bgColor: '#111827' }
      );
      namePlate.position.set(0, 0.118, -0.01);
      root.add(namePlate);

      // Rotary Knob
      const knob = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.045, 0.025, 20),
        new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.3 })
      );
      knob.position.set(0, 0.125, 0.07);
      root.add(knob);

      // Red & Black Banana Probe Jacks
      for (const [jx, color] of [[-0.06, 0xef4444], [0.06, 0x09090b]]) {
        const jack = new THREE.Mesh(
          new THREE.CylinderGeometry(0.016, 0.016, 0.03, 16),
          new THREE.MeshStandardMaterial({ color })
        );
        jack.position.set(jx, 0.12, 0.16);
        root.add(jack);
      }
      break;
    }

    // ══════════════════════════════════════════════════════════════════════════
    // 17B. XFG1 FUNCTION GENERATOR (DDS Signal Generator)
    // ══════════════════════════════════════════════════════════════════════════
    case 'function_generator': {
      // Rugged Slate Instrument Chassis
      const caseMat = new THREE.MeshStandardMaterial({
        color: isDamaged ? 0x18181b : 0x1e293b,
        roughness: 0.35
      });
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.12, 0.28), caseMat);
      box.position.set(0, 0.06, 0);
      box.castShadow = true;
      root.add(box);

      // Backlit DDS LCD Display Screen
      const lcdCanvas = document.createElement('canvas');
      lcdCanvas.width = 256;
      lcdCanvas.height = 128;
      const lcdCtx = lcdCanvas.getContext('2d');
      lcdCtx.fillStyle = '#032535';
      lcdCtx.fillRect(0, 0, 256, 128);
      lcdCtx.fillStyle = '#38bdf8';
      lcdCtx.font = 'bold 36px monospace';
      lcdCtx.textAlign = 'center';
      lcdCtx.fillText('1.000 kHz', 128, 55);
      lcdCtx.font = 'bold 22px monospace';
      lcdCtx.fillStyle = '#facc15';
      lcdCtx.fillText('SINE · 1.00 Vp-p', 128, 95);
      const lcdTex = new THREE.CanvasTexture(lcdCanvas);
      const lcd = new THREE.Mesh(
        new THREE.PlaneGeometry(0.18, 0.09),
        new THREE.MeshBasicMaterial({ map: lcdTex })
      );
      lcd.rotation.x = -Math.PI / 2;
      lcd.position.set(-0.06, 0.122, -0.04);
      root.add(lcd);

      // Rotary Frequency Dial
      const knob = new THREE.Mesh(
        new THREE.CylinderGeometry(0.035, 0.035, 0.02, 20),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.3 })
      );
      knob.position.set(0.11, 0.125, -0.04);
      root.add(knob);

      // Top Silkscreen Label Decal
      const namePlate = createTopNamePlate(
        'XFG1 FUNCTION GEN',
        '1µHZ - 20MHZ DDS SINE',
        0.34,
        0.08,
        { borderColor: '#38bdf8', bgColor: '#082f49' }
      );
      namePlate.position.set(0, 0.122, 0.04);
      root.add(namePlate);

      // Front 3 BNC Coaxial Connectors (+ Out, COM, - Out)
      for (const [bx, color] of [[-0.08, 0xef4444], [0, 0x09090b], [0.08, 0x38bdf8]]) {
        const bnc = new THREE.Mesh(
          new THREE.CylinderGeometry(0.015, 0.015, 0.025, 16),
          new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.9, roughness: 0.15 })
        );
        bnc.position.set(bx, 0.08, 0.135);
        root.add(bnc);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.004, 8, 16), new THREE.MeshBasicMaterial({ color }));
        ring.position.set(bx, 0.08, 0.145);
        root.add(ring);
      }

      // Downward Connector Pins into Breadboard
      addDownwardPins(root, [[-0.08, 0.10], [0, 0.10], [0.08, 0.10]], 0.045, 0.0035);
      break;
    }

    // ══════════════════════════════════════════════════════════════════════════
    // 17C. CRO / DUAL TRACE OSCILLOSCOPE (Cathode Ray Tube & Vo Probe)
    // ══════════════════════════════════════════════════════════════════════════
    case 'cro_meter':
    case 'oscilloscope': {
      // Oscilloscope Main Bench Chassis
      const scopeMat = new THREE.MeshStandardMaterial({
        color: isDamaged ? 0x18181b : 0x0f172a,
        roughness: 0.35
      });
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.13, 0.32), scopeMat);
      box.position.set(0, 0.065, 0);
      box.castShadow = true;
      root.add(box);

      // High-Contrast CRT Green Phosphor Screen with Graticule Grid
      const crtCanvas = document.createElement('canvas');
      crtCanvas.width = 256;
      crtCanvas.height = 160;
      const crtCtx = crtCanvas.getContext('2d');
      crtCtx.fillStyle = '#052e16';
      crtCtx.fillRect(0, 0, 256, 160);
      // Reticle Grid
      crtCtx.strokeStyle = '#14532d';
      crtCtx.lineWidth = 1;
      for (let x = 0; x <= 256; x += 32) {
        crtCtx.beginPath(); crtCtx.moveTo(x, 0); crtCtx.lineTo(x, 160); crtCtx.stroke();
      }
      for (let y = 0; y <= 160; y += 32) {
        crtCtx.beginPath(); crtCtx.moveTo(0, y); crtCtx.lineTo(256, y); crtCtx.stroke();
      }
      // Glowing Signal Trace Wave
      crtCtx.strokeStyle = isRunning ? '#22c55e' : '#15803d';
      crtCtx.lineWidth = 2.5;
      crtCtx.beginPath();
      for (let x = 0; x < 256; x++) {
        const y = 80 + Math.sin((x / 256) * Math.PI * 4) * 45;
        if (x === 0) crtCtx.moveTo(x, y); else crtCtx.lineTo(x, y);
      }
      crtCtx.stroke();

      const crtTex = new THREE.CanvasTexture(crtCanvas);
      const crtScreen = new THREE.Mesh(
        new THREE.PlaneGeometry(0.20, 0.13),
        new THREE.MeshBasicMaterial({ map: crtTex })
      );
      crtScreen.rotation.x = -Math.PI / 2;
      crtScreen.position.set(-0.06, 0.132, -0.05);
      root.add(crtScreen);

      // Volts/Div and Time/Div Dual Knobs
      for (const [kx, kz] of [[0.10, -0.08], [0.10, -0.01]]) {
        const knob = new THREE.Mesh(
          new THREE.CylinderGeometry(0.026, 0.026, 0.02, 16),
          new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.3 })
        );
        knob.position.set(kx, 0.135, kz);
        root.add(knob);
      }

      // Top Silkscreen Label Decal
      const namePlate = createTopNamePlate(
        comp.type === 'cro_meter' ? 'CRO OSCILLOSCOPE' : '2-CH OSCILLOSCOPE',
        '20MHZ DUAL-TRACE VO',
        0.34,
        0.08,
        { borderColor: '#22c55e', bgColor: '#052e16', subColor: '#86efac' }
      );
      namePlate.position.set(0, 0.132, 0.06);
      root.add(namePlate);

      // Dual Input BNC Coaxial Ports (CH A / Vo and GND)
      for (const [bx, color] of [[-0.06, 0xef4444], [0.06, 0x09090b]]) {
        const bnc = new THREE.Mesh(
          new THREE.CylinderGeometry(0.016, 0.016, 0.025, 16),
          new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.9, roughness: 0.15 })
        );
        bnc.position.set(bx, 0.08, 0.155);
        root.add(bnc);
      }

      // Downward Metal Connector Pins into Breadboard
      addDownwardPins(root, [[-0.06, 0.12], [0.06, 0.12]], 0.045, 0.0035);
      break;
    }

    // ══════════════════════════════════════════════════════════════════════════
    // 17D. AC SINE SIGNAL GENERATOR (Vin AC Source)
    // ══════════════════════════════════════════════════════════════════════════
    case 'ac_source': {
      // Oceanic Blue Lab Source Module
      const srcMat = new THREE.MeshStandardMaterial({
        color: isDamaged ? 0x18181b : 0x0284c7,
        roughness: 0.35
      });
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.09, 0.20), srcMat);
      box.position.set(0, 0.045, 0);
      box.castShadow = true;
      root.add(box);

      // Top Silkscreen Label Decal
      const namePlate = createTopNamePlate(
        'VIN AC SINE GEN',
        comp.val || '1kHz 1Vp-p SOURCE',
        0.22,
        0.08,
        { borderColor: '#38bdf8', bgColor: '#0c4a6e', subColor: '#7dd3fc' }
      );
      namePlate.position.set(0, 0.092, 0);
      root.add(namePlate);

      // Downward Terminal Pins for breadboard
      addDownwardPins(root, [[-0.05, 0], [0.05, 0]], 0.045, 0.0035);
      break;
    }

    // ══════════════════════════════════════════════════════════════════════════
    // 17E. VREF DC BIAS REFERENCE VOLTAGE SOURCE
    // ══════════════════════════════════════════════════════════════════════════
    case 'vref_source': {
      // Amber/Gold Reference Cell Module
      const refMat = new THREE.MeshStandardMaterial({
        color: isDamaged ? 0x18181b : 0xd97706,
        roughness: 0.4
      });
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.07, 0.16), refMat);
      box.position.set(0, 0.035, 0);
      box.castShadow = true;
      root.add(box);

      // Top Silkscreen Label Decal
      const namePlate = createTopNamePlate(
        'VREF DC BIAS',
        comp.val || '2.1V / 2.3V REF',
        0.18,
        0.07,
        { borderColor: '#f59e0b', bgColor: '#451a03', subColor: '#fde68a' }
      );
      namePlate.position.set(0, 0.072, 0);
      root.add(namePlate);

      // Downward Terminal Pins for breadboard
      addDownwardPins(root, [[-0.04, 0], [0.04, 0]], 0.045, 0.0035);
      break;
    }

    // ══════════════════════════════════════════════════════════════════════════
    // 17F. +VCC POWER RAIL TERMINAL
    // ══════════════════════════════════════════════════════════════════════════
    case 'vcc_rail': {
      // Red Polycarbonate Power Rail Bus
      const railMat = new THREE.MeshStandardMaterial({
        color: isDamaged ? 0x18181b : 0xb91c1c,
        roughness: 0.3
      });
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.065, 0.14), railMat);
      box.position.set(0, 0.0325, 0);
      box.castShadow = true;
      root.add(box);

      // Golden Power Terminal Post
      const termPost = new THREE.Mesh(
        new THREE.CylinderGeometry(0.02, 0.02, 0.025, 16),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.9, roughness: 0.2 })
      );
      termPost.position.set(0, 0.065, 0);
      root.add(termPost);

      // Top Silkscreen Label Decal
      const namePlate = createTopNamePlate(
        '+VCC POWER RAIL',
        comp.val || '+12V / +24V DC BUS',
        0.16,
        0.06,
        { borderColor: '#ef4444', bgColor: '#450a0a', subColor: '#fca5a5' }
      );
      namePlate.position.set(0, 0.068, 0);
      root.add(namePlate);

      // Downward Breadboard Pin
      addDownwardPins(root, [[0, 0]], 0.045, 0.0035);
      break;
    }

    // ══════════════════════════════════════════════════════════════════════════
    // 17G. STEP-DOWN POWER TRANSFORMER (10:1 Laminated Core)
    // ══════════════════════════════════════════════════════════════════════════
    case 'transformer': {
      // Laminated E-I Silicon Steel Outer Core
      const coreMat = new THREE.MeshStandardMaterial({
        color: isDamaged ? 0x18181b : 0x334155,
        metalness: 0.85,
        roughness: 0.3
      });
      const core = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.22), coreMat);
      core.position.set(0, 0.09, 0);
      core.castShadow = true;
      root.add(core);

      // Central Copper Enameled Wire Winding Coil (Bobbin)
      const coilMat = new THREE.MeshStandardMaterial({
        color: isDamaged ? 0x27272a : 0xd97706,
        metalness: 0.75,
        roughness: 0.2
      });
      const bobbin = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.16, 0.26), coilMat);
      bobbin.position.set(0, 0.09, 0);
      bobbin.castShadow = true;
      root.add(bobbin);

      // Yellow Mylar Insulation Tape Band
      const mylar = new THREE.Mesh(
        new THREE.BoxGeometry(0.205, 0.08, 0.265),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3 })
      );
      mylar.position.set(0, 0.09, 0);
      root.add(mylar);

      // Top Silkscreen Label Decal
      const namePlate = createTopNamePlate(
        'TRANSFORMER 10:1',
        comp.val || 'STEP-DOWN 120V:12V',
        0.24,
        0.08,
        { borderColor: '#f59e0b', bgColor: '#451a03', subColor: '#fde68a' }
      );
      namePlate.position.set(0, 0.182, 0);
      root.add(namePlate);

      // 4 Downward Breadboard Pins (PRI 1, PRI 2 on left, SEC 1, SEC 2 on right)
      addDownwardPins(root, [[-0.10, -0.06], [-0.10, 0.06], [0.10, -0.06], [0.10, 0.06]], 0.045, 0.0035);
      break;
    }

    // ══════════════════════════════════════════════════════════════════════════
    // 17H. DC AMMETER / CURRENT METER (XMM In-Line Current Gauge)
    // ══════════════════════════════════════════════════════════════════════════
    case 'ammeter': {
      // Rugged Industrial Enclosure with Emerald Bezel
      const caseMat = new THREE.MeshStandardMaterial({
        color: isDamaged ? 0x18181b : 0x0f172a,
        roughness: 0.35
      });
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.10, 0.22), caseMat);
      box.position.set(0, 0.05, 0);
      box.castShadow = true;
      root.add(box);

      // Digital Micro-Amps LCD Screen
      const lcdCanvas = document.createElement('canvas');
      lcdCanvas.width = 256;
      lcdCanvas.height = 128;
      const lcdCtx = lcdCanvas.getContext('2d');
      lcdCtx.fillStyle = '#052e16';
      lcdCtx.fillRect(0, 0, 256, 128);
      lcdCtx.fillStyle = isRunning ? '#4ade80' : '#15803d';
      lcdCtx.font = 'bold 44px monospace';
      lcdCtx.textAlign = 'center';
      const dispAmps = isRunning ? (comp.val?.includes('µA') ? comp.val : '854.28 µA') : '0.00 µA';
      lcdCtx.fillText(dispAmps, 128, 62);
      lcdCtx.font = 'bold 20px monospace';
      lcdCtx.fillStyle = '#facc15';
      lcdCtx.fillText('DC AMMETER · XMM', 128, 102);

      const lcdTex = new THREE.CanvasTexture(lcdCanvas);
      const lcd = new THREE.Mesh(
        new THREE.PlaneGeometry(0.18, 0.09),
        new THREE.MeshBasicMaterial({ map: lcdTex })
      );
      lcd.rotation.x = -Math.PI / 2;
      lcd.position.set(0, 0.102, -0.03);
      root.add(lcd);

      // Top Silkscreen Label Decal
      const namePlate = createTopNamePlate(
        'DC AMMETER',
        'CURRENT SENSOR XMM',
        0.24,
        0.065,
        { borderColor: '#22c55e', bgColor: '#052e16', subColor: '#86efac' }
      );
      namePlate.position.set(0, 0.102, 0.045);
      root.add(namePlate);

      // Red (+) and Black (-) Banana Jacks
      for (const [jx, color] of [[-0.06, 0xef4444], [0.06, 0x09090b]]) {
        const jack = new THREE.Mesh(
          new THREE.CylinderGeometry(0.015, 0.015, 0.025, 16),
          new THREE.MeshStandardMaterial({ color })
        );
        jack.position.set(jx, 0.07, 0.105);
        root.add(jack);
      }

      // 2 Downward Terminal Pins for Breadboard
      addDownwardPins(root, [[-0.06, 0], [0.06, 0]], 0.045, 0.0035);
      break;
    }

    // ══════════════════════════════════════════════════════════════════════════
    // 17I. AC MAINS POWER SUPPLY (120Vrms 60Hz)
    // ══════════════════════════════════════════════════════════════════════════
    case 'ac_mains': {
      // Industrial High-Voltage AC Power Supply Module
      const mainsMat = new THREE.MeshStandardMaterial({
        color: isDamaged ? 0x18181b : 0x7f1d1d,
        roughness: 0.35
      });
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.09, 0.20), mainsMat);
      box.position.set(0, 0.045, 0);
      box.castShadow = true;
      root.add(box);

      // Top Silkscreen Label Decal
      const namePlate = createTopNamePlate(
        '120VRMS AC MAINS',
        comp.val || '60HZ LINE SUPPLY',
        0.22,
        0.08,
        { borderColor: '#ef4444', bgColor: '#450a0a', subColor: '#fca5a5' }
      );
      namePlate.position.set(0, 0.092, 0);
      root.add(namePlate);

      // Downward Terminal Pins for breadboard
      addDownwardPins(root, [[-0.05, 0], [0.05, 0]], 0.045, 0.0035);
      break;
    }

    // ══════════════════════════════════════════════════════════════════════════
    // 18. SOLAR PV PANEL (10W Aluminum Framed Monocrystalline)
    // ══════════════════════════════════════════════════════════════════════════
    case 'solar': {
      // Tilt angle: ~32 degrees
      const tiltAngle = 0.54;
      const panelWidth = 0.76;
      const panelHeight = 0.54;
      const frameThickness = 0.025;

      // Anodized Aluminum Outer Frame Material
      const alumMat = new THREE.MeshStandardMaterial({
        color: isDamaged ? 0x27272a : 0xd1d5db,
        metalness: 0.88,
        roughness: 0.22
      });

      // Panel Assembly Group angled on table
      const panelAssembly = new THREE.Group();
      panelAssembly.rotation.x = tiltAngle;
      // Position pivot so front lower edge rests on the tabletop (y = 0.012, z = 0.18)
      panelAssembly.position.set(0, 0.14, 0.02);
      root.add(panelAssembly);

      // 1. Extruded Aluminum Outer Perimeter Frame (4 beveled borders)
      const topBottomGeo = new THREE.BoxGeometry(panelWidth, frameThickness, 0.02);
      const topFrame = new THREE.Mesh(topBottomGeo, alumMat);
      topFrame.position.set(0, 0, -panelHeight / 2 + 0.01);
      topFrame.castShadow = true;
      panelAssembly.add(topFrame);

      const botFrame = new THREE.Mesh(topBottomGeo, alumMat);
      botFrame.position.set(0, 0, panelHeight / 2 - 0.01);
      botFrame.castShadow = true;
      panelAssembly.add(botFrame);

      const sideGeo = new THREE.BoxGeometry(0.02, frameThickness, panelHeight - 0.04);
      const leftFrame = new THREE.Mesh(sideGeo, alumMat);
      leftFrame.position.set(-panelWidth / 2 + 0.01, 0, 0);
      leftFrame.castShadow = true;
      panelAssembly.add(leftFrame);

      const rightFrame = new THREE.Mesh(sideGeo, alumMat);
      rightFrame.position.set(panelWidth / 2 - 0.01, 0, 0);
      rightFrame.castShadow = true;
      panelAssembly.add(rightFrame);

      // Frame Corner Reinforcement Brackets
      const bracketMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, metalness: 0.9, roughness: 0.3 });
      [[-panelWidth / 2 + 0.02, -panelHeight / 2 + 0.02],
       [panelWidth / 2 - 0.02, -panelHeight / 2 + 0.02],
       [-panelWidth / 2 + 0.02, panelHeight / 2 - 0.02],
       [panelWidth / 2 - 0.02, panelHeight / 2 - 0.02]].forEach(([bx, bz]) => {
        const brk = new THREE.Mesh(new THREE.BoxGeometry(0.035, frameThickness + 0.002, 0.035), bracketMat);
        brk.position.set(bx, 0, bz);
        panelAssembly.add(brk);
      });

      // 2. White Tedlar EVA Backsheet Base
      const backsheet = new THREE.Mesh(
        new THREE.PlaneGeometry(panelWidth - 0.036, panelHeight - 0.036),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 })
      );
      backsheet.rotation.x = -Math.PI / 2;
      backsheet.position.y = -0.002;
      panelAssembly.add(backsheet);

      // 3. Ultra-High-Resolution Procedural Monocrystalline Solar Cell Texture
      const pvCanvas = document.createElement('canvas');
      pvCanvas.width = 1024;
      pvCanvas.height = 768;
      const pvCtx = pvCanvas.getContext('2d');

      // Base: Deep Antireflective Dark Blue Silicon Wafer color
      pvCtx.fillStyle = isDamaged ? '#1c1917' : '#030d1d';
      pvCtx.fillRect(0, 0, 1024, 768);

      if (!isDamaged) {
        // Draw 8 Monocrystalline Pseudo-Square Solar Cells (2 rows of 4 cells)
        const cols = 4;
        const rows = 2;
        const cellW = 230;
        const cellH = 340;
        const gapX = 18;
        const gapY = 22;
        const startX = 22;
        const startY = 32;

        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const x = startX + c * (cellW + gapX);
            const y = startY + r * (cellH + gapY);

            // Pseudo-square wafer with chamfered 45° diamond corners
            const chamfer = 24;
            pvCtx.save();
            pvCtx.beginPath();
            pvCtx.moveTo(x + chamfer, y);
            pvCtx.lineTo(x + cellW - chamfer, y);
            pvCtx.lineTo(x + cellW, y + chamfer);
            pvCtx.lineTo(x + cellW, y + cellH - chamfer);
            pvCtx.lineTo(x + cellW - chamfer, y + cellH);
            pvCtx.lineTo(x + chamfer, y + cellH);
            pvCtx.lineTo(x, y + cellH - chamfer);
            pvCtx.lineTo(x, y + chamfer);
            pvCtx.closePath();

            // Gradient across wafer for realistic silicon antireflective sheen
            const cellGrad = pvCtx.createLinearGradient(x, y, x + cellW, y + cellH);
            cellGrad.addColorStop(0, '#041530');
            cellGrad.addColorStop(0.5, '#020b18');
            cellGrad.addColorStop(1, '#051b3a');
            pvCtx.fillStyle = cellGrad;
            pvCtx.fill();

            // Wafer border outline
            pvCtx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
            pvCtx.lineWidth = 1;
            pvCtx.stroke();

            // Clip to wafer bounds for internal conductors
            pvCtx.clip();

            // Micro-conductive silver grid fingers (fine horizontal lines)
            pvCtx.strokeStyle = 'rgba(203, 213, 225, 0.35)';
            pvCtx.lineWidth = 1.0;
            for (let fy = y + 8; fy < y + cellH; fy += 8) {
              pvCtx.beginPath();
              pvCtx.moveTo(x, fy);
              pvCtx.lineTo(x + cellW, fy);
              pvCtx.stroke();
            }

            // 5 Bright Silver Multi-Busbar Ribbons traversing vertically
            const busbarOffsets = [35, 80, 115, 150, 195];
            busbarOffsets.forEach((bxOff) => {
              const bx = x + bxOff;
              // Busbar ribbon drop shadow
              pvCtx.strokeStyle = 'rgba(0, 0, 0, 0.5)';
              pvCtx.lineWidth = 3.5;
              pvCtx.beginPath();
              pvCtx.moveTo(bx + 1, y);
              pvCtx.lineTo(bx + 1, y + cellH);
              pvCtx.stroke();

              // Silver busbar core
              pvCtx.strokeStyle = '#f8fafc';
              pvCtx.lineWidth = 2.5;
              pvCtx.beginPath();
              pvCtx.moveTo(bx, y);
              pvCtx.lineTo(bx, y + cellH);
              pvCtx.stroke();

              // Highlight reflection
              pvCtx.strokeStyle = '#ffffff';
              pvCtx.lineWidth = 1.0;
              pvCtx.beginPath();
              pvCtx.moveTo(bx - 0.5, y);
              pvCtx.lineTo(bx - 0.5, y + cellH);
              pvCtx.stroke();
            });

            pvCtx.restore();
          }
        }
      }

      const pvTex = new THREE.CanvasTexture(pvCanvas);
      pvTex.minFilter = THREE.LinearFilter;

      // 4. Low-Iron High-Transmission Tempered Solar Glass Face
      const glassMat = new THREE.MeshPhysicalMaterial({
        map: pvTex,
        roughness: 0.05,
        metalness: 0.15,
        clearcoat: 1.0,
        clearcoatRoughness: 0.03,
        reflectivity: 0.95
      });
      const glassFace = new THREE.Mesh(
        new THREE.PlaneGeometry(panelWidth - 0.038, panelHeight - 0.038),
        glassMat
      );
      glassFace.rotation.x = -Math.PI / 2;
      glassFace.position.y = 0.005;
      glassFace.castShadow = true;
      panelAssembly.add(glassFace);

      // 5. Realistic Rear Support A-Frame Kickstand Legs & Cross-Brace
      const kickMat = new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        metalness: 0.9,
        roughness: 0.25
      });
      const rubberMat = new THREE.MeshStandardMaterial({
        color: 0x18181b,
        roughness: 0.85
      });

      // Left & Right Aluminum Tubular Support Struts
      [-0.26, 0.26].forEach((kx) => {
        // Upper rear hinge block
        const hinge = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.03), kickMat);
        hinge.position.set(kx, 0.24, -0.11);
        root.add(hinge);

        // Angled strut down to the table surface
        const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.29, 16), kickMat);
        strut.rotation.x = -0.42;
        strut.position.set(kx, 0.12, -0.16);
        strut.castShadow = true;
        root.add(strut);

        // Non-slip rubber foot resting flat on table
        const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.014, 16), rubberMat);
        foot.position.set(kx, 0.007, -0.22);
        root.add(foot);
      });

      // Horizontal Aluminum Crossbar connecting the kickstand legs
      const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.54, 12), kickMat);
      crossbar.rotation.z = Math.PI / 2;
      crossbar.position.set(0, 0.10, -0.17);
      root.add(crossbar);

      // 6. Front Tabletop Rubber Resting Feet (supporting the bottom edge on the table)
      [-panelWidth / 2 + 0.06, panelWidth / 2 - 0.06].forEach((fx) => {
        const frontFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.012, 16), rubberMat);
        frontFoot.position.set(fx, 0.006, 0.19);
        root.add(frontFoot);
      });

      // 7. Heavy-Duty Industrial Lab Terminal Block at the lower front crossbar
      const termBlockMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 });
      const termBlock = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.028, 0.045), termBlockMat);
      termBlock.position.set(0, 0.02, 0.20);
      termBlock.castShadow = true;
      root.add(termBlock);

      // Precision Knurled Binding Posts on the terminal block (Red V+ and Black V-)
      const redPostMat = new THREE.MeshStandardMaterial({ color: 0xef4444, metalness: 0.7, roughness: 0.2 });
      const blkPostMat = new THREE.MeshStandardMaterial({ color: 0x18181b, metalness: 0.7, roughness: 0.3 });
      const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.95, roughness: 0.15 });

      // Positive binding post
      const redCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.014, 16), redPostMat);
      redCollar.position.set(-0.10, 0.032, 0.20);
      const redScrew = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.022, 16), brassMat);
      redScrew.position.set(-0.10, 0.038, 0.20);
      root.add(redCollar);
      root.add(redScrew);

      // Negative binding post
      const blkCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.014, 16), blkPostMat);
      blkCollar.position.set(0.10, 0.032, 0.20);
      const blkScrew = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.022, 16), brassMat);
      blkScrew.position.set(0.10, 0.038, 0.20);
      root.add(blkCollar);
      root.add(blkScrew);

      // 8. Silkscreen Technical Label on lower front terminal block
      const namePlate = createTopNamePlate(
        'SOLAR PV PANEL (10W)',
        'MONOCRYSTALLINE 5.4V 1.85A',
        0.30,
        0.08,
        { borderColor: '#0284c7', bgColor: '#02182b' }
      );
      namePlate.position.set(0, 0.035, 0.20);
      root.add(namePlate);
      break;
    }

    // ══════════════════════════════════════════════════════════════════════════
    // 19. MPPT CHARGE CONTROLLER (Industrial Solar Charge Regulator)
    // ══════════════════════════════════════════════════════════════════════════
    case 'controller': {
      // Rugged Anodized Deep Blue Aluminum Chassis
      const caseMat = new THREE.MeshStandardMaterial({
        color: isDamaged ? 0x1e293b : 0x0284c7,
        metalness: 0.75,
        roughness: 0.28
      });
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.09, 0.28), caseMat);
      box.position.set(0, 0.045, 0);
      box.castShadow = true;
      root.add(box);

      // Heavy-Duty Black Heatsink Fins on the rear
      const heatsinkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.8 });
      for (let fx = -0.15; fx <= 0.15; fx += 0.05) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.035, 0.10), heatsinkMat);
        fin.position.set(fx, 0.105, -0.07);
        fin.castShadow = true;
        root.add(fin);
      }

      // Backlit Digital LCD Telemetry Screen
      const lcdCanvas = document.createElement('canvas');
      lcdCanvas.width = 512;
      lcdCanvas.height = 256;
      const lCtx = lcdCanvas.getContext('2d');
      lCtx.fillStyle = '#064e3b';
      lCtx.fillRect(0, 0, 512, 256);
      lCtx.strokeStyle = '#34d399';
      lCtx.lineWidth = 4;
      lCtx.strokeRect(6, 6, 500, 244);
      lCtx.fillStyle = '#6ee7b7';
      lCtx.font = 'bold 36px monospace';
      lCtx.fillText('MPPT TRACKER 2.0', 24, 52);
      lCtx.font = '28px monospace';
      lCtx.fillText(`PV IN : ${voltVal.toFixed(1)}V`, 24, 105);
      lCtx.fillText(`BAT CHG: 4.18V`, 24, 155);
      lCtx.fillText(`IOUT  : ${curVal.toFixed(2)}A (BULK)`, 24, 205);
      // Status icon
      lCtx.fillStyle = '#34d399';
      lCtx.fillRect(400, 30, 80, 40);
      lCtx.fillStyle = '#064e3b';
      lCtx.font = 'bold 22px sans-serif';
      lCtx.fillText('AUTO', 412, 58);

      const lcdTex = new THREE.CanvasTexture(lcdCanvas);
      const lcdScreen = new THREE.Mesh(
        new THREE.PlaneGeometry(0.18, 0.09),
        new THREE.MeshBasicMaterial({ map: lcdTex })
      );
      lcdScreen.rotation.x = -Math.PI / 2;
      lcdScreen.position.set(0, 0.092, -0.02);
      root.add(lcdScreen);

      // Industrial 4-Position Barrier Terminal Block at front
      const tbBase = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.038, 0.06),
        new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.5 })
      );
      tbBase.position.set(0, 0.035, 0.11);
      root.add(tbBase);

      // 4 Recessed Zinc-Plated Screw Terminals [PV+ PV- BAT+ BAT-]
      const screwMat = new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.9, roughness: 0.2 });
      const screwPositions = [
        { x: -0.10, label: 'PV+', color: 0xef4444 },
        { x: -0.035, label: 'PV-', color: 0x18181b },
        { x: 0.035, label: 'BAT+', color: 0xef4444 },
        { x: 0.10, label: 'BAT-', color: 0x18181b }
      ];

      screwPositions.forEach((sp) => {
        // Terminal collar
        const col = new THREE.Mesh(
          new THREE.CylinderGeometry(0.012, 0.012, 0.015, 16),
          new THREE.MeshStandardMaterial({ color: sp.color, roughness: 0.3 })
        );
        col.position.set(sp.x, 0.05, 0.11);
        root.add(col);

        // Recessed screw head
        const scr = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.018, 16), screwMat);
        scr.position.set(sp.x, 0.055, 0.11);
        root.add(scr);
      });

      // Top Silkscreen Label Decal
      const namePlate = createTopNamePlate(
        'MPPT CHARGE CONTROLLER',
        'SOLAR REGULATOR 5V 2A',
        0.28,
        0.07,
        { borderColor: '#22c55e', bgColor: '#052e16' }
      );
      namePlate.position.set(0, 0.092, 0.065);
      root.add(namePlate);
      break;
    }

    // ══════════════════════════════════════════════════════════════════════════
    // 20. BATTERY PACK & 2S LI-ION
    // ══════════════════════════════════════════════════════════════════════════
    case 'battery':
    case 'battery_7v4': {
      const pvcMat = new THREE.MeshPhysicalMaterial({
        color: isDamaged ? 0x18181b : 0x0284c7,
        roughness: 0.3,
        clearcoat: 0.4
      });

      for (const bz of [-0.045, 0.045]) {
        const cell = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.24, 20), pvcMat);
        cell.rotation.z = Math.PI / 2;
        cell.position.set(0, 0.045, bz);
        cell.castShadow = true;
        root.add(cell);
      }

      // Top Silkscreen Label Decal
      const namePlate = createTopNamePlate(
        comp.label || 'LI-ION BATTERY',
        comp.val || '7.4V 2500MAH 2S PACK',
        0.20,
        0.08,
        { borderColor: '#38bdf8', bgColor: '#082f49' }
      );
      namePlate.position.set(0, 0.09, 0);
      root.add(namePlate);

      // Downward Terminal Pins for breadboard
      addDownwardPins(root, [[-0.08, 0], [0.08, 0]], 0.045, 0.0035);
      break;
    }

    // ══════════════════════════════════════════════════════════════════════════
    // 21. 4x4 MATRIX MEMBRANE KEYPAD
    // ══════════════════════════════════════════════════════════════════════════
    case 'keypad_4x4': {
      const padMat = new THREE.MeshStandardMaterial({ color: isDamaged ? 0x18181b : 0x0f172a, roughness: 0.5 });
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.012, 0.34), padMat);
      base.position.y = 0.008;
      root.add(base);

      const keys = ['1', '2', '3', 'A', '4', '5', '6', 'B', '7', '8', '9', 'C', '*', '0', '#', 'D'];
      const keyBlueMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 });
      const keyRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 });
      const keyGeo = new THREE.BoxGeometry(0.058, 0.008, 0.058);

      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          const isColD = c === 3;
          const kMesh = new THREE.Mesh(keyGeo, isColD ? keyRedMat : keyBlueMat);
          kMesh.position.set(-0.105 + c * 0.07, 0.016, -0.105 + r * 0.07);
          root.add(kMesh);
        }
      }

      const keypadTex = createSilkscreenCanvas(256, 256, (ctx) => {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, 256, 256);
        keys.forEach((k, i) => {
          const r = Math.floor(i / 4);
          const c = i % 4;
          ctx.fillStyle = c === 3 ? '#dc2626' : '#0284c7';
          ctx.fillRect(16 + c * 58, 16 + r * 58, 48, 48);
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 28px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(k, 40 + c * 58, 50 + r * 58);
        });
      });
      const overlay = new THREE.Mesh(
        new THREE.PlaneGeometry(0.30, 0.30),
        new THREE.MeshBasicMaterial({ map: keypadTex })
      );
      overlay.rotation.x = -Math.PI / 2;
      overlay.position.set(0, 0.021, 0);
      root.add(overlay);

      // Flat ribbon cable + 8-pin header
      const ribbon = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.005, 0.10),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 })
      );
      ribbon.position.set(0, 0.008, 0.21);
      root.add(ribbon);

      const pins = [];
      for (let x = -0.07; x <= 0.07; x += 0.02) pins.push([x, 0.25]);
      addDownwardPins(root, pins, 0.04, 0.003);
      break;
    }

    // ══════════════════════════════════════════════════════════════════════════
    // 22. LCD 16x2 I2C DISPLAY
    // ══════════════════════════════════════════════════════════════════════════
    case 'lcd_16x2_i2c': {
      const pcbMat = new THREE.MeshStandardMaterial({ color: isDamaged ? 0x18181b : 0x15803d, roughness: 0.35 });
      const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.02, 0.20), pcbMat);
      pcb.position.y = 0.015;
      root.add(pcb);

      const bezel = new THREE.Mesh(
        new THREE.BoxGeometry(0.38, 0.032, 0.14),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3 })
      );
      bezel.position.set(0, 0.036, 0);
      root.add(bezel);

      const lcdTex = createSilkscreenCanvas(512, 192, (ctx) => {
        ctx.fillStyle = isRunning ? '#84cc16' : '#365314';
        ctx.fillRect(0, 0, 512, 192);
        ctx.fillStyle = '#14532d';
        ctx.font = 'bold 34px monospace';
        ctx.fillText('PIVOT LAB  16x2', 24, 72);
        ctx.fillText(isRunning ? `V:${voltVal.toFixed(1)}V  I2C:0x27` : 'DISPLAY READY', 24, 138);
      });
      const lcdFace = new THREE.Mesh(
        new THREE.PlaneGeometry(0.34, 0.11),
        new THREE.MeshBasicMaterial({ map: lcdTex })
      );
      lcdFace.rotation.x = -Math.PI / 2;
      lcdFace.position.set(0, 0.053, 0);
      root.add(lcdFace);

      addDownwardPins(root, [[-0.06, 0.09], [-0.02, 0.09], [0.02, 0.09], [0.06, 0.09]], 0.045, 0.0035);
      break;
    }

    // ══════════════════════════════════════════════════════════════════════════
    // 23. RFID READER & CARD (MFRC522)
    // ══════════════════════════════════════════════════════════════════════════
    case 'rfid_rc522': {
      const pcb = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.018, 0.34),
        new THREE.MeshStandardMaterial({ color: isDamaged ? 0x18181b : 0x0284c7, roughness: 0.35 })
      );
      pcb.position.y = 0.012;
      root.add(pcb);

      const rfidPlate = createTopNamePlate('RFID RC522', '13.56MHZ SPI', 0.22, 0.26, { borderColor: '#bae6fd', bgColor: '#0369a1' });
      rfidPlate.position.set(0, 0.022, -0.02);
      root.add(rfidPlate);

      // White RFID Mifare Smart Card hovering slightly beside reader
      const card = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.006, 0.26),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 })
      );
      card.position.set(0.18, 0.024, 0);
      card.rotation.y = 0.15;
      root.add(card);

      const rcPins = [];
      for (let x = -0.07; x <= 0.07; x += 0.02) rcPins.push([x, 0.15]);
      addDownwardPins(root, rcPins, 0.04, 0.003);
      break;
    }

    // ══════════════════════════════════════════════════════════════════════════
    // 24. VL53L0X ToF LASER & MPU6050 6-AXIS IMU
    // ══════════════════════════════════════════════════════════════════════════
    case 'vl53l0x_tof':
    case 'mpu6050_imu': {
      const isTof = comp.type === 'vl53l0x_tof';
      const pcb = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.016, 0.14),
        new THREE.MeshStandardMaterial({ color: isDamaged ? 0x18181b : (isTof ? 0x7e22ce : 0x0369a1), roughness: 0.35 })
      );
      pcb.position.y = 0.012;
      root.add(pcb);

      const chip = new THREE.Mesh(
        new THREE.BoxGeometry(0.045, 0.014, 0.035),
        new THREE.MeshStandardMaterial({ color: isTof ? 0x94a3b8 : 0x0f172a, roughness: 0.3 })
      );
      chip.position.set(0, 0.024, -0.01);
      root.add(chip);

      const plate = createTopNamePlate(
        isTof ? 'VL53L0X TOF' : 'MPU6050 IMU',
        isTof ? 'LASER 2M I2C' : '6-AXIS GYRO I2C',
        0.15,
        0.09,
        { borderColor: isTof ? '#e9d5ff' : '#bae6fd', bgColor: isTof ? '#4c1d95' : '#0c4a6e' }
      );
      plate.position.set(0, 0.021, 0.01);
      root.add(plate);

      const pArr = [];
      for (let x = -0.05; x <= 0.05; x += 0.02) pArr.push([x, 0.06]);
      addDownwardPins(root, pArr, 0.04, 0.003);
      break;
    }

    // ══════════════════════════════════════════════════════════════════════════
    // 25. COIN VIBRATION MOTOR
    // ══════════════════════════════════════════════════════════════════════════
    case 'coin_vibration_motor': {
      const coinMat = new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.85, roughness: 0.25 });
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.02, 20), coinMat);
      disc.position.y = 0.014;
      root.add(disc);

      const plate = createTopNamePlate('COIN MOTOR', 'HAPTIC 3-5V', 0.09, 0.05, { borderColor: '#f59e0b', bgColor: '#1e293b' });
      plate.position.set(0, 0.025, 0);
      root.add(plate);

      addDownwardPins(root, [[-0.03, 0.05], [0.03, 0.05]], 0.04, 0.003);
      break;
    }

    // ══════════════════════════════════════════════════════════════════════════
    // 26. 18650 LI-ION CELL + HOLDER
    // ══════════════════════════════════════════════════════════════════════════
    case 'liion_18650': {
      const holder = new THREE.Mesh(
        new THREE.BoxGeometry(0.30, 0.065, 0.11),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.65 })
      );
      holder.position.y = 0.035;
      root.add(holder);

      const cell = new THREE.Mesh(
        new THREE.CylinderGeometry(0.042, 0.042, 0.26, 18),
        new THREE.MeshStandardMaterial({ color: isDamaged ? 0x18181b : 0x16a34a, roughness: 0.35 })
      );
      cell.rotation.z = Math.PI / 2;
      cell.position.set(0, 0.052, 0);
      root.add(cell);

      const plate = createTopNamePlate('18650 LI-ION', '3.7V 2600MAH', 0.22, 0.06, { borderColor: '#4ade80', bgColor: '#052e16' });
      plate.position.set(0, 0.096, 0);
      root.add(plate);

      addDownwardPins(root, [[-0.12, 0], [0.12, 0]], 0.045, 0.0035);
      break;
    }

    // ══════════════════════════════════════════════════════════════════════════
    // 27. TP4056 CHARGER & MT3608 BOOST CONVERTER
    // ══════════════════════════════════════════════════════════════════════════
    case 'tp4056_charger':
    case 'mt3608_boost': {
      const isTp = comp.type === 'tp4056_charger';
      const pcb = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.018, 0.14),
        new THREE.MeshStandardMaterial({ color: isDamaged ? 0x18181b : (isTp ? 0x0369a1 : 0x1d4ed8), roughness: 0.35 })
      );
      pcb.position.y = 0.012;
      root.add(pcb);

      if (isTp) {
        const usbc = new THREE.Mesh(
          new THREE.BoxGeometry(0.055, 0.026, 0.065),
          new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.85, roughness: 0.2 })
        );
        usbc.position.set(-0.095, 0.025, 0);
        root.add(usbc);
      } else {
        const inductor = new THREE.Mesh(
          new THREE.BoxGeometry(0.06, 0.036, 0.06),
          new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 })
        );
        inductor.position.set(-0.03, 0.035, -0.02);
        root.add(inductor);

        const trimpot = new THREE.Mesh(
          new THREE.BoxGeometry(0.04, 0.045, 0.04),
          new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.3 })
        );
        trimpot.position.set(0.04, 0.04, 0.02);
        root.add(trimpot);
      }

      const plate = createTopNamePlate(
        isTp ? 'TP4056 CHARGER' : 'MT3608 BOOST',
        isTp ? 'USB-C 1A BMS' : 'STEP-UP 2A',
        0.18,
        0.09,
        { borderColor: '#38bdf8', bgColor: '#0f172a' }
      );
      plate.position.set(0, 0.024, 0);
      root.add(plate);

      addDownwardPins(root, [[-0.08, -0.05], [-0.08, 0.05], [0.08, -0.05], [0.08, 0.05]], 0.04, 0.003);
      break;
    }

    // ══════════════════════════════════════════════════════════════════════════
    // 28. PERFBOARD, SLIDE SWITCH, CONNECTORS & SMART CANE HOUSING
    // ══════════════════════════════════════════════════════════════════════════
    case 'perfboard': {
      const perfMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.45 });
      const board = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.016, 0.26), perfMat);
      board.position.y = 0.01;
      root.add(board);

      const plate = createTopNamePlate('PERFBOARD', '5x7CM PROTOTYPE PCB', 0.30, 0.16, { borderColor: '#fbbf24', bgColor: '#14532d' });
      plate.position.set(0, 0.019, 0);
      root.add(plate);
      addDownwardPins(root, [[-0.14, -0.10], [-0.14, 0.10], [0.14, -0.10], [0.14, 0.10]], 0.04, 0.003);
      break;
    }

    case 'slide_switch': {
      const casing = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.045, 0.07),
        new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.8, roughness: 0.3 })
      );
      casing.position.y = 0.025;
      root.add(casing);

      const slider = new THREE.Mesh(
        new THREE.BoxGeometry(0.03, 0.035, 0.035),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 })
      );
      slider.position.set(-0.02, 0.06, 0);
      root.add(slider);

      addDownwardPins(root, [[-0.045, 0], [0, 0], [0.045, 0]], 0.045, 0.003);
      break;
    }

    case 'jst_connector':
    case 'jumper_wire_pack': {
      const isJst = comp.type === 'jst_connector';
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.045, 0.09),
        new THREE.MeshStandardMaterial({ color: isJst ? 0xf8fafc : 0x1e293b, roughness: 0.4 })
      );
      body.position.y = 0.025;
      root.add(body);
      const plate = createTopNamePlate(
        isJst ? '4-PIN CONNECTOR' : 'JUMPER WIRE BUS',
        isJst ? 'JST / SCREW HEADER' : 'DUPONT SPLICE',
        0.16,
        0.07,
        { borderColor: '#22c55e', bgColor: '#0f172a' }
      );
      plate.position.set(0, 0.049, 0);
      root.add(plate);
      addDownwardPins(root, [[-0.06, 0], [-0.02, 0], [0.02, 0], [0.06, 0]], 0.04, 0.003);
      break;
    }

    case 'smart_cane_housing': {
      // Ergonomic 3D-Printed / PVC Handle Enclosure + Reflective Aluminum Cane Shaft
      const handleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55 });
      const shaftMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25, metalness: 0.4 });
      const redBandMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35 });

      const handleBox = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.085, 0.14), handleMat);
      handleBox.position.set(-0.18, 0.048, 0);
      root.add(handleBox);

      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.48, 16), shaftMat);
      shaft.rotation.z = Math.PI / 2;
      shaft.position.set(0.16, 0.045, 0);
      root.add(shaft);

      const redStripe = new THREE.Mesh(new THREE.CylinderGeometry(0.0275, 0.0275, 0.10, 16), redBandMat);
      redStripe.rotation.z = Math.PI / 2;
      redStripe.position.set(0.32, 0.045, 0);
      root.add(redStripe);

      const sosBtn = new THREE.Mesh(
        new THREE.CylinderGeometry(0.018, 0.018, 0.02, 12),
        new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.3 })
      );
      sosBtn.position.set(-0.18, 0.095, 0);
      root.add(sosBtn);

      const plate = createTopNamePlate('SMART CANE HOUSING', 'PVC / 3D HANDLE + SHAFT', 0.22, 0.11, { borderColor: '#22c55e', bgColor: '#0f172a' });
      plate.position.set(-0.18, 0.092, 0);
      root.add(plate);
      break;
    }

    case 'ky038_sound': {
      // KY-038 High-Sensitivity Sound Microphone Sensor Module
      const pcb = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.018, 0.12),
        new THREE.MeshStandardMaterial({ color: isDamaged ? 0x18181b : 0xb91c1c, roughness: 0.4 })
      );
      pcb.position.y = 0.015;
      root.add(pcb);

      const micBody = new THREE.Mesh(
        new THREE.CylinderGeometry(0.032, 0.032, 0.06, 16),
        new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.25 })
      );
      micBody.rotation.z = Math.PI / 2;
      micBody.position.set(-0.12, 0.045, 0);
      root.add(micBody);

      const felt = new THREE.Mesh(
        new THREE.CylinderGeometry(0.026, 0.026, 0.008, 16),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 })
      );
      felt.rotation.z = Math.PI / 2;
      felt.position.set(-0.152, 0.045, 0);
      root.add(felt);

      const pot = new THREE.Mesh(
        new THREE.BoxGeometry(0.05, 0.045, 0.05),
        new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.35 })
      );
      pot.position.set(-0.01, 0.042, 0);
      root.add(pot);

      const screw = new THREE.Mesh(
        new THREE.CylinderGeometry(0.01, 0.01, 0.012, 12),
        new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.85, roughness: 0.2 })
      );
      screw.position.set(-0.01, 0.068, 0);
      root.add(screw);

      const lm393 = new THREE.Mesh(
        new THREE.BoxGeometry(0.04, 0.016, 0.045),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45 })
      );
      lm393.position.set(0.06, 0.03, 0);
      root.add(lm393);

      const plate = createTopNamePlate('KY-038 SOUND', 'AO / GND / +5V / DO', 0.14, 0.09, { borderColor: '#f87171', bgColor: '#450a0a' });
      plate.position.set(0.02, 0.026, 0);
      root.add(plate);
      addDownwardPins(root, [[0.11, -0.045], [0.11, -0.015], [0.11, 0.015], [0.11, 0.045]], 0.025, 0.003);
      break;
    }

    case 'dht22': {
      // DHT22 (AM2302) Precision Temperature & Humidity Sensor
      const housing = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.085, 0.12),
        new THREE.MeshStandardMaterial({ color: isDamaged ? 0x334155 : 0xf8fafc, roughness: 0.35 })
      );
      housing.position.y = 0.05;
      root.add(housing);

      for (let gz = -0.035; gz <= 0.035; gz += 0.022) {
        const slot = new THREE.Mesh(
          new THREE.BoxGeometry(0.11, 0.008, 0.01),
          new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 })
        );
        slot.position.set(0, 0.094, gz);
        root.add(slot);
      }

      const tab = new THREE.Mesh(
        new THREE.BoxGeometry(0.04, 0.02, 0.06),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 })
      );
      tab.position.set(-0.095, 0.025, 0);
      root.add(tab);

      const plate = createTopNamePlate('DHT22 AM2302', 'VCC DATA NC GND', 0.14, 0.08, { borderColor: '#38bdf8', bgColor: '#0f172a' });
      plate.position.set(0, 0.095, 0);
      root.add(plate);
      addDownwardPins(root, [[-0.045, 0.075], [-0.015, 0.075], [0.015, 0.075], [0.045, 0.075]], 0.04, 0.003);
      break;
    }

    case 'adxl345_accel': {
      // ADXL345 3-Axis Digital Accelerometer Breakout (GY-291)
      const pcb = new THREE.Mesh(
        new THREE.BoxGeometry(0.20, 0.018, 0.14),
        new THREE.MeshStandardMaterial({ color: isDamaged ? 0x18181b : 0x1d4ed8, roughness: 0.38 })
      );
      pcb.position.y = 0.015;
      root.add(pcb);

      const chip = new THREE.Mesh(
        new THREE.BoxGeometry(0.05, 0.016, 0.05),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 })
      );
      chip.position.set(0, 0.032, 0);
      root.add(chip);

      const ldo = new THREE.Mesh(
        new THREE.BoxGeometry(0.03, 0.016, 0.025),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45 })
      );
      ldo.position.set(-0.055, 0.03, -0.02);
      root.add(ldo);

      const plate = createTopNamePlate('ADXL345 GY-291', '3-AXIS ACCEL I2C/SPI', 0.16, 0.09, { borderColor: '#60a5fa', bgColor: '#0f172a' });
      plate.position.set(0, 0.026, 0);
      root.add(plate);
      addDownwardPins(
        root,
        [[-0.07, 0.075], [-0.05, 0.075], [-0.03, 0.075], [-0.01, 0.075], [0.01, 0.075], [0.03, 0.075], [0.05, 0.075], [0.07, 0.075]],
        0.035,
        0.0025
      );
      break;
    }

    case 'sw420_vibration': {
      // SW-420 Normally Closed Vibration & Shock Sensor Module
      const pcb = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.018, 0.11),
        new THREE.MeshStandardMaterial({ color: isDamaged ? 0x18181b : 0x15803d, roughness: 0.4 })
      );
      pcb.position.y = 0.015;
      root.add(pcb);

      const cyl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.022, 0.022, 0.075, 14),
        new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.3 })
      );
      cyl.rotation.z = Math.PI / 2;
      cyl.position.set(-0.06, 0.042, 0);
      root.add(cyl);

      const pot = new THREE.Mesh(
        new THREE.BoxGeometry(0.045, 0.04, 0.045),
        new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.35 })
      );
      pot.position.set(0.015, 0.038, 0);
      root.add(pot);

      const ic = new THREE.Mesh(
        new THREE.BoxGeometry(0.035, 0.016, 0.04),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 })
      );
      ic.position.set(0.065, 0.028, 0);
      root.add(ic);

      const plate = createTopNamePlate('SW-420 VIBRATION', 'VCC / GND / DO', 0.16, 0.08, { borderColor: '#4ade80', bgColor: '#052e16' });
      plate.position.set(0.01, 0.026, 0);
      root.add(plate);
      addDownwardPins(root, [[0.105, -0.03], [0.105, 0], [0.105, 0.03]], 0.025, 0.003);
      break;
    }

    case 'gsm_sim800l': {
      // SIM800L Quad-Band GSM / GPRS Cellular Module + Helical Antenna
      const pcb = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.018, 0.18),
        new THREE.MeshStandardMaterial({ color: isDamaged ? 0x18181b : 0xb91c1c, roughness: 0.38 })
      );
      pcb.position.y = 0.015;
      root.add(pcb);

      const shield = new THREE.Mesh(
        new THREE.BoxGeometry(0.13, 0.025, 0.12),
        new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.8, roughness: 0.25 })
      );
      shield.position.set(-0.02, 0.036, 0);
      root.add(shield);

      const antMat = new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.85, roughness: 0.2 });
      for (let i = 0; i < 4; i++) {
        const coil = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.004, 8, 16), antMat);
        coil.rotation.y = Math.PI / 2;
        coil.position.set(0.115 + i * 0.018, 0.045, -0.045);
        root.add(coil);
      }

      const plate = createTopNamePlate('GSM SIM800L', '3.7-4.4V UART GPRS', 0.12, 0.10, { borderColor: '#fca5a5', bgColor: '#1e293b' });
      plate.position.set(-0.02, 0.05, 0);
      root.add(plate);
      addDownwardPins(
        root,
        [[-0.08, 0.095], [-0.048, 0.095], [-0.016, 0.095], [0.016, 0.095], [0.048, 0.095], [0.08, 0.095]],
        0.03,
        0.003
      );
      break;
    }

    case 'logic_level_converter': {
      // 4-Channel Bi-Directional I2C/UART Logic Level Converter (HV 5V <-> LV 3.3V)
      const pcb = new THREE.Mesh(
        new THREE.BoxGeometry(0.20, 0.016, 0.16),
        new THREE.MeshStandardMaterial({ color: isDamaged ? 0x18181b : 0x0284c7, roughness: 0.35 })
      );
      pcb.position.y = 0.014;
      root.add(pcb);

      const fetMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 });
      [-0.055, -0.018, 0.018, 0.055].forEach((fx) => {
        const fet = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.014, 0.03), fetMat);
        fet.position.set(fx, 0.028, 0);
        root.add(fet);
      });

      const plate = createTopNamePlate('LOGIC SHIFTER 4CH', 'HV 5V <-> LV 3.3V', 0.18, 0.08, { borderColor: '#38bdf8', bgColor: '#0c4a6e' });
      plate.position.set(0, 0.037, 0);
      root.add(plate);
      const railPins = [];
      for (let i = 0; i < 6; i++) {
        const px = -0.075 + i * 0.03;
        railPins.push([px, -0.07], [px, 0.07]);
      }
      addDownwardPins(root, railPins, 0.025, 0.0025);
      break;
    }

    // ══════════════════════════════════════════════════════════════════════════
    // 29. DEFAULT DYNAMIC IC / MODULE / BREAKOUT BOARD
    // ══════════════════════════════════════════════════════════════════════════
    default: {
      // Dark Epoxy Molded DIP IC Body
      const modMat = new THREE.MeshStandardMaterial({
        color: isDamaged ? 0x18181b : 0x0f172a,
        roughness: 0.35
      });
      const mod = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.045, 0.16), modMat);
      mod.position.y = 0.0225;
      mod.castShadow = true;
      root.add(mod);

      // Top Silkscreen Label Decal displaying dynamic Component Name & Type!
      const labelText = comp.label || comp.type || 'ELECTRONIC MODULE';
      const subText = comp.val || comp.category || 'PIVOT 5V COMPONENT';
      const namePlate = createTopNamePlate(
        labelText,
        subText,
        0.26,
        0.14,
        { borderColor: '#38bdf8', bgColor: '#090e1a' }
      );
      namePlate.position.set(0, 0.046, 0);
      root.add(namePlate);

      // Dual-Row of 4 Downward Metal Connector Pins visibly plugging into Breadboard!
      const dipPins = [];
      for (let x = -0.09; x <= 0.09; x += 0.06) {
        dipPins.push([x, -0.07]);
        dipPins.push([x, 0.07]);
      }
      addDownwardPins(root, dipPins, 0.045, 0.0035);
      break;
    }
  }

  return root;
}
