import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { 
  Eye, Move, Sparkles, X, CheckCircle, Info, Zap, Moon, Sun, 
  CloudRain, Gauge, Activity, Camera, Sliders, Shield, RefreshCw, Cpu
} from 'lucide-react';
import { RealisticLighting } from '../engine/RealisticLighting';
import { PhysicsEngine } from '../engine/PhysicsEngine';
import { EnvironmentSimulation } from '../engine/EnvironmentSimulation';
import { buildEnvironmentScenario } from '../engine/EnvironmentScenarios';
import { createWoodMaterial, createMetalMaterial } from '../engine/PBRMaterials';
import { generateProceduralTabletopSnapshot } from '../utils/tabletopSnapshotGenerator';
import AICircuitAssistant from './AICircuitAssistant';

export default function ThreeCharacterWorld({
  activeScene = 'classroom', // 'classroom' | 'house' | 'farm' | 'factory' | 'road'
  sunlight = 800,
  temperature = 32,
  clouds = 0,
  timeOfDay = '10:30 AM',
  activeWeather = 'Sunny',
  voltage = 4.98,
  current = 0.48,
  power = 2.50,
  isRunning = true,
  placedComponents = [],
  wires = [],
  onTelemetryUpdate = null,
  currentLang = 'en'
}) {
  const mountRef = useRef(null);

  // Graphics Quality Preset: 'LOW' | 'MEDIUM' | 'HIGH' | 'ULTRA'
  const [graphicsQuality, setGraphicsQuality] = useState('HIGH');
  // Camera Mode: 'fpp' | 'tpp' | 'orbit'
  const [cameraMode, setCameraMode] = useState('fpp');
  // Volumetric Sun Rays Toggle (Allows student to disable rays for ultra-clean workbench visibility)
  const [sunRaysEnabled, setSunRaysEnabled] = useState(true);
  
  // Interactive inspection modal
  const [interactTarget, setInteractTarget] = useState(null);
  const [activeModal, setActiveModal] = useState(null);

  // Synchronized Refs to eliminate stale closures in animation render loop
  const activeWeatherRef = useRef(activeWeather);
  const isRunningRef = useRef(isRunning);
  const activeSceneRef = useRef(activeScene);
  const voltageRef = useRef(voltage);
  const interactTargetRef = useRef(null);

  useEffect(() => { activeWeatherRef.current = activeWeather; }, [activeWeather]);
  useEffect(() => { isRunningRef.current = isRunning; }, [isRunning]);
  useEffect(() => { activeSceneRef.current = activeScene; }, [activeScene]);
  useEffect(() => { voltageRef.current = voltage; }, [voltage]);

  // Engine Instances
  const lightingRef = useRef(null);
  const physicsRef = useRef(new PhysicsEngine());
  const envSimRef = useRef(new EnvironmentSimulation({
    sunlight, temperature, clouds, timeOfDay
  }));

  // Three.js References
  const sceneRef = useRef(null);
  const rendererRef = useRef(null);
  const cameraRef = useRef(null);
  const envGroupRef = useRef(null);
  const componentsGroupRef = useRef(null);
  const wiresGroupRef = useRef(null);
  const componentsList = useRef([]);

  // Animated Actuator & Atmosphere Meshes
  const animatedServosRef = useRef([]);
  const animatedMotorsRef = useRef([]);
  const waterSprayParticlesRef = useRef(null);
  const rainSystemRef = useRef(null);
  const stormCloudsGroupRef = useRef(null);
  const splashSystemRef = useRef(null);
  const tableBulbsMeshRef = useRef([]);

  // Sync Sun Rays Toggle with Lighting Engine
  useEffect(() => {
    if (lightingRef.current) {
      lightingRef.current.setSunRaysEnabled(sunRaysEnabled);
    }
  }, [sunRaysEnabled]);

  // Control Keys & Mouse Input
  const keys = useRef({
    w: false, a: false, s: false, d: false,
    shift: false, space: false, c: false, e: false
  });
  const isMouseDown = useRef(false);
  const mousePos = useRef({ x: 0, y: 0 });
  const cameraRotation = useRef(new THREE.Euler(0, 0, 0, 'YXZ'));

  // Sync Camera Mode with Physics Engine
  useEffect(() => {
    physicsRef.current.cameraMode = cameraMode;
  }, [cameraMode]);

  // Sync Graphics Quality with Lighting Engine
  useEffect(() => {
    if (lightingRef.current) {
      lightingRef.current.setQualityPreset(graphicsQuality);
    }
  }, [graphicsQuality]);

  // Update Environment Simulation Inputs
  useEffect(() => {
    const sim = envSimRef.current;
    sim.sunlight = sunlight;
    sim.temperature = temperature;
    sim.clouds = clouds;
    sim.timeOfDay = timeOfDay;
    sim.rainRate = activeWeather === 'Rainy' ? 45 : 0;
    sim.soilMoisture = activeWeather === 'Rainy' ? 85 : 35;

    if (onTelemetryUpdate) {
      const snap = sim.getTelemetrySnapshot();
      onTelemetryUpdate(snap);
    }
  }, [sunlight, temperature, clouds, timeOfDay, activeWeather, onTelemetryUpdate]);

  // Primary Three.js Engine Lifecycle
  useEffect(() => {
    const currentMount = mountRef.current;
    if (!currentMount) return;

    const width = currentMount.clientWidth || window.innerWidth || 1280;
    const height = currentMount.clientHeight || window.innerHeight || 720;

    // 1. Scene & Renderer with PBR Configuration
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    currentMount.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // 2. Camera Setup (Perspective 55° FOV)
    const camera = new THREE.PerspectiveCamera(55, width / height, 0.1, 500);
    camera.position.set(0, 1.6, 2.7);
    cameraRef.current = camera;

    // 3. Initialize Realistic Lighting Engine
    const lighting = new RealisticLighting(scene, renderer);
    lightingRef.current = lighting;
    lighting.setQualityPreset(graphicsQuality);

    // 4. Modular Environment Scenario Group
    const envGroup = new THREE.Group();
    scene.add(envGroup);
    envGroupRef.current = envGroup;

    // 5. Workbench (Table) Construction
    const tableGroup = new THREE.Group();
    const tableMat = createWoodMaterial();
    const tableTop = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.08, 2.2), tableMat);
    tableTop.position.set(0, 0.85, 0.35);
    tableTop.castShadow = true;
    tableTop.receiveShadow = true;
    tableGroup.add(tableTop);

    // Table legs with chrome metal trim
    const legMat = createMetalMaterial({ type: 'steel', roughness: 0.35 });
    for (const [lx, lz] of [[-2.0, -0.6], [2.0, -0.6], [-2.0, 1.3], [2.0, 1.3]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.85, 16), legMat);
      leg.position.set(lx, 0.425, lz);
      leg.castShadow = true;
      tableGroup.add(leg);
    }
    scene.add(tableGroup);

    // 6. Overhead Studio Workbench Lighting Rig
    const barMat = createMetalMaterial({ type: 'steel', roughness: 0.2 });
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 3.6, 12), barMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 2.25, 0.35);
    scene.add(bar);

    for (const px of [-1.8, 1.8]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.45, 12), barMat);
      pole.position.set(px, 1.52, 0.35);
      scene.add(pole);
    }

    // 3 Studio Pendant Work Lamps with glowing filaments
    tableBulbsMeshRef.current = [];
    for (const bx of [-1.2, 0, 1.2]) {
      const shade = new THREE.Mesh(
        new THREE.ConeGeometry(0.16, 0.18, 16, 1, true),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3, side: THREE.DoubleSide })
      );
      shade.position.set(bx, 2.12, 0.35);
      scene.add(shade);

      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.04, 16, 16),
        new THREE.MeshStandardMaterial({
          color: 0xffedd5,
          emissive: 0xfbbf24,
          emissiveIntensity: 2.2,
          roughness: 0.1
        })
      );
      bulb.position.set(bx, 2.05, 0.35);
      scene.add(bulb);
      tableBulbsMeshRef.current.push(bulb);

      const bulbLight = new THREE.PointLight(0xffedd5, 1.8, 4.0, 1.5);
      bulbLight.position.set(bx, 2.02, 0.35);
      bulbLight.castShadow = false;
      scene.add(bulbLight);
    }

    // 7. Realistic Overhead Storm Clouds & Dynamic Rain Drops System (No square boxes!)
    // A. Overhead Volumetric Storm Clouds from which rain realistically falls
    const stormClouds = new THREE.Group();
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.95,
      metalness: 0.1,
      flatShading: true,
      transparent: true,
      opacity: 0.90
    });
    for (let c = 0; c < 18; c++) {
      const puff = new THREE.Mesh(
        new THREE.DodecahedronGeometry(2.4 + Math.random() * 2.2, 1),
        cloudMat
      );
      puff.position.set(
        (Math.random() - 0.5) * 36,
        15 + Math.random() * 3,
        (Math.random() - 0.5) * 36
      );
      puff.scale.set(1.6 + Math.random() * 0.8, 0.55, 1.4 + Math.random() * 0.6);
      stormClouds.add(puff);
    }
    stormClouds.visible = activeWeatherRef.current === 'Rainy';
    scene.add(stormClouds);
    stormCloudsGroupRef.current = stormClouds;

    // B. Realistic Dynamic Rain Drop Streaks (LineSegments instead of box points)
    const rainCount = 2800;
    const rainGeo = new THREE.BufferGeometry();
    const rainPos = new Float32Array(rainCount * 6); // 2 vertices per streak line
    for (let i = 0; i < rainCount; i++) {
      const rx = (Math.random() - 0.5) * 36;
      const ry = Math.random() * 18;
      const rz = (Math.random() - 0.5) * 36;
      // Top vertex of raindrop streak
      rainPos[i * 6] = rx;
      rainPos[i * 6 + 1] = ry;
      rainPos[i * 6 + 2] = rz;
      // Bottom vertex of raindrop streak (motion blurred drop with wind slant)
      rainPos[i * 6 + 3] = rx + 0.04;
      rainPos[i * 6 + 4] = ry - 0.70;
      rainPos[i * 6 + 5] = rz;
    }
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    const rainMat = new THREE.LineBasicMaterial({
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending
    });
    const rainStreaks = new THREE.LineSegments(rainGeo, rainMat);
    rainStreaks.visible = activeWeatherRef.current === 'Rainy';
    scene.add(rainStreaks);
    rainSystemRef.current = rainStreaks;

    // C. Animated Ground & Table Rain Splash Ripples
    const splashGroup = new THREE.Group();
    const splashCount = 35;
    const splashMeshes = [];
    for (let s = 0; s < splashCount; s++) {
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xc7d2fe,
        transparent: true,
        opacity: 0.5,
        side: THREE.DoubleSide
      });
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.015, 0.035, 12), ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set((Math.random() - 0.5) * 22, 0.02, (Math.random() - 0.5) * 22);
      ring.userData = { life: Math.random(), maxLife: 0.35 + Math.random() * 0.25 };
      splashGroup.add(ring);
      splashMeshes.push(ring);
    }
    splashGroup.visible = activeWeatherRef.current === 'Rainy';
    scene.add(splashGroup);
    splashSystemRef.current = splashMeshes;

    // 8. Component & Wire Dynamic Groups
    const compGroup = new THREE.Group();
    scene.add(compGroup);
    componentsGroupRef.current = compGroup;

    const wireGroup = new THREE.Group();
    scene.add(wireGroup);
    wiresGroupRef.current = wireGroup;

    // 9. Tabletop Photo Snapshot Function
    const captureTabletopPhoto = () => {
      try {
        if (renderer && scene) {
          const renW = renderer.domElement.width || 1280;
          const renH = renderer.domElement.height || 720;
          const tableCam = new THREE.PerspectiveCamera(48, renW / renH, 0.1, 100);
          tableCam.position.set(0, 3.1, 2.85);
          tableCam.lookAt(0, 0.90, 0.28);

          renderer.render(scene, tableCam);
          const dataUrl = renderer.domElement.toDataURL('image/jpeg', 0.95);

          if (camera) {
            renderer.render(scene, camera);
          }
          if (dataUrl && dataUrl.length > 500) {
            return dataUrl;
          }
        }
      } catch (err) {
        console.warn('WebGL capture error, falling back to procedural snapshot:', err);
      }
      return generateProceduralTabletopSnapshot({
        placedComponents,
        wires,
        activeScene,
        activeWeather,
        voltage,
        current,
        power,
        sunlight,
        temperature,
        isRunning
      });
    };
    window.__capture3DTabletopSnapshot = captureTabletopPhoto;

    // 10. Input Event Listeners & Direct Component Raycasting (WASD + Arrow Keys)
    const onKeyDown = (e) => {
      const k = e.key.toLowerCase();
      if (k === 'w' || e.code === 'ArrowUp') keys.current.w = true;
      if (k === 'a' || e.code === 'ArrowLeft') keys.current.a = true;
      if (k === 's' || e.code === 'ArrowDown') keys.current.s = true;
      if (k === 'd' || e.code === 'ArrowRight') keys.current.d = true;
      if (e.shiftKey) keys.current.shift = true;
      if (e.code === 'Space') keys.current.space = true;
      if (k === 'c') {
        keys.current.c = !keys.current.c;
        physicsRef.current.player.isCrouching = keys.current.c;
      }
      if (k === 'e') {
        const target = interactTargetRef.current || (componentsList.current.length > 0 ? componentsList.current[0] : null);
        if (target) setActiveModal(target);
      }
      if (k === '1') setCameraMode('fpp');
      if (k === '2') setCameraMode('tpp');
      if (k === '3') setCameraMode('orbit');
    };

    const onKeyUp = (e) => {
      const k = e.key.toLowerCase();
      if (k === 'w' || e.code === 'ArrowUp') keys.current.w = false;
      if (k === 'a' || e.code === 'ArrowLeft') keys.current.a = false;
      if (k === 's' || e.code === 'ArrowDown') keys.current.s = false;
      if (k === 'd' || e.code === 'ArrowRight') keys.current.d = false;
      if (!e.shiftKey) keys.current.shift = false;
      if (e.code === 'Space') keys.current.space = false;
    };

    let mouseDownPos = { x: 0, y: 0 };
    const onMouseDown = (e) => {
      isMouseDown.current = true;
      mousePos.current = { x: e.clientX, y: e.clientY };
      mouseDownPos = { x: e.clientX, y: e.clientY };
    };

    const onMouseUp = (e) => {
      isMouseDown.current = false;
      const distMoved = Math.hypot(e.clientX - mouseDownPos.x, e.clientY - mouseDownPos.y);

      // If user performed a stationary click (not a camera drag), perform 3D Raycasting
      if (distMoved < 6 && camera && renderer && componentsGroupRef.current) {
        const rect = renderer.domElement.getBoundingClientRect();
        const rx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const ry = -((e.clientY - rect.top) / rect.height) * 2 + 1;

        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(new THREE.Vector2(rx, ry), camera);

        const hits = raycaster.intersectObjects(componentsGroupRef.current.children, true);
        if (hits.length > 0) {
          let curr = hits[0].object;
          while (curr && !curr.userData?.compData && curr.parent) {
            curr = curr.parent;
          }
          if (curr?.userData?.compData) {
            setActiveModal(curr.userData.compData);
          }
        }
      }
    };

    const onMouseMove = (e) => {
      if (!isMouseDown.current) return;
      const dx = e.clientX - mousePos.current.x;
      const dy = e.clientY - mousePos.current.y;
      mousePos.current = { x: e.clientX, y: e.clientY };

      if (physicsRef.current.cameraMode === 'orbit') {
        physicsRef.current.orbitTheta -= dx * 0.008;
        physicsRef.current.orbitPhi = Math.max(0.1, Math.min(Math.PI / 2 - 0.05, physicsRef.current.orbitPhi - dy * 0.008));
      } else {
        const rot = cameraRotation.current;
        rot.y -= dx * 0.0035;
        rot.x = Math.max(-Math.PI / 2.3, Math.min(Math.PI / 2.3, rot.x - dy * 0.0035));
      }
    };

    const onWheel = (e) => {
      if (physicsRef.current.cameraMode === 'orbit') {
        e.preventDefault();
        physicsRef.current.orbitRadius = Math.max(1.2, Math.min(5.5, physicsRef.current.orbitRadius + e.deltaY * 0.003));
      }
    };

    const dom = renderer.domElement;
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    dom.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('mousemove', onMouseMove);
    dom.addEventListener('wheel', onWheel, { passive: false });

    // 11. Physics & Animation Render Loop
    let animId;
    let lastTime = performance.now();

    const animate = (time) => {
      animId = requestAnimationFrame(animate);
      const dt = Math.min(0.08, (time - lastTime) / 1000);
      lastTime = time;

      // Update Player Physics & Kinematics
      const physics = physicsRef.current;
      physics.updatePlayer(dt, keys.current, cameraRotation.current);
      physics.updateCamera(camera, cameraRotation.current);

      // Check distance to closest component for PIR and Proximity HUD
      let closest = null;
      let minD = 999;
      componentsList.current.forEach((comp) => {
        const d = physics.getDistanceTo(comp.pos);
        if (d < minD) {
          minD = d;
          closest = comp;
        }
      });

      envSimRef.current.personDistance = minD;
      envSimRef.current.personMoving = physics.isPlayerMoving();

      // Increased threshold to 3.8m so user can interact immediately from spawn
      if (minD < 3.8) {
        interactTargetRef.current = closest;
        setInteractTarget(closest);
      } else {
        interactTargetRef.current = null;
        setInteractTarget(null);
      }

      // Animate Active Actuators (Motors, Servos, Water Spray)
      if (isRunningRef.current) {
        // Spin DC Motor Blades
        animatedMotorsRef.current.forEach((motor) => {
          motor.rotation.x += dt * 18.0;
        });

        // Oscillate Servos
        animatedServosRef.current.forEach((servo) => {
          servo.rotation.y = Math.sin(time * 0.004) * (Math.PI / 2.5);
        });

        // Spray Water Particles on Smart Farm
        if (waterSprayParticlesRef.current && activeSceneRef.current === 'farm') {
          const positions = waterSprayParticlesRef.current.geometry.attributes.position.array;
          for (let i = 1; i < positions.length; i += 3) {
            positions[i] -= dt * 3.5;
            if (positions[i] < 0.05) {
              positions[i] = 0.8 + Math.random() * 0.4;
            }
          }
          waterSprayParticlesRef.current.geometry.attributes.position.needsUpdate = true;
        }
      }

      // Animate Overhead Storm Clouds (Drifting gently with atmospheric wind)
      const curWeather = activeWeatherRef.current;
      if (stormCloudsGroupRef.current) {
        const isOvercast = curWeather === 'Rainy' || curWeather === 'Cloudy';
        stormCloudsGroupRef.current.visible = isOvercast;
        if (isOvercast) {
          stormCloudsGroupRef.current.rotation.y += dt * 0.008;
        }
      }

      // Animate Realistic Rain Drop Streaks (Falling rapidly from storm clouds)
      if (curWeather === 'Rainy' && rainSystemRef.current) {
        rainSystemRef.current.visible = true;
        const rPos = rainSystemRef.current.geometry.attributes.position.array;
        const fallSpeed = dt * 34.0;
        const windDrift = dt * 1.4;
        for (let i = 0; i < 2800; i++) {
          rPos[i * 6 + 1] -= fallSpeed;
          rPos[i * 6 + 4] -= fallSpeed;
          rPos[i * 6] += windDrift;
          rPos[i * 6 + 3] += windDrift;

          if (rPos[i * 6 + 4] < 0) {
            // Raindrop hits ground -> respawn directly from underside of clouds
            const ny = 14.5 + Math.random() * 3.5;
            const nx = (Math.random() - 0.5) * 36;
            const nz = (Math.random() - 0.5) * 36;
            rPos[i * 6] = nx;
            rPos[i * 6 + 1] = ny;
            rPos[i * 6 + 2] = nz;
            rPos[i * 6 + 3] = nx + 0.04;
            rPos[i * 6 + 4] = ny - 0.70;
            rPos[i * 6 + 5] = nz;
          }
        }
        rainSystemRef.current.geometry.attributes.position.needsUpdate = true;
      } else if (rainSystemRef.current) {
        rainSystemRef.current.visible = false;
      }

      // Animate Concentric Rain Splash Ripples on Floor & Tabletop
      if (splashSystemRef.current) {
        const isRain = curWeather === 'Rainy';
        splashSystemRef.current.forEach((ring) => {
          ring.visible = isRain;
          if (!isRain) return;
          ring.userData.life += dt;
          if (ring.userData.life >= ring.userData.maxLife) {
            ring.userData.life = 0;
            ring.position.x = (Math.random() - 0.5) * 22;
            ring.position.z = (Math.random() - 0.5) * 22;
            ring.scale.set(1, 1, 1);
          } else {
            const prog = ring.userData.life / ring.userData.maxLife;
            const s = 1.0 + prog * 3.2;
            ring.scale.set(s, s, 1);
            ring.material.opacity = Math.max(0, 0.55 * (1.0 - prog));
          }
        });
      }

      // Animate Volumetric Sun Rays (God Rays)
      if (lightingRef.current) {
        lightingRef.current.animateSunRays(time, dt);
      }

      // Render Scene
      renderer.render(scene, camera);
    };

    animId = requestAnimationFrame(animate);

    // 12. Dynamic Full-Screen Viewport Manager (ResizeObserver eliminates right gap completely)
    const updateCanvasDimensions = () => {
      if (!currentMount || !renderer || !camera) return;
      const w = currentMount.clientWidth || window.innerWidth;
      const h = currentMount.clientHeight || window.innerHeight;
      if (w > 0 && h > 0) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, true);
        renderer.domElement.style.width = '100%';
        renderer.domElement.style.height = '100%';
        renderer.domElement.style.display = 'block';
      }
    };

    updateCanvasDimensions();

    const resizeObserver = new ResizeObserver(() => {
      updateCanvasDimensions();
    });
    if (currentMount) {
      resizeObserver.observe(currentMount);
    }
    window.addEventListener('resize', updateCanvasDimensions);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      dom.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('mousemove', onMouseMove);
      dom.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', updateCanvasDimensions);
      resizeObserver.disconnect();
      window.__capture3DTabletopSnapshot = null;
      if (currentMount && renderer.domElement) {
        currentMount.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Update Dynamic Scenario Group (Classroom / Home / Farm / Factory / Road)
  useEffect(() => {
    const envGroup = envGroupRef.current;
    if (!envGroup) return;

    while (envGroup.children.length > 0) {
      envGroup.remove(envGroup.children[0]);
    }

    const scenario = buildEnvironmentScenario(activeScene, {
      isWet: activeWeather === 'Rainy',
      soilMoisture: activeWeather === 'Rainy' ? 85 : 35
    });
    envGroup.add(scenario);

    // If Farm, add animated water spray particles at irrigation pump
    if (activeScene === 'farm') {
      const sprayCount = 400;
      const sprayGeo = new THREE.BufferGeometry();
      const sprayPositions = new Float32Array(sprayCount * 3);
      for (let i = 0; i < sprayCount * 3; i += 3) {
        sprayPositions[i] = 1.2 + (Math.random() - 0.5) * 0.4;
        sprayPositions[i + 1] = 0.1 + Math.random() * 0.7;
        sprayPositions[i + 2] = -2 + (Math.random() - 0.5) * 0.8;
      }
      sprayGeo.setAttribute('position', new THREE.BufferAttribute(sprayPositions, 3));
      const sprayMat = new THREE.PointsMaterial({
        color: 0x38bdf8,
        size: 0.05,
        transparent: true,
        opacity: 0.8
      });
      const spray = new THREE.Points(sprayGeo, sprayMat);
      envGroup.add(spray);
      waterSprayParticlesRef.current = spray;
    } else {
      waterSprayParticlesRef.current = null;
    }
  }, [activeScene, activeWeather]);

  // Update Dynamic Celestial Lighting & Atmosphere
  useEffect(() => {
    const lighting = lightingRef.current;
    const sim = envSimRef.current;
    if (!lighting || !sim) return;

    lighting.update({
      decimalHour: sim.getDecimalHour(),
      sunlight,
      clouds,
      weather: activeWeather
    });
  }, [sunlight, clouds, timeOfDay, activeWeather]);

  // Re-build 3D Breadboard, Placed Components & Connecting Wires
  useEffect(() => {
    const compGroup = componentsGroupRef.current;
    const wireGroup = wiresGroupRef.current;
    if (!compGroup || !wireGroup) return;

    while (compGroup.children.length > 0) compGroup.remove(compGroup.children[0]);
    while (wireGroup.children.length > 0) wireGroup.remove(wireGroup.children[0]);
    componentsList.current = [];
    animatedServosRef.current = [];
    animatedMotorsRef.current = [];

    if (placedComponents.length === 0) {
      // Standby Holographic Workbench Guide
      const holoGeo = new THREE.BoxGeometry(2.2, 0.02, 1.1);
      const holoMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true });
      const holo = new THREE.Mesh(holoGeo, holoMat);
      holo.position.set(0, 0.92, 0.35);
      compGroup.add(holo);
      return;
    }

    // ── High-Resolution Solderless 830-Point Breadboard ──
    const bbCanvas = document.createElement('canvas');
    bbCanvas.width = 1024;
    bbCanvas.height = 512;
    const bbCtx = bbCanvas.getContext('2d');
    bbCtx.fillStyle = '#f8fafc';
    bbCtx.fillRect(0, 0, 1024, 512);

    // Top & Bottom Power Rails (+ Red, - Blue) with Polarity Symbols
    bbCtx.fillStyle = '#ef4444';
    bbCtx.fillRect(32, 44, 960, 6);
    bbCtx.fillRect(32, 462, 960, 6);

    bbCtx.fillStyle = '#3b82f6';
    bbCtx.fillRect(32, 76, 960, 6);
    bbCtx.fillRect(32, 430, 960, 6);

    bbCtx.font = 'bold 22px sans-serif';
    bbCtx.fillStyle = '#ef4444';
    bbCtx.fillText('+', 12, 52);
    bbCtx.fillText('+', 1000, 52);
    bbCtx.fillText('+', 12, 470);
    bbCtx.fillText('+', 1000, 470);

    bbCtx.fillStyle = '#3b82f6';
    bbCtx.fillText('—', 12, 84);
    bbCtx.fillText('—', 1000, 84);
    bbCtx.fillText('—', 12, 438);
    bbCtx.fillText('—', 1000, 438);

    // Central IC Divider Trench Groove
    bbCtx.fillStyle = '#cbd5e1';
    bbCtx.fillRect(32, 248, 960, 16);

    // Column Numbers (1 to 60)
    bbCtx.fillStyle = '#64748b';
    bbCtx.font = 'bold 12px monospace';
    bbCtx.textAlign = 'center';
    let colIdx = 1;
    for (let c = 52; c <= 980; c += 15.5) {
      if (colIdx % 5 === 0 || colIdx === 1) {
        bbCtx.fillText(`${colIdx}`, c + 3, 106);
        bbCtx.fillText(`${colIdx}`, c + 3, 406);
      }
      colIdx++;
    }

    // Row Letters (A B C D E  |  F G H I J)
    const rowLettersTop = ['A', 'B', 'C', 'D', 'E'];
    const rowLettersBottom = ['F', 'G', 'H', 'I', 'J'];
    bbCtx.font = 'bold 12px sans-serif';
    rowLettersTop.forEach((ltr, i) => {
      bbCtx.fillText(ltr, 20, 134 + i * 22);
    });
    rowLettersBottom.forEach((ltr, i) => {
      bbCtx.fillText(ltr, 20, 286 + i * 22);
    });

    // Metallic Solderless Tie-Point Socket Holes with Phosphor Bronze Contacts
    bbCtx.fillStyle = '#1e293b';
    for (let c = 48; c <= 980; c += 15.5) {
      // Top power sockets
      bbCtx.fillRect(c, 28, 7, 7);
      bbCtx.fillRect(c, 92, 7, 7);
      // Top terminal strip (Rows A-E)
      for (let r = 120; r <= 216; r += 24) {
        bbCtx.fillRect(c, r, 7, 7);
      }
      // Bottom terminal strip (Rows F-J)
      for (let r = 272; r <= 368; r += 24) {
        bbCtx.fillRect(c, r, 7, 7);
      }
      // Bottom power sockets
      bbCtx.fillRect(c, 412, 7, 7);
      bbCtx.fillRect(c, 476, 7, 7);
    }

    const bbTex = new THREE.CanvasTexture(bbCanvas);

    // Breadboard Chassis with Interlocking Side Tabs
    const bbGroup = new THREE.Group();
    const bbMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.68, 0.048, 0.68),
      [
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 }),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 }),
        new THREE.MeshStandardMaterial({ map: bbTex, roughness: 0.35 }),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 }),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 }),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 })
      ]
    );
    bbMesh.position.set(0.0, 0.895, 0.35);
    bbMesh.castShadow = true;
    bbMesh.receiveShadow = true;
    bbGroup.add(bbMesh);

    // Interlocking tabs on left and right sides
    for (const sx of [-0.85, 0.85]) {
      for (const sz of [-0.15, 0.15]) {
        const tab = new THREE.Mesh(
          new THREE.BoxGeometry(0.02, 0.03, 0.06),
          new THREE.MeshStandardMaterial({ color: 0xe2e8f0 })
        );
        tab.position.set(sx, 0.895, 0.35 + sz);
        bbGroup.add(tab);
      }
    }
    compGroup.add(bbGroup);

    const comp3dPosMap = {};
    const breadboardComps = placedComponents.filter(c => 
      !['solar', 'controller', 'multimeter'].includes(c.type)
    );
    let bbIndex = 0;

    placedComponents.forEach((comp) => {
      let pos3D;

      if (comp.type === 'solar') {
        pos3D = new THREE.Vector3(-1.25, 0.92, 0.22);
      } else if (comp.type === 'controller') {
        pos3D = new THREE.Vector3(-0.65, 0.90, 0.35);
      } else if (comp.type === 'multimeter') {
        pos3D = new THREE.Vector3(1.18, 0.90, 0.30);
      } else if (comp.type === 'servo_motor' || comp.type === 'dc_motor') {
        pos3D = new THREE.Vector3(-0.2 + bbIndex * 0.4, 0.90, 0.08);
        bbIndex++;
      } else {
        const total = Math.max(1, breadboardComps.length);
        const startX = -0.50;
        const spanX = 1.0;
        const xOffset = total === 1 ? 0 : startX + (bbIndex / (total - 1)) * spanX;
        pos3D = new THREE.Vector3(xOffset, 0.92, 0.35);
        bbIndex++;
      }

      comp3dPosMap[comp.id] = pos3D;

      componentsList.current.push({
        id: comp.id,
        name: comp.label,
        type: comp.type,
        pos: pos3D
      });

      if (comp.type === 'solar') {
        // ── High-Efficiency Solar PV Panel with Monocrystalline Cells & Aluminum Frame ──
        const sGroup = new THREE.Group();
        sGroup.position.copy(pos3D);
        sGroup.userData = { compData: comp };

        // Beveled Anodized Aluminum Extrusion Frame
        const frame = new THREE.Mesh(
          new THREE.BoxGeometry(0.88, 0.04, 0.68),
          new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.9, roughness: 0.25 })
        );
        frame.rotation.x = 0.45;
        frame.position.y = 0.22;
        frame.castShadow = true;
        sGroup.add(frame);

        // Monocrystalline Silicon Cells Grid with Silver Conductive Busbars Texture
        const pvCanvas = document.createElement('canvas');
        pvCanvas.width = 512;
        pvCanvas.height = 384;
        const pvCtx = pvCanvas.getContext('2d');
        pvCtx.fillStyle = '#061727'; // Dark deep blue anti-reflective coating
        pvCtx.fillRect(0, 0, 512, 384);

        // 6 x 10 Photovoltaic Wafer Cells with White Silver Grid Busbars
        pvCtx.strokeStyle = '#e2e8f0';
        pvCtx.lineWidth = 1.5;
        for (let x = 8; x < 512; x += 50) {
          for (let y = 8; y < 384; y += 62) {
            pvCtx.fillStyle = '#0a2540';
            pvCtx.fillRect(x, y, 46, 58);
            // Thin finger grid lines
            pvCtx.strokeStyle = '#38bdf8';
            pvCtx.lineWidth = 0.5;
            for (let f = y + 8; f < y + 58; f += 8) {
              pvCtx.beginPath();
              pvCtx.moveTo(x, f);
              pvCtx.lineTo(x + 46, f);
              pvCtx.stroke();
            }
            // Vertical primary busbars
            pvCtx.strokeStyle = '#f8fafc';
            pvCtx.lineWidth = 1.5;
            pvCtx.beginPath();
            pvCtx.moveTo(x + 15, y);
            pvCtx.lineTo(x + 15, y + 58);
            pvCtx.moveTo(x + 31, y);
            pvCtx.lineTo(x + 31, y + 58);
            pvCtx.stroke();
          }
        }
        const pvTex = new THREE.CanvasTexture(pvCanvas);

        const cells = new THREE.Mesh(
          new THREE.PlaneGeometry(0.82, 0.62),
          new THREE.MeshPhysicalMaterial({ 
            map: pvTex, 
            metalness: 0.85, 
            roughness: 0.12, 
            clearcoat: 1.0, 
            clearcoatRoughness: 0.1 
          })
        );
        cells.rotation.x = -Math.PI / 2 + 0.45;
        cells.position.set(0, 0.24, 0.01);
        sGroup.add(cells);

        // Rear Weatherproof Junction Box with Bypass Diodes
        const jBox = new THREE.Mesh(
          new THREE.BoxGeometry(0.12, 0.05, 0.12),
          new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3 })
        );
        jBox.position.set(0, 0.18, -0.08);
        sGroup.add(jBox);

        // Heavy-duty Dual Tilting Mounting Bracket Legs
        const bracketMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.8, roughness: 0.3 });
        for (const bx of [-0.38, 0.38]) {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.35, 12), bracketMat);
          leg.position.set(bx, 0.14, -0.06);
          leg.rotation.x = -0.3;
          sGroup.add(leg);

          const foot = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.015, 0.08), bracketMat);
          foot.position.set(bx, 0.01, -0.15);
          sGroup.add(foot);
        }

        compGroup.add(sGroup);
      } else if (comp.type === 'multimeter') {
        // ── High-Precision Digital Multimeter (DMM) with Dial, Jacks & LCD ──
        const mGroup = new THREE.Group();
        mGroup.position.copy(pos3D);
        mGroup.userData = { compData: comp };

        // Heavy-duty Ergonomic Yellow/Orange Protective Holster
        const mBody = new THREE.Mesh(
          new THREE.BoxGeometry(0.30, 0.46, 0.15),
          new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.38 })
        );
        mBody.rotation.x = -0.3;
        mBody.position.y = 0.20;
        mBody.castShadow = true;
        mGroup.add(mBody);

        // Rubber Protective Side Grip Ridges
        for (const sx of [-0.155, 0.155]) {
          const grip = new THREE.Mesh(
            new THREE.BoxGeometry(0.015, 0.38, 0.12),
            new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 })
          );
          grip.rotation.x = -0.3;
          grip.position.set(sx, 0.20, 0.0);
          mGroup.add(grip);
        }

        // High-Contrast Backlit LCD Display Screen
        const canvas = document.createElement('canvas');
        canvas.width = 256;
        canvas.height = 128;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#022c22';
        ctx.fillRect(0, 0, 256, 128);
        ctx.strokeStyle = '#065f46';
        ctx.lineWidth = 6;
        ctx.strokeRect(4, 4, 248, 120);

        ctx.fillStyle = isRunning ? '#34d399' : '#059669';
        ctx.font = 'bold 48px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(isRunning ? `${voltage.toFixed(2)} V` : '0.00 V', 128, 52);

        ctx.fillStyle = '#6ee7b7';
        ctx.font = 'bold 15px monospace';
        ctx.fillText(isRunning ? 'AUTO • DC VOLTS • RUN' : 'STANDBY • READY', 128, 92);

        // Analog bargraph at screen bottom
        ctx.fillStyle = '#047857';
        ctx.fillRect(20, 108, 216, 6);
        ctx.fillStyle = isRunning ? '#10b981' : '#065f46';
        const barW = isRunning ? Math.min(216, (voltage / 12.0) * 216) : 0;
        ctx.fillRect(20, 108, barW, 6);

        const mTex = new THREE.CanvasTexture(canvas);
        const mScreen = new THREE.Mesh(
          new THREE.PlaneGeometry(0.24, 0.12),
          new THREE.MeshBasicMaterial({ map: mTex })
        );
        mScreen.position.set(0, 0.31, 0.088);
        mScreen.rotation.x = -0.3;
        mGroup.add(mScreen);

        // Rotary Selector Dial with Notch
        const dial = new THREE.Mesh(
          new THREE.CylinderGeometry(0.05, 0.05, 0.03, 24),
          new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.25 })
        );
        dial.rotation.x = -0.3;
        dial.position.set(0, 0.17, 0.05);
        mGroup.add(dial);

        const dialPointer = new THREE.Mesh(
          new THREE.BoxGeometry(0.012, 0.035, 0.04),
          new THREE.MeshBasicMaterial({ color: 0xffffff })
        );
        dialPointer.rotation.x = -0.3;
        dialPointer.position.set(0, 0.19, 0.06);
        mGroup.add(dialPointer);

        // Banana Jack Terminals (V/Ω, COM, 10A) with plugged-in probe leads
        const jackColors = [0xef4444, 0x0f172a, 0xef4444];
        const jackPositions = [-0.07, 0, 0.07];
        jackPositions.forEach((jx, i) => {
          const jack = new THREE.Mesh(
            new THREE.CylinderGeometry(0.014, 0.014, 0.02, 16),
            new THREE.MeshStandardMaterial({ color: jackColors[i] })
          );
          jack.rotation.x = -0.3;
          jack.position.set(jx, 0.07, 0.02);
          mGroup.add(jack);
        });

        compGroup.add(mGroup);
      } else if (comp.type === 'led') {
        // ── Physical 5mm Diffused/Clear LED with Internal Lead Frame ──
        const ledGroup = new THREE.Group();
        ledGroup.position.copy(pos3D);
        ledGroup.userData = { compData: comp };

        const metalMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.95, roughness: 0.15 });

        // Tin-plated Wire Leads plugging down into breadboard
        const pin1 = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 0.05, 8), metalMat);
        pin1.position.set(-0.015, 0.025, 0);
        const pin2 = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 0.045, 8), metalMat); // Shorter cathode
        pin2.position.set(0.015, 0.0225, 0);
        ledGroup.add(pin1);
        ledGroup.add(pin2);

        // Epoxy Body Lower Cylindrical Skirt with Cathode Flat Edge
        const ledMesh = new THREE.Mesh(
          new THREE.CylinderGeometry(0.025, 0.025, 0.045, 16),
          new THREE.MeshPhysicalMaterial({
            color: isRunning ? 0x22c55e : 0x15803d,
            emissive: isRunning ? 0x22c55e : 0x000000,
            emissiveIntensity: isRunning ? 1.8 : 0,
            roughness: 0.15,
            transmission: 0.65,
            transparent: true,
            opacity: 0.95,
            clearcoat: 1.0
          })
        );
        ledMesh.position.y = 0.06;
        ledMesh.castShadow = true;
        ledGroup.add(ledMesh);

        // Epoxy Lens Hemispherical Dome
        const ledCap = new THREE.Mesh(
          new THREE.SphereGeometry(0.025, 16, 16, 0, Math.PI * 2, 0, Math.PI / 2),
          new THREE.MeshPhysicalMaterial({
            color: isRunning ? 0x22c55e : 0x15803d,
            emissive: isRunning ? 0x22c55e : 0x000000,
            emissiveIntensity: isRunning ? 1.8 : 0,
            roughness: 0.15,
            transmission: 0.65,
            transparent: true,
            opacity: 0.95,
            clearcoat: 1.0
          })
        );
        ledCap.position.y = 0.0825;
        ledGroup.add(ledCap);

        // Internal Lead Frame (Cathode Anvil Flag + Anode Post visible inside resin)
        const anvil = new THREE.Mesh(
          new THREE.BoxGeometry(0.012, 0.015, 0.004),
          new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.9 })
        );
        anvil.position.set(0.008, 0.068, 0);
        ledGroup.add(anvil);

        const post = new THREE.Mesh(
          new THREE.CylinderGeometry(0.002, 0.002, 0.018, 8),
          new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.9 })
        );
        post.position.set(-0.008, 0.068, 0);
        ledGroup.add(post);

        if (isRunning) {
          const ledLight = new THREE.PointLight(0x22c55e, 2.8, 1.2, 1.5);
          ledLight.position.y = 0.085;
          ledGroup.add(ledLight);
        }
        compGroup.add(ledGroup);
      } else if (comp.type === 'resistor') {
        // ── Carbon Film Ceramic Resistor with Color Bands & Bent Axial Leads ──
        const rGroup = new THREE.Group();
        rGroup.position.copy(pos3D);
        rGroup.userData = { compData: comp };

        const leadMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.2 });
        // Bent axial lead wires
        const leftLead = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.06, 8), leadMat);
        leftLead.position.set(-0.08, 0.03, 0);
        const rightLead = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.06, 8), leadMat);
        rightLead.position.set(0.08, 0.03, 0);
        rGroup.add(leftLead);
        rGroup.add(rightLead);

        // Beige Ceramic Dumbbell Body
        const body = new THREE.Mesh(
          new THREE.CylinderGeometry(0.016, 0.016, 0.10, 16),
          new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.5 })
        );
        body.rotation.z = Math.PI / 2;
        body.position.y = 0.055;
        rGroup.add(body);

        // 4 Color Bands (Brown, Black, Red, Gold = 1kΩ 5%)
        const bandColors = [0x78350f, 0x0f172a, 0xdc2626, 0xeab308];
        const bandOffsets = [-0.035, -0.015, 0.008, 0.032];
        bandColors.forEach((col, idx) => {
          const band = new THREE.Mesh(
            new THREE.CylinderGeometry(0.0168, 0.0168, 0.012, 16),
            new THREE.MeshStandardMaterial({ color: col, roughness: 0.3 })
          );
          band.rotation.z = Math.PI / 2;
          band.position.set(bandOffsets[idx], 0.055, 0);
          rGroup.add(band);
        });

        compGroup.add(rGroup);
      } else if (comp.type === 'servo_motor') {
        // ── Physical Micro Servo (SG90) with Output Spline & Nylon Horn ──
        const servoGroup = new THREE.Group();
        servoGroup.position.copy(pos3D);
        servoGroup.userData = { compData: comp };

        // Translucent Blue Polycarbonate Body with Mounting Flanges
        const body = new THREE.Mesh(
          new THREE.BoxGeometry(0.24, 0.26, 0.12),
          new THREE.MeshPhysicalMaterial({ 
            color: 0x0284c7, 
            roughness: 0.25, 
            transmission: 0.45, 
            transparent: true, 
            opacity: 0.9 
          })
        );
        body.position.y = 0.13;
        body.castShadow = true;
        servoGroup.add(body);

        // Gear Tower & Brass Spline Hub
        const tower = new THREE.Mesh(
          new THREE.CylinderGeometry(0.045, 0.045, 0.06, 16),
          new THREE.MeshStandardMaterial({ color: 0x0369a1 })
        );
        tower.position.set(0.04, 0.28, 0);
        servoGroup.add(tower);

        // White Nylon Horn Arm
        const horn = new THREE.Mesh(
          new THREE.BoxGeometry(0.08, 0.02, 0.26),
          new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 })
        );
        horn.position.set(0.04, 0.31, 0);
        servoGroup.add(horn);
        animatedServosRef.current.push(horn);

        compGroup.add(servoGroup);
      } else if (comp.type === 'dc_motor') {
        // ── 130-Size Brushed DC Motor with Aerodynamic Fan Propeller ──
        const motorGroup = new THREE.Group();
        motorGroup.position.copy(pos3D);
        motorGroup.userData = { compData: comp };

        // Zinc-Plated Steel Cylindrical Can
        const cyl = new THREE.Mesh(
          new THREE.CylinderGeometry(0.08, 0.08, 0.26, 24),
          new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.2 })
        );
        cyl.rotation.z = Math.PI / 2;
        cyl.position.y = 0.085;
        cyl.castShadow = true;
        motorGroup.add(cyl);

        // Rear Red End-Cap with Brass Solder Terminals
        const endCap = new THREE.Mesh(
          new THREE.CylinderGeometry(0.078, 0.078, 0.03, 24),
          new THREE.MeshStandardMaterial({ color: 0xdc2626 })
        );
        endCap.rotation.z = Math.PI / 2;
        endCap.position.set(-0.135, 0.085, 0);
        motorGroup.add(endCap);

        // 3-Blade Aerodynamic Propeller Fan
        const fanGroup = new THREE.Group();
        fanGroup.position.set(0.18, 0.085, 0);

        const nose = new THREE.Mesh(
          new THREE.ConeGeometry(0.03, 0.05, 16),
          new THREE.MeshStandardMaterial({ color: 0x0284c7 })
        );
        nose.rotation.z = -Math.PI / 2;
        fanGroup.add(nose);

        for (let b = 0; b < 3; b++) {
          const blade = new THREE.Mesh(
            new THREE.BoxGeometry(0.008, 0.24, 0.06),
            new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.25 })
          );
          blade.rotation.x = (b * Math.PI * 2) / 3;
          blade.position.set(0, 0, 0);
          fanGroup.add(blade);
        }
        motorGroup.add(fanGroup);
        animatedMotorsRef.current.push(fanGroup);

        compGroup.add(motorGroup);
      } else if (comp.type === 'controller') {
        // ── Smart Microcontroller / MPPT Charge Controller ──
        const ctrlGroup = new THREE.Group();
        ctrlGroup.position.set(pos3D.x, pos3D.y + 0.06, pos3D.z);
        ctrlGroup.userData = { compData: comp };

        const ctrl = new THREE.Mesh(
          new THREE.BoxGeometry(0.38, 0.12, 0.24),
          new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3, metalness: 0.6 })
        );
        ctrl.castShadow = true;
        ctrlGroup.add(ctrl);

        // Aluminum Heatsink Fins
        for (let f = -0.14; f <= 0.14; f += 0.035) {
          const fin = new THREE.Mesh(
            new THREE.BoxGeometry(0.015, 0.04, 0.22),
            new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.85, roughness: 0.25 })
          );
          fin.position.set(f, 0.075, 0);
          ctrlGroup.add(fin);
        }

        // Silver Micro-USB Port
        const usb = new THREE.Mesh(
          new THREE.BoxGeometry(0.06, 0.03, 0.04),
          new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.95, roughness: 0.15 })
        );
        usb.position.set(-0.16, 0.0, 0.12);
        ctrlGroup.add(usb);

        compGroup.add(ctrlGroup);
      } else {
        // ── General IC / Sensor Module with Silkscreen & Silver Pins ──
        const chipGroup = new THREE.Group();
        chipGroup.position.set(pos3D.x, pos3D.y + 0.03, pos3D.z);
        chipGroup.userData = { compData: comp };

        const chip = new THREE.Mesh(
          new THREE.BoxGeometry(0.24, 0.06, 0.13),
          new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 })
        );
        chip.castShadow = true;
        chipGroup.add(chip);

        // Index Dot Notch
        const dot = new THREE.Mesh(
          new THREE.SphereGeometry(0.01, 8, 8),
          new THREE.MeshBasicMaterial({ color: 0x64748b })
        );
        dot.position.set(-0.09, 0.032, -0.045);
        chipGroup.add(dot);

        // Dual-in-line silver pins
        const pinMat = new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.95, roughness: 0.15 });
        for (let px = -0.09; px <= 0.09; px += 0.03) {
          const pTop = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.04, 0.015), pinMat);
          pTop.position.set(px, -0.02, 0.068);
          chipGroup.add(pTop);

          const pBot = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.04, 0.015), pinMat);
          pBot.position.set(px, -0.02, -0.068);
          chipGroup.add(pBot);
        }

        compGroup.add(chipGroup);
      }
    });

    // If user hasn't placed a multimeter, provide a permanent Benchtop Reading Meter
    const hasMultimeter = placedComponents.some(c => c.type === 'multimeter');
    if (!hasMultimeter) {
      const benchMeterPos = new THREE.Vector3(1.18, 0.90, 0.30);
      componentsList.current.push({
        id: 'benchtop_dmm',
        name: 'Digital Multimeter Station',
        type: 'multimeter',
        pos: benchMeterPos
      });

      const bGroup = new THREE.Group();
      bGroup.position.copy(benchMeterPos);

      const bBody = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.22, 0.26),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.3 })
      );
      bBody.position.y = 0.11;
      bBody.castShadow = true;
      bGroup.add(bBody);

      const bCanvas = document.createElement('canvas');
      bCanvas.width = 256;
      bCanvas.height = 128;
      const bCtx = bCanvas.getContext('2d');
      bCtx.fillStyle = '#022c22';
      bCtx.fillRect(0, 0, 256, 128);
      bCtx.strokeStyle = '#065f46';
      bCtx.lineWidth = 6;
      bCtx.strokeRect(4, 4, 248, 120);

      bCtx.fillStyle = isRunning ? '#34d399' : '#059669';
      bCtx.font = 'bold 50px monospace';
      bCtx.textAlign = 'center';
      bCtx.textBaseline = 'middle';
      bCtx.fillText(isRunning ? `${voltage.toFixed(2)} V` : '0.00 V', 128, 55);

      bCtx.fillStyle = '#a7f3d0';
      bCtx.font = '18px monospace';
      bCtx.fillText(isRunning ? 'DC READING • RUN' : 'READING METER • STANDBY', 128, 98);

      const bTex = new THREE.CanvasTexture(bCanvas);
      const bScreen = new THREE.Mesh(
        new THREE.PlaneGeometry(0.24, 0.12),
        new THREE.MeshBasicMaterial({ map: bTex })
      );
      bScreen.position.set(0, 0.12, 0.132);
      bGroup.add(bScreen);
      bGroup.userData = {
        compData: {
          id: 'benchtop_dmm',
          name: 'Digital Multimeter Station',
          type: 'multimeter'
        }
      };
      compGroup.add(bGroup);
    }

    // Jumper Wires connecting components with flexible catenary physics
    wires.forEach((wire) => {
      const p1 = comp3dPosMap[wire.fromComp];
      const p2 = comp3dPosMap[wire.toComp];
      if (!p1 || !p2) return;

      const start = new THREE.Vector3(p1.x, p1.y + 0.04, p1.z);
      const end = new THREE.Vector3(p2.x, p2.y + 0.04, p2.z);
      const mid = new THREE.Vector3(
        (start.x + end.x) / 2,
        Math.max(start.y, end.y) + 0.08,
        (start.z + end.z) / 2
      );

      const curve = new THREE.CatmullRomCurve3([start, mid, end]);
      const tubeGeo = new THREE.TubeGeometry(curve, 20, 0.007, 8, false);
      const tubeMat = new THREE.MeshStandardMaterial({
        color: wire.color === 'red' || wire.color === '#dc2626' ? 0xef4444 : 0x22c55e,
        roughness: 0.35
      });
      const wireMesh = new THREE.Mesh(tubeGeo, tubeMat);
      wireMesh.castShadow = true;
      wireGroup.add(wireMesh);
    });

  }, [placedComponents, wires, voltage, isRunning]);

  return (
    <div ref={mountRef} className="relative w-full h-full bg-slate-950 overflow-hidden select-none cursor-crosshair">
      
      {/* ── Top Left: Camera & Graphics Controls ── */}
      <div className="absolute top-3 left-3 z-30 flex items-center gap-2 bg-slate-950/85 backdrop-blur-md px-3 py-2 rounded-xl border border-slate-800 shadow-xl text-xs font-sans">
        {/* Camera Mode Toggles */}
        <div className="flex items-center gap-1 bg-slate-900 p-0.5 rounded-lg border border-slate-700/60 font-semibold text-[11px]">
          <button
            onClick={() => setCameraMode('fpp')}
            className={`px-2.5 py-1 rounded transition ${cameraMode === 'fpp' ? 'bg-orange-500 text-white font-bold shadow' : 'text-slate-400 hover:text-slate-200'}`}
            title="First-Person View (WASD + Mouse)"
          >
            1st Person
          </button>
          <button
            onClick={() => setCameraMode('tpp')}
            className={`px-2.5 py-1 rounded transition ${cameraMode === 'tpp' ? 'bg-orange-500 text-white font-bold shadow' : 'text-slate-400 hover:text-slate-200'}`}
            title="Third-Person Tracking Camera"
          >
            3rd Person
          </button>
          <button
            onClick={() => setCameraMode('orbit')}
            className={`px-2.5 py-1 rounded transition ${cameraMode === 'orbit' ? 'bg-orange-500 text-white font-bold shadow' : 'text-slate-400 hover:text-slate-200'}`}
            title="Orbit Workbench Inspection (Click & drag to orbit, scroll to zoom)"
          >
            Inspect Orbit
          </button>
        </div>

        {/* Graphics Quality Selector */}
        <div className="flex items-center gap-1.5 ml-1 text-[11px] font-mono text-slate-300">
          <Sliders className="w-3.5 h-3.5 text-amber-400" />
          <select
            value={graphicsQuality}
            onChange={(e) => setGraphicsQuality(e.target.value)}
            className="bg-slate-900 border border-slate-700 rounded px-2 py-0.5 text-slate-200 text-xs font-mono outline-none cursor-pointer"
          >
            <option value="LOW">Low</option>
            <option value="MEDIUM">Med</option>
            <option value="HIGH">High (PBR)</option>
            <option value="ULTRA">Ultra (4K)</option>
          </select>
        </div>

        {/* Volumetric Sun Rays Soft Atmosphere Toggle */}
        <button
          onClick={() => setSunRaysEnabled(!sunRaysEnabled)}
          className={`flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[11px] font-mono font-semibold transition border ${
            sunRaysEnabled
              ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 shadow'
              : 'bg-slate-900 text-slate-400 border-slate-700 hover:text-slate-200'
          }`}
          title="Toggle soft volumetric sun rays (Crepuscular Beams)"
        >
          <Sun className="w-3 h-3 text-amber-400" />
          <span>Rays: {sunRaysEnabled ? 'ON' : 'OFF'}</span>
        </button>
      </div>

      {/* ── Keybindings & Navigation Reminder ── */}
      <div className="absolute bottom-20 left-4 z-20 hidden md:flex items-center gap-3 bg-slate-950/80 backdrop-blur-md px-3 py-1.5 rounded-xl border border-slate-800 text-[11px] font-mono text-slate-300">
        <span><b className="text-amber-400">WASD / Arrow Keys</b>: Walk</span>
        <span><b className="text-amber-400">Shift</b>: Sprint</span>
        <span><b className="text-amber-400">Space</b>: Jump</span>
        <span><b className="text-amber-400">C</b>: Crouch</span>
        <span><b className="text-amber-400">1/2/3</b>: Cam Mode</span>
        <span><b className="text-emerald-400">E / Click</b>: Inspect</span>
      </div>

      {/* ── Proximity Interaction Prompt ── */}
      {interactTarget && (
        <div 
          onClick={() => setActiveModal(interactTarget)}
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-30 bg-slate-950/90 backdrop-blur-md px-4 py-2.5 rounded-2xl border-2 border-emerald-500 shadow-[0_0_25px_rgba(16,185,129,0.5)] cursor-pointer flex items-center gap-2.5 animate-bounce"
        >
          <div className="w-7 h-7 rounded-lg bg-emerald-500/20 flex items-center justify-center text-emerald-400 font-extrabold text-sm">
            E
          </div>
          <div>
            <div className="text-xs font-bold text-white">Inspect {interactTarget.name}</div>
            <div className="text-[10px] text-slate-400">Press [E] or click to view physical telemetry</div>
          </div>
        </div>
      )}

      {/* ── Detailed Physical Telemetry Modal ── */}
      {activeModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full p-5 shadow-2xl text-slate-100 font-sans">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <Cpu className="w-5 h-5 text-orange-400" />
                <h3 className="font-extrabold text-sm text-white">{activeModal.name} Physical Telemetry</h3>
              </div>
              <button 
                onClick={() => setActiveModal(null)}
                className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs font-mono">
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-1">
                <div className="text-[10px] text-slate-400 uppercase font-bold">Transduction & Mathematical Model:</div>
                <div className="text-amber-300">
                  {activeModal.type === 'solar' && 'P = η · A · G_eff · [1 - γ · (T - 25)]'}
                  {activeModal.type === 'led' && 'If = (Vcc - Vf) / R_limit; P_opt = η_ext · If'}
                  {activeModal.type === 'servo_motor' && 'θ_shaft = 180° · (Pulse_width - 1.0ms) / 1.0ms'}
                  {activeModal.type === 'multimeter' && 'V_measured = V_terminal · (R_meter / (R_meter + R_shunt))'}
                  {!['solar', 'led', 'servo_motor', 'multimeter'].includes(activeModal.type) && 'V_out = f(Environmental_Irradiance, Temp, Soil)'}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="p-2.5 bg-slate-950 rounded-xl border border-slate-800">
                  <div className="text-slate-400 text-[10px]">Voltage Potential:</div>
                  <div className="text-emerald-400 font-bold text-sm mt-0.5">{voltage.toFixed(2)} V</div>
                </div>
                <div className="p-2.5 bg-slate-950 rounded-xl border border-slate-800">
                  <div className="text-slate-400 text-[10px]">Measured Current:</div>
                  <div className="text-cyan-400 font-bold text-sm mt-0.5">{current.toFixed(2)} A</div>
                </div>
                <div className="p-2.5 bg-slate-950 rounded-xl border border-slate-800">
                  <div className="text-slate-400 text-[10px]">Insolation (Sunlight):</div>
                  <div className="text-amber-400 font-bold text-sm mt-0.5">{sunlight} W/m²</div>
                </div>
                <div className="p-2.5 bg-slate-950 rounded-xl border border-slate-800">
                  <div className="text-slate-400 text-[10px]">Ambient Temperature:</div>
                  <div className="text-rose-400 font-bold text-sm mt-0.5">{temperature} °C</div>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-800 flex justify-end">
              <button
                onClick={() => setActiveModal(null)}
                className="px-4 py-1.5 bg-orange-600 hover:bg-orange-500 text-white rounded-lg text-xs font-bold transition"
              >
                Close Inspection
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Floating Draggable CircuitBot AI Assistant for 3D Virtual World ── */}
      <AICircuitAssistant
        placedComponents={placedComponents}
        wires={wires}
        voltage={voltage}
        current={current}
        power={power}
        activeWeather={activeWeather}
        sunlight={sunlight}
        temperature={temperature}
        isRunning={isRunning}
        currentLang={currentLang}
      />

    </div>
  );
}
