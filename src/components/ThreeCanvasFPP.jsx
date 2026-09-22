import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Eye, Move, Compass, Maximize2 } from 'lucide-react';

export default function ThreeCanvasFPP({
  sunlightIntensity = 800,  // W/m^2
  temperature = 32,          // °C
  clouds = 0,                // 0 to 100 %
  timeOfDay = '10:30 AM',
  voltage = 4.98,
  current = 0.48,
  power = 2.50,
  cameraMode = 'fpp',        // 'fpp' (First Person) | 'inspect' (Orbit table)
  setCameraMode
}) {
  const mountRef = useRef(null);
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const rendererRef = useRef(null);
  const multimeterDisplayRef = useRef(null);
  const ledMeshRef = useRef(null);
  const ledLightRef = useRef(null);
  const sunLightRef = useRef(null);
  const sunMeshRef = useRef(null);
  const sunRaysRef = useRef(null);

  // FPP Movement state
  const keysPressed = useRef({ w: false, a: false, s: false, d: false });
  const isMouseDown = useRef(false);
  const mousePos = useRef({ x: 0, y: 0 });
  const cameraEuler = useRef(new THREE.Euler(0, 0, 0, 'YXZ'));

  useEffect(() => {
    const currentMount = mountRef.current;
    if (!currentMount) return;
    const width = currentMount.clientWidth;
    const height = currentMount.clientHeight;

    // 1. Scene
    const scene = new THREE.Scene();
    sceneRef.current = scene;
    scene.background = new THREE.Color(0x7dd3fc); // bright sunny sky
    scene.fog = new THREE.FogExp2(0xbae6fd, 0.008);

    // 2. Camera (FPP initial view looking at rooftop table)
    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 500);
    camera.position.set(-0.2, 1.6, 2.4); // Standing height looking down at table
    cameraEuler.current.set(-0.35, 0.05, 0); // slightly tilted down
    camera.quaternion.setFromEuler(cameraEuler.current);
    cameraRef.current = camera;

    // 3. Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    rendererRef.current = renderer;
    currentMount.appendChild(renderer.domElement);

    // 4. Lighting & Golden Sun
    const sunLight = new THREE.DirectionalLight(0xfff7ed, 3.2);
    sunLight.position.set(-6, 14, 8);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 0.5;
    sunLight.shadow.camera.far = 40;
    sunLight.shadow.bias = -0.0005;
    scene.add(sunLight);
    sunLightRef.current = sunLight;

    const ambientLight = new THREE.AmbientLight(0x94a3b8, 1.4);
    scene.add(ambientLight);

    // Sun Sphere
    const sunMesh = new THREE.Mesh(
      new THREE.SphereGeometry(1.8, 32, 32),
      new THREE.MeshBasicMaterial({ color: 0xffea00 })
    );
    sunMesh.position.copy(sunLight.position);
    scene.add(sunMesh);
    sunMeshRef.current = sunMesh;

    // Golden Sun Rays Arrow indicators hitting the panel (matching the image)
    const raysGroup = new THREE.Group();
    for (let i = -1; i <= 1; i++) {
      const rayGeo = new THREE.CylinderGeometry(0.015, 0.03, 5, 8);
      const rayMat = new THREE.MeshBasicMaterial({ 
        color: 0xfde047, 
        transparent: true, 
        opacity: 0.65 
      });
      const ray = new THREE.Mesh(rayGeo, rayMat);
      ray.position.set(-1.8 + i * 0.35, 2.5, 0.6);
      ray.rotation.z = 0.45;
      ray.rotation.x = -0.25;
      raysGroup.add(ray);
    }
    scene.add(raysGroup);
    sunRaysRef.current = raysGroup;

    // 5. Rooftop Terrace Floor & Parapet Wall
    const floorGeo = new THREE.PlaneGeometry(24, 24);
    const floorMat = new THREE.MeshStandardMaterial({ 
      color: 0xcfd8dc, 
      roughness: 0.9, 
      metalness: 0.05 
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    // Parapet Wall in background
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.9 });
    const wall1 = new THREE.Mesh(new THREE.BoxGeometry(24, 1.1, 0.4), wallMat);
    wall1.position.set(0, 0.55, -6);
    wall1.castShadow = true;
    wall1.receiveShadow = true;
    scene.add(wall1);

    // Distant City Skyline & Mountain Silhouettes
    for (let i = 0; i < 9; i++) {
      const bldgH = 2.5 + Math.random() * 4;
      const bldg = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, bldgH, 2.2),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.8 })
      );
      bldg.position.set(-10 + i * 2.5, bldgH / 2 - 0.5, -12 - Math.random() * 4);
      scene.add(bldg);
    }

    // 6. Workbench Table
    const tableMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.6, metalness: 0.1 });
    const tabletop = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.08, 1.8), tableMat);
    tabletop.position.set(0, 0.85, 0.5);
    tabletop.receiveShadow = true;
    tabletop.castShadow = true;
    scene.add(tabletop);

    // Table legs
    for (const [lx, lz] of [[-1.6, -0.3], [1.6, -0.3], [-1.6, 1.3], [1.6, 1.3]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.85, 12), tableMat);
      leg.position.set(lx, 0.425, lz);
      leg.castShadow = true;
      scene.add(leg);
    }

    // 7. Solderless Breadboard on Table
    const bbMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 });
    const breadboard = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.04, 0.55), bbMat);
    breadboard.position.set(0.2, 0.91, 0.8);
    breadboard.castShadow = true;
    breadboard.receiveShadow = true;
    scene.add(breadboard);

    // Red & Blue power bus rails lines on breadboard
    const redRail = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.005, 0.02), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    redRail.position.set(0.2, 0.932, 0.57);
    scene.add(redRail);
    const blueRail = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.005, 0.02), new THREE.MeshBasicMaterial({ color: 0x3b82f6 }));
    blueRail.position.set(0.2, 0.932, 0.61);
    scene.add(blueRail);

    // 8. The Solar Panel on Support Struts (Left of table)
    const solarGroup = new THREE.Group();
    solarGroup.position.set(-1.1, 0.9, 0.5);
    scene.add(solarGroup);

    // Struts
    const strutMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8 });
    const s1 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.45, 0.05), strutMat);
    s1.position.set(-0.35, 0.22, -0.2);
    const s2 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.2, 0.05), strutMat);
    s2.position.set(-0.35, 0.1, 0.2);
    const s3 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.45, 0.05), strutMat);
    s3.position.set(0.35, 0.22, -0.2);
    const s4 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.2, 0.05), strutMat);
    s4.position.set(0.35, 0.1, 0.2);
    solarGroup.add(s1, s2, s3, s4);

    // Panel Frame & Cells (Angled ~35 degrees toward sun)
    const pGroup = new THREE.Group();
    pGroup.position.set(0, 0.35, 0);
    pGroup.rotation.x = 0.55;
    solarGroup.add(pGroup);

    const pFrame = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.04, 0.8), strutMat);
    pFrame.castShadow = true;
    pGroup.add(pFrame);

    // Photovoltaic cells
    const cellMat = new THREE.MeshPhysicalMaterial({ 
      color: 0x072852, 
      metalness: 0.8, 
      roughness: 0.15,
      clearcoat: 1.0 
    });
    const pCells = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 0.72), cellMat);
    pCells.rotation.x = -Math.PI / 2;
    pCells.position.y = 0.022;
    pGroup.add(pCells);

    // 9. Digital Multimeter (Yellow Rubber Housing)
    const meterGroup = new THREE.Group();
    meterGroup.position.set(1.05, 0.9, 0.65);
    scene.add(meterGroup);

    const mBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.42, 0.14),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 })
    );
    mBody.rotation.x = -0.3; // tilted back
    mBody.position.y = 0.18;
    mBody.castShadow = true;
    meterGroup.add(mBody);

    // LCD Screen
    const mScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.2, 0.1),
      new THREE.MeshBasicMaterial({ color: 0xd9f99d }) // pale greenish lcd
    );
    mScreen.position.set(0, 0.28, 0.08);
    mScreen.rotation.x = -0.3;
    meterGroup.add(mScreen);
    multimeterDisplayRef.current = mScreen;

    // Multimeter Rotary Dial
    const mDial = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.04, 0.02, 16),
      new THREE.MeshStandardMaterial({ color: 0x1e293b })
    );
    mDial.rotation.x = Math.PI / 2 - 0.3;
    mDial.position.set(0, 0.16, 0.07);
    meterGroup.add(mDial);

    // 10. Charge Controller (Black box between panel & breadboard)
    const ctrlMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.12, 0.18),
      new THREE.MeshStandardMaterial({ color: 0x182030, roughness: 0.3 })
    );
    ctrlMesh.position.set(-0.35, 0.95, 0.6);
    ctrlMesh.castShadow = true;
    scene.add(ctrlMesh);

    // 11. Glowing Green LED Diode on Breadboard
    const ledMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 16), ledMat);
    led.position.set(0.4, 0.97, 0.8);
    scene.add(led);
    ledMeshRef.current = led;

    // LED Glow Light (illuminate breadboard surface)
    const ledPointLight = new THREE.PointLight(0x22c55e, 1.8, 0.8);
    ledPointLight.position.set(0.4, 1.0, 0.8);
    scene.add(ledPointLight);
    ledLightRef.current = ledPointLight;

    // 12. Open Laptop with Live Scope View on Screen
    const laptopGroup = new THREE.Group();
    laptopGroup.position.set(0.5, 0.89, -0.05);
    scene.add(laptopGroup);

    // Laptop Base
    const lapBase = new THREE.Mesh(
      new THREE.BoxGeometry(0.7, 0.02, 0.5),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7 })
    );
    lapBase.castShadow = true;
    laptopGroup.add(lapBase);

    // Laptop Screen
    const lapScreenGroup = new THREE.Group();
    lapScreenGroup.position.set(0, 0.01, -0.24);
    lapScreenGroup.rotation.x = 0.25; // tilted open
    laptopGroup.add(lapScreenGroup);

    const lapLid = new THREE.Mesh(
      new THREE.BoxGeometry(0.7, 0.45, 0.02),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8 })
    );
    lapLid.position.y = 0.225;
    lapLid.castShadow = true;
    lapScreenGroup.add(lapLid);

    // Scope Display Texture
    const lapDisplay = new THREE.Mesh(
      new THREE.PlaneGeometry(0.65, 0.4),
      new THREE.MeshBasicMaterial({ color: 0x091428 })
    );
    lapDisplay.position.set(0, 0.225, 0.012);
    lapScreenGroup.add(lapDisplay);

    // 13. Jumper Wires Curves
    const createWire = (p1, p2, color) => {
      const curve = new THREE.CatmullRomCurve3([
        p1,
        new THREE.Vector3((p1.x + p2.x) / 2, Math.max(p1.y, p2.y) + 0.1, (p1.z + p2.z) / 2),
        p2
      ]);
      const tubeGeo = new THREE.TubeGeometry(curve, 20, 0.008, 8, false);
      const tubeMat = new THREE.MeshStandardMaterial({ color, roughness: 0.5 });
      const wireMesh = new THREE.Mesh(tubeGeo, tubeMat);
      wireMesh.castShadow = true;
      scene.add(wireMesh);
    };

    // Solar to Controller (Red & Black)
    createWire(new THREE.Vector3(-0.8, 1.05, 0.5), new THREE.Vector3(-0.45, 0.98, 0.6), 0xef4444);
    createWire(new THREE.Vector3(-0.8, 1.02, 0.52), new THREE.Vector3(-0.45, 0.96, 0.62), 0x111827);

    // Controller to Breadboard (Red & Black)
    createWire(new THREE.Vector3(-0.22, 0.98, 0.6), new THREE.Vector3(0.0, 0.93, 0.8), 0xef4444);
    createWire(new THREE.Vector3(-0.22, 0.96, 0.62), new THREE.Vector3(0.0, 0.93, 0.85), 0x111827);

    // Multimeter Probes to Breadboard (Red & Black)
    createWire(new THREE.Vector3(0.95, 0.95, 0.65), new THREE.Vector3(0.45, 0.93, 0.8), 0xef4444);
    createWire(new THREE.Vector3(1.0, 0.95, 0.65), new THREE.Vector3(0.48, 0.93, 0.8), 0x111827);

    // 14. Event Listeners for FPP Walking & Mouse Look
    const onKeyDown = (e) => {
      const key = e.key.toLowerCase();
      if (keysPressed.current[key] !== undefined) {
        keysPressed.current[key] = true;
      }
    };
    const onKeyUp = (e) => {
      const key = e.key.toLowerCase();
      if (keysPressed.current[key] !== undefined) {
        keysPressed.current[key] = false;
      }
    };

    const onMouseDown = (e) => {
      isMouseDown.current = true;
      mousePos.current = { x: e.clientX, y: e.clientY };
    };
    const onMouseUp = () => {
      isMouseDown.current = false;
    };
    const onMouseMove = (e) => {
      if (!isMouseDown.current) return;
      const dx = e.clientX - mousePos.current.x;
      const dy = e.clientY - mousePos.current.y;
      mousePos.current = { x: e.clientX, y: e.clientY };

      const sensitivity = 0.003;
      cameraEuler.current.y -= dx * sensitivity;
      cameraEuler.current.x -= dy * sensitivity;
      // Clamp vertical look
      cameraEuler.current.x = Math.max(-Math.PI / 3, Math.min(Math.PI / 3, cameraEuler.current.x));

      camera.quaternion.setFromEuler(cameraEuler.current);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    currentMount.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('mousemove', onMouseMove);

    // 15. Animation Loop
    let animationFrameId;
    const clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const delta = clock.getDelta();

      // FPP Walking physics
      const moveSpeed = 2.5 * delta;
      const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
      forward.y = 0;
      forward.normalize();

      const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
      right.y = 0;
      right.normalize();

      if (keysPressed.current.w) camera.position.addScaledVector(forward, moveSpeed);
      if (keysPressed.current.s) camera.position.addScaledVector(forward, -moveSpeed);
      if (keysPressed.current.a) camera.position.addScaledVector(right, -moveSpeed);
      if (keysPressed.current.d) camera.position.addScaledVector(right, moveSpeed);

      // Keep camera above rooftop floor
      camera.position.y = Math.max(1.3, Math.min(3.5, camera.position.y));

      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!currentMount) return;
      const w = currentMount.clientWidth;
      const h = currentMount.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      currentMount.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('resize', handleResize);
      if (currentMount && renderer.domElement) {
        currentMount.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, []);

  // Update Sun and Ambient Light based on Sunlight slider
  useEffect(() => {
    if (!sunLightRef.current || !sceneRef.current) return;
    const intensityNorm = Math.min(sunlightIntensity / 1000, 1.2);
    sunLightRef.current.intensity = 1.0 + intensityNorm * 2.5;

    // Sky color transition
    const cloudFactor = clouds / 100;
    const skyHex = cloudFactor > 0.4 ? 0x94a3b8 : 0x7dd3fc;
    sceneRef.current.background = new THREE.Color(skyHex);

    if (sunRaysRef.current) {
      sunRaysRef.current.visible = clouds < 60 && sunlightIntensity > 200;
    }
  }, [sunlightIntensity, clouds]);

  return (
    <div 
      ref={mountRef} 
      className="relative w-full h-full min-h-[580px] rounded-2xl overflow-hidden shadow-2xl border border-slate-800 bg-slate-950 cursor-crosshair"
    >
      {/* FPP Controls Overlay Banner */}
      <div className="absolute top-4 left-4 z-20 flex items-center gap-3 bg-slate-900/85 backdrop-blur-md px-4 py-2 rounded-xl border border-slate-700/70 text-xs text-slate-200 shadow-xl">
        <div className="flex items-center gap-2 text-cyan-400 font-bold">
          <Move className="w-4 h-4" />
          <span>FPP Camera:</span>
        </div>
        <div className="flex items-center gap-1.5 font-mono text-slate-300">
          <span className="bg-slate-800 px-1.5 py-0.5 rounded border border-slate-700 font-bold">W</span>
          <span className="bg-slate-800 px-1.5 py-0.5 rounded border border-slate-700 font-bold">A</span>
          <span className="bg-slate-800 px-1.5 py-0.5 rounded border border-slate-700 font-bold">S</span>
          <span className="bg-slate-800 px-1.5 py-0.5 rounded border border-slate-700 font-bold">D</span>
          <span className="text-slate-400 ml-1">to Walk</span>
        </div>
        <span className="text-slate-600">|</span>
        <div className="text-slate-400">Click & Drag to Look Around</div>
      </div>

      {/* Floating 3D Component Property Badges (Matching Screenshot Exactly) */}
      <div className="absolute left-[20%] top-[42%] z-10 bg-slate-900/90 backdrop-blur-md border border-slate-700/80 rounded-xl p-2.5 text-[11px] font-mono shadow-2xl pointer-events-none">
        <div className="font-bold text-slate-200 border-b border-slate-800 pb-1 mb-1 font-sans">Solar Panel</div>
        <div className="text-slate-300">V: <span className="text-amber-300 font-bold">5.21 V</span></div>
        <div className="text-slate-300">I: <span className="text-cyan-300 font-bold">{current.toFixed(2)} A</span></div>
        <div className="text-slate-300">P: <span className="text-emerald-300 font-bold">{power.toFixed(2)} W</span></div>
      </div>

      <div className="absolute left-[42%] top-[45%] z-10 bg-slate-900/90 backdrop-blur-md border border-slate-700/80 rounded-xl p-2 text-[10px] font-mono shadow-2xl pointer-events-none">
        <div className="font-bold text-slate-200 border-b border-slate-800 pb-0.5 mb-0.5 font-sans">Charge Controller</div>
        <div className="text-slate-300">IN: 5.21 V &nbsp;0.48 A</div>
        <div className="text-emerald-400 font-bold">OUT: {voltage.toFixed(2)} V &nbsp;0.45 A</div>
      </div>

      <div className="absolute left-[58%] top-[48%] z-10 bg-emerald-950/90 backdrop-blur-md border border-emerald-600/80 rounded-lg px-2.5 py-1 text-[11px] font-bold text-emerald-300 shadow-2xl pointer-events-none flex items-center gap-1.5">
        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
        LED [ON]
      </div>

      <div className="absolute left-[72%] top-[45%] z-10 bg-amber-400 text-slate-950 rounded-xl px-3 py-1.5 text-xs font-mono font-bold shadow-2xl pointer-events-none border-2 border-amber-500">
        Multimeter: <span className="text-base">{voltage.toFixed(2)} V</span>
      </div>

      {/* Crosshair Center for FPP immersion */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-3 h-3 pointer-events-none opacity-40">
        <div className="w-full h-0.5 bg-white absolute top-1/2 -translate-y-1/2"></div>
        <div className="h-full w-0.5 bg-white absolute left-1/2 -translate-x-1/2"></div>
      </div>
    </div>
  );
}
