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
 * 1. HIGH-TECH ELECTRONICS LABORATORY (CLASSROOM) - OPEN DIORAMA
 * Zero side walls - 360° unobstructed panoramic viewing
 */
function buildClassroomLabScene(group) {
  // Polished Lab Floor with Beveled Border
  const floorGeo = new THREE.PlaneGeometry(54, 54);
  const floorMat = createConcreteMaterial();
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  // Decorative border inlay
  const borderMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.2, metalness: 0.8 });
  for (const bx of [-26, 26]) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.05, 54), borderMat);
    curb.position.set(bx, 0.025, 0);
    group.add(curb);
  }
  for (const bz of [-26, 26]) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(54, 0.05, 0.3), borderMat);
    curb.position.set(0, 0.025, bz);
    group.add(curb);
  }

  // Floating Interactive Engineering Whiteboard (Mounted on 2 sleek chrome posts - NO BACK WALL)
  const wbBoard = new THREE.Mesh(
    new THREE.BoxGeometry(14, 4.2, 0.06),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.2 })
  );
  wbBoard.position.set(0, 4.2, -10);

  // Chrome support posts
  const postMat = createMetalMaterial({ type: 'steel', roughness: 0.2 });
  for (const px of [-6.2, 6.2]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 6.4, 16), postMat);
    post.position.set(px, 3.2, -10);
    post.castShadow = true;
    group.add(post);
  }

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
  ctx.fillText('OPEN-WORLD ELECTRONICS LAB // CLASSROOM', 35, 60);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '22px monospace';
  ctx.fillText('• Cyber-Physical Twin • Solar Insolation • Sensor Transduction', 35, 110);
  ctx.fillText('• Hands-On Circuit Assembly • Drag-and-Drop Breadboard Prototyping', 35, 145);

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

  // Student Secondary Workstations around perimeter (Open air, no side walls!)
  const deskMat = createWoodMaterial();
  const legMat = createMetalMaterial({ type: 'steel', roughness: 0.35 });
  for (const dx of [-8, 8]) {
    const studentDesk = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.08, 1.4), deskMat);
    studentDesk.position.set(dx, 0.85, -5.5);
    studentDesk.castShadow = true;
    group.add(studentDesk);

    for (const [lx, lz] of [[-1.6, -0.5], [1.6, -0.5], [-1.6, 0.5], [1.6, 0.5]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.85, 12), legMat);
      leg.position.set(dx + lx, 0.425, -5.5 + lz);
      group.add(leg);
    }

    // Mini Oscilloscope unit on desk
    const oscBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.32, 0.35),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 })
    );
    oscBody.position.set(dx - 0.9, 1.05, -5.5);
    group.add(oscBody);

    const oscScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.24, 0.18),
      new THREE.MeshBasicMaterial({ color: 0x064e3b })
    );
    oscScreen.position.set(dx - 0.9, 1.05, -5.32);
    group.add(oscScreen);
  }
}

/**
 * 2. SMART HOME & LIVING ROOM STUDIO - OPEN DIORAMA
 * Zero side walls - contemporary open architectural pavilion
 */
function buildSmartHomeScene(group) {
  // Hardwood Parquet Living Room Floor Platform
  const floorGeo = new THREE.PlaneGeometry(48, 48);
  const floorMat = createWoodMaterial();
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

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

  // Minimalist Low Bookshelf on side (Open, no walls)
  const shelfMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 });
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(3.5, 1.2, 0.6), shelfMat);
  shelf.position.set(-6.5, 0.6, -4.5);
  shelf.castShadow = true;
  group.add(shelf);

  // Rooftop Solar Array floating on slim pergola beams
  const solarMat = createSolarPanelMaterial();
  const beamMat = createMetalMaterial({ type: 'aluminum' });
  for (const bx of [-3.5, 3.5]) {
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 5.0, 12), beamMat);
    beam.position.set(bx, 2.5, -9);
    beam.castShadow = true;
    group.add(beam);
  }
  for (let i = -1; i <= 1; i++) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.06, 1.4), solarMat);
    panel.position.set(i * 2.6, 4.9, -9);
    panel.rotation.x = 0.45;
    panel.castShadow = true;
    group.add(panel);
  }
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
