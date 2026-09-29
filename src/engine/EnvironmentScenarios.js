import * as THREE from 'three';
import {
  createAsphaltMaterial,
  createConcreteMaterial,
  createSoilMaterial,
  createGrassMaterial,
  createMetalMaterial,
  createGlassMaterial,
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
 * 1. HIGH-TECH ELECTRONICS LABORATORY (CLASSROOM)
 */
/**
 * 1. HIGH-TECH ELECTRONICS LABORATORY (CLASSROOM)
 * Realistic classroom environment with finished acoustic back & side walls, lab windows, and equipment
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

  // ── Realistic Laboratory Walls ──
  const wallMat = new THREE.MeshStandardMaterial({ 
    color: 0x0f172a, 
    roughness: 0.65,
    metalness: 0.1
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.4 });

  // 1. Back Wall (behind whiteboard)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(36, 7.5, 0.3), wallMat);
  backWall.position.set(0, 3.75, -11.5);
  backWall.receiveShadow = true;
  group.add(backWall);

  const backBaseboard = new THREE.Mesh(new THREE.BoxGeometry(36, 0.3, 0.35), trimMat);
  backBaseboard.position.set(0, 0.15, -11.45);
  group.add(backBaseboard);

  // 2. Left Side Wall with Large Architectural Laboratory Windows
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 7.5, 22), wallMat);
  leftWall.position.set(-17.85, 3.75, -0.5);
  leftWall.receiveShadow = true;
  group.add(leftWall);

  const leftBaseboard = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.3, 22), trimMat);
  leftBaseboard.position.set(-17.8, 0.15, -0.5);
  group.add(leftBaseboard);

  // 3 Multi-Pane Laboratory Windows with Outdoor Daylight Sky
  const windowFrameMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.2, metalness: 0.8 });
  const windowGlassMat = new THREE.MeshPhysicalMaterial({ 
    color: 0xbae6fd, 
    transparent: true, 
    opacity: 0.55, 
    roughness: 0.1, 
    transmission: 0.85 
  });

  for (const wz of [-7, -1, 5]) {
    // Outer Frame
    const winFrame = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.6, 3.8), windowFrameMat);
    winFrame.position.set(-17.7, 4.0, wz);
    group.add(winFrame);

    // Glass Pane
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.04, 3.4, 3.6), windowGlassMat);
    glass.position.set(-17.7, 4.0, wz);
    group.add(glass);

    // Window Sill
    const sill = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.1, 4.0), trimMat);
    sill.position.set(-17.65, 2.15, wz);
    group.add(sill);
  }

  // 3. Right Side Wall with Equipment Racks & Posters
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 7.5, 22), wallMat);
  rightWall.position.set(17.85, 3.75, -0.5);
  rightWall.receiveShadow = true;
  group.add(rightWall);

  const rightBaseboard = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.3, 22), trimMat);
  rightBaseboard.position.set(17.8, 0.15, -0.5);
  group.add(rightBaseboard);

  // Laboratory Tool & Component Storage Rack on Right Wall
  const rackMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.3 });
  const toolRack = new THREE.Mesh(new THREE.BoxGeometry(0.6, 5.0, 7.5), rackMat);
  toolRack.position.set(17.4, 2.5, -2);
  toolRack.castShadow = true;
  group.add(toolRack);

  // Component storage drawer bins
  const binColors = [0x0284c7, 0x10b981, 0xf59e0b, 0xef4444];
  for (let r = 0; r < 4; r++) {
    for (let c = -3; c <= 3; c++) {
      const bin = new THREE.Mesh(
        new THREE.BoxGeometry(0.2, 0.35, 0.85),
        new THREE.MeshStandardMaterial({ color: binColors[(r + c + 4) % 4], roughness: 0.4 })
      );
      bin.position.set(17.0, 1.2 + r * 0.9, -2 + c * 1.0);
      group.add(bin);
    }
  }

  // Floating Interactive Engineering Whiteboard (Mounted on Back Wall)
  const wbBoard = new THREE.Mesh(
    new THREE.BoxGeometry(14, 4.2, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.2 })
  );
  wbBoard.position.set(0, 4.2, -11.3);

  // Whiteboard Canvas Texture
  const wbCanvas = document.createElement('canvas');
  wbCanvas.width = 1024;
  wbCanvas.height = 384;
  const ctx = wbCanvas.getContext('2d');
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

  // Circuit Diagram on Whiteboard
  ctx.strokeStyle = '#22c55e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(40, 240); ctx.lineTo(160, 240);
  ctx.lineTo(160, 200); ctx.lineTo(340, 200);
  ctx.lineTo(340, 240); ctx.lineTo(480, 240);
  ctx.stroke();
  ctx.fillStyle = '#38bdf8';
  ctx.fillText('PV+ ---> [MPPT CHARGE CONTROLLER] ---> [LOAD & SENSORS] ---> GND', 40, 310);

  const wbTex = new THREE.CanvasTexture(wbCanvas);
  wbBoard.material = new THREE.MeshBasicMaterial({ map: wbTex });
  group.add(wbBoard);

  // Student Secondary Workstations around perimeter
  const deskMat = createWoodMaterial();
  const legMat = createMetalMaterial({ type: 'steel', roughness: 0.35 });
  for (const dx of [-8, 8]) {
    const studentDesk = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.08, 1.4), deskMat);
    studentDesk.position.set(dx, 0.85, -6.5);
    studentDesk.castShadow = true;
    group.add(studentDesk);

    for (const [lx, lz] of [[-1.6, -0.5], [1.6, -0.5], [-1.6, 0.5], [1.6, 0.5]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.85, 12), legMat);
      leg.position.set(dx + lx, 0.425, -6.5 + lz);
      group.add(leg);
    }

    // Mini Oscilloscope unit on desk
    const oscBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.32, 0.35),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 })
    );
    oscBody.position.set(dx - 0.9, 1.05, -6.5);
    group.add(oscBody);

    const oscScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.24, 0.18),
      new THREE.MeshBasicMaterial({ color: 0x064e3b })
    );
    oscScreen.position.set(dx - 0.9, 1.05, -6.32);
    group.add(oscScreen);
  }
}

/**
 * 2. SMART HOME & LIVING ROOM STUDIO
 * Contemporary smart residence with finished architectural accent walls, floor-to-ceiling windows, and smart dashboard
 */
function buildSmartHomeScene(group) {
  // Hardwood Parquet Living Room Floor Platform
  const floorGeo = new THREE.PlaneGeometry(32, 24);
  const floorMat = createWoodMaterial();
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  // ── Realistic Living Room Walls ──
  const homeWallMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 });
  const woodSlatMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.4 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.3 });

  // 1. Back Wall with Architectural Walnut Slats
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(32, 6.5, 0.3), homeWallMat);
  backWall.position.set(0, 3.25, -10.5);
  backWall.receiveShadow = true;
  group.add(backWall);

  // Modern vertical acoustic slat panelling in center
  for (let sx = -7; sx <= 7; sx += 0.35) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.12, 5.8, 0.06), woodSlatMat);
    slat.position.set(sx, 3.2, -10.32);
    group.add(slat);
  }

  // Smart Home Central Touchscreen Dashboard on Back Wall
  const dashScreen = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 1.5, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.2, metalness: 0.5 })
  );
  dashScreen.position.set(0, 3.6, -10.22);
  group.add(dashScreen);

  // 2. Left Side Wall with Floor-to-Ceiling Panoramic Patio Window Doors
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 6.5, 20), homeWallMat);
  leftWall.position.set(-15.85, 3.25, -0.5);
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
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.1, 5.2, 5.5), windowFrameMat);
    frame.position.set(-15.7, 3.0, pz);
    group.add(frame);

    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.04, 5.0, 5.3), glassMat);
    glass.position.set(-15.7, 3.0, pz);
    group.add(glass);
  }

  // 3. Right Side Wall with Floating Display Bookshelf
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 6.5, 20), homeWallMat);
  rightWall.position.set(15.85, 3.25, -0.5);
  rightWall.receiveShadow = true;
  group.add(rightWall);

  // Floating oak wall shelves
  for (const sy of [2.2, 3.4, 4.6]) {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.08, 6.0), woodSlatMat);
    shelf.position.set(15.4, sy, -2);
    shelf.castShadow = true;
    group.add(shelf);
  }

  // Cozy Contemporary Area Rug in Center
  const rugMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.9
  });
  const rug = new THREE.Mesh(new THREE.RingGeometry(0.2, 5.2, 32), rugMat);
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(0, 0.015, 0);
  rug.receiveShadow = true;
  group.add(rug);

  // Modern Minimalist Lounge Chair
  const chairMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.65 });
  const chairSeat = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.25, 1.2), chairMat);
  chairSeat.position.set(4.5, 0.4, -2.5);
  chairSeat.castShadow = true;
  group.add(chairSeat);

  const chairBack = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.8, 0.2), chairMat);
  chairBack.position.set(4.5, 0.8, -3.0);
  chairBack.castShadow = true;
  group.add(chairBack);

  // Architectural Floor Lamp with Ambient Warm Glow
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
}

