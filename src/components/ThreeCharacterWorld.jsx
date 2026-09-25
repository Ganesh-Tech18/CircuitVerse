import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Move, Eye, Sparkles, X, CheckCircle, Info, Zap, Moon, Sun, CloudRain } from 'lucide-react';
import { generateProceduralTabletopSnapshot } from '../utils/tabletopSnapshotGenerator';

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
  wires = []
}) {
  const mountRef = useRef(null);
  const [interactTarget, setInteractTarget] = useState(null);
  const interactTargetRef = useRef(null);
  const [activeModal, setActiveModal] = useState(null);

  // Scene references
  const sceneRef = useRef(null);
  const sunLightRef = useRef(null);
  const ambientLightRef = useRef(null);
  const sunMeshRef = useRef(null);
  const moonMeshRef = useRef(null);
  const starsRef = useRef(null);
  const rainRef = useRef(null);
  const sunRaysRef = useRef(null);

  // Table Lighting References
  const tableSpotLightRef = useRef(null);
  const tableFillLightRef = useRef(null);
  const tableBulbsMeshRef = useRef([]);

  // Renderer & Camera references for tabletop snapshots
  const rendererRef = useRef(null);
  const cameraRef = useRef(null);

  // Environment Group reference for dynamic scene switching
  const envGroupRef = useRef(null);
  const componentsGroupRef = useRef(null);
  const wiresGroupRef = useRef(null);
  const componentsList = useRef([]);

  // Player Character Physics
  const player = useRef({
    position: new THREE.Vector3(0, 1.6, 2.8),
    velocity: new THREE.Vector3(),
    rotation: new THREE.Euler(0, 0, 0, 'YXZ'),
    isGrounded: true,
    height: 1.6,
    speed: 3.8
  });

  const keys = useRef({
    w: false, a: false, s: false, d: false,
    shift: false, space: false, c: false, e: false
  });

  const isMouseDown = useRef(false);
  const mousePos = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const currentMount = mountRef.current;
    if (!currentMount) return;
    const width = currentMount.clientWidth || window.innerWidth || 1280;
    const height = currentMount.clientHeight || window.innerHeight || 720;

    // 1. Scene Setup
    const scene = new THREE.Scene();
    sceneRef.current = scene;
    scene.background = new THREE.Color(0x38bdf8);
    scene.fog = new THREE.FogExp2(0xbbe1fa, 0.005);

    // 2. Camera (FPP Eyes)
    const camera = new THREE.PerspectiveCamera(55, width / height, 0.1, 800);
    camera.position.copy(player.current.position);
    cameraRef.current = camera;

    // 3. Renderer with PBR & preserveDrawingBuffer for high-res screenshots
    const renderer = new THREE.WebGLRenderer({ 
      antialias: true, 
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true 
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    currentMount.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Tabletop Camera Snapshot function (Angles directly onto the laboratory benchtop)
    const captureTabletopPhoto = () => {
      try {
        if (renderer && scene) {
          const renW = renderer.domElement.width || 1280;
          const renH = renderer.domElement.height || 720;
          const tableCam = new THREE.PerspectiveCamera(48, renW / renH, 0.1, 100);
          // High-angle wide-angle benchtop lab camera capturing the full 4.4m workbench cleanly
          tableCam.position.set(0, 3.1, 2.85);
          tableCam.lookAt(0, 0.90, 0.28);

          if (sunRaysRef.current) sunRaysRef.current.visible = false;
          renderer.render(scene, tableCam);
          const dataUrl = renderer.domElement.toDataURL('image/jpeg', 0.95);
          if (sunRaysRef.current) sunRaysRef.current.visible = true;

          // Immediately restore eye camera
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

    // 4. Directional Sun Light
    const sunLight = new THREE.DirectionalLight(0xfffaed, 3.2);
    sunLight.position.set(-8, 16, 8);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 0.5;
    sunLight.shadow.camera.far = 50;
    sunLight.shadow.bias = -0.0004;
    scene.add(sunLight);
    sunLightRef.current = sunLight;

    // Ambient Sky Light
    const ambientLight = new THREE.AmbientLight(0x94a3b8, 1.2);
    scene.add(ambientLight);
    ambientLightRef.current = ambientLight;

    // Glowing Sun Mesh
    const sunGeo = new THREE.SphereGeometry(2.0, 32, 32);
    const sunMat = new THREE.MeshBasicMaterial({ color: 0xffea00 });
    const sunMesh = new THREE.Mesh(sunGeo, sunMat);
    sunMesh.position.copy(sunLight.position);
    scene.add(sunMesh);
    sunMeshRef.current = sunMesh;

    // Glowing 3D Moon Mesh
    const moonGeo = new THREE.SphereGeometry(1.6, 32, 32);
    const moonMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });
    const moonMesh = new THREE.Mesh(moonGeo, moonMat);
    moonMesh.position.set(10, 16, -10);
    moonMesh.visible = false;
    scene.add(moonMesh);
    moonMeshRef.current = moonMesh;

    // Volumetric Sun Rays (Subtle window light rays away from the table)
    const raysGroup = new THREE.Group();
    for (let i = -1; i <= 1; i++) {
      const rayGeo = new THREE.CylinderGeometry(0.05, 0.25, 12, 8);
      const rayMat = new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.10 });
      const ray = new THREE.Mesh(rayGeo, rayMat);
      ray.position.set(-10.0 + i * 2.0, 4.5, -2.0);
      ray.rotation.z = 0.55;
      ray.rotation.x = -0.25;
      raysGroup.add(ray);
    }
    scene.add(raysGroup);
    sunRaysRef.current = raysGroup;

    // Night Starfield (1800 stars)
    const starCount = 1800;
    const starGeo = new THREE.BufferGeometry();
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount * 3; i += 3) {
      starPositions[i] = (Math.random() - 0.5) * 450;
      starPositions[i + 1] = 15 + Math.random() * 180;
      starPositions[i + 2] = (Math.random() - 0.5) * 450;
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.9, transparent: true, opacity: 0.9 });
    const starField = new THREE.Points(starGeo, starMat);
    starField.visible = false;
    scene.add(starField);
    starsRef.current = starField;

    // Rain System (1200 drops)
    const rainCount = 1200;
    const rainGeo = new THREE.BufferGeometry();
    const rainPos = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount * 3; i += 3) {
      rainPos[i] = (Math.random() - 0.5) * 35;
      rainPos[i + 1] = Math.random() * 25;
      rainPos[i + 2] = (Math.random() - 0.5) * 35;
    }
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    const rainMat = new THREE.PointsMaterial({ color: 0x93c5fd, size: 0.15, transparent: true, opacity: 0.7 });
    const rainField = new THREE.Points(rainGeo, rainMat);
    rainField.visible = false;
    scene.add(rainField);
    rainRef.current = rainField;

    // 5. Environment Group (Replaced dynamically when user switches Classroom/House/Farm/Factory/Road)
    const envGroup = new THREE.Group();
    scene.add(envGroup);
    envGroupRef.current = envGroup;

    // 6. Workbench (Table) - Always anchored in front of the player
    const tableGroup = new THREE.Group();
    const tableMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.3 });
    const tableTop = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.08, 2.2), tableMat);
    tableTop.position.set(0, 0.85, 0.4);
    tableTop.castShadow = true;
    tableTop.receiveShadow = true;
    tableGroup.add(tableTop);

    // Table legs with chrome trim
    for (const [lx, lz] of [[-2.0, -0.5], [2.0, -0.5], [-2.0, 1.3], [2.0, 1.3]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.85, 16), tableMat);
      leg.position.set(lx, 0.425, lz);
      leg.castShadow = true;
      tableGroup.add(leg);
    }
    scene.add(tableGroup);

    // 7. POWERFUL OVERHEAD TABLE LIGHTING (Floods entire table with warm light at night!)
    // Overhead light bar spanning above table
    const overBarMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.8, roughness: 0.2 });
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 3.6, 12), overBarMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 2.1, 0.4);
    scene.add(bar);

    // 2 Support poles holding the overhead bar
    for (const px of [-1.8, 1.8]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.3, 12), overBarMat);
      pole.position.set(px, 1.45, 0.4);
      scene.add(pole);
    }

    // 3 Hanging Warm Light Bulbs with Lamp shades directly above table
    tableBulbsMeshRef.current = [];
    for (const bx of [-1.2, 0, 1.2]) {
      const shade = new THREE.Mesh(
        new THREE.ConeGeometry(0.14, 0.12, 16, 1, true),
        new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6 })
      );
      shade.rotation.x = Math.PI;
      shade.position.set(bx, 2.05, 0.4);
      scene.add(shade);

      const bulbMat = new THREE.MeshStandardMaterial({
        color: 0xffedd5,
        emissive: 0xfbbf24,
        emissiveIntensity: 0.0
      });
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 16), bulbMat);
      bulb.position.set(bx, 1.98, 0.4);
      scene.add(bulb);
      tableBulbsMeshRef.current.push(bulbMat);
    }

    // High-intensity downward spotlight pointing straight down at center of tabletop
    const tableSpot = new THREE.SpotLight(0xffedd5, 0.0, 8, Math.PI / 2.5, 0.2, 1.0);
    tableSpot.position.set(0, 2.2, 0.4);
    tableSpot.target.position.set(0, 0.85, 0.4);
    tableSpot.castShadow = true;
    tableSpot.shadow.bias = -0.0005;
    scene.add(tableSpot);
    scene.add(tableSpot.target);
    tableSpotLightRef.current = tableSpot;

    // Broad tabletop warm fill light directly illuminating all circuits on table
    const tableFill = new THREE.PointLight(0xffedd5, 0.0, 5, 1.2);
    tableFill.position.set(0, 1.3, 0.4);
    scene.add(tableFill);
    tableFillLightRef.current = tableFill;

    // Groups for 2D-to-3D components and wires
    const compGroup = new THREE.Group();
    scene.add(compGroup);
    componentsGroupRef.current = compGroup;

    const wireGroup = new THREE.Group();
    scene.add(wireGroup);
    wiresGroupRef.current = wireGroup;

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
          player.current.velocity.y = 5.2;
          player.current.isGrounded = false;
        }
      }
      if (k === 'c') player.current.height = 0.9;
      if ((k === 'e' || e.key === 'E') && interactTargetRef.current) {
        setActiveModal(interactTargetRef.current);
      }
      if (k === 'escape') {
        setActiveModal(null);
      }
    };

    const onKeyUp = (e) => {
      const k = e.key.toLowerCase();
      if (k === 'w') keys.current.w = false;
      if (k === 'a') keys.current.a = false;
      if (k === 's') keys.current.s = false;
      if (k === 'd') keys.current.d = false;
      if (e.key === 'Shift') keys.current.shift = false;
      if (k === 'c') player.current.height = 1.6;
    };

    const onMouseDown = (e) => {
      isMouseDown.current = true;
      mousePos.current = { x: e.clientX, y: e.clientY };
    };
    const onMouseUp = () => isMouseDown.current = false;
    const onMouseMove = (e) => {
      if (!isMouseDown.current) return;
      const dx = e.clientX - mousePos.current.x;
      const dy = e.clientY - mousePos.current.y;
      mousePos.current = { x: e.clientX, y: e.clientY };

      const sens = 0.003;
      player.current.rotation.y -= dx * sens;
      player.current.rotation.x -= dy * sens;
      player.current.rotation.x = Math.max(-Math.PI / 2.3, Math.min(Math.PI / 2.3, player.current.rotation.x));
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

      player.current.velocity.y -= 14.8 * dt;
      player.current.position.y += player.current.velocity.y * dt;

      if (player.current.position.y <= player.current.height) {
        player.current.position.y = player.current.height;
        player.current.velocity.y = 0;
        player.current.isGrounded = true;
      }

      const speedMultiplier = keys.current.shift ? 1.85 : 1.0;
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

      player.current.position.x = Math.max(-12, Math.min(12, player.current.position.x));
      player.current.position.z = Math.max(-10, Math.min(10, player.current.position.z));

      camera.position.copy(player.current.position);

      if (rainRef.current && rainRef.current.visible) {
        const positions = rainRef.current.geometry.attributes.position.array;
        for (let i = 1; i < rainCount * 3; i += 3) {
          positions[i] -= 0.6;
          if (positions[i] < 0) positions[i] = 25;
        }
        rainRef.current.geometry.attributes.position.needsUpdate = true;
      }

      let closest = null;
      let minDist = 2.4;
      for (const comp of componentsList.current) {
        const dist = player.current.position.distanceTo(comp.pos);
        if (dist < minDist) {
          closest = comp;
          minDist = dist;
        }
      }
      interactTargetRef.current = closest;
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
      window.__capture3DTabletopSnapshot = null;
    };
  }, []);

  // 10. DYNAMIC 3D ENVIRONMENT BUILDER (Classroom, House, Farm, Factory, Road)
  useEffect(() => {
    if (!envGroupRef.current) return;
    const env = envGroupRef.current;
    while (env.children.length > 0) env.remove(env.children[0]);

    if (activeScene === 'classroom') {
      // 🎓 HIGH-TECH ELECTRONICS CLASSROOM / LAB
      // Polished lab floor tiles
      const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(36, 36),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.25, metalness: 0.1 })
      );
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;
      env.add(floor);

      // Back Classroom Wall with Big Chalkboard / Whiteboard
      const backWall = new THREE.Mesh(
        new THREE.BoxGeometry(36, 6, 0.4),
        new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.6 })
      );
      backWall.position.set(0, 3, -8);
      backWall.receiveShadow = true;
      env.add(backWall);

      // Large Magnetic Whiteboard / Circuit Board
      const boardFrame = new THREE.Mesh(
        new THREE.BoxGeometry(10, 3.2, 0.1),
        new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8 })
      );
      boardFrame.position.set(0, 3.2, -7.75);
      env.add(boardFrame);

      const whiteboard = new THREE.Mesh(
        new THREE.PlaneGeometry(9.6, 2.9),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2 })
      );
      whiteboard.position.set(0, 3.2, -7.68);
      env.add(whiteboard);

      // Left & Right Classroom Walls with Windows
      const leftWall = new THREE.Mesh(
        new THREE.BoxGeometry(0.4, 6, 36),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 })
      );
      leftWall.position.set(-14, 3, 0);
      env.add(leftWall);

      // Glass Windows looking outside
      for (let wz = -4; wz <= 4; wz += 4) {
        const windowPane = new THREE.Mesh(
          new THREE.BoxGeometry(0.1, 3, 3),
          new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.35, roughness: 0.1 })
        );
        windowPane.position.set(-13.8, 3.2, wz);
        env.add(windowPane);
      }

      // Ceiling with Fluorescent Strip Lights
      const ceiling = new THREE.Mesh(
        new THREE.PlaneGeometry(36, 36),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.8 })
      );
      ceiling.rotation.x = Math.PI / 2;
      ceiling.position.y = 6;
      env.add(ceiling);

      for (let ly of [-4, 0, 4]) {
        const lightStrip = new THREE.Mesh(
          new THREE.BoxGeometry(8, 0.1, 0.4),
          new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 1.2 })
        );
        lightStrip.position.set(ly, 5.9, 0);
        env.add(lightStrip);
      }

      // Additional Student Desks in Background
      for (const dx of [-6, 6]) {
        const studentDesk = new THREE.Mesh(
          new THREE.BoxGeometry(3.2, 0.08, 1.4),
          new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.4 })
        );
        studentDesk.position.set(dx, 0.85, 0.4);
        studentDesk.castShadow = true;
        env.add(studentDesk);
      }

    } else if (activeScene === 'house') {
      // 🏠 RESIDENTIAL ROOFTOP / TERRACE
      const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(40, 40),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 })
      );
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;
      env.add(floor);

      // Concrete Parapet perimeter
      const wall = new THREE.Mesh(
        new THREE.BoxGeometry(40, 1.3, 0.5),
        new THREE.MeshStandardMaterial({ color: 0xcfd8dc, roughness: 0.8 })
      );
      wall.position.set(0, 0.65, -10);
      env.add(wall);

      // Water Tank on stand
      const tank = new THREE.Mesh(
        new THREE.CylinderGeometry(1.2, 1.2, 2.5, 20),
        new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.6 })
      );
      tank.position.set(-6, 2.5, -6);
      tank.castShadow = true;
      env.add(tank);

      // HVAC Air Conditioner unit
      const hvac = new THREE.Mesh(
        new THREE.BoxGeometry(1.8, 1.2, 1.0),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.4 })
      );
      hvac.position.set(6, 0.6, -5);
      hvac.castShadow = true;
      env.add(hvac);

      // City Skyline in background
      for (let i = 0; i < 14; i++) {
        const bh = 5 + Math.random() * 8;
        const bldg = new THREE.Mesh(
          new THREE.BoxGeometry(3.5, bh, 3.5),
          new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.7 })
        );
        bldg.position.set(-20 + i * 3.0, bh / 2 - 1.5, -16 - Math.random() * 5);
        env.add(bldg);
      }

    } else if (activeScene === 'farm') {
      // 🌱 SMART FARM / GREENHOUSE TERRAIN
      const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(45, 45),
        new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.9 }) // Lush green pasture
      );
      ground.rotation.x = -Math.PI / 2;
      ground.receiveShadow = true;
      env.add(ground);

      // Crop Soil Patches
      for (let cz = -8; cz <= -3; cz += 2) {
        const soil = new THREE.Mesh(
          new THREE.BoxGeometry(18, 0.08, 1.2),
          new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.95 })
        );
        soil.position.set(0, 0.04, cz);
        env.add(soil);
      }

      // Wooden Perimeter Fence
      for (let fx = -16; fx <= 16; fx += 3.2) {
        const post = new THREE.Mesh(
          new THREE.CylinderGeometry(0.06, 0.06, 1.4, 8),
          new THREE.MeshStandardMaterial({ color: 0x92400e })
        );
        post.position.set(fx, 0.7, -9);
        env.add(post);
      }

      // Farm Windmill in background
      const tower = new THREE.Mesh(
        new THREE.CylinderGeometry(0.4, 0.9, 12, 12),
        new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.8 })
      );
      tower.position.set(-8, 6, -14);
      env.add(tower);

      const blades = new THREE.Mesh(
        new THREE.BoxGeometry(6, 0.2, 0.05),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0 })
      );
      blades.position.set(-8, 12, -13.5);
      blades.rotation.z = 0.6;
      env.add(blades);

    } else if (activeScene === 'factory') {
      // 🏭 INDUSTRIAL AUTOMATION FACTORY
      const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(45, 45),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.3, metalness: 0.4 })
      );
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;
      env.add(floor);

      // Yellow Warning Safety Strip around table area
      const stripe = new THREE.Mesh(
        new THREE.RingGeometry(2.4, 2.7, 32),
        new THREE.MeshBasicMaterial({ color: 0xeab308, side: THREE.DoubleSide })
      );
      stripe.rotation.x = -Math.PI / 2;
      stripe.position.set(0, 0.02, 0.4);
      env.add(stripe);

      // Steel Structural I-Beams (Yellow & Grey)
      for (const cx of [-7, 7]) {
        for (const cz of [-6, 6]) {
          const col = new THREE.Mesh(
            new THREE.BoxGeometry(0.5, 9, 0.5),
            new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.8, roughness: 0.2 })
          );
          col.position.set(cx, 4.5, cz);
          col.castShadow = true;
          env.add(col);
        }
      }

      // Overhead Air Ventilation Ducts
      const duct = new THREE.Mesh(
        new THREE.CylinderGeometry(0.6, 0.6, 30, 20),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.2 })
      );
      duct.rotation.z = Math.PI / 2;
      duct.position.set(0, 7.5, -4);
      env.add(duct);

    } else if (activeScene === 'road') {
      // 🛣️ SMART HIGHWAY / ROADWAY
      const asphalt = new THREE.Mesh(
        new THREE.PlaneGeometry(45, 45),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.75 })
      );
      asphalt.rotation.x = -Math.PI / 2;
      asphalt.receiveShadow = true;
      env.add(asphalt);

      // White Highway Lane Dividers
      for (let rx = -18; rx <= 18; rx += 5) {
        const line = new THREE.Mesh(
          new THREE.PlaneGeometry(2.5, 0.25),
          new THREE.MeshBasicMaterial({ color: 0xffffff })
        );
        line.rotation.x = -Math.PI / 2;
        line.position.set(rx, 0.02, -4);
        env.add(line);
      }

      // Solar-powered Street LED Light Poles along roadway
      for (const lx of [-8, 0, 8]) {
        const pole = new THREE.Mesh(
          new THREE.CylinderGeometry(0.08, 0.12, 6.5, 12),
          new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.8 })
        );
        pole.position.set(lx, 3.25, -6.5);
        pole.castShadow = true;
        env.add(pole);

        const luminaire = new THREE.Mesh(
          new THREE.BoxGeometry(0.8, 0.1, 0.4),
          new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 1.5 })
        );
        luminaire.position.set(lx, 6.5, -6.2);
        env.add(luminaire);
      }
    }
  }, [activeScene]);

  // 11. CONTINUOUS REAL-TIME ATMOSPHERE & FLOODLIGHT ENGINE
  useEffect(() => {
    if (!sceneRef.current || !sunLightRef.current || !ambientLightRef.current) return;

    const scene = sceneRef.current;
    const sunLight = sunLightRef.current;
    const ambientLight = ambientLightRef.current;
    const sunMesh = sunMeshRef.current;
    const moonMesh = moonMeshRef.current;
    const stars = starsRef.current;
    const rain = rainRef.current;
    const sunRays = sunRaysRef.current;

    let hour = 12.0;
    try {
      const parts = timeOfDay.trim().split(' ');
      const timeParts = parts[0].split(':');
      let h = parseFloat(timeParts[0]);
      let m = parseFloat(timeParts[1] || 0);
      const isPM = parts[1] && parts[1].toUpperCase() === 'PM';
      if (isPM && h < 12) h += 12;
      if (!isPM && h === 12) h = 0;
      hour = h + m / 60.0;
    } catch (e) {
      hour = 12.0;
    }

    const cloudFraction = Math.max(0, Math.min(1, clouds / 100));

    const dayProgress = (hour - 6.0) / 12.0;
    const sunAngle = dayProgress * Math.PI;
    const sunRadius = 24.0;
    const sunX = -Math.cos(sunAngle) * sunRadius;
    const sunY = Math.sin(sunAngle) * sunRadius;
    const sunZ = 5.0 - Math.sin(sunAngle) * 4.0;

    const isDayTime = hour >= 5.5 && hour < 19.5;
    const isSunset = hour >= 17.0 && hour <= 19.8; // 5:00 PM to 7:45 PM (covers 6:30 PM!)
    const isSunrise = hour >= 5.0 && hour <= 7.0;
    const isNight = hour >= 20.0 || hour < 5.0 || activeWeather === 'Night';

    if (isDayTime && activeWeather !== 'Night') {
      sunLight.position.set(sunX, Math.max(sunY, 1.5), sunZ);
      if (sunMesh) {
        sunMesh.visible = cloudFraction < 0.85;
        sunMesh.position.copy(sunLight.position);
      }
      if (moonMesh) moonMesh.visible = false;
      if (stars) stars.visible = false;
    } else {
      if (sunMesh) sunMesh.visible = false;
      if (moonMesh) moonMesh.visible = true;
      if (stars) stars.visible = true;
    }

    let skyColor = new THREE.Color(0x38bdf8);
    let fogColor = new THREE.Color(0xbbe1fa);

    if (isNight) {
      skyColor.setHex(0x020617);
      fogColor.setHex(0x020617);
      sunLight.intensity = 0.0;
      ambientLight.intensity = 0.35;
      ambientLight.color.setHex(0x1e293b);
      if (sunRays) sunRays.visible = false;
    } else if (isSunset || activeWeather === 'Evening') {
      skyColor.setHex(0xc2410c);
      fogColor.setHex(0x9a3412);
      sunLight.intensity = Math.max(0.4, 2.2 * (1 - cloudFraction));
      sunLight.color.setHex(0xf97316);
      ambientLight.intensity = 0.85;
      ambientLight.color.setHex(0x9a3412);
      if (sunMesh) sunMesh.material.color.setHex(0xea580c);
      if (sunRays) {
        sunRays.visible = cloudFraction < 0.5;
        sunRays.children.forEach(r => r.material.color.setHex(0xf97316));
      }
    } else if (isSunrise) {
      skyColor.setHex(0xf472b6);
      fogColor.setHex(0xfbcfe8);
      sunLight.intensity = 1.8 * (1 - cloudFraction);
      sunLight.color.setHex(0xfde047);
      ambientLight.intensity = 0.9;
    } else {
      const clearSky = new THREE.Color(0x38bdf8);
      const overcastSky = new THREE.Color(0x64748b);
      skyColor.lerpColors(clearSky, overcastSky, cloudFraction);

      const clearFog = new THREE.Color(0xbbe1fa);
      const overcastFog = new THREE.Color(0x94a3b8);
      fogColor.lerpColors(clearFog, overcastFog, cloudFraction);

      sunLight.intensity = Math.max(0.2, 3.4 * (1 - cloudFraction * 0.85));
      sunLight.color.setHex(0xfffaed);
      ambientLight.intensity = 0.8 + (1 - cloudFraction) * 0.5;
      ambientLight.color.setHex(0x94a3b8);

      if (sunMesh) sunMesh.material.color.setHex(0xffea00);
      if (sunRays) sunRays.visible = cloudFraction < 0.45;
    }

    scene.background = skyColor;
    scene.fog.color = fogColor;

    if (rain) {
      rain.visible = activeWeather === 'Rainy' || cloudFraction > 0.8;
    }

    // FLOODLIGHT TABLE ILLUMINATION AT NIGHT (Bright warm light directly covering tabletop!)
    const needsLight = isNight || isSunset || cloudFraction > 0.75 || activeWeather === 'Night' || activeWeather === 'Evening';
    const spotIntensity = needsLight ? 6.0 : 0.0;
    const fillIntensity = needsLight ? 4.5 : 0.0;
    const bulbGlow = needsLight ? 2.5 : 0.0;

    if (tableSpotLightRef.current) tableSpotLightRef.current.intensity = spotIntensity;
    if (tableFillLightRef.current) tableFillLightRef.current.intensity = fillIntensity;
    tableBulbsMeshRef.current.forEach(b => {
      b.emissiveIntensity = bulbGlow;
    });

  }, [timeOfDay, clouds, sunlight, activeWeather]);

  // 12. DYNAMIC COMPONENT SYNCHRONIZATION: 2D Placed Components & Wires onto Table
  useEffect(() => {
    if (!componentsGroupRef.current || !wiresGroupRef.current) return;

    const compGroup = componentsGroupRef.current;
    const wireGroup = wiresGroupRef.current;

    while (compGroup.children.length > 0) compGroup.remove(compGroup.children[0]);
    while (wireGroup.children.length > 0) wireGroup.remove(wireGroup.children[0]);
    componentsList.current = [];

    if (placedComponents.length === 0) {
      const holoGeo = new THREE.BoxGeometry(2.2, 0.02, 1.1);
      const holoMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true });
      const holo = new THREE.Mesh(holoGeo, holoMat);
      holo.position.set(0, 0.92, 0.4);
      compGroup.add(holo);
      return;
    }

    // High-Resolution Solderless Breadboard with tie points and rails
    const bbCanvas = document.createElement('canvas');
    bbCanvas.width = 512;
    bbCanvas.height = 256;
    const bbCtx = bbCanvas.getContext('2d');
    bbCtx.fillStyle = '#f8fafc';
    bbCtx.fillRect(0, 0, 512, 256);

    // Top power rails (+ Red, - Blue)
    bbCtx.fillStyle = '#ef4444';
    bbCtx.fillRect(16, 22, 480, 4);
    bbCtx.fillStyle = '#3b82f6';
    bbCtx.fillRect(16, 38, 480, 4);

    // Bottom power rails (+ Red, - Blue)
    bbCtx.fillStyle = '#3b82f6';
    bbCtx.fillRect(16, 214, 480, 4);
    bbCtx.fillStyle = '#ef4444';
    bbCtx.fillRect(16, 230, 480, 4);

    // Center divider trench
    bbCtx.fillStyle = '#cbd5e1';
    bbCtx.fillRect(16, 124, 480, 8);

    // Solderless Tie-Point Socket Holes
    bbCtx.fillStyle = '#475569';
    for (let c = 24; c <= 488; c += 16) {
      bbCtx.fillRect(c, 14, 4, 4);
      bbCtx.fillRect(c, 46, 4, 4);
      for (let r = 58; r <= 114; r += 14) {
        bbCtx.fillRect(c, r, 4, 4);
      }
      for (let r = 138; r <= 194; r += 14) {
        bbCtx.fillRect(c, r, 4, 4);
      }
      bbCtx.fillRect(c, 206, 4, 4);
      bbCtx.fillRect(c, 238, 4, 4);
    }
    const bbTex = new THREE.CanvasTexture(bbCanvas);

    // Breadboard positioned squarely in the center of the workbench
    const bbMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 0.045, 0.65),
      [
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }),
        new THREE.MeshStandardMaterial({ map: bbTex, roughness: 0.4 }),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0 })
      ]
    );
    bbMesh.position.set(0.0, 0.895, 0.35);
    bbMesh.castShadow = true;
    bbMesh.receiveShadow = true;
    compGroup.add(bbMesh);

    const comp3dPosMap = {};
    const breadboardComps = placedComponents.filter(c => 
      !['solar', 'controller', 'multimeter'].includes(c.type)
    );
    let bbIndex = 0;

    placedComponents.forEach((comp) => {
      let pos3D;

      if (comp.type === 'solar') {
        // Mounted on the left table station, tilted towards sun
        pos3D = new THREE.Vector3(-1.25, 0.92, 0.22);
      } else if (comp.type === 'controller') {
        // Positioned between solar and breadboard
        pos3D = new THREE.Vector3(-0.65, 0.90, 0.35);
      } else if (comp.type === 'multimeter') {
        // Stationed on the right side of the workbench, tilted screen
        pos3D = new THREE.Vector3(1.18, 0.90, 0.30);
      } else if (comp.type === 'servo_motor' || comp.type === 'dc_motor') {
        // Placed behind breadboard
        pos3D = new THREE.Vector3(-0.2 + bbIndex * 0.4, 0.90, 0.08);
        bbIndex++;
      } else {
        // Breadboard components (LED, resistor, capacitor, potentiometer, diode, sensor, esp32, etc.)
        // Plugged DIRECTLY into the breadboard socket strip!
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
        const sGroup = new THREE.Group();
        sGroup.position.copy(pos3D);

        const frame = new THREE.Mesh(
          new THREE.BoxGeometry(0.85, 0.035, 0.65),
          new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85 })
        );
        frame.rotation.x = 0.45;
        frame.position.y = 0.22;
        frame.castShadow = true;
        sGroup.add(frame);

        const cells = new THREE.Mesh(
          new THREE.PlaneGeometry(0.78, 0.58),
          new THREE.MeshPhysicalMaterial({ color: 0x072852, metalness: 0.9, roughness: 0.1, clearcoat: 1.0 })
        );
        cells.rotation.x = -Math.PI / 2 + 0.45;
        cells.position.set(0, 0.24, 0.01);
        sGroup.add(cells);
        compGroup.add(sGroup);
      } else if (comp.type === 'multimeter') {
        const mGroup = new THREE.Group();
        mGroup.position.copy(pos3D);

        const mBody = new THREE.Mesh(
          new THREE.BoxGeometry(0.28, 0.42, 0.14),
          new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35 })
        );
        mBody.rotation.x = -0.3;
        mBody.position.y = 0.18;
        mBody.castShadow = true;
        mGroup.add(mBody);

        // Digital Multimeter LCD Display with live reading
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
        ctx.font = 'bold 50px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(isRunning ? `${voltage.toFixed(2)} V` : '0.00 V', 128, 55);

        ctx.fillStyle = '#a7f3d0';
        ctx.font = '18px monospace';
        ctx.fillText(isRunning ? 'DC READING • RUN' : 'STANDBY • OFF', 128, 98);

        const mTex = new THREE.CanvasTexture(canvas);
        const mScreen = new THREE.Mesh(
          new THREE.PlaneGeometry(0.22, 0.11),
          new THREE.MeshBasicMaterial({ map: mTex })
        );
        mScreen.position.set(0, 0.28, 0.08);
        mScreen.rotation.x = -0.3;
        mGroup.add(mScreen);
        compGroup.add(mGroup);
      } else if (comp.type === 'led') {
        const ledGroup = new THREE.Group();
        ledGroup.position.copy(pos3D);

        // 2 Metal wire lead pins plugged into breadboard holes
        const metalMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.2 });
        const pin1 = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.04, 8), metalMat);
        pin1.position.set(-0.015, 0.02, 0);
        const pin2 = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.04, 8), metalMat);
        pin2.position.set(0.015, 0.02, 0);
        ledGroup.add(pin1);
        ledGroup.add(pin2);

        // Diffused 5mm LED Epoxy Dome
        const ledMesh = new THREE.Mesh(
          new THREE.CylinderGeometry(0.025, 0.025, 0.04, 16),
          new THREE.MeshPhysicalMaterial({
            color: isRunning ? 0x22c55e : 0x15803d,
            emissive: isRunning ? 0x22c55e : 0x000000,
            emissiveIntensity: isRunning ? 1.6 : 0,
            roughness: 0.2,
            transmission: 0.5,
            transparent: true,
            opacity: 0.95
          })
        );
        ledMesh.position.y = 0.055;
        ledMesh.castShadow = true;
        ledGroup.add(ledMesh);

        // Hemispherical Cap
        const ledCap = new THREE.Mesh(
          new THREE.SphereGeometry(0.025, 16, 16, 0, Math.PI * 2, 0, Math.PI / 2),
          new THREE.MeshPhysicalMaterial({
            color: isRunning ? 0x22c55e : 0x15803d,
            emissive: isRunning ? 0x22c55e : 0x000000,
            emissiveIntensity: isRunning ? 1.6 : 0,
            roughness: 0.2,
            transmission: 0.5,
            transparent: true,
            opacity: 0.95
          })
        );
        ledCap.position.y = 0.075;
        ledGroup.add(ledCap);

        if (isRunning) {
          const ledLight = new THREE.PointLight(0x22c55e, 2.5, 0.8);
          ledLight.position.y = 0.08;
          ledGroup.add(ledLight);
        }
        compGroup.add(ledGroup);
      } else if (comp.type === 'servo_motor') {
        const servoGroup = new THREE.Group();
        servoGroup.position.copy(pos3D);

        const body = new THREE.Mesh(
          new THREE.BoxGeometry(0.22, 0.25, 0.12),
          new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4 })
        );
        body.position.y = 0.12;
        body.castShadow = true;
        servoGroup.add(body);

        const horn = new THREE.Mesh(
          new THREE.CylinderGeometry(0.04, 0.04, 0.02, 16),
          new THREE.MeshStandardMaterial({ color: 0xffffff })
        );
        horn.position.set(0, 0.26, 0.04);
        servoGroup.add(horn);
        compGroup.add(servoGroup);
      } else if (comp.type === 'dc_motor') {
        const motorGroup = new THREE.Group();
        motorGroup.position.copy(pos3D);

        const cyl = new THREE.Mesh(
          new THREE.CylinderGeometry(0.08, 0.08, 0.25, 20),
          new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.85, roughness: 0.2 })
        );
        cyl.rotation.z = Math.PI / 2;
        cyl.position.y = 0.08;
        cyl.castShadow = true;
        motorGroup.add(cyl);

        const shaft = new THREE.Mesh(
          new THREE.CylinderGeometry(0.015, 0.015, 0.1, 12),
          new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1.0 })
        );
        shaft.rotation.z = Math.PI / 2;
        shaft.position.set(0.16, 0.08, 0);
        motorGroup.add(shaft);
        compGroup.add(motorGroup);
      } else if (comp.type === 'controller') {
        const ctrl = new THREE.Mesh(
          new THREE.BoxGeometry(0.35, 0.12, 0.22),
          new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3 })
        );
        ctrl.position.set(pos3D.x, pos3D.y + 0.06, pos3D.z);
        ctrl.castShadow = true;
        compGroup.add(ctrl);
      } else {
        const generic = new THREE.Mesh(
          new THREE.BoxGeometry(0.18, 0.08, 0.14),
          new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5, roughness: 0.3 })
        );
        generic.position.set(pos3D.x, pos3D.y + 0.04, pos3D.z);
        generic.castShadow = true;
        compGroup.add(generic);
      }
    });

    // If user hasn't placed a multimeter, provide a permanent Benchtop Reading Meter on the workbench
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

      // Front face panel with screen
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
      compGroup.add(bGroup);
    }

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
      {/* HUD: Character Controls Guide */}
      <div className="absolute top-4 left-4 z-20 flex flex-col gap-1.5 bg-slate-900/90 backdrop-blur-md px-3.5 py-2.5 rounded-xl border border-slate-700/80 text-xs shadow-2xl text-slate-200">
        <div className="flex items-center gap-2 font-bold text-sky-400">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping"></span>
          <span className="capitalize">{activeScene} Environment (Playable)</span>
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

      {/* Proximity Interaction Popup */}
      {interactTarget && (
        <div 
          onClick={() => setActiveModal(interactTarget)}
          className="absolute top-1/2 left-1/2 -translate-x-1/2 translate-y-8 z-30 bg-slate-900/95 border-2 border-emerald-500 rounded-2xl px-5 py-2.5 shadow-2xl backdrop-blur-md flex items-center gap-3 animate-bounce cursor-pointer hover:scale-105 transition-transform"
        >
          <div className="w-8 h-8 rounded-full bg-emerald-500 text-slate-950 font-extrabold flex items-center justify-center text-sm shadow">
            E
          </div>
          <div>
            <div className="text-xs font-bold text-white">Access {interactTarget.name}</div>
            <div className="text-[10px] text-slate-400">Click or Press [E] to inspect readings & configuration</div>
          </div>
        </div>
      )}

      {/* Crosshair Center */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none opacity-50">
        <div className="w-full h-0.5 bg-white absolute top-1/2 -translate-y-1/2"></div>
        <div className="h-full w-0.5 bg-white absolute left-1/2 -translate-x-1/2"></div>
      </div>

      {/* Modal Inspector */}
      {activeModal && (
        <div className="absolute inset-0 z-40 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-2xl p-5 shadow-2xl text-slate-100 flex flex-col gap-4 font-sans">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2 font-bold text-sm text-sky-400">
                <Zap className="w-4 h-4" />
                <span>{activeModal.name} Telemetry & Details</span>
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
                <span className="text-slate-400">Device Name:</span>
                <span className="text-sky-300 font-bold">{activeModal.name}</span>
              </div>
              <div className="flex justify-between bg-slate-950 p-2 rounded-lg">
                <span className="text-slate-400">Classification:</span>
                <span className="text-slate-200 font-bold">{activeModal.type}</span>
              </div>
              <div className="flex justify-between bg-slate-950 p-2 rounded-lg">
                <span className="text-slate-400">Circuit State:</span>
                <span className={`font-bold ${isRunning ? 'text-emerald-400' : 'text-amber-400'}`}>
                  {isRunning ? 'ENERGIZED [ACTIVE]' : 'STANDBY [OFF - EXECUTE REQUIRED]'}
                </span>
              </div>
              <div className="flex justify-between bg-slate-950 p-2 rounded-lg">
                <span className="text-slate-400">Measured Voltage:</span>
                <span className="text-amber-300 font-bold">
                  {isRunning ? `${voltage.toFixed(2)} V` : '0.00 V'}
                </span>
              </div>
              <div className="flex justify-between bg-slate-950 p-2 rounded-lg">
                <span className="text-slate-400">Measured Current:</span>
                <span className="text-cyan-300 font-bold">
                  {isRunning ? `${current.toFixed(2)} A` : '0.00 A'}
                </span>
              </div>
              <div className="flex justify-between bg-slate-950 p-2 rounded-lg">
                <span className="text-slate-400">Power Dissipation:</span>
                <span className="text-purple-300 font-bold">
                  {isRunning ? `${power.toFixed(2)} W` : '0.00 W'}
                </span>
              </div>
              <div className="flex justify-between bg-slate-950 p-2 rounded-lg">
                <span className="text-slate-400">Environmental Solar:</span>
                <span className="text-amber-400 font-bold">{sunlight} W/m²</span>
              </div>
            </div>

            <button
              onClick={() => setActiveModal(null)}
              className="w-full py-2 bg-sky-600 hover:bg-sky-500 font-bold text-xs rounded-xl shadow transition text-white"
            >
              Close & Return to Character Control [Esc]
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
