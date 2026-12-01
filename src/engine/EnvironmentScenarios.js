import * as THREE from 'three';
import {
  createAsphaltMaterial,
  createConcreteMaterial,
  createSoilMaterial,
  createGrassMaterial,
  createMetalMaterial,
  createWoodMaterial,
  createSolarPanelMaterial,
  createWaterMaterial
} from './PBRMaterials';

/**
 * Builds modular, realistic 3D PBR environment scenarios
 * Supported: 'classroom' | 'house' | 'farm' | 'factory' | 'road'
 */
export function buildEnvironmentScenario(sceneType = 'classroom', { isWet = false, soilMoisture = 35 } = {}) {
  const group = new THREE.Group();

  switch (sceneType) {
    case 'house':
      buildSmartHomeScene(group);
      break;
    case 'farm':
      buildSmartFarmScene(group, soilMoisture);
      break;
    case 'factory':
      buildFactoryScene(group);
      break;
    case 'road':
      buildSmartRoadScene(group, isWet);
      break;
    case 'classroom':
    default:
      buildClassroomLabScene(group);
      break;
  }

  return group;
}

/**
 * Helper: Creates a crisp procedural CanvasTexture sign / screen / poster
 */
function createCanvasTexture(width, height, drawFn) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, width, height);
  return new THREE.CanvasTexture(canvas);
}

/**
 * Helper: Adds a realistic potted indoor/outdoor plant
 */
function addPottedPlant(group, x, z, scale = 1.0, potColor = 0xb45309) {
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24 * scale, 0.18 * scale, 0.42 * scale, 14),
    new THREE.MeshStandardMaterial({ color: potColor, roughness: 0.75 })
  );
  pot.position.set(x, 0.21 * scale, z);
  pot.castShadow = true;
  group.add(pot);

  const soil = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22 * scale, 0.22 * scale, 0.04 * scale, 12),
    new THREE.MeshStandardMaterial({ color: 0x3f2e21, roughness: 0.95 })
  );
  soil.position.set(x, 0.41 * scale, z);
  group.add(soil);

  const leafMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.55 });
  const leafOffsets = [
    [0, 0.72, 0, 0.26],
    [-0.16, 0.64, 0.14, 0.2],
    [0.16, 0.68, -0.12, 0.22],
    [0.12, 0.58, 0.16, 0.18],
    [-0.14, 0.60, -0.15, 0.19]
  ];
  leafOffsets.forEach(([lx, ly, lz, r]) => {
    const leaf = new THREE.Mesh(new THREE.DodecahedronGeometry(r * scale, 1), leafMat);
    leaf.position.set(x + lx * scale, ly * scale, z + lz * scale);
    leaf.castShadow = true;
    group.add(leaf);
  });
}

/**
 * Helper: Adds a ceiling slab with central glass skylight frame so daylight still enters
 */
function addRoofWithSkylight(group, {
  width,
  depth,
  centerZ,
  ceilingY,
  ceilingColor = 0xe2e8f0,
  beamColor = 0x334155,
  skylightW = 6.0,
  skylightD = 4.0,
  skylightZ = -1.0,
  pitchedPeakHeight = 1.6,
  exteriorRoofColor = 0x334155
}) {
  const ceilMat = new THREE.MeshStandardMaterial({
    color: ceilingColor,
    roughness: 0.8,
    metalness: 0.05,
    side: THREE.DoubleSide
  });
  const beamMat = new THREE.MeshStandardMaterial({ color: beamColor, roughness: 0.45, metalness: 0.35 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xdbeafe,
    transparent: true,
    opacity: 0.38,
    roughness: 0.08,
    metalness: 0.1,
    side: THREE.DoubleSide
  });

  const minZ = centerZ - depth / 2;
  const maxZ = centerZ + depth / 2;
  const skyMinZ = skylightZ - skylightD / 2;
  const skyMaxZ = skylightZ + skylightD / 2;

  // Back ceiling section (behind skylight)
  if (skyMinZ > minZ) {
    const dBack = skyMinZ - minZ;
    const mBack = new THREE.Mesh(new THREE.BoxGeometry(width, 0.18, dBack), ceilMat);
    mBack.position.set(0, ceilingY, minZ + dBack / 2);
    mBack.receiveShadow = true;
    group.add(mBack);
  }
  // Front ceiling section (in front of skylight)
  if (maxZ > skyMaxZ) {
    const dFront = maxZ - skyMaxZ;
    const mFront = new THREE.Mesh(new THREE.BoxGeometry(width, 0.18, dFront), ceilMat);
    mFront.position.set(0, ceilingY, skyMaxZ + dFront / 2);
    mFront.receiveShadow = true;
    group.add(mFront);
  }
  // Left & Right ceiling sections flanking skylight
  const sideW = (width - skylightW) / 2;
  if (sideW > 0.1) {
    for (const sx of [-(skylightW / 2 + sideW / 2), skylightW / 2 + sideW / 2]) {
      const mSide = new THREE.Mesh(new THREE.BoxGeometry(sideW, 0.18, skylightD), ceilMat);
      mSide.position.set(sx, ceilingY, skylightZ);
      mSide.receiveShadow = true;
      group.add(mSide);
    }
  }

  // Skylight frame & glass mullions
  const frameThick = 0.22;
  for (const fx of [-skylightW / 2, 0, skylightW / 2]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.14, frameThick, skylightD), beamMat);
    bar.position.set(fx, ceilingY, skylightZ);
    group.add(bar);
  }
  for (const fz of [skyMinZ, skylightZ, skyMaxZ]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(skylightW, frameThick, 0.14), beamMat);
    bar.position.set(0, ceilingY, fz);
    group.add(bar);
  }
  const skyGlass = new THREE.Mesh(new THREE.PlaneGeometry(skylightW - 0.1, skylightD - 0.1), glassMat);
  skyGlass.rotation.x = -Math.PI / 2;
  skyGlass.position.set(0, ceilingY + 0.04, skylightZ);
  group.add(skyGlass);

  // Structural cross beams underneath ceiling
  const beamStep = depth / 5;
  for (let i = 1; i <= 4; i++) {
    const bz = minZ + i * beamStep;
    if (Math.abs(bz - skylightZ) < skylightD * 0.45) continue;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(width - 0.4, 0.26, 0.24), beamMat);
    beam.position.set(0, ceilingY - 0.18, bz);
    group.add(beam);
  }

  // Exterior pitched rooftop cap above ceiling (visible from outside / angled views)
  if (pitchedPeakHeight > 0) {
    const roofMat = new THREE.MeshStandardMaterial({
      color: exteriorRoofColor,
      roughness: 0.7,
      metalness: 0.2,
      side: THREE.DoubleSide
    });
    const halfW = width / 2 + 0.4;
    const slopeLen = Math.hypot(halfW, pitchedPeakHeight);
    const angle = Math.atan2(pitchedPeakHeight, halfW);

    // Leave central skylight opening clear on the exterior roof too by placing front/back roof bands
    const bandBackD = Math.max(1, skyMinZ - minZ + 0.3);
    const bandFrontD = Math.max(1, maxZ - skyMaxZ + 0.3);
    const bands = [
      { z: minZ + bandBackD / 2 - 0.15, d: bandBackD },
      { z: skyMaxZ + bandFrontD / 2 - 0.15, d: bandFrontD }
    ];
    bands.forEach((b) => {
      const leftSlope = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.14, b.d), roofMat);
      leftSlope.position.set(-halfW / 2, ceilingY + pitchedPeakHeight / 2 + 0.12, b.z);
      leftSlope.rotation.z = angle;
      group.add(leftSlope);

      const rightSlope = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.14, b.d), roofMat);
      rightSlope.position.set(halfW / 2, ceilingY + pitchedPeakHeight / 2 + 0.12, b.z);
      rightSlope.rotation.z = -angle;
      group.add(rightSlope);
    });

    // Ridge beam
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, depth + 0.6), beamMat);
    ridge.position.set(0, ceilingY + pitchedPeakHeight + 0.15, centerZ);
    group.add(ridge);
  }
}

/**
 * 1. HIGH-TECH ELECTRONICS LABORATORY (CLASSROOM)
 * Enclosed realistic classroom with 4 walls, rooftop/ceiling + skylight, student benches, projector & lab props
 */