/**
 * 3. SMART AGRICULTURAL FARM & AUTOMATED IRRIGATION
 */
function buildSmartFarmScene(group, soilMoisture = 35) {
  // Rich Soil Field with Dynamic Moisture Response
  const soilMat = createSoilMaterial({ moisture: soilMoisture / 100 });
  const groundGeo = new THREE.PlaneGeometry(60, 60);
  const ground = new THREE.Mesh(groundGeo, soilMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  // Surrounding Lush Grass Pasture
  const grassMat = createGrassMaterial();
  const pasture = new THREE.Mesh(new THREE.RingGeometry(18, 45, 32), grassMat);
  pasture.rotation.x = -Math.PI / 2;
  pasture.position.y = 0.01;
  pasture.receiveShadow = true;
  group.add(pasture);

  // Cultivated Crop Rows (Furrows)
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

  // Irrigation Furrow Channel with Translucent Water
  const furrowGeo = new THREE.BoxGeometry(1.2, 0.15, 24);
  const waterMat = createWaterMaterial();
  const waterChannel = new THREE.Mesh(furrowGeo, waterMat);
  waterChannel.position.set(0, 0.05, 0);
  waterChannel.receiveShadow = true;
  group.add(waterChannel);

  // Solar Irrigation Pump Station
  const pumpMat = createMetalMaterial({ type: 'steel' });
  const pumpBase = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.45, 0.9, 16), pumpMat);
  pumpBase.position.set(2.4, 0.45, -2);
  pumpBase.castShadow = true;
  group.add(pumpBase);

  // Pump Water Pipe heading into furrow
  const pipeMat = createMetalMaterial({ type: 'copper' });
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.2, 12), pipeMat);
  pipe.rotation.z = Math.PI / 2;
  pipe.position.set(1.2, 0.6, -2);
  pipe.castShadow = true;
  group.add(pipe);
}

