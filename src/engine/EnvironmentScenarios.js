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
function buildClassroomLabScene(group) {
  // Polished Lab Concrete Floor
  const floorGeo = new THREE.PlaneGeometry(60, 60);
  const floorMat = createConcreteMaterial();
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  // Classroom Walls
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 });
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(40, 9, 0.4), wallMat);
  backWall.position.set(0, 4.5, -12);
  backWall.receiveShadow = true;
  group.add(backWall);

  // Large Interactive Engineering Whiteboard
  const wbBoard = new THREE.Mesh(
    new THREE.BoxGeometry(16, 4.5, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.2 })
  );
  wbBoard.position.set(0, 4.8, -11.75);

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
  ctx.fillText('CIRCUITVERSE // OPEN-WORLD ELECTRONICS LAB', 35, 60);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '22px monospace';
  ctx.fillText('• Cyber-Physical Twin • Solar Insolation • Sensor Transduction', 35, 110);
  ctx.fillText('• Closed-Loop Actuation: Microcontroller (ESP32 / MCU) -> Physical World', 35, 145);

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

  // Windows with Panoramic Mountain Landscape outside
  const glassMat = createGlassMaterial({ opacity: 0.35 });
  for (const wx of [-14, 14]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.2, 5.5, 9), glassMat);
    win.position.set(wx, 4.5, 0);
    group.add(win);
  }

  // Peripheral Equipment Racks (Oscilloscopes & Power Benches)
  const rackMat = createMetalMaterial({ type: 'steel', roughness: 0.3 });
  for (const rx of [-9, 9]) {
    const rack = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.5, 1.2), rackMat);
    rack.position.set(rx, 1.75, -5);
    rack.castShadow = true;
    rack.receiveShadow = true;
    group.add(rack);
  }
}

/**
 * 2. SMART HOME PATIO & SOLAR ROOFTOP
 */
function buildSmartHomeScene(group) {
  // Hardwood Parquet Living Room Floor
  const floorGeo = new THREE.PlaneGeometry(50, 50);
  const floorMat = createWoodMaterial();
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  // Contemporary Architectural Glass Wall facing garden
  const glassMat = createGlassMaterial({ opacity: 0.4 });
  const patioGlass = new THREE.Mesh(new THREE.BoxGeometry(26, 7, 0.15), glassMat);
  patioGlass.position.set(0, 3.5, -9);
  group.add(patioGlass);

  // Aluminum Patio Sliding Door Frame
  const frameMat = createMetalMaterial({ type: 'aluminum' });
  const frame = new THREE.Mesh(new THREE.BoxGeometry(26.2, 7.2, 0.2), frameMat);
  frame.position.set(0, 3.5, -9);
  frame.castShadow = true;
  group.add(frame);

  // Rooftop Solar Array visible outdoors
  const solarMat = createSolarPanelMaterial();
  for (let i = -2; i <= 2; i++) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 1.6), solarMat);
    panel.position.set(i * 2.8, 6.5, -14);
    panel.rotation.x = 0.55;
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