function buildClassroomLabScene(group) {
  // Polished Lab Floor with Beveled Border
  const floorGeo = new THREE.PlaneGeometry(36, 26);
  const floorMat = createConcreteMaterial();
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  // Decorative border inlay
  const borderMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.25, metalness: 0.6 });
  for (const bx of [-17.8, 17.8]) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.05, 26), borderMat);
    curb.position.set(bx, 0.025, 0);
    group.add(curb);
  }
  for (const bz of [-12.8, 12.8]) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(36, 0.05, 0.3), borderMat);
    curb.position.set(0, 0.025, bz);
    group.add(curb);
  }

  // ── Realistic Laboratory Walls (All 4 Sides) ──
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0, // Clean bright acoustic classroom wall
    roughness: 0.72,
    metalness: 0.05
  });
  const lowerDadoMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.6 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.4 });

  // 1. Back Wall (behind whiteboard)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(36, 7.5, 0.3), wallMat);
  backWall.position.set(0, 3.75, -11.5);
  backWall.receiveShadow = true;
  group.add(backWall);

  const backBaseboard = new THREE.Mesh(new THREE.BoxGeometry(36, 0.32, 0.36), trimMat);
  backBaseboard.position.set(0, 0.16, -11.45);
  group.add(backBaseboard);

  // 2. Front Wall (behind player at z = 10.5) with Glass Double Entry Door & EXIT sign
  const frontWallLeft = new THREE.Mesh(new THREE.BoxGeometry(15.2, 7.5, 0.3), wallMat);
  frontWallLeft.position.set(-10.4, 3.75, 10.5);
  group.add(frontWallLeft);

  const frontWallRight = new THREE.Mesh(new THREE.BoxGeometry(15.2, 7.5, 0.3), wallMat);
  frontWallRight.position.set(10.4, 3.75, 10.5);
  group.add(frontWallRight);

  const frontWallHeader = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.3, 0.3), wallMat);
  frontWallHeader.position.set(0, 5.85, 10.5);
  group.add(frontWallHeader);

  // Double Entry Doors
  const doorWoodMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.45, metalness: 0.2 });
  const doorGlassMat = new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.5, roughness: 0.1 });
  for (const dx of [-1.35, 1.35]) {
    const door = new THREE.Mesh(new THREE.BoxGeometry(2.6, 4.1, 0.1), doorWoodMat);
    door.position.set(dx, 2.05, 10.5);
    group.add(door);

    const doorWin = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.8, 0.12), doorGlassMat);
    doorWin.position.set(dx, 2.6, 10.5);
    group.add(doorWin);

    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.55, 0.18), trimMat);
    handle.position.set(dx > 0 ? dx - 0.95 : dx + 0.95, 1.6, 10.42);
    group.add(handle);
  }

  // Illuminated Green EXIT Sign above door
  const exitTex = createCanvasTexture(256, 96, (ctx) => {
    ctx.fillStyle = '#064e3b';
    ctx.fillRect(0, 0, 256, 96);
    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, 244, 84);
    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 52px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('EXIT', 128, 66);
  });
  const exitSign = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.42, 0.12),
    new THREE.MeshBasicMaterial({ map: exitTex })
  );
  exitSign.position.set(0, 4.5, 10.3);
  group.add(exitSign);

  // 3. Left Side Wall with 3 Multi-Pane Architectural Windows
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 7.5, 22.4), wallMat);
  leftWall.position.set(-17.85, 3.75, -0.5);
  leftWall.receiveShadow = true;
  group.add(leftWall);

  const leftBaseboard = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.32, 22.4), trimMat);
  leftBaseboard.position.set(-17.8, 0.16, -0.5);
  group.add(leftBaseboard);

  const windowFrameMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.2, metalness: 0.8 });
  const windowGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.55,
    roughness: 0.1,
    transmission: 0.85
  });

  for (const wz of [-7, -1, 5]) {
    const winFrame = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.6, 3.8), windowFrameMat);
    winFrame.position.set(-17.68, 4.0, wz);
    group.add(winFrame);

    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.04, 3.4, 3.6), windowGlassMat);
    glass.position.set(-17.68, 4.0, wz);
    group.add(glass);

    const sill = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 4.0), trimMat);
    sill.position.set(-17.62, 2.15, wz);
    group.add(sill);
  }

  // 4. Right Side Wall with Equipment Racks & Posters
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 7.5, 22.4), wallMat);
  rightWall.position.set(17.85, 3.75, -0.5);
  rightWall.receiveShadow = true;
  group.add(rightWall);

  const rightBaseboard = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.32, 22.4), trimMat);
  rightBaseboard.position.set(17.8, 0.16, -0.5);
  group.add(rightBaseboard);

  // Subtle Lower Wall Dado Strip along perimeter
  const dadoBack = new THREE.Mesh(new THREE.BoxGeometry(35.4, 1.3, 0.06), lowerDadoMat);
  dadoBack.position.set(0, 0.8, -11.32);
  group.add(dadoBack);

  // ── Classroom Rooftop / Acoustic Ceiling + Central Glass Skylight + LED Panels ──
  addRoofWithSkylight(group, {
    width: 36,
    depth: 22.4,
    centerZ: -0.5,
    ceilingY: 7.5,
    ceilingColor: 0xf1f5f9,
    beamColor: 0x475569,
    skylightW: 7.5,
    skylightD: 4.5,
    skylightZ: -0.5,
    pitchedPeakHeight: 1.8,
    exteriorRoofColor: 0x475569
  });

  // Recessed LED Ceiling Troffer Lights + Real Interior Illumination
  const ledPanelMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xf8fafc,
    emissiveIntensity: 1.4,
    roughness: 0.2
  });
  for (const lx of [-10, 0, 10]) {
    for (const lz of [-7.2, 5.2]) {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 1.1), ledPanelMat);
      panel.position.set(lx, 7.36, lz);
      group.add(panel);
    }
  }
  for (const lz of [-6.0, 4.0]) {
    const roomLight = new THREE.PointLight(0xf8fafc, 1.7, 28, 1.2);
    roomLight.position.set(0, 6.9, lz);
    group.add(roomLight);
  }

  // Ceiling-Mounted Projector & HVAC Air Duct
  const steelMat = createMetalMaterial({ type: 'steel', roughness: 0.35 });
  const projPole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.1, 10), steelMat);
  projPole.position.set(0, 6.9, -4.8);
  group.add(projPole);

  const projBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.65, 0.22, 0.55),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 })
  );
  projBody.position.set(0, 6.3, -4.8);
  group.add(projBody);

  const projLens = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 0.12, 14),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x38bdf8, emissiveIntensity: 0.6 })
  );
  projLens.rotation.x = Math.PI / 2;
  projLens.position.set(0, 6.3, -5.12);
  group.add(projLens);

  // Silver HVAC Ventilation Duct running along left ceiling
  const hvacDuct = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.55, 20), steelMat);
  hvacDuct.position.set(-15.5, 6.95, -0.5);
  group.add(hvacDuct);

  // ── Laboratory Tool & Component Storage Rack on Right Wall ──
  const rackMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.3 });
  const toolRack = new THREE.Mesh(new THREE.BoxGeometry(0.7, 5.0, 7.5), rackMat);
  toolRack.position.set(17.35, 2.5, -2);
  toolRack.castShadow = true;
  group.add(toolRack);

  const binColors = [0x0284c7, 0x10b981, 0xf59e0b, 0xef4444];
  for (let r = 0; r < 4; r++) {
    for (let c = -3; c <= 3; c++) {
      const bin = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.35, 0.85),
        new THREE.MeshStandardMaterial({ color: binColors[(r + c + 4) % 4], roughness: 0.4 })
      );
      bin.position.set(16.95, 1.2 + r * 0.9, -2 + c * 1.0);
      group.add(bin);
    }
  }

  // ── Engineering Whiteboard + Wall Clock + Educational Posters on Back Wall ──
  const wbCanvasTex = createCanvasTexture(1024, 384, (ctx) => {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 1024, 384);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, 1008, 368);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 36px monospace';
    ctx.fillText('PIVOT ELECTRONICS LAB // CLASSROOM', 35, 60);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '22px monospace';
    ctx.fillText('• Cyber-Physical Twin • Solar Insolation • Sensor Transduction', 35, 110);
    ctx.fillText('• Hardware-in-the-Loop • Drag-and-Drop Breadboard Prototyping', 35, 145);
    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(40, 240); ctx.lineTo(160, 240);
    ctx.lineTo(160, 200); ctx.lineTo(340, 200);
    ctx.lineTo(340, 240); ctx.lineTo(480, 240);
    ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('PV+ ---> [MPPT CHARGE CONTROLLER] ---> [LOAD & SENSORS] ---> GND', 40, 310);
  });
  const wbBoard = new THREE.Mesh(
    new THREE.BoxGeometry(13.6, 4.1, 0.08),
    new THREE.MeshBasicMaterial({ map: wbCanvasTex })
  );
  wbBoard.position.set(0, 4.0, -11.3);
  group.add(wbBoard);

  // Wall Clock above whiteboard
  const clockTex = createCanvasTexture(256, 256, (ctx) => {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(128, 128, 120, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.fillRect(124 + Math.sin(a) * 95, 124 - Math.cos(a) * 95, 8, 8);
    }
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(128, 128); ctx.lineTo(128, 60);
    ctx.moveTo(128, 128); ctx.lineTo(182, 150);
    ctx.stroke();
    ctx.strokeStyle = '#16a34a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(128, 128); ctx.lineTo(80, 72);
    ctx.stroke();
  });
  const wallClock = new THREE.Mesh(
    new THREE.CylinderGeometry(0.48, 0.48, 0.08, 24),
    new THREE.MeshStandardMaterial({ map: clockTex, roughness: 0.3 })
  );
  wallClock.rotation.x = Math.PI / 2;
  wallClock.position.set(0, 6.55, -11.3);
  group.add(wallClock);

  // Educational Lab Posters flanking the whiteboard
  const posterSpecs = [
    {
      x: -10.8,
      title: 'LAB SAFETY & ESD',
      lines: ['1. Wear ESD Wrist Strap', '2. Check Polarity +/-', '3. Max Supply: 24V DC', '4. Report Shorts Early'],
      accent: '#16a34a'
    },
    {
      x: 10.8,
      title: 'OHM & KIRCHHOFF',
      lines: ['V = I × R', 'P = V × I', 'Σ I_in = Σ I_out', 'Σ V_loop = 0'],
      accent: '#0284c7'
    }
  ];
  posterSpecs.forEach((p) => {
    const pTex = createCanvasTexture(384, 512, (ctx) => {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, 384, 512);
      ctx.fillStyle = p.accent;
      ctx.fillRect(0, 0, 384, 86);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 30px sans-serif';
      ctx.fillText(p.title, 24, 54);
      ctx.fillStyle = '#1e293b';
      ctx.font = 'bold 26px monospace';
      p.lines.forEach((line, idx) => {
        ctx.fillText(line, 26, 155 + idx * 72);
      });
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 8;
      ctx.strokeRect(4, 4, 376, 504);
    });
    const poster = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 3.2, 0.06),
      new THREE.MeshBasicMaterial({ map: pTex })
    );
    poster.position.set(p.x, 4.1, -11.3);
    group.add(poster);
  });

  // ── Electrical Breaker Box (Back Left) & Fire Extinguisher + First Aid (Front Right) ──
  const breakerBox = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 1.5, 0.25),
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.4, metalness: 0.5 })
  );
  breakerBox.position.set(-15.0, 2.8, -11.25);
  group.add(breakerBox);

  const extinguisher = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.72, 14),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.3, metalness: 0.3 })
  );
  extinguisher.position.set(14.5, 1.2, 10.15);
  extinguisher.castShadow = true;
  group.add(extinguisher);

  const firstAid = new THREE.Mesh(
    new THREE.BoxGeometry(0.65, 0.55, 0.18),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 })
  );
  firstAid.position.set(12.8, 2.1, 10.22);
  group.add(firstAid);

  const firstAidCross = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.08, 0.2),
    new THREE.MeshBasicMaterial({ color: 0x16a34a })
  );
  firstAidCross.position.set(12.8, 2.1, 10.22);
  group.add(firstAidCross);
  const firstAidCrossV = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.28, 0.2),
    new THREE.MeshBasicMaterial({ color: 0x16a34a })
  );
  firstAidCrossV.position.set(12.8, 2.1, 10.22);
  group.add(firstAidCrossV);

  // ── Instructor Podium (Front-Left of Whiteboard) ──
  const deskMat = createWoodMaterial();
  const legMat = createMetalMaterial({ type: 'steel', roughness: 0.35 });

  const podium = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.15, 0.9), deskMat);
  podium.position.set(-5.2, 0.575, -8.2);
  podium.castShadow = true;
  group.add(podium);

  const laptopBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.03, 0.32),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.6, roughness: 0.3 })
  );
  laptopBase.position.set(-5.2, 1.17, -8.15);
  group.add(laptopBase);
  const laptopScreen = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.3, 0.02),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x0284c7, emissiveIntensity: 0.45 })
  );
  laptopScreen.position.set(-5.2, 1.32, -8.32);
  laptopScreen.rotation.x = -0.2;
  group.add(laptopScreen);

  // ── Realistic Student Lab Workstations (4 benches on left & right, leaving central player zone open) ──
  const stoolMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
  const benchPositions = [
    [-8.5, -6.5],
    [8.5, -6.5],
    [-9.5, -2.0],
    [9.5, -2.0]
  ];

  benchPositions.forEach(([dx, dz]) => {
    const studentDesk = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.08, 1.4), deskMat);
    studentDesk.position.set(dx, 0.85, dz);
    studentDesk.castShadow = true;
    studentDesk.receiveShadow = true;
    group.add(studentDesk);

    for (const [lx, lz] of [[-1.6, -0.5], [1.6, -0.5], [-1.6, 0.5], [1.6, 0.5]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.85, 12), legMat);
      leg.position.set(dx + lx, 0.425, dz + lz);
      group.add(leg);
    }

    // Lab stools behind each desk
    for (const sx of [-0.9, 0.9]) {
      const stoolSeat = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 16), stoolMat);
      stoolSeat.position.set(dx + sx, 0.58, dz + 1.05);
      stoolSeat.castShadow = true;
      group.add(stoolSeat);

      const stoolLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.16, 0.56, 12), legMat);
      stoolLeg.position.set(dx + sx, 0.28, dz + 1.05);
      group.add(stoolLeg);
    }

    // Mini Oscilloscope unit
    const oscBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.52, 0.32, 0.35),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 })
    );
    oscBody.position.set(dx - 1.0, 1.05, dz - 0.15);
    group.add(oscBody);

    const oscScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.26, 0.18),
      new THREE.MeshBasicMaterial({ color: 0x16a34a })
    );
    oscScreen.position.set(dx - 1.0, 1.06, dz + 0.03);
    group.add(oscScreen);

    // Benchtop DC Power Supply
    const psuBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.28, 0.32),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.35 })
    );
    psuBody.position.set(dx + 0.2, 1.03, dz - 0.15);
    group.add(psuBody);

    const psuLed = new THREE.Mesh(
      new THREE.PlaneGeometry(0.18, 0.08),
      new THREE.MeshBasicMaterial({ color: 0xef4444 })
    );
    psuLed.position.set(dx + 0.2, 1.08, dz + 0.015);
    group.add(psuLed);

    // Soldering Iron Stand
    const solderBase = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.08, 0.24),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4 })
    );
    solderBase.position.set(dx + 1.1, 0.93, dz);
    group.add(solderBase);
  });

  // Indoor Potted Plants by sunlit left windows & corner bin
  addPottedPlant(group, -16.4, -4.0, 1.25);
  addPottedPlant(group, -16.4, 2.2, 1.15);
}

