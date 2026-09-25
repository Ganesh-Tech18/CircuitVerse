import * as THREE from 'three';

// Cache generated PBR procedural textures for performance
const textureCache = new Map();

/**
 * Generates procedural normal map canvas
 */
function createNoiseNormalTexture(width = 256, height = 256, intensity = 1.0, scale = 1.0) {
  const key = `normal_${width}_${height}_${intensity}_${scale}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const imgData = ctx.createImageData(width, height);
  const data = imgData.data;

  // Generate height map with pseudo-noise
  const heightMap = new Float32Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const nx = (x / width) * 8 * scale;
      const ny = (y / height) * 8 * scale;
      const val = 
        Math.sin(nx) * Math.cos(ny) * 0.5 +
        Math.sin(nx * 2.3 + ny * 1.7) * 0.25 +
        Math.sin(nx * 5.1 - ny * 4.3) * 0.125 +
        (Math.random() - 0.5) * 0.125;
      heightMap[y * width + x] = val;
    }
  }

  // Compute Sobel gradients to convert height map into tangent-space normal map (RGB)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const xL = heightMap[y * width + ((x - 1 + width) % width)];
      const xR = heightMap[y * width + ((x + 1) % width)];
      const yU = heightMap[((y - 1 + height) % height) * width + x];
      const yD = heightMap[((y + 1) % height) * width + x];

      const dx = (xR - xL) * intensity;
      const dy = (yD - yU) * intensity;
      const dz = 1.0;

      const len = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
      const nx = dx / len;
      const ny = dy / len;
      const nz = dz / len;

      data[idx]     = Math.floor((nx * 0.5 + 0.5) * 255); // R
      data[idx + 1] = Math.floor((ny * 0.5 + 0.5) * 255); // G
      data[idx + 2] = Math.floor((nz * 0.5 + 0.5) * 255); // B
      data[idx + 3] = 255;                                // A
    }
  }

  ctx.putImageData(imgData, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  textureCache.set(key, texture);
  return texture;
}

/**
 * Procedural asphalt texture (gravel aggregate & road markings)
 */
export function createAsphaltMaterial({ wet = false } = {}) {
  const normalMap = createNoiseNormalTexture(256, 256, 1.8, 2.0);
  normalMap.repeat.set(8, 8);

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = wet ? '#1a1f26' : '#2b303a';
  ctx.fillRect(0, 0, 256, 256);

  // Gravel micro-specks
  for (let i = 0; i < 4000; i++) {
    const gx = Math.random() * 256;
    const gy = Math.random() * 256;
    const gCol = Math.random() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.15)';
    ctx.fillStyle = gCol;
    ctx.fillRect(gx, gy, Math.random() * 2 + 1, Math.random() * 2 + 1);
  }

  const albedo = new THREE.CanvasTexture(canvas);
  albedo.wrapS = THREE.RepeatWrapping;
  albedo.wrapT = THREE.RepeatWrapping;
  albedo.repeat.set(8, 8);

  return new THREE.MeshStandardMaterial({
    map: albedo,
    normalMap,
    normalScale: new THREE.Vector2(0.6, 0.6),
    roughness: wet ? 0.15 : 0.82,
    metalness: 0.05,
    roughnessMap: wet ? createNoiseNormalTexture(128, 128, 0.5, 1.0) : null
  });
}

/**
 * Procedural concrete material (pores & aggregate)
 */
export function createConcreteMaterial() {
  const normalMap = createNoiseNormalTexture(256, 256, 1.2, 1.5);
  normalMap.repeat.set(6, 6);

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#64748b';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle tonal noise
  for (let i = 0; i < 2500; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.08)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }

  const albedo = new THREE.CanvasTexture(canvas);
  albedo.wrapS = THREE.RepeatWrapping;
  albedo.wrapT = THREE.RepeatWrapping;
  albedo.repeat.set(6, 6);

  return new THREE.MeshStandardMaterial({
    map: albedo,
    normalMap,
    normalScale: new THREE.Vector2(0.4, 0.4),
    roughness: 0.78,
    metalness: 0.08
  });
}

/**
 * Procedural organic soil material with moisture response
 */
export function createSoilMaterial({ moisture = 0.3 } = {}) {
  const normalMap = createNoiseNormalTexture(256, 256, 2.2, 3.0);
  normalMap.repeat.set(10, 10);

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // Interpolate between dry brown soil and dark wet rich loam
  const r = Math.floor(65 - moisture * 35);
  const g = Math.floor(45 - moisture * 25);
  const b = Math.floor(28 - moisture * 18);
  ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
  ctx.fillRect(0, 0, 256, 256);

  // Organic clods
  for (let i = 0; i < 3000; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(20,12,6,0.3)' : 'rgba(120,80,45,0.15)';
    ctx.beginPath();
    ctx.arc(Math.random() * 256, Math.random() * 256, Math.random() * 3 + 1, 0, Math.PI * 2);
    ctx.fill();
  }

  const albedo = new THREE.CanvasTexture(canvas);
  albedo.wrapS = THREE.RepeatWrapping;
  albedo.wrapT = THREE.RepeatWrapping;
  albedo.repeat.set(10, 10);

  return new THREE.MeshStandardMaterial({
    map: albedo,
    normalMap,
    normalScale: new THREE.Vector2(0.8, 0.8),
    roughness: Math.max(0.25, 0.92 - moisture * 0.65), // wet soil is glossy
    metalness: 0.04
  });
}

/**
 * Procedural grass material
 */
export function createGrassMaterial() {
  const normalMap = createNoiseNormalTexture(256, 256, 1.4, 2.5);
  normalMap.repeat.set(12, 12);

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#166534';
  ctx.fillRect(0, 0, 256, 256);

  // Micro blade streaks
  for (let i = 0; i < 4000; i++) {
    const gx = Math.random() * 256;
    const gy = Math.random() * 256;
    ctx.fillStyle = Math.random() > 0.4 ? '#15803d' : '#14532d';
    ctx.fillRect(gx, gy, 1, Math.random() * 4 + 2);
  }

  const albedo = new THREE.CanvasTexture(canvas);
  albedo.wrapS = THREE.RepeatWrapping;
  albedo.wrapT = THREE.RepeatWrapping;
  albedo.repeat.set(12, 12);

  return new THREE.MeshStandardMaterial({
    map: albedo,
    normalMap,
    normalScale: new THREE.Vector2(0.5, 0.5),
    roughness: 0.82,
    metalness: 0.02
  });
}

/**
 * Procedural metal material (Brushed aluminum, galvanized steel, copper)
 */
export function createMetalMaterial({ type = 'aluminum', roughness = 0.22 } = {}) {
  const colors = {
    aluminum: 0xd8e2ec,
    steel: 0x94a3b8,
    copper: 0xb45309,
    chrome: 0xf8fafc,
    gold: 0xfacc15
  };

  return new THREE.MeshStandardMaterial({
    color: colors[type] || colors.aluminum,
    metalness: 0.92,
    roughness: roughness
  });
}

/**
 * Procedural glass material (Clear optical glass)
 */
export function createGlassMaterial({ opacity = 0.35, color = 0xdbeafe } = {}) {
  return new THREE.MeshPhysicalMaterial({
    color,
    transmission: 0.88,
    opacity,
    transparent: true,
    roughness: 0.05,
    metalness: 0.1,
    ior: 1.52,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05
  });
}

/**
 * Procedural laboratory polished hardwood workbench material
 */
export function createWoodMaterial() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Rich walnut/teak base
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#1e293b');
  grad.addColorStop(0.5, '#0f172a');
  grad.addColorStop(1, '#1e293b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Grain lines
  ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
  for (let y = 0; y < 512; y += 4) {
    ctx.fillRect(0, y + (Math.sin(y * 0.05) * 3), 512, 1.5);
  }

  const albedo = new THREE.CanvasTexture(canvas);
  albedo.wrapS = THREE.RepeatWrapping;
  albedo.wrapT = THREE.RepeatWrapping;

  return new THREE.MeshStandardMaterial({
    map: albedo,
    roughness: 0.32,
    metalness: 0.15
  });
}

/**
 * High-Efficiency Monocrystalline Silicon Solar PV Panel Material
 */
export function createSolarPanelMaterial() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Anti-reflective dark navy silicon wafer
  ctx.fillStyle = '#06172e';
  ctx.fillRect(0, 0, 512, 512);

  // Solar wafer grid squares (6x6 cells)
  const cellW = 512 / 6;
  const cellH = 512 / 6;

  ctx.strokeStyle = '#020b18';
  ctx.lineWidth = 3;
  for (let i = 0; i <= 6; i++) {
    ctx.beginPath(); ctx.moveTo(i * cellW, 0); ctx.lineTo(i * cellW, 512); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i * cellH); ctx.lineTo(512, i * cellH); ctx.stroke();
  }

  // Silver busbars (thick lines)
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2.5;
  for (let c = 0; c < 6; c++) {
    const cx = c * cellW;
    ctx.beginPath(); ctx.moveTo(cx + cellW * 0.33, 0); ctx.lineTo(cx + cellW * 0.33, 512); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + cellW * 0.67, 0); ctx.lineTo(cx + cellW * 0.67, 512); ctx.stroke();
  }

  // Silver fingers (micro contact lines)
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.35)';
  ctx.lineWidth = 0.8;
  for (let y = 6; y < 512; y += 8) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  return new THREE.MeshPhysicalMaterial({
    map: texture,
    metalness: 0.85,
    roughness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    reflectivity: 0.95
  });
}

/**
 * Animated water stream/furrow material
 */
export function createWaterMaterial() {
  const normalMap = createNoiseNormalTexture(256, 256, 1.5, 3.0);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;

  return new THREE.MeshPhysicalMaterial({
    color: 0x0284c7,
    transmission: 0.82,
    opacity: 0.85,
    transparent: true,
    roughness: 0.08,
    metalness: 0.05,
    ior: 1.333,
    normalMap,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02
  });
}
