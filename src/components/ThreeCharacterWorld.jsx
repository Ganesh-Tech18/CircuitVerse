import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Move, Eye, Sparkles, X, CheckCircle, Info, Zap } from 'lucide-react';

export default function ThreeCharacterWorld({
  sunlight = 800,
  temperature = 32,
  clouds = 0,
  voltage = 4.98,
  current = 0.48,
  power = 2.50
}) {
  const mountRef = useRef(null);
  const [interactTarget, setInteractTarget] = useState(null);
  const [activeModal, setActiveModal] = useState(null);
  const [characterState, setCharacterState] = useState({ isRunning: false, isCrouching: false });

  // Player Character Physics
  const player = useRef({
    position: new THREE.Vector3(0, 1.6, 3.5),
    velocity: new THREE.Vector3(),
    rotation: new THREE.Euler(0, 0, 0, 'YXZ'),
    isGrounded: true,
    height: 1.6, // normal eye height
    speed: 3.5
  });

  const keys = useRef({
    w: false, a: false, s: false, d: false,
    shift: false, space: false, c: false, e: false
  });

  const isMouseDown = useRef(false);
  const mousePos = useRef({ x: 0, y: 0 });
  const componentsList = useRef([]);

  useEffect(() => {
    const currentMount = mountRef.current;
    if (!currentMount) return;
    const width = currentMount.clientWidth;
    const height = currentMount.clientHeight;

    // 1. Scene & Atmosphere
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x7dd3fc);
    scene.fog = new THREE.FogExp2(0xbbe1fa, 0.007);

    // 2. Camera attached to Character Eyes
    const camera = new THREE.PerspectiveCamera(55, width / height, 0.1, 500);
    camera.position.copy(player.current.position);

    // 3. Renderer with PBR Post-processing feel
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    currentMount.appendChild(renderer.domElement);

    // 4. Photorealistic Sunlight & Shadows
    const sunLight = new THREE.DirectionalLight(0xfffaed, 3.2);
    sunLight.position.set(-8, 16, 8);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 0.5;
    sunLight.shadow.camera.far = 45;
    sunLight.shadow.camera.left = -12;
    sunLight.shadow.camera.right = 12;
    sunLight.shadow.camera.top = 12;
    sunLight.shadow.camera.bottom = -12;
    scene.add(sunLight);

    const ambientLight = new THREE.AmbientLight(0x94a3b8, 1.2);
    scene.add(ambientLight);

    // Glowing Sun Disc
    const sunMesh = new THREE.Mesh(
      new THREE.SphereGeometry(2.0, 32, 32),
      new THREE.MeshBasicMaterial({ color: 0xffea00 })
    );
    sunMesh.position.copy(sunLight.position);
    scene.add(sunMesh);

    // 5. Rooftop Terrace Concrete Ground
    const floorGeo = new THREE.PlaneGeometry(35, 35);
    const floorMat = new THREE.MeshStandardMaterial({ 
      color: 0xb0bec5, 
      roughness: 0.85, 
      metalness: 0.05 
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    // Concrete Parapet Perimeter Walls
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xdde3ea, roughness: 0.8 });
    const wallNorth = new THREE.Mesh(new THREE.BoxGeometry(35, 1.3, 0.5), wallMat);
    wallNorth.position.set(0, 0.65, -10);
    wallNorth.castShadow = true;
    wallNorth.receiveShadow = true;
    scene.add(wallNorth);

    // Distant City Skyline & Mountains
    for (let i = 0; i < 14; i++) {
      const bh = 4 + Math.random() * 6;
      const bldg = new THREE.Mesh(
        new THREE.BoxGeometry(3, bh, 3),
        new THREE.MeshStandardMaterial({ color: 0x90a4ae, roughness: 0.7 })
      );
      bldg.position.set(-18 + i * 2.8, bh / 2 - 1, -16 - Math.random() * 5);
      scene.add(bldg);
    }

    // 6. Electronics Workbench (Table)
    const tableMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5, metalness: 0.2 });
    const tableTop = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.08, 2.0), tableMat);
    tableTop.position.set(0, 0.85, 0.4);
    tableTop.castShadow = true;
    tableTop.receiveShadow = true;
    scene.add(tableTop);

    // Table legs
    for (const [lx, lz] of [[-1.9, -0.4], [1.9, -0.4], [-1.9, 1.2], [1.9, 1.2]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.85, 12), tableMat);
      leg.position.set(lx, 0.425, lz);
      leg.castShadow = true;
      scene.add(leg);
    }

    // 7. Interactive 3D Components on the Table
    // Breadboard
    const breadboard = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.04, 0.6),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 })
    );
    breadboard.position.set(0.2, 0.91, 0.65);
    breadboard.castShadow = true;
    breadboard.receiveShadow = true;
    scene.add(breadboard);

    // Solar Panel Assembly
    const solarGroup = new THREE.Group();
    solarGroup.position.set(-1.2, 0.9, 0.4);
    scene.add(solarGroup);

    const pFrame = new THREE.Mesh(
      new THREE.BoxGeometry(1.2, 0.04, 0.9),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8 })
    );
    pFrame.rotation.x = 0.55;
    pFrame.position.y = 0.35;
    pFrame.castShadow = true;
    solarGroup.add(pFrame);

    const pCells = new THREE.Mesh(
      new THREE.PlaneGeometry(1.12, 0.82),
      new THREE.MeshPhysicalMaterial({ color: 0x072852, metalness: 0.85, roughness: 0.1, clearcoat: 1.0 })
    );
    pCells.rotation.x = -Math.PI / 2 + 0.55;
    pCells.position.set(0, 0.375, 0.02);
    solarGroup.add(pCells);

    // Digital Multimeter (Yellow)
    const meterGroup = new THREE.Group();
    meterGroup.position.set(1.2, 0.9, 0.55);
    scene.add(meterGroup);

    const meterBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, 0.44, 0.15),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.3 })
    );
    meterBody.rotation.x = -0.3;
    meterBody.position.y = 0.2;
    meterBody.castShadow = true;
    meterGroup.add(meterBody);

    // Glowing Green LED on Breadboard
    const ledMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.04, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0x22c55e })
    );
    ledMesh.position.set(0.45, 0.97, 0.65);
    scene.add(ledMesh);

    const ledLight = new THREE.PointLight(0x22c55e, 2.0, 1.2);
    ledLight.position.set(0.45, 1.02, 0.65);
    scene.add(ledLight);

    // Charge Controller Box
    const ctrlMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.12, 0.2),
      new THREE.MeshStandardMaterial({ color: 0x182030, roughness: 0.4 })
    );
    ctrlMesh.position.set(-0.35, 0.95, 0.5);
    ctrlMesh.castShadow = true;
    scene.add(ctrlMesh);

    // Setup Interactive Raycast Targets
    componentsList.current = [
      { name: 'Solar PV Panel (10W)', pos: new THREE.Vector3(-1.2, 1.2, 0.4), id: 'solar' },
      { name: 'Digital Multimeter', pos: new THREE.Vector3(1.2, 1.1, 0.55), id: 'multimeter' },
      { name: 'Breadboard & Circuit', pos: new THREE.Vector3(0.2, 1.0, 0.65), id: 'breadboard' },
      { name: 'MPPT Charge Controller', pos: new THREE.Vector3(-0.35, 1.0, 0.5), id: 'controller' },
    ];

    // 8. Event Listeners for Player Character
    const onKeyDown = (e) => {
      const k = e.key.toLowerCase();
      if (k === 'w') keys.current.w = true;
      if (k === 'a') keys.current.a = true;
      if (k === 's') keys.current.s = true;
      if (k === 'd') keys.current.d = true;
      if (e.key === 'Shift') keys.current.shift = true;
      if (e.key === ' ' || k === 'space') {
        if (player.current.isGrounded) {
          player.current.velocity.y = 5.2; // Jump impulse
          player.current.isGrounded = false;
        }
      }
      if (k === 'c') {
        player.current.height = 0.9; // Crouch
      }
      if (k === 'e') {
        // Access target
        if (interactTarget) {
          setActiveModal(interactTarget);
        }
      }
    };

    const onKeyUp = (e) => {
      const k = e.key.toLowerCase();
      if (k === 'w') keys.current.w = false;
      if (k === 'a') keys.current.a = false;
      if (k === 's') keys.current.s = false;
      if (k === 'd') keys.current.d = false;
      if (e.key === 'Shift') keys.current.shift = false;
      if (k === 'c') {
        player.current.height = 1.6; // Stand up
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

      const sens = 0.003;
      player.current.rotation.y -= dx * sens;
      player.current.rotation.x -= dy * sens;
      player.current.rotation.x = Math.max(-Math.PI / 2.5, Math.min(Math.PI / 2.5, player.current.rotation.x));
      camera.quaternion.setFromEuler(player.current.rotation);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    currentMount.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('mousemove', onMouseMove);

    // 9. Animation & Physics Loop
    let animId;
    const clock = new THREE.Clock();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const dt = clock.getDelta();

      // Gravity & Jumping physics
      player.current.velocity.y -= 14.8 * dt; // Gravity
      player.current.position.y += player.current.velocity.y * dt;

      // Ground collision
      if (player.current.position.y <= player.current.height) {
        player.current.position.y = player.current.height;
        player.current.velocity.y = 0;
        player.current.isGrounded = true;
      }

      // Horizontal Walking / Sprinting
      const speedMultiplier = keys.current.shift ? 1.8 : 1.0;
      const moveSpeed = player.current.speed * speedMultiplier * dt;

      const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
      forward.y = 0;
      forward.normalize();

      const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
      right.y = 0;
      right.normalize();

      if (keys.current.w) player.current.position.addScaledVector(forward, moveSpeed);
      if (keys.current.s) player.current.position.addScaledVector(forward, -moveSpeed);
      if (keys.current.a) player.current.position.addScaledVector(right, -moveSpeed);
      if (keys.current.d) player.current.position.addScaledVector(right, moveSpeed);

      // Bound player to rooftop terrace
      player.current.position.x = Math.max(-8, Math.min(8, player.current.position.x));
      player.current.position.z = Math.max(-8, Math.min(8, player.current.position.z));

      camera.position.copy(player.current.position);

      // Check Proximity to Components for [E] Interaction Prompt
      let closest = null;
      let minDist = 2.2;
      for (const comp of componentsList.current) {
        const dist = player.current.position.distanceTo(comp.pos);
        if (dist < minDist) {
          closest = comp;
          minDist = dist;
        }
      }
      setInteractTarget(closest);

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
      cancelAnimationFrame(animId);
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

  return (
    <div ref={mountRef} className="relative w-full h-full bg-slate-950 overflow-hidden select-none cursor-crosshair">
      {/* HUD: Character Controls Guide */}
      <div className="absolute top-4 left-4 z-20 flex flex-col gap-1.5 bg-slate-900/90 backdrop-blur-md px-3.5 py-2.5 rounded-xl border border-slate-700/80 text-xs shadow-2xl text-slate-200">
        <div className="flex items-center gap-2 font-bold text-sky-400">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping"></span>
          <span>Playable Character Mode</span>
        </div>
        <div className="grid grid-cols-2 gap-x-3 gap-y-1 font-mono text-[11px] text-slate-300">
          <span><b className="text-amber-300">W, A, S, D</b> : Walk</span>
          <span><b className="text-amber-300">Shift</b> : Sprint</span>
          <span><b className="text-amber-300">Space</b> : Jump</span>
          <span><b className="text-amber-300">C</b> : Crouch</span>
        </div>
        <div className="text-[10px] text-slate-400 border-t border-slate-800 pt-1">
          Click & drag to look around | Walk up to devices & press <b className="text-emerald-400 font-bold">[E]</b>
        </div>
      </div>

      {/* Proximity Interaction Popup when close to a device */}
      {interactTarget && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 translate-y-8 z-30 bg-slate-900/95 border-2 border-emerald-500 rounded-2xl px-5 py-2.5 shadow-2xl backdrop-blur-md flex items-center gap-3 animate-bounce">
          <div className="w-8 h-8 rounded-full bg-emerald-500 text-slate-950 font-extrabold flex items-center justify-center text-sm shadow">
            E
          </div>
          <div>
            <div className="text-xs font-bold text-white">Access {interactTarget.name}</div>
            <div className="text-[10px] text-slate-400">Press [E] to inspect readings & configuration</div>
          </div>
        </div>
      )}

      {/* Crosshair Center */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none opacity-50">
        <div className="w-full h-0.5 bg-white absolute top-1/2 -translate-y-1/2"></div>
        <div className="h-full w-0.5 bg-white absolute left-1/2 -translate-x-1/2"></div>
      </div>

      {/* Interactive Modal (When user presses E on a component) */}
      {activeModal && (
        <div className="absolute inset-0 z-40 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-2xl p-5 shadow-2xl text-slate-100 flex flex-col gap-4 font-sans">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2 font-bold text-sm text-sky-400">
                <Zap className="w-4 h-4" />
                <span>{activeModal.name} Details</span>
              </div>
              <button
                onClick={() => setActiveModal(null)}
                className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2 text-xs font-mono">
              <div className="flex justify-between bg-slate-950 p-2 rounded-lg">
                <span className="text-slate-400">Terminal Voltage:</span>
                <span className="text-amber-300 font-bold">{voltage.toFixed(2)} V</span>
              </div>
              <div className="flex justify-between bg-slate-950 p-2 rounded-lg">
                <span className="text-slate-400">Operating Current:</span>
                <span className="text-cyan-300 font-bold">{current.toFixed(2)} A</span>
              </div>
              <div className="flex justify-between bg-slate-950 p-2 rounded-lg">
                <span className="text-slate-400">Calculated Power:</span>
                <span className="text-emerald-400 font-bold">{power.toFixed(2)} W</span>
              </div>
              <div className="flex justify-between bg-slate-950 p-2 rounded-lg">
                <span className="text-slate-400">Ambient Sunlight:</span>
                <span className="text-amber-400 font-bold">{sunlight} W/m²</span>
              </div>
            </div>

            <button
              onClick={() => setActiveModal(null)}
              className="w-full py-2 bg-sky-600 hover:bg-sky-500 font-bold text-xs rounded-xl shadow transition text-white"
            >
              Close & Return to Character Control
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