/**
 * 2. SMART HOME & LIVING ROOM STUDIO
 * Complete contemporary smart home with 4 walls, pitched rooftop/ceiling + skylight, sofa, kitchenette & decor
 */
function buildSmartHomeScene(group) {
  // Hardwood Parquet Living Room Floor Platform
  const floorGeo = new THREE.PlaneGeometry(32, 24);
  const floorMat = createWoodMaterial();
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  // ── Realistic Living Room Walls (Height 7.4m for comfortable Orbit headroom) ──
  const homeWallMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.72 });
  const accentWallMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.68 });
  const woodSlatMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.4 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35 });

  // 1. Back Wall with Architectural Walnut Slats
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(32, 7.4, 0.3), accentWallMat);
  backWall.position.set(0, 3.7, -10.5);
  backWall.receiveShadow = true;
  group.add(backWall);

  for (let sx = -6.5; sx <= 6.5; sx += 0.36) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.12, 6.2, 0.06), woodSlatMat);
    slat.position.set(sx, 3.3, -10.32);
    group.add(slat);
  }

  // Smart Home Central Touchscreen Dashboard on Back Wall (Detailed UI Canvas)
  const smartDashTex = createCanvasTexture(512, 320, (ctx) => {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 512, 320);
    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 496, 304);
    ctx.fillStyle = '#22c55e';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('SMART HOME ENERGY HUB', 28, 52);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '24px monospace';
    ctx.fillText('INDOOR TEMP : 24.2 °C', 32, 118);
    ctx.fillText('SOLAR ROOF  : 88% CHARGED', 32, 162);
    ctx.fillText('GRID LOAD   : 0.42 kW', 32, 206);
    ctx.fillStyle = '#4ade80';
    ctx.fillText('● SECURITY ARMED   ● HVAC ECO', 32, 268);
  });
  const dashScreen = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 1.6, 0.08),
    new THREE.MeshBasicMaterial({ map: smartDashTex })
  );
  dashScreen.position.set(0, 3.6, -10.22);
  group.add(dashScreen);

  // 2. Front Entry Wall (z = 9.5) with Walnut Front Door, Window & Welcome Mat
  const frontWallL = new THREE.Mesh(new THREE.BoxGeometry(13.5, 7.4, 0.3), homeWallMat);
  frontWallL.position.set(-9.25, 3.7, 9.5);
  group.add(frontWallL);

  const frontWallR = new THREE.Mesh(new THREE.BoxGeometry(13.5, 7.4, 0.3), homeWallMat);
  frontWallR.position.set(9.25, 3.7, 9.5);
  group.add(frontWallR);

  const frontWallTop = new THREE.Mesh(new THREE.BoxGeometry(5.0, 3.2, 0.3), homeWallMat);
  frontWallTop.position.set(0, 5.8, 9.5);
  group.add(frontWallTop);

  const frontDoor = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 4.1, 0.14),
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.45 })
  );
  frontDoor.position.set(0, 2.05, 9.5);
  group.add(frontDoor);

  const doorKnob = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 12, 12),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.8, roughness: 0.2 })
  );
  doorKnob.position.set(0.9, 1.65, 9.38);
  group.add(doorKnob);

  const welcomeMat = new THREE.Mesh(
    new THREE.BoxGeometry(2.0, 0.03, 1.0),
    new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.95 })
  );
  welcomeMat.position.set(0, 0.02, 8.6);
  group.add(welcomeMat);

  // 3. Left Side Wall with Floor-to-Ceiling Panoramic Patio Window Doors
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 7.4, 20.4), homeWallMat);
  leftWall.position.set(-15.85, 3.7, -0.5);
  leftWall.receiveShadow = true;
  group.add(leftWall);

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.45,
    roughness: 0.08,
    transmission: 0.9
  });
  const windowFrameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.2, metalness: 0.8 });

  for (const pz of [-5, 2]) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.12, 5.2, 5.5), windowFrameMat);
    frame.position.set(-15.7, 3.0, pz);
    group.add(frame);

    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.04, 5.0, 5.3), glassMat);
    glass.position.set(-15.7, 3.0, pz);
    group.add(glass);
  }

  // 4. Right Side Wall with Decorated Floating Oak Bookshelves
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 7.4, 20.4), homeWallMat);
  rightWall.position.set(15.85, 3.7, -0.5);
  rightWall.receiveShadow = true;
  group.add(rightWall);

  const bookColors = [0x0284c7, 0x16a34a, 0xd97706, 0x64748b, 0xb91c1c];
  for (const sy of [2.2, 3.4, 4.6]) {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.08, 6.0), woodSlatMat);
    shelf.position.set(15.4, sy, -2);
    shelf.castShadow = true;
    group.add(shelf);

    // Populate each shelf with books & smart home gadgets
    for (let bi = 0; bi < 6; bi++) {
      const book = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.42 + (bi % 2) * 0.08, 0.14),
        new THREE.MeshStandardMaterial({ color: bookColors[(bi + Math.round(sy)) % bookColors.length], roughness: 0.6 })
      );
      book.position.set(15.35, sy + 0.25, -4.1 + bi * 0.22);
      group.add(book);
    }
  }

  // Smart Wi-Fi Router on middle shelf
  const routerBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, 0.08, 0.42),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3 })
  );
  routerBody.position.set(15.35, 3.48, -0.5);
  group.add(routerBody);
  const routerLed = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.03, 0.12),
    new THREE.MeshBasicMaterial({ color: 0x22c55e })
  );
  routerLed.position.set(15.19, 3.48, -0.5);
  group.add(routerLed);

  // ── Residential Rooftop / Ceiling + Walnut Timber Beams + Skylight + Ceiling Fan ──
  addRoofWithSkylight(group, {
    width: 32,
    depth: 20.4,
    centerZ: -0.5,
    ceilingY: 7.4,
    ceilingColor: 0xf8fafc,
    beamColor: 0x78350f,
    skylightW: 5.5,
    skylightD: 3.8,
    skylightZ: -0.5,
    pitchedPeakHeight: 2.2,
    exteriorRoofColor: 0x7c2d12 // Warm terracotta/slate house rooftop shingles
  });

  // Recessed warm ceiling downlights + central living-room illumination
  const bulbGlowMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });
  for (const lx of [-9, 9]) {
    for (const lz of [-6, 4.5]) {
      const spot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.05, 16), bulbGlowMat);
      spot.position.set(lx, 7.28, lz);
      group.add(spot);
    }
  }
  const homeLightA = new THREE.PointLight(0xfffbeb, 1.6, 24, 1.2);
  homeLightA.position.set(-4, 6.8, -4.5);
  group.add(homeLightA);

  const homeLightB = new THREE.PointLight(0xfffbeb, 1.5, 24, 1.2);
  homeLightB.position.set(5, 6.8, 3.5);
  group.add(homeLightB);

  // Modern Ceiling Fan mounted over Living Area
  const fanHub = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.25, 16), trimMat);
  fanHub.position.set(6.5, 6.95, -5.5);
  group.add(fanHub);
  for (let i = 0; i < 4; i++) {
    const bladePivot = new THREE.Group();
    bladePivot.position.set(6.5, 6.9, -5.5);
    bladePivot.rotation.y = (i * Math.PI) / 2;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.03, 1.15), woodSlatMat);
    blade.position.set(0, 0, 0.65);
    bladePivot.add(blade);
    group.add(bladePivot);
  }

  // ── Cozy Contemporary Area Rug & Sofa + Coffee Table (Right-Back Living Area) ──
  const rugMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 });
  const rug = new THREE.Mesh(new THREE.CircleGeometry(4.2, 32), rugMat);
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(6.5, 0.015, -5.2);
  rug.receiveShadow = true;
  group.add(rug);

  const sofaMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.78 });
  const pillowMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.7 });

  // Sofa main seat & backrest
  const sofaSeat = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.45, 1.35), sofaMat);
  sofaSeat.position.set(7.5, 0.35, -7.2);
  sofaSeat.castShadow = true;
  group.add(sofaSeat);

  const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.9, 0.28), sofaMat);
  sofaBack.position.set(7.5, 0.8, -7.75);
  sofaBack.castShadow = true;
  group.add(sofaBack);

  const sofaChaise = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.45, 2.5), sofaMat);
  sofaChaise.position.set(8.92, 0.35, -5.95);
  sofaChaise.castShadow = true;
  group.add(sofaChaise);

  for (const px of [6.1, 7.5, 8.8]) {
    const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.42, 0.18), pillowMat);
    pillow.position.set(px, 0.72, -7.45);
    pillow.rotation.x = 0.2;
    group.add(pillow);
  }

  // Wooden Coffee Table + Ceramic Mug
  const coffeeTop = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.08, 1.15), woodSlatMat);
  coffeeTop.position.set(6.8, 0.46, -5.0);
  coffeeTop.castShadow = true;
  group.add(coffeeTop);
  for (const [lx, lz] of [[-0.85, -0.45], [0.85, -0.45], [-0.85, 0.45], [0.85, 0.45]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.42, 10), trimMat);
    leg.position.set(6.8 + lx, 0.21, -5.0 + lz);
    group.add(leg);
  }
  const mug = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.055, 0.12, 12),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 })
  );
  mug.position.set(6.4, 0.56, -4.9);
  group.add(mug);

  // Modern Minimalist Lounge Chair & Architectural Floor Lamp
  const chairMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.65 });
  const chairSeat = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.25, 1.2), chairMat);
  chairSeat.position.set(4.5, 0.4, -2.5);
  chairSeat.castShadow = true;
  group.add(chairSeat);

  const chairBack = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.8, 0.2), chairMat);
  chairBack.position.set(4.5, 0.8, -3.0);
  chairBack.castShadow = true;
  group.add(chairBack);

  const lampPoleMat = createMetalMaterial({ type: 'steel', roughness: 0.2 });
  const lampPole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.8, 12), lampPoleMat);
  lampPole.position.set(5.5, 1.4, -3.8);
  lampPole.castShadow = true;
  group.add(lampPole);

  const shade = new THREE.Mesh(
    new THREE.ConeGeometry(0.35, 0.4, 16, 1, true),
    new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.4, side: THREE.DoubleSide })
  );
  shade.position.set(5.5, 2.7, -3.8);
  group.add(shade);

  const lampLight = new THREE.PointLight(0xfef08a, 1.8, 8.0, 1.5);
  lampLight.position.set(5.5, 2.6, -3.8);
  group.add(lampLight);

  // ── Smart Kitchenette Corner (Back-Left) ──
  const counterMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 });
  const cabinetMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 });
  const steelApplianceMat = createMetalMaterial({ type: 'aluminum', roughness: 0.25 });

  const kitchenCounter = new THREE.Mesh(new THREE.BoxGeometry(5.4, 1.0, 1.2), cabinetMat);
  kitchenCounter.position.set(-10.2, 0.5, -9.6);
  kitchenCounter.castShadow = true;
  group.add(kitchenCounter);

  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.08, 1.28), counterMat);
  counterTop.position.set(-10.2, 1.04, -9.6);
  group.add(counterTop);

  // Upper Kitchen Cabinets
  const upperCab = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.4, 0.7), cabinetMat);
  upperCab.position.set(-10.2, 3.8, -9.9);
  group.add(upperCab);

  // Smart Stainless Fridge
  const fridge = new THREE.Mesh(new THREE.BoxGeometry(1.3, 3.2, 1.2), steelApplianceMat);
  fridge.position.set(-14.0, 1.6, -9.6);
  fridge.castShadow = true;
  group.add(fridge);
  const fridgeScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.45, 0.65),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  );
  fridgeScreen.position.set(-14.0, 2.1, -8.98);
  group.add(fridgeScreen);

  // Coffee Maker on Counter
  const coffeeMaker = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.55, 0.42),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3 })
  );
  coffeeMaker.position.set(-8.6, 1.35, -9.5);
  group.add(coffeeMaker);

  // Robot Vacuum Cleaner docked by right wall
  const robovac = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.32, 0.1, 20),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.3 })
  );
  robovac.position.set(14.7, 0.06, 4.8);
  group.add(robovac);
  const vacLed = new THREE.Mesh(
    new THREE.SphereGeometry(0.03, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0x22c55e })
  );
  vacLed.position.set(14.7, 0.12, 4.8);
  group.add(vacLed);

  // Potted Indoor Plants & Framed Wall Art
  addPottedPlant(group, -14.4, -2.0, 1.4, 0xd97706);
  addPottedPlant(group, -14.4, 4.5, 1.2, 0x94a3b8);

  const artTex = createCanvasTexture(256, 192, (ctx) => {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 256, 192);
    ctx.fillStyle = '#86efac';
    ctx.beginPath(); ctx.arc(90, 96, 54, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(130, 56, 86, 86);
  });
  const wallArt = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 1.6, 2.2),
    new THREE.MeshBasicMaterial({ map: artTex })
  );
  wallArt.position.set(15.65, 3.8, 4.2);
  group.add(wallArt);
}

