import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

export default function ThreeCanvas({ 
  sunAngle,          // 0 to 180 degrees (0 = sunrise, 90 = noon, 180 = sunset)
  isRaining,         // boolean
  gasLevel,          // 0 to 1000 ppm
  servoAngle,        // 0 to 180 degrees (target angle from simulated MCU)
  temperature        // Celsius
}) {
  const mountRef = useRef(null);
  const sceneRef = useRef(null);
  const solarPanelRef = useRef(null);
  const sunMeshRef = useRef(null);
  const sunLightRef = useRef(null);
  const rainSystemRef = useRef(null);
  const gasMeshRef = useRef(null);

  useEffect(() => {
    const currentMount = mountRef.current;
    const width = currentMount.clientWidth;
    const height = currentMount.clientHeight;

    // 1. Scene Setup
    const scene = new THREE.Scene();
    sceneRef.current = scene;
    scene.background = new THREE.Color(0x0f172a); // dark slate blue night
    scene.fog = new THREE.FogExp2(0x0f172a, 0.015);

    // 2. Camera Setup
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(0, 7, 14);
    camera.lookAt(0, 1.5, 0);

    // 3. Renderer Setup
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    currentMount.appendChild(renderer.domElement);

    // 4. Ground Grid & Terrain
    const gridHelper = new THREE.GridHelper(30, 30, 0x38bdf8, 0x1e293b);
    gridHelper.position.y = -0.01;
    scene.add(gridHelper);

    const groundGeo = new THREE.PlaneGeometry(60, 60);
    const groundMat = new THREE.MeshStandardMaterial({ 
      color: 0x090d16, 
      roughness: 0.8,
      metalness: 0.2
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // 5. Sun & Dynamic Lighting
    const sunLight = new THREE.DirectionalLight(0xfffaed, 2.5);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 1024;
    sunLight.shadow.mapSize.height = 1024;
    sunLight.shadow.camera.near = 0.5;
    sunLight.shadow.camera.far = 50;
    sunLight.shadow.camera.left = -10;
    sunLight.shadow.camera.right = 10;
    sunLight.shadow.camera.top = 10;
    sunLight.shadow.camera.bottom = -10;
    scene.add(sunLight);
    sunLightRef.current = sunLight;

    // Visual glowing Sun orb
    const sunGeo = new THREE.SphereGeometry(1.2, 32, 32);
    const sunMat = new THREE.MeshBasicMaterial({ color: 0xffdd44 });
    const sunMesh = new THREE.Mesh(sunGeo, sunMat);
    scene.add(sunMesh);
    sunMeshRef.current = sunMesh;

    // Ambient light
    const ambientLight = new THREE.AmbientLight(0x334155, 1.2);
    scene.add(ambientLight);

    // 6. Build the 3D Solar Panel Rig
    const rigGroup = new THREE.Group();
    scene.add(rigGroup);

    // Stand Base
    const baseGeo = new THREE.CylinderGeometry(0.8, 1.1, 0.4, 32);
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.8, roughness: 0.3 });
    const base = new THREE.Mesh(baseGeo, metalMat);
    base.position.y = 0.2;
    base.castShadow = true;
    base.receiveShadow = true;
    rigGroup.add(base);

    // Vertical Pillar
    const pillarGeo = new THREE.CylinderGeometry(0.18, 0.22, 2.8, 16);
    const pillar = new THREE.Mesh(pillarGeo, metalMat);
    pillar.position.y = 1.6;
    pillar.castShadow = true;
    rigGroup.add(pillar);

    // Motor Joint / Servo casing
    const servoBoxGeo = new THREE.BoxGeometry(0.6, 0.5, 0.6);
    const servoMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.5, roughness: 0.4 });
    const servoBox = new THREE.Mesh(servoBoxGeo, servoMat);
    servoBox.position.y = 3.0;
    servoBox.castShadow = true;
    rigGroup.add(servoBox);

    // Rotating Panel Group (Driven by Servo Angle)
    const panelPivot = new THREE.Group();
    panelPivot.position.set(0, 3.1, 0);
    rigGroup.add(panelPivot);
    solarPanelRef.current = panelPivot;

    // Panel Frame
    const frameGeo = new THREE.BoxGeometry(4.2, 0.15, 2.6);
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.9, roughness: 0.2 });
    const frame = new THREE.Mesh(frameGeo, frameMat);
    frame.castShadow = true;
    panelPivot.add(frame);

    // Photovoltaic Cells (Dark Blue reflective glass)
    const cellGeo = new THREE.PlaneGeometry(3.9, 2.3);
    const cellMat = new THREE.MeshPhysicalMaterial({ 
      color: 0x03254c, 
      metalness: 0.7, 
      roughness: 0.1, 
      reflectivity: 0.9,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1
    });
    const cells = new THREE.Mesh(cellGeo, cellMat);
    cells.rotation.x = -Math.PI / 2;
    cells.position.y = 0.08;
    cells.receiveShadow = true;
    panelPivot.add(cells);

    // LDR Left Sensor (Small cylinder on left wing)
    const ldrGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.12, 16);
    const ldrMat = new THREE.MeshStandardMaterial({ color: 0xe11d48 });
    const ldrLeft = new THREE.Mesh(ldrGeo, ldrMat);
    ldrLeft.position.set(-1.8, 0.12, 0);
    panelPivot.add(ldrLeft);

    // LDR Right Sensor (Small cylinder on right wing)
    const ldrRight = new THREE.Mesh(ldrGeo, ldrMat);
    ldrRight.position.set(1.8, 0.12, 0);
    panelPivot.add(ldrRight);

    // Small LED Indicator on Panel
    const ledGeo = new THREE.SphereGeometry(0.06, 16, 16);
    const ledMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
    const led = new THREE.Mesh(ledGeo, ledMat);
    led.position.set(0, 0.12, 1.1);
    panelPivot.add(led);

    // 7. Mini Smart House in the background
    const houseGroup = new THREE.Group();
    houseGroup.position.set(-7, 0, -4);
    scene.add(houseGroup);

    const wallGeo = new THREE.BoxGeometry(4, 2.5, 4);
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 });
    const walls = new THREE.Mesh(wallGeo, wallMat);
    walls.position.y = 1.25;
    walls.castShadow = true;
    houseGroup.add(walls);

    // Roof
    const roofGeo = new THREE.ConeGeometry(3.2, 1.6, 4);
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x991b1b });
    const roof = new THREE.Mesh(roofGeo, roofMat);
    roof.position.y = 3.3;
    roof.rotation.y = Math.PI / 4;
    houseGroup.add(roof);

    // 8. Rain Particles System
    const rainCount = 1200;
    const rainGeo = new THREE.BufferGeometry();
    const rainPositions = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount * 3; i += 3) {
      rainPositions[i] = (Math.random() - 0.5) * 30;
      rainPositions[i + 1] = Math.random() * 20;
      rainPositions[i + 2] = (Math.random() - 0.5) * 30;
    }
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
    const rainMat = new THREE.PointsMaterial({
      color: 0x93c5fd,
      size: 0.1,
      transparent: true,
      opacity: 0.6
    });
    const rainSystem = new THREE.Points(rainGeo, rainMat);
    rainSystem.visible = false;
    scene.add(rainSystem);
    rainSystemRef.current = rainSystem;

    // 9. Gas Leak Cloud Mesh (Semi-transparent sphere)
    const gasGeo = new THREE.SphereGeometry(2.5, 24, 24);
    const gasMat = new THREE.MeshBasicMaterial({
      color: 0x84cc16,
      transparent: true,
      opacity: 0.0,
      wireframe: true
    });
    const gasCloud = new THREE.Mesh(gasGeo, gasMat);
    gasCloud.position.set(-6, 1.5, -3);
    scene.add(gasCloud);
    gasMeshRef.current = gasCloud;

    // 10. Animation Loop
    let animationFrameId;
    let clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const elapsedTime = clock.getElapsedTime();

      // Rain animation
      if (rainSystemRef.current && rainSystemRef.current.visible) {
        const positions = rainSystemRef.current.geometry.attributes.position.array;
        for (let i = 1; i < rainCount * 3; i += 3) {
          positions[i] -= 0.4;
          if (positions[i] < 0) {
            positions[i] = 20;
          }
        }
        rainSystemRef.current.geometry.attributes.position.needsUpdate = true;
      }

      // Gas cloud gentle pulse
      if (gasMeshRef.current && gasMeshRef.current.material.opacity > 0.05) {
        const scale = 1 + Math.sin(elapsedTime * 2) * 0.1;
        gasMeshRef.current.scale.set(scale, scale, scale);
        gasMeshRef.current.rotation.y += 0.005;
      }

      renderer.render(scene, camera);
    };
    animate();

    // Handle Resize
    const handleResize = () => {
      if (!currentMount) return;
      const w = currentMount.clientWidth;
      const h = currentMount.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // Cleanup
    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
      if (currentMount && renderer.domElement) {
        currentMount.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, []);

  // Update Sun Position and Atmosphere when sunAngle changes
  useEffect(() => {
    if (!sunMeshRef.current || !sunLightRef.current || !sceneRef.current) return;

    // Convert angle (0 = sunrise/East, 90 = zenith/Noon, 180 = sunset/West) to radians
    const rad = (sunAngle * Math.PI) / 180;
    const radius = 18;
    const x = -Math.cos(rad) * radius;
    const y = Math.max(Math.sin(rad) * radius, 0.5);
    const z = -3;

    sunMeshRef.current.position.set(x, y, z);
    sunLightRef.current.position.set(x, y, z);

    // Dynamic sky color based on height of sun
    let skyColor, sunIntensity;
    if (sunAngle < 20 || sunAngle > 160) {
      // Dawn / Dusk
      skyColor = new THREE.Color(0x38182f);
      sunIntensity = 0.8;
      sunLightRef.current.color.setHex(0xff7733);
      sunMeshRef.current.material.color.setHex(0xff5500);
    } else if (sunAngle >= 70 && sunAngle <= 110) {
      // Bright Noon
      skyColor = new THREE.Color(0x0284c7);
      sunIntensity = 2.5;
      sunLightRef.current.color.setHex(0xffffff);
      sunMeshRef.current.material.color.setHex(0xffea00);
    } else {
      // Normal Day
      skyColor = new THREE.Color(0x0369a1);
      sunIntensity = 1.8;
      sunLightRef.current.color.setHex(0xfffaed);
      sunMeshRef.current.material.color.setHex(0xffdd44);
    }

    if (isRaining) {
      skyColor = new THREE.Color(0x1e293b);
      sunIntensity = 0.4;
    }

    sceneRef.current.background = skyColor;
    sunLightRef.current.intensity = sunIntensity;
  }, [sunAngle, isRaining]);

  // Update Rain System
  useEffect(() => {
    if (rainSystemRef.current) {
      rainSystemRef.current.visible = isRaining;
    }
  }, [isRaining]);

  // Update Gas Leak Visual
  useEffect(() => {
    if (gasMeshRef.current) {
      const opacity = Math.min(gasLevel / 800, 0.65);
      gasMeshRef.current.material.opacity = opacity;
    }
  }, [gasLevel]);

  // Smoothly Rotate Solar Panel to match Servo Angle (0 to 180 degrees -> -60° to +60° tilt)
  useEffect(() => {
    if (!solarPanelRef.current) return;
    // Map 0-180 MCU servo degrees to rotation on Z axis
    const targetTilt = ((servoAngle - 90) * Math.PI) / 180;
    solarPanelRef.current.rotation.z = -targetTilt;
  }, [servoAngle]);

  return (
    <div 
      ref={mountRef} 
      className="relative w-full h-full min-h-[420px] rounded-2xl overflow-hidden shadow-2xl border border-slate-800 bg-slate-950"
    >
      {/* 3D Viewport HUD Overlay */}
      <div className="absolute top-4 left-4 z-10 flex flex-col gap-1.5 bg-slate-900/80 backdrop-blur-md p-3 rounded-xl border border-slate-700/60 text-xs text-slate-200">
        <div className="flex items-center gap-2 font-semibold text-sky-400">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          <span>3D Physics World • Live Viewport</span>
        </div>
        <div className="text-slate-400 flex items-center justify-between gap-4">
          <span>Sun Azimuth:</span>
          <span className="font-mono text-amber-300 font-bold">{sunAngle}°</span>
        </div>
        <div className="text-slate-400 flex items-center justify-between gap-4">
          <span>Tracker Servo:</span>
          <span className="font-mono text-cyan-300 font-bold">{servoAngle.toFixed(1)}°</span>
        </div>
        <div className="text-slate-400 flex items-center justify-between gap-4">
          <span>Ambient Temp:</span>
          <span className="font-mono text-emerald-300 font-bold">{temperature}°C</span>
        </div>
        {gasLevel > 300 && (
          <div className="text-rose-400 font-bold animate-pulse">
            ⚠️ Toxic Gas Detected: {gasLevel} PPM
          </div>
        )}
      </div>

      <div className="absolute bottom-3 right-4 z-10 text-[11px] text-slate-400 bg-slate-900/70 backdrop-blur-sm px-2.5 py-1 rounded-md border border-slate-800">
        WebGL 3D Engine • Three.js • Hardware-in-the-Loop Sync
      </div>
    </div>
  );
}