/**
 * 4. INDUSTRIAL AUTOMATION FACTORY
 */
function buildFactoryScene(group) {
  // Reinforced Concrete Factory Floor
  const floorGeo = new THREE.PlaneGeometry(60, 60);
  const floorMat = createConcreteMaterial();
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  // Safety Hazard Stripes Area around Equipment
  const stripeCanvas = document.createElement('canvas');
  stripeCanvas.width = 256;
  stripeCanvas.height = 256;
  const sCtx = stripeCanvas.getContext('2d');
  sCtx.fillStyle = '#eab308'; // Warning Yellow
  sCtx.fillRect(0, 0, 256, 256);
  sCtx.fillStyle = '#0f172a'; // Black
  for (let i = -256; i < 512; i += 40) {
    sCtx.beginPath();
    sCtx.moveTo(i, 0);
    sCtx.lineTo(i + 20, 0);
    sCtx.lineTo(i + 20 + 256, 256);
    sCtx.lineTo(i + 256, 256);
    sCtx.closePath();
    sCtx.fill();
  }
  const stripeTex = new THREE.CanvasTexture(stripeCanvas);
  stripeTex.wrapS = THREE.RepeatWrapping;
  stripeTex.wrapT = THREE.RepeatWrapping;
  stripeTex.repeat.set(4, 1);

  const stripeMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 2),
    new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.6 })
  );
  stripeMesh.rotation.x = -Math.PI / 2;
  stripeMesh.position.set(0, 0.015, -4);
  group.add(stripeMesh);

  // Heavy Structural Steel I-Beams (Yellow Craneway)
  const steelMat = createMetalMaterial({ type: 'steel', roughness: 0.25 });
  const colMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4, metalness: 0.6 });

  for (const colX of [-10, 10]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.8, 10, 0.8), colMat);
    col.position.set(colX, 5, -8);
    col.castShadow = true;
    group.add(col);
  }

  const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(21, 0.8, 0.8), steelMat);
  crossBeam.position.set(0, 9.5, -8);
  crossBeam.castShadow = true;
  group.add(crossBeam);

  // Articulated Industrial Robotic Arm (Mounted on heavy pedestal)
  const robotBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.65, 0.6, 16),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.8 })
  );
  robotBase.position.set(-5.5, 0.3, -5.5);
  robotBase.castShadow = true;
  group.add(robotBase);

  // Arm joint 1 (Orange KUKA style)
  const armMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.35, metalness: 0.4 });
  const armLower = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.4, 0.35), armMat);
  armLower.position.set(-5.5, 1.1, -5.5);
  armLower.rotation.z = -0.35;
  armLower.castShadow = true;
  group.add(armLower);

  const armUpper = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.2, 0.28), armMat);
  armUpper.position.set(-5.0, 2.0, -5.5);
  armUpper.rotation.z = 0.55;
  armUpper.castShadow = true;
  group.add(armUpper);

  // Gripper head with glowing green status ring
  const gripper = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.2, 0.2),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3 })
  );
  gripper.position.set(-4.4, 2.5, -5.5);
  group.add(gripper);

  const statusLed = new THREE.Mesh(
    new THREE.SphereGeometry(0.06, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0x22c55e })
  );
  statusLed.position.set(-4.4, 2.65, -5.5);
  group.add(statusLed);
}