/**
 * 3. SMART AGRICULTURAL FARM & AUTOMATED IRRIGATION
 */
function buildSmartFarmScene(group, soilMoisture = 35) {
  const soilMat = createSoilMaterial({ moisture: soilMoisture / 100 });
  const groundGeo = new THREE.PlaneGeometry(60, 60);
  const ground = new THREE.Mesh(groundGeo, soilMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  const grassMat = createGrassMaterial();
  const pasture = new THREE.Mesh(new THREE.RingGeometry(18, 45, 32), grassMat);
  pasture.rotation.x = -Math.PI / 2;
  pasture.position.y = 0.01;
  pasture.receiveShadow = true;
  group.add(pasture);

  const cropGeo = new THREE.ConeGeometry(0.25, 0.8, 8);
  const cropMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.6 });
  for (let row = -3; row <= 3; row++) {
    for (let c = -8; c <= 8; c++) {
      const plant = new THREE.Mesh(cropGeo, cropMat);
      plant.position.set(row * 2.2, 0.4, -6 + c * 1.4);
      plant.castShadow = true;
      group.add(plant);
    }
  }

  const furrowGeo = new THREE.BoxGeometry(1.2, 0.15, 24);
  const waterMat = createWaterMaterial();
  const waterChannel = new THREE.Mesh(furrowGeo, waterMat);
  waterChannel.position.set(0, 0.05, 0);
  waterChannel.receiveShadow = true;
  group.add(waterChannel);

  const pumpMat = createMetalMaterial({ type: 'steel' });
  const pumpBase = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.45, 0.9, 16), pumpMat);
  pumpBase.position.set(2.4, 0.45, -2);
  pumpBase.castShadow = true;
  group.add(pumpBase);

  const pipeMat = createMetalMaterial({ type: 'copper' });
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.2, 12), pipeMat);
  pipe.rotation.z = Math.PI / 2;
  pipe.position.set(1.2, 0.6, -2);
  pipe.castShadow = true;
  group.add(pipe);
}

