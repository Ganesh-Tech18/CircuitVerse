import * as THREE from 'three';

/**
 * Detailed3DComponents.js
 * Generates photorealistic, dimensionally accurate 3D electronic components
 * with realistic materials, silkscreen markings, IC chips, terminals, and hardware.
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
      // Top header (Digital 0-13, AREF, GND)
      const topHdr = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.085, 0.028), headerMat);
      topHdr.position.set(0.05, 0.055, -0.235);
      root.add(topHdr);
      // Bottom headers (Power, Analog In A0-A5)
      const botHdr1 = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.085, 0.028), headerMat);
      botHdr1.position.set(-0.10, 0.055, 0.235);
      root.add(botHdr1);
      const botHdr2 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.085, 0.028), headerMat);
      botHdr2.position.set(0.14, 0.055, 0.235);
      root.add(botHdr2);

      // 16MHz Crystal Oscillator (Silver Oval Can)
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

      // On-board Power LED (Green) & D13 LED (Amber)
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

      // 4-Pin Angled Header
      const pinMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.9, roughness: 0.2 });
      for (let p = 0; p < 4; p++) {
        const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.04, 8), pinMat);
        pin.position.set(-0.06 + p * 0.04, -0.015, 0);
        root.add(pin);
      }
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

      // Pins extending down
      const pinMat = new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.9, roughness: 0.2 });
      for (let i = -0.04; i <= 0.04; i += 0.04) {
        const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.05, 8), pinMat);
        pin.position.set(i, -0.015, 0);
        root.add(pin);
      }
      break;
    }

    // ══════════════════════════════════════════════════════════════════════════
    // 5. SG90 MICRO SERVO MOTOR (Interactive Rotation!)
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

      // White Output Spline Horn (Rotates dynamically!)
      const hornGroup = new THREE.Group();
      hornGroup.position.set(0.04, 0.27, 0);
      hornGroup.name = 'servo_horn';

      const hornMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 });
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 16), hornMat);
      hornGroup.add(hub);

      const arm1 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.016, 0.03), hornMat);
      arm1.position.set(0.05, 0, 0);
      hornGroup.add(arm1);

      // Center brass screw
      const screwMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.9 });
      const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.025, 12), screwMat);
      screw.position.y = 0.005;
      hornGroup.add(screw);

      root.add(hornGroup);

      // 3-wire ribbon cable (Brown, Red, Orange)
      const cableMat = new THREE.MeshStandardMaterial({ color: 0xf97316 });
      const cable = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.015, 0.08), cableMat);
      cable.position.set(-0.12, 0.06, 0);
      root.add(cable);
      break;
    }

    // ══════════════════════════════════════════════════════════════════════════
    // 6. DC GEAR MOTOR (Yellow TT Motor & Wheel)
    // ══════════════════════════════════════════════════════════════════════════
    case 'dc_motor': {
      // Yellow Gearbox Casing
      const yellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 });
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.16), yellowMat);
      box.position.set(-0.06, 0.10, 0);
      box.castShadow = true;
      root.add(box);

      // Cylindrical DC Motor Canister (Brushed Silver Metal)
      const metalMat = new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.85, roughness: 0.2 });
      const can = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.18, 16), metalMat);
      can.rotation.z = Math.PI / 2;
      can.position.set(-0.20, 0.10, 0);
      root.add(can);

      // Spinning Wheel & Knobby Rubber Tire
      const wheelGroup = new THREE.Group();
      wheelGroup.position.set(0.12, 0.10, 0);
      wheelGroup.name = 'motor_wheel';

      const rimMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3 });
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.04, 24), rimMat);
      rim.rotation.z = Math.PI / 2;
      wheelGroup.add(rim);

      const tireMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.9 });
      const tire = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.035, 12, 32), tireMat);
      tire.rotation.y = Math.PI / 2;
      wheelGroup.add(tire);

      root.add(wheelGroup);
      break;
    }

    // ══════════════════════════════════════════════════════════════════════════
    // 7. 5V RELAY MODULE (Songle Style Sealed Blue Box)
    // ══════════════════════════════════════════════════════════════════════════
    case 'relay_module': {
      // Blue Relay Cube Box
      const relayMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.3 });
      const cube = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.16, 0.16), relayMat);
      cube.position.set(0, 0.09, 0);
      cube.castShadow = true;
      root.add(cube);

      // Green 3-position screw terminal block
      const termMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.4 });
      const term = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.08), termMat);
      term.position.set(0, 0.07, 0.12);
      root.add(term);

      // 3 Brass Screw Tops
      const screwMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.8 });
      for (const sx of [-0.05, 0, 0.05]) {
        const sc = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.02, 12), screwMat);
        sc.position.set(sx, 0.13, 0.12);
        root.add(sc);
      }

      // Red SMD Power LED & Green Status LED
      const ledPower = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.01, 0.015), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
      ledPower.position.set(-0.06, 0.02, -0.10);
      root.add(ledPower);

      const ledStatus = new THREE.Mesh(
        new THREE.BoxGeometry(0.015, 0.01, 0.015),
        new THREE.MeshBasicMaterial({ color: isRunning ? 0x22c55e : 0x15803d })
      );
      ledStatus.position.set(0.06, 0.02, -0.10);
      root.add(ledStatus);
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

      // White "+" polarity label disc
      const labelMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 });
      const label = new THREE.Mesh(new THREE.CircleGeometry(0.05, 16), labelMat);
      label.rotation.x = -Math.PI / 2;
      label.position.set(0, 0.092, 0);
      root.add(label);
      break;
    }

    // ══════════════════════════════════════════════════════════════════════════
    // 9. 2S 7.4V LI-ION BATTERY PACK (Dual 18650 Cells)
    // ══════════════════════════════════════════════════════════════════════════
    case 'battery_7v4': {
      // Dual 18650 Cylinders in Blue PVC Shrink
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

        // Black insulating ring caps on ends
        const capMat = new THREE.MeshStandardMaterial({ color: 0x09090b });
        for (const bx of [-0.121, 0.121]) {
          const cap = new THREE.Mesh(new THREE.CircleGeometry(0.039, 16), capMat);
          cap.rotation.y = bx > 0 ? Math.PI / 2 : -Math.PI / 2;
          cap.position.set(bx, 0.045, bz);
          root.add(cap);
        }
      }

      // Silicone Wire Leads extending out with JST-XH connector
      const redWire = new THREE.Mesh(
        new THREE.CylinderGeometry(0.008, 0.008, 0.12, 8),
        new THREE.MeshStandardMaterial({ color: 0xef4444 })
      );
      redWire.position.set(-0.16, 0.045, -0.04);
      redWire.rotation.z = Math.PI / 3;
      root.add(redWire);

      const blkWire = new THREE.Mesh(
        new THREE.CylinderGeometry(0.008, 0.008, 0.12, 8),
        new THREE.MeshStandardMaterial({ color: 0x09090b })
      );
      blkWire.position.set(-0.16, 0.045, 0.04);
      blkWire.rotation.z = Math.PI / 3;
      root.add(blkWire);
      break;
    }

    // ══════════════════════════════════════════════════════════════════════════
    // 10. DIGITAL MULTIMETER (With Live Display Readout!)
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

      // Rotary Knob
      const knob = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.045, 0.025, 20),
        new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.3 })
      );
      knob.position.set(0, 0.125, 0.06);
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
    // 11. LED (With Realistic Internal Cup & Glowing Point Light!)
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

      // 5mm Optical Diffusion Dome
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.04, 20, 20, 0, Math.PI * 2, 0, Math.PI / 2),
        new THREE.MeshPhysicalMaterial({
          color: isDamaged ? 0x18181b : ledColorHex,
          emissive: isDamaged ? 0x7f1d1d : (isRunning ? ledColorHex : 0x000000),
          emissiveIntensity: isDamaged ? 0.3 : (isRunning ? 3.0 : 0.0),
          transmission: 0.85,
          transparent: true,
          opacity: 0.95,
          roughness: 0.1
        })
      );
      dome.position.y = 0.02;
      root.add(dome);

      // Anode & Cathode Metal Wire Legs
      const legMat = new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.9, roughness: 0.2 });
      for (const lx of [-0.018, 0.018]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.06, 8), legMat);
        leg.position.set(lx, -0.02, 0);
        root.add(leg);
      }

      // Point Light to illuminate table when active
      if (isRunning && !isDamaged) {
        const light = new THREE.PointLight(ledColorHex, 2.0, 1.8);
        light.position.set(0, 0.08, 0);
        root.add(light);
      }
      break;
    }

    // ══════════════════════════════════════════════════════════════════════════
    // 12. THROUGH-HOLE RESISTOR (Authentic 4-Band Color Bands)
    // ══════════════════════════════════════════════════════════════════════════
    case 'resistor': {
      // Ceramic Dog-bone Beige Body
      const bodyMat = new THREE.MeshStandardMaterial({
        color: isDamaged ? 0x18181b : 0xfde68a,
        roughness: 0.5
      });
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.11, 16), bodyMat);
      body.rotation.z = Math.PI / 2;
      body.position.y = 0.035;
      root.add(body);

      // Color Bands (Brown, Black, Orange, Gold for 10kΩ)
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

      // Axial Copper Leads bent 90° into breadboard
      const leadMat = new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.9, roughness: 0.2 });
      for (const lx of [-0.07, 0.07]) {
        const hLead = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.03, 8), leadMat);
        hLead.rotation.z = Math.PI / 2;
        hLead.position.set(lx > 0 ? 0.07 : -0.07, 0.035, 0);
        root.add(hLead);

        const vLead = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.04, 8), leadMat);
        vLead.position.set(lx > 0 ? 0.085 : -0.085, 0.015, 0);
        root.add(vLead);
      }
      break;
    }

    // ══════════════════════════════════════════════════════════════════════════
    // 13. SOLAR PV PANEL (10W Aluminum Framed Monocrystalline)
    // ══════════════════════════════════════════════════════════════════════════
    case 'solar': {
      // Extruded Aluminum Outer Frame
      const frameMat = new THREE.MeshStandardMaterial({
        color: isDamaged ? 0x18181b : 0x475569,
        metalness: 0.85,
        roughness: 0.25
      });
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.04, 0.68), frameMat);
      frame.rotation.x = 0.45;
      frame.position.y = 0.22;
      frame.castShadow = true;
      root.add(frame);

      // Monocrystalline PV Cells Texture
      const pvCanvas = document.createElement('canvas');
      pvCanvas.width = 512;
      pvCanvas.height = 384;
      const pvCtx = pvCanvas.getContext('2d');
      pvCtx.fillStyle = isDamaged ? '#1c1917' : '#041324';
      pvCtx.fillRect(0, 0, 512, 384);

      if (!isDamaged) {
        pvCtx.strokeStyle = '#94a3b8';
        pvCtx.lineWidth = 1.5;
        for (let x = 6; x < 512; x += 48) {
          for (let y = 6; y < 384; y += 60) {
            pvCtx.fillStyle = '#061d36';
            pvCtx.fillRect(x, y, 44, 56);
            // Silver busbars
            pvCtx.fillStyle = '#e2e8f0';
            pvCtx.fillRect(x + 14, y, 2, 56);
            pvCtx.fillRect(x + 28, y, 2, 56);
          }
        }
      }
      const pvTex = new THREE.CanvasTexture(pvCanvas);
      const cells = new THREE.Mesh(
        new THREE.PlaneGeometry(0.82, 0.62),
        new THREE.MeshPhysicalMaterial({ map: pvTex, metalness: 0.8, roughness: 0.15 })
      );
      cells.rotation.x = 0.45;
      cells.position.set(0, 0.245, 0);
      root.add(cells);

      // Angled Back Kickstand
      const standMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7 });
      const stand = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.38, 0.02), standMat);
      stand.position.set(0, 0.15, -0.22);
      stand.rotation.x = -0.55;
      root.add(stand);
      break;
    }

    // ══════════════════════════════════════════════════════════════════════════
    // DEFAULT GENERIC IC / MODULE
    // ══════════════════════════════════════════════════════════════════════════
    default: {
      const modMat = new THREE.MeshStandardMaterial({
        color: isDamaged ? 0x18181b : 0x0f172a,
        roughness: 0.35
      });
      const mod = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, 0.18), modMat);
      mod.position.y = 0.025;
      mod.castShadow = true;
      root.add(mod);
      break;
    }
  }

  return root;
}