/**
 * 5. SMART CITY / HIGHWAY ROAD
 */
function buildSmartRoadScene(group, isWet = false) {
  // Asphalt Roadway with Specular PBR Material
  const roadGeo = new THREE.PlaneGeometry(14, 60);
  const roadMat = createAsphaltMaterial({ wet: isWet });
  const road = new THREE.Mesh(roadGeo, roadMat);
  road.rotation.x = -Math.PI / 2;
  road.receiveShadow = true;
  group.add(road);

  // Sidewalks on Left and Right
  const curbMat = createConcreteMaterial();
  for (const cx of [-8.5, 8.5]) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(3, 0.25, 60), curbMat);
    curb.position.set(cx, 0.125, 0);
    curb.receiveShadow = true;
    group.add(curb);
  }

  // Specular Double-Yellow Centerline
  const lineMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25, metalness: 0.1 });
  for (const lx of [-0.15, 0.15]) {
    const line = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 60), lineMat);
    line.rotation.x = -Math.PI / 2;
    line.position.set(lx, 0.015, 0);
    group.add(line);
  }

  // Smart Solar LED Streetlight
  const poleMat = createMetalMaterial({ type: 'aluminum' });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 6.5, 16), poleMat);
  pole.position.set(7.5, 3.25, -5);
  pole.castShadow = true;
  group.add(pole);

  // Streetlight Luminaire Head
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.15, 0.4), poleMat);
  head.position.set(6.8, 6.4, -5);
  head.castShadow = true;
  group.add(head);

  // Streetlight LED Emitter
  const ledHead = new THREE.Mesh(
    new THREE.PlaneGeometry(0.7, 0.3),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  ledHead.rotation.x = Math.PI / 2;
  ledHead.position.set(6.8, 6.32, -5);
  group.add(ledHead);

  // Spotlight projecting onto the road
  const streetSpot = new THREE.SpotLight(0xfef08a, 4.0, 15, Math.PI / 4, 0.4);
  streetSpot.position.set(6.8, 6.3, -5);
  streetSpot.target.position.set(0, 0, -5);
  streetSpot.castShadow = true;
  group.add(streetSpot);
  group.add(streetSpot.target);
}