/**
 * 4. INDUSTRIAL AUTOMATION & PCB CIRCUIT FACTORY
 * Enclosed factory with walls, truss roof + skylights, and circuit manufacturing machinery
 */
function buildFactoryScene(group) {
  // Reinforced Concrete Factory Floor
  const floorGeo = new THREE.PlaneGeometry(50, 44);
  const floorMat = createConcreteMaterial();
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  // Safety Hazard Stripes Area around Production Line
  const stripeTex = createCanvasTexture(256, 256, (sCtx) => {
    sCtx.fillStyle = '#eab308';
    sCtx.fillRect(0, 0, 256, 256);
    sCtx.fillStyle = '#0f172a';
    for (let i = -256; i < 512; i += 40) {
      sCtx.beginPath();
      sCtx.moveTo(i, 0);
      sCtx.lineTo(i + 20, 0);
      sCtx.lineTo(i + 20 + 256, 256);
      sCtx.lineTo(i + 256, 256);
      sCtx.closePath();
      sCtx.fill();
    }
  });
  stripeTex.wrapS = THREE.RepeatWrapping;
  stripeTex.wrapT = THREE.RepeatWrapping;
  stripeTex.repeat.set(6, 1);

  const stripeMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 1.4),
    new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.6 })
  );
  stripeMesh.rotation.x = -Math.PI / 2;
  stripeMesh.position.set(0, 0.015, -3.5);
  group.add(stripeMesh);

  // ── Industrial Factory Walls (x = ±18, z = -14..14) ──
  const steelWallMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.55, metalness: 0.35 });
  const dadoMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.75 });
  const steelMat = createMetalMaterial({ type: 'steel', roughness: 0.25 });
  const colMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4, metalness: 0.5 });

  // Back Wall (z = -14)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(36, 10.8, 0.4), steelWallMat);
  backWall.position.set(0, 5.4, -14);
  group.add(backWall);

  // Front Wall (z = 14) with Rolled Steel Loading Dock Shutter Door
  const frontLeft = new THREE.Mesh(new THREE.BoxGeometry(13.5, 10.8, 0.4), steelWallMat);
  frontLeft.position.set(-11.25, 5.4, 14);
  group.add(frontLeft);
  const frontRight = new THREE.Mesh(new THREE.BoxGeometry(13.5, 10.8, 0.4), steelWallMat);
  frontRight.position.set(11.25, 5.4, 14);
  group.add(frontRight);
  const frontHeader = new THREE.Mesh(new THREE.BoxGeometry(9.0, 5.0, 0.4), steelWallMat);
  frontHeader.position.set(0, 8.3, 14);
  group.add(frontHeader);

  const shutterDoor = new THREE.Mesh(
    new THREE.BoxGeometry(8.8, 5.6, 0.16),
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.45, metalness: 0.6 })
  );
  shutterDoor.position.set(0, 2.8, 14.0);
  group.add(shutterDoor);

  // Left & Right Side Walls with Upper Clerestory Factory Windows
  for (const wx of [-18, 18]) {
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, 10.8, 28.4), steelWallMat);
    sideWall.position.set(wx, 5.4, 0);
    group.add(sideWall);

    const dado = new THREE.Mesh(new THREE.BoxGeometry(0.48, 2.2, 28.4), dadoMat);
    dado.position.set(wx, 1.1, 0);
    group.add(dado);

    const clerestoryGlass = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 2.0, 20),
      new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.55, roughness: 0.1 })
    );
    clerestoryGlass.position.set(wx > 0 ? wx - 0.18 : wx + 0.18, 8.4, 0);
    group.add(clerestoryGlass);
  }

  // Factory Banner Sign on Back Wall
  const bannerTex = createCanvasTexture(1024, 192, (ctx) => {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 1024, 192);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, 1012, 180);
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 42px monospace';
    ctx.fillText('AUTOMATED PCB & ELECTRONICS ASSEMBLY PLANT', 36, 76);
    ctx.fillStyle = '#4ade80';
    ctx.font = '28px monospace';
    ctx.fillText('SMT PICK-AND-PLACE • REFLOW OVEN • AOI TEST • CNC MILL', 36, 142);
  });
  const factoryBanner = new THREE.Mesh(
    new THREE.BoxGeometry(18, 2.6, 0.1),
    new THREE.MeshBasicMaterial({ map: bannerTex })
  );
  factoryBanner.position.set(0, 7.2, -13.72);
  group.add(factoryBanner);

  // ── Pitched Industrial Steel Truss Roof + Skylight + High-Bay LED Lights ──
  addRoofWithSkylight(group, {
    width: 36,
    depth: 28.4,
    centerZ: 0,
    ceilingY: 10.8,
    ceilingColor: 0x94a3b8,
    beamColor: 0x334155,
    skylightW: 10.0,
    skylightD: 5.5,
    skylightZ: -1.0,
    pitchedPeakHeight: 2.6,
    exteriorRoofColor: 0x334155
  });

  // Hanging High-Bay Industrial LED Lights
  const hiBayMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  for (const hx of [-10, 0, 10]) {
    for (const hz of [-7, 5]) {
      const hood = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.45, 16, 1, true), dadoMat);
      hood.position.set(hx, 9.8, hz);
      group.add(hood);
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.08, 16), hiBayMat);
      lens.position.set(hx, 9.6, hz);
      group.add(lens);
    }
  }
  for (const lz of [-6, 4]) {
    const bayLight = new THREE.PointLight(0xf8fafc, 1.9, 32, 1.1);
    bayLight.position.set(0, 9.2, lz);
    group.add(bayLight);
  }

  // Heavy Structural Steel I-Beams (Yellow Overhead Bridge Crane)
  for (const colX of [-12, 12]) {
    for (const colZ of [-9, 5]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.7, 10.6, 0.7), colMat);
      col.position.set(colX, 5.3, colZ);
      col.castShadow = true;
      group.add(col);
    }
  }
  const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(24.8, 0.75, 0.75), colMat);
  crossBeam.position.set(0, 9.5, -5.5);
  crossBeam.castShadow = true;
  group.add(crossBeam);

  // ── Motorized PCB Assembly Conveyor Line (z = -5.8, spanning x = -9.5..8.5) ──
  const convFrame = new THREE.Mesh(
    new THREE.BoxGeometry(19.5, 0.25, 1.15),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.6 })
  );
  convFrame.position.set(-0.5, 0.92, -5.8);
  convFrame.castShadow = true;
  group.add(convFrame);

  const convBelt = new THREE.Mesh(
    new THREE.BoxGeometry(19.3, 0.04, 0.9),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 })
  );
  convBelt.position.set(-0.5, 1.06, -5.8);
  group.add(convBelt);

  for (let lx = -9.5; lx <= 8.5; lx += 3.6) {
    for (const lz of [-6.25, -5.35]) {
      const cLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.85, 10), steelMat);
      cLeg.position.set(lx, 0.425, lz);
      group.add(cLeg);
    }
  }

  // Green PCBs moving along Conveyor Belt
  const pcbMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.35, metalness: 0.15 });
  const chipMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3 });
  for (let px = -8.5; px <= 7.5; px += 2.6) {
    const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.025, 0.48), pcbMat);
    pcb.position.set(px, 1.1, -5.8);
    group.add(pcb);
    const ic = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.18), chipMat);
    ic.position.set(px, 1.13, -5.8);
    group.add(ic);
  }

  // ── 1. Articulated Industrial Robotic Arm (PCB Loader at Start of Conveyor) ──
  const robotBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.65, 0.6, 16),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.8 })
  );
  robotBase.position.set(-10.8, 0.3, -5.8);
  robotBase.castShadow = true;
  group.add(robotBase);

  const armMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.35, metalness: 0.4 });
  const armLower = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.4, 0.35), armMat);
  armLower.position.set(-10.8, 1.1, -5.8);
  armLower.rotation.z = -0.35;
  armLower.castShadow = true;
  group.add(armLower);

  const armUpper = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.2, 0.28), armMat);
  armUpper.position.set(-10.3, 2.0, -5.8);
  armUpper.rotation.z = 0.55;
  armUpper.castShadow = true;
  group.add(armUpper);

  const gripper = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.2, 0.2),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3 })
  );
  gripper.position.set(-9.7, 2.5, -5.8);
  group.add(gripper);

  const statusLed = new THREE.Mesh(
    new THREE.SphereGeometry(0.06, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0x22c55e })
  );
  statusLed.position.set(-9.7, 2.65, -5.8);
  group.add(statusLed);

  // ── 2. Automated SMT Pick-and-Place Machine (x = -6.0, z = -5.8) ──
  const smtBase = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 1.0, 2.3),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.2 })
  );
  smtBase.position.set(-6.0, 0.5, -5.8);
  smtBase.castShadow = true;
  group.add(smtBase);

  const smtGlass = new THREE.Mesh(
    new THREE.BoxGeometry(2.9, 1.25, 1.9),
    new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.4, roughness: 0.1 })
  );
  smtGlass.position.set(-6.0, 1.62, -5.8);
  group.add(smtGlass);

  const smtCap = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.35, 2.3),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 })
  );
  smtCap.position.set(-6.0, 2.38, -5.8);
  group.add(smtCap);

  // Internal SMT Gantry Head
  const smtGantry = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.14, 0.18), colMat);
  smtGantry.position.set(-6.0, 1.75, -5.8);
  group.add(smtGantry);

  // SMD Component Tape Reels attached to front of Pick & Place
  const reelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 });
  for (let rx = -7.1; rx <= -4.9; rx += 0.44) {
    const reel = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.08, 16), reelMat);
    reel.rotation.z = Math.PI / 2;
    reel.position.set(rx, 0.92, -4.55);
    group.add(reel);
  }

  // Signal Stack Light Tower (Green + Amber)
  const towerPole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.65, 10), steelMat);
  towerPole.position.set(-4.6, 2.85, -4.9);
  group.add(towerPole);
  const towerGreen = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.18, 12), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
  towerGreen.position.set(-4.6, 3.15, -4.9);
  group.add(towerGreen);

  // ── 3. PCB Reflow Soldering Oven (x = -0.5, z = -5.8) ──
  const ovenBody = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 1.85, 2.1),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35, metalness: 0.4 })
  );
  ovenBody.position.set(-0.5, 0.925, -5.8);
  ovenBody.castShadow = true;
  group.add(ovenBody);

  const ovenScreenTex = createCanvasTexture(256, 128, (ctx) => {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = '#f97316';
    ctx.font = 'bold 34px monospace';
    ctx.fillText('245°C REFLOW', 14, 56);
    ctx.fillStyle = '#4ade80';
    ctx.font = '22px monospace';
    ctx.fillText('ZONE 1-4 OK', 14, 100);
  });
  const ovenPanel = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.55, 0.08),
    new THREE.MeshBasicMaterial({ map: ovenScreenTex })
  );
  ovenPanel.position.set(-0.5, 1.45, -4.72);
  group.add(ovenPanel);

  // Vertical Exhaust Fume Stack Duct rising to factory roof
  for (const ex of [-1.6, 0.6]) {
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 8.8, 16), steelMat);
    exhaust.position.set(ex, 6.2, -5.8);
    group.add(exhaust);
  }

  // ── 4. Automated Optical Inspection (AOI) & Circuit Test Station (x = 5.5, z = -5.8) ──
  const aoiCabinet = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 2.3, 2.1),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.5 })
  );
  aoiCabinet.position.set(5.5, 1.15, -5.8);
  aoiCabinet.castShadow = true;
  group.add(aoiCabinet);

  const aoiTex = createCanvasTexture(384, 256, (ctx) => {
    ctx.fillStyle = '#064e3b';
    ctx.fillRect(0, 0, 384, 256);
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 4;
    ctx.strokeRect(18, 18, 348, 220);
    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 28px monospace';
    ctx.fillText('AOI PCB SCAN', 32, 62);
    ctx.fillText('TRACE PASS: 99.8%', 32, 118);
    ctx.fillStyle = '#bae6fd';
    ctx.font = '22px monospace';
    ctx.fillText('SOLDER JOINTS: OK', 32, 174);
  });
  const aoiMonitor = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 0.9, 0.08),
    new THREE.MeshBasicMaterial({ map: aoiTex })
  );
  aoiMonitor.position.set(5.5, 2.7, -4.75);
  group.add(aoiMonitor);

  // ── 5. CNC PCB Milling & Drilling Machine (Right Bay: x = 11.5, z = -2.2) ──
  const cncTable = new THREE.Mesh(
    new THREE.BoxGeometry(2.5, 0.95, 2.2),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.4, metalness: 0.5 })
  );
  cncTable.position.set(11.5, 0.475, -2.2);
  cncTable.castShadow = true;
  group.add(cncTable);

  const cncBed = new THREE.Mesh(
    new THREE.BoxGeometry(1.8, 0.06, 1.5),
    new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.3, metalness: 0.8 }) // Copper-clad FR4 blank
  );
  cncBed.position.set(11.5, 0.98, -2.2);
  group.add(cncBed);

  for (const cz of [-2.95, -1.45]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.35, 0.16), steelMat);
    post.position.set(11.5, 1.62, cz);
    group.add(post);
  }
  const cncBridge = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 1.7), steelMat);
  cncBridge.position.set(11.5, 2.22, -2.2);
  group.add(cncBridge);

  const cncSpindle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.04, 0.65, 16),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.7, roughness: 0.2 })
  );
  cncSpindle.position.set(11.5, 1.75, -2.2);
  group.add(cncSpindle);

  // Emergency Stop Red Mushroom Button on CNC front
  const eStop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 0.08, 12),
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3 })
  );
  eStop.rotation.z = Math.PI / 2;
  eStop.position.set(10.22, 0.82, -1.4);
  group.add(eStop);

  // ── 6. 19-Inch Industrial Oscilloscope & Power Testing Rack (Left Bay: x = -11.5, z = -1.2) ──
  const testRack = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 2.6, 1.2),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.6 })
  );
  testRack.position.set(-11.5, 1.3, -1.2);
  testRack.castShadow = true;
  group.add(testRack);

  for (let ry = 0.65; ry <= 2.15; ry += 0.48) {
    const unitLed = new THREE.Mesh(
      new THREE.PlaneGeometry(0.06, 0.28),
      new THREE.MeshBasicMaterial({ color: ry > 1.5 ? 0x22c55e : 0x38bdf8 })
    );
    unitLed.rotation.y = Math.PI / 2;
    unitLed.position.set(-10.78, ry, -1.2);
    group.add(unitLed);
  }

  // ── 7. Mobile ESD Soldering & Reel Cart (Right Front: x = 10.5, z = 4.2) ──
  const cartTop = new THREE.Mesh(
    new THREE.BoxGeometry(1.8, 0.08, 1.1),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.5 })
  );
  cartTop.position.set(10.5, 0.92, 4.2);
  group.add(cartTop);
  for (const [cx, cz] of [[-0.8, -0.45], [0.8, -0.45], [-0.8, 0.45], [0.8, 0.45]]) {
    const cLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.9, 10), steelMat);
    cLeg.position.set(10.5 + cx, 0.45, 4.2 + cz);
    group.add(cLeg);
  }
}

/**
 * Helper: Builds a realistic multi-story building beside the road
 */
function addRoadsideBuilding(group, {
  x,
  z,
  width,
  depth,
  floors = 2,
  floorHeight = 3.4,
  wallColor = 0xe2e8f0,
  trimColor = 0x334155,
  glassFacade = false,
  signText = null,
  signBg = '#0f172a',
  signFg = '#4ade80',
  awningColor = null,
  facing = 1 // 1 = faces +X (left side of road), -1 = faces -X (right side of road)
}) {
  const totalH = floors * floorHeight;
  const wallMat = new THREE.MeshStandardMaterial({
    color: glassFacade ? 0x1e3a5f : wallColor,
    roughness: glassFacade ? 0.15 : 0.78,
    metalness: glassFacade ? 0.65 : 0.05
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: trimColor, roughness: 0.45, metalness: 0.3 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(width, totalH, depth), wallMat);
  body.position.set(x, totalH / 2, z);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Rooftop parapet & HVAC box
  const parapet = new THREE.Mesh(new THREE.BoxGeometry(width + 0.35, 0.42, depth + 0.35), trimMat);
  parapet.position.set(x, totalH + 0.21, z);
  group.add(parapet);

  const hvac = new THREE.Mesh(
    new THREE.BoxGeometry(1.8, 0.9, 1.4),
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.5, metalness: 0.4 })
  );
  hvac.position.set(x, totalH + 0.85, z);
  group.add(hvac);

  // Windows on the road-facing facade
  const faceX = x + facing * (width / 2 + 0.03);
  const winGlowMat = new THREE.MeshStandardMaterial({
    color: 0xbfe3ff,
    emissive: 0xfef08a,
    emissiveIntensity: 0.25,
    roughness: 0.15,
    metalness: 0.4
  });

  const numCols = Math.max(2, Math.floor(depth / 2.6));
  const colSpan = depth - 2.0;
  for (let f = 0; f < floors; f++) {
    const wy = f * floorHeight + floorHeight * 0.55;
    for (let c = 0; c < numCols; c++) {
      const wz = z - colSpan / 2 + (numCols > 1 ? (c / (numCols - 1)) * colSpan : 0);
      if (f === 0 && c === Math.floor(numCols / 2)) {
        // Ground-floor glass entrance door
        const entry = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.4, 1.8), winGlowMat);
        entry.position.set(faceX, 1.2, wz);
        group.add(entry);
      } else {
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.6, 1.4), winGlowMat);
        win.position.set(faceX, wy, wz);
        group.add(win);
      }
    }
  }

  // Optional ground-floor storefront awning
  if (awningColor) {
    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.22, depth * 0.65),
      new THREE.MeshStandardMaterial({ color: awningColor, roughness: 0.6 })
    );
    awning.position.set(faceX + facing * 0.65, 2.85, z);
    awning.rotation.z = facing * -0.25;
    group.add(awning);
  }

  // Optional illuminated shop/building sign
  if (signText) {
    const sTex = createCanvasTexture(512, 128, (ctx) => {
      ctx.fillStyle = signBg;
      ctx.fillRect(0, 0, 512, 128);
      ctx.strokeStyle = signFg;
      ctx.lineWidth = 6;
      ctx.strokeRect(6, 6, 500, 116);
      ctx.fillStyle = signFg;
      ctx.font = 'bold 46px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(signText, 256, 80);
    });
    const signMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 1.0, Math.min(depth * 0.72, 5.4)),
      new THREE.MeshBasicMaterial({ map: sTex })
    );
    signMesh.position.set(faceX + facing * 0.08, 3.5, z);
    group.add(signMesh);
  }
}

/**
 * 5. SMART CITY / HIGHWAY ROAD
 * Realistic urban avenue with nearby buildings, solar streetlights, crosswalk, traffic signal & EV station
 */
function buildSmartRoadScene(group, isWet = false) {
  // Ground base beneath sidewalks & building lots
  const urbanGround = new THREE.Mesh(
    new THREE.PlaneGeometry(76, 72),
    createConcreteMaterial()
  );
  urbanGround.rotation.x = -Math.PI / 2;
  urbanGround.position.y = -0.02;
  urbanGround.receiveShadow = true;
  group.add(urbanGround);

  // Asphalt Roadway with Specular PBR Material
  const roadGeo = new THREE.PlaneGeometry(14, 68);
  const roadMat = createAsphaltMaterial({ wet: isWet });
  const road = new THREE.Mesh(roadGeo, roadMat);
  road.rotation.x = -Math.PI / 2;
  road.receiveShadow = true;
  group.add(road);

  // Sidewalks on Left and Right
  const curbMat = createConcreteMaterial();
  for (const cx of [-8.8, 8.8]) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.22, 68), curbMat);
    curb.position.set(cx, 0.11, 0);
    curb.receiveShadow = true;
    group.add(curb);
  }

  // Specular Double-Yellow Centerline
  const lineMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25, metalness: 0.1 });
  for (const lx of [-0.15, 0.15]) {
    const line = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 68), lineMat);
    line.rotation.x = -Math.PI / 2;
    line.position.set(lx, 0.015, 0);
    group.add(line);
  }

  // White Dashed Lane Dividers & Pedestrian Zebra Crosswalk
  const whitePaintMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
  for (const lx of [-3.5, 3.5]) {
    for (let lz = -30; lz <= 30; lz += 5.5) {
      if (Math.abs(lz + 7.5) < 2.2) continue; // Keep crosswalk clear
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 2.4), whitePaintMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(lx, 0.015, lz);
      group.add(dash);
    }
  }
  for (let cx = -5.6; cx <= 5.6; cx += 1.25) {
    const stripe = new THREE.Mesh(new THREE.PlaneGeometry(0.65, 2.6), whitePaintMat);
    stripe.rotation.x = -Math.PI / 2;
    stripe.position.set(cx, 0.016, -7.5);
    group.add(stripe);
  }

  // Multiple Smart Solar LED Streetlights along both sidewalks
  const poleMat = createMetalMaterial({ type: 'aluminum' });
  const solarMat = createSolarPanelMaterial();
  for (const sz of [-18, -5, 8, 20]) {
    for (const side of [-1, 1]) {
      const px = side * 7.5;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 6.5, 14), poleMat);
      pole.position.set(px, 3.25, sz);
      pole.castShadow = true;
      group.add(pole);

      const arm = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.14, 0.36), poleMat);
      arm.position.set(px - side * 0.5, 6.4, sz);
      group.add(arm);

      const ledHead = new THREE.Mesh(
        new THREE.PlaneGeometry(0.75, 0.28),
        new THREE.MeshBasicMaterial({ color: 0xfef08a })
      );
      ledHead.rotation.x = Math.PI / 2;
      ledHead.position.set(px - side * 0.65, 6.32, sz);
      group.add(ledHead);

      // Solar panel mounted on top of streetlight
      const pv = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.05, 0.55), solarMat);
      pv.position.set(px, 6.62, sz);
      pv.rotation.x = 0.2;
      group.add(pv);
    }
  }

  // Primary Spotlight projecting onto the road (shadow off for fast frame rate)
  const streetSpot = new THREE.SpotLight(0xfef08a, 4.0, 16, Math.PI / 4, 0.4);
  streetSpot.position.set(6.8, 6.3, -5);
  streetSpot.target.position.set(0, 0, -5);
  streetSpot.castShadow = false;
  group.add(streetSpot);
  group.add(streetSpot.target);

  // Smart Traffic Signal Pole at Crosswalk
  const sigPole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 5.2, 12), poleMat);
  sigPole.position.set(7.4, 2.6, -9.2);
  group.add(sigPole);
  const sigBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 1.25, 0.45),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3 })
  );
  sigBox.position.set(7.4, 4.9, -9.2);
  group.add(sigBox);
  [
    { y: 5.25, col: 0xef4444 },
    { y: 4.9, col: 0xfacc15 },
    { y: 4.55, col: 0x22c55e }
  ].forEach((l) => {
    const lens = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 12), new THREE.MeshBasicMaterial({ color: l.col }));
    lens.position.set(7.4, l.y, -8.96);
    group.add(lens);
  });

  // EV Charging Station on Right Sidewalk (x = 8.4, z = 4.2)
  const evUnit = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 1.65, 0.45),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 })
  );
  evUnit.position.set(8.4, 0.9, 4.2);
  evUnit.castShadow = true;
  group.add(evUnit);
  const evScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.36, 0.42),
    new THREE.MeshBasicMaterial({ color: 0x22c55e })
  );
  evScreen.rotation.y = -Math.PI / 2;
  evScreen.position.set(8.11, 1.25, 4.2);
  group.add(evScreen);

  // Parked Electric Sedan further down the left lane (z = -15.5)
  const carBody = new THREE.Mesh(
    new THREE.BoxGeometry(2.0, 0.65, 4.2),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.22, metalness: 0.65 })
  );
  carBody.position.set(-4.2, 0.55, -15.5);
  carBody.castShadow = true;
  group.add(carBody);
  const carCabin = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 0.58, 2.2),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1, metalness: 0.8 })
  );
  carCabin.position.set(-4.2, 1.12, -15.6);
  group.add(carCabin);
  for (const [wx, wz] of [[-1.0, -1.3], [1.0, -1.3], [-1.0, 1.3], [1.0, 1.3]]) {
    const wheel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.34, 0.34, 0.24, 16),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8 })
    );
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(-4.2 + wx, 0.34, -15.5 + wz);
    group.add(wheel);
  }

  // Roadside Trees along sidewalks
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
  const foliageMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.7 });
  for (const [tx, tz] of [[-9.6, -9.5], [-9.6, 5.0], [9.6, -9.5], [9.6, 5.5]]) {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 2.4, 10), trunkMat);
    trunk.position.set(tx, 1.2, tz);
    trunk.castShadow = true;
    group.add(trunk);
    const canopy = new THREE.Mesh(new THREE.DodecahedronGeometry(1.35, 1), foliageMat);
    canopy.position.set(tx, 3.1, tz);
    canopy.castShadow = true;
    group.add(canopy);
  }

  // ── Surrounding City Buildings Near the Road (Left & Right Sides) ──
  // Left Side Buildings (facing +X toward road)
  addRoadsideBuilding(group, {
    x: -16.0,
    z: -16.5,
    width: 9.0,
    depth: 10.5,
    floors: 2,
    wallColor: 0xf1f5f9,
    trimColor: 0x0f172a,
    signText: 'TECH HUB',
    signBg: '#0f172a',
    signFg: '#38bdf8',
    awningColor: 0x0284c7,
    facing: 1
  });

  addRoadsideBuilding(group, {
    x: -16.2,
    z: -2.0,
    width: 9.2,
    depth: 11.0,
    floors: 3,
    wallColor: 0xd97706, // Warm brick/terracotta apartment
    trimColor: 0x334155,
    facing: 1
  });

  addRoadsideBuilding(group, {
    x: -16.0,
    z: 12.5,
    width: 8.8,
    depth: 10.5,
    floors: 2,
    wallColor: 0xe2e8f0,
    trimColor: 0x1e293b,
    signText: 'GREEN CAFE',
    signBg: '#064e3b',
    signFg: '#4ade80',
    awningColor: 0x16a34a,
    facing: 1
  });

  // Right Side Buildings (facing -X toward road)
  addRoadsideBuilding(group, {
    x: 16.5,
    z: -16.5,
    width: 9.5,
    depth: 11.0,
    floors: 4,
    glassFacade: true,
    trimColor: 0x334155,
    signText: 'PIVOT TOWER',
    signBg: '#0f172a',
    signFg: '#4ade80',
    facing: -1
  });

  addRoadsideBuilding(group, {
    x: 16.0,
    z: -2.0,
    width: 8.8,
    depth: 10.5,
    floors: 2,
    wallColor: 0xf8fafc,
    trimColor: 0x475569,
    awningColor: 0x334155,
    facing: -1
  });

  addRoadsideBuilding(group, {
    x: 16.2,
    z: 12.5,
    width: 9.0,
    depth: 11.0,
    floors: 3,
    wallColor: 0xcbd5e1,
    trimColor: 0x1e293b,
    signText: 'MAKER LAB',
    signBg: '#1e293b',
    signFg: '#facc15',
    facing: -1
  });
}
