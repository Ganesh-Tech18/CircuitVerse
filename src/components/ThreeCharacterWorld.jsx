import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Move, Eye, Sparkles, X, CheckCircle, Info, Zap, Moon, Sun, CloudRain } from 'lucide-react';

export default function ThreeCharacterWorld({
  sunlight = 800,
  temperature = 32,
  clouds = 0,
  timeOfDay = '10:30 AM',
  activeWeather = 'Sunny',
  voltage = 4.98,
  current = 0.48,
  power = 2.50,
  placedComponents = [],
  wires = []
}) {
  const mountRef = useRef(null);
  const [interactTarget, setInteractTarget] = useState(null);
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

  // Table Work Lamp Bulbs (mounted above table)
  const lampBulb1MatRef = useRef(null);
  const lampBulb2MatRef = useRef(null);
  const lampLight1Ref = useRef(null);
  const lampLight2Ref = useRef(null);

  const componentsGroupRef = useRef(null);
  const wiresGroupRef = useRef(null);
  const componentsList = useRef([]);

  // Player Character Physics
  const player = useRef({
    position: new THREE.Vector3(0, 1.6, 3.2),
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
    const width = currentMount.clientWidth;
    const height = currentMount.clientHeight;

    // 1. Scene Setup
    const scene = new THREE.Scene();
    sceneRef.current = scene;
    scene.background = new THREE.Color(0x38bdf8);
    scene.fog = new THREE.FogExp2(0xbbe1fa, 0.005);

    // 2. Camera (FPP Eyes)
    const camera = new THREE.PerspectiveCamera(55, width / height, 0.1, 800);
    camera.position.copy(player.current.position);

    // 3. Renderer with PBR
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    currentMount.appendChild(renderer.domElement);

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

    // Volumetric Sun Rays (Cones)
    const raysGroup = new THREE.Group();
    for (let i = -1; i <= 1; i++) {
      const rayGeo = new THREE.CylinderGeometry(0.015, 0.05, 7, 8);
      const rayMat = new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.45 });
      const ray = new THREE.Mesh(rayGeo, rayMat);
      ray.position.set(-1.8 + i * 0.4, 3.2, 0.6);
      ray.rotation.z = 0.45;
      ray.rotation.x = -0.25;
      raysGroup.add(ray);
    }
    scene.add(raysGroup);
    sunRaysRef.current = raysGroup;

    // Night Starfield (1800 twinkling stars)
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

    // 5. Rooftop Floor & Walls
    const floorGeo = new THREE.PlaneGeometry(40, 40);
    const floorMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.8, metalness: 0.1 });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const wallMat = new THREE.MeshStandardMaterial({ color: 0xcfd8dc, roughness: 0.85 });
    const wallNorth = new THREE.Mesh(new THREE.BoxGeometry(40, 1.4, 0.5), wallMat);
    wallNorth.position.set(0, 0.7, -10);
    wallNorth.castShadow = true;
    wallNorth.receiveShadow = true;
    scene.add(wallNorth);

    // City Skyline
    for (let i = 0; i < 15; i++) {
      const bh = 5 + Math.random() * 8;
      const bldg = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, bh, 3.2),
        new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.7 })
      );
      bldg.position.set(-20 + i * 2.8, bh / 2 - 1.5, -16 - Math.random() * 6);
      scene.add(bldg);
    }

    // 6. Workbench (Table)
    const tableMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.2 });
    const tableTop = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.08, 2.2), tableMat);
    tableTop.position.set(0, 0.85, 0.4);
    tableTop.castShadow = true;
    tableTop.receiveShadow = true;
    scene.add(tableTop);

    for (const [lx, lz] of [[-2.0, -0.5], [2.0, -0.5], [-2.0, 1.3], [2.0, 1.3]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.85, 12), tableMat);
      leg.position.set(lx, 0.425, lz);
      leg.castShadow = true;
      scene.add(leg);
    }

    // 7. REALISTIC WORK TABLE LIGHT BULBS & LAMPS (Left & Right of Table!)
    // Lamp 1 (Left): Gooseneck stand + lamp shade + incandescent light bulb
    const lampMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.9, roughness: 0.2 });

    const createTableLamp = (xPos) => {
      const lampGroup = new THREE.Group();
      lampGroup.position.set(xPos, 0.89, -0.4);

      // Base clamp
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.06, 16), lampMat);
      lampGroup.add(base);

      // Vertical arm
      const arm1 = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.8, 12), lampMat);
      arm1.position.set(0, 0.4, 0);
      lampGroup.add(arm1);

      // Angled arm extending over table
      const arm2 = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.45, 12), lampMat);
      arm2.rotation.z = xPos < 0 ? -0.7 : 0.7;
      arm2.position.set(xPos < 0 ? 0.15 : -0.15, 0.88, 0.2);
      lampGroup.add(arm2);

      // Conical lampshade
      const shadeMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.3 });
      const shade = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.16, 16, 1, true), shadeMat);
      shade.rotation.x = Math.PI;
      shade.position.set(xPos < 0 ? 0.3 : -0.3, 0.98, 0.35);
      lampGroup.add(shade);

      // Glowing Light Bulb (Sphere)
      const bulbMat = new THREE.MeshStandardMaterial({ 
        color: 0xffedd5, 
        emissive: 0xffb703, 
        emissiveIntensity: 0.0 
      });
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 16), bulbMat);
      bulb.position.set(xPos < 0 ? 0.3 : -0.3, 0.94, 0.35);
      lampGroup.add(bulb);

      // Spotlight illuminating the breadboard and table
      const spot = new THREE.SpotLight(0xffedd5, 0.0, 6, Math.PI / 3, 0.4, 1.2);
      spot.position.set(xPos < 0 ? 0.3 : -0.3, 0.94, 0.35);
      spot.target.position.set(0, 0.89, 0.4);
      spot.castShadow = true;
      spot.shadow.bias = -0.001;
      lampGroup.add(spot);
      lampGroup.add(spot.target);

      scene.add(lampGroup);
      return { bulbMat, spot };
    };

    const lamp1 = createTableLamp(-1.8);
    const lamp2 = createTableLamp(1.8);

    lampBulb1MatRef.current = lamp1.bulbMat;
    lampBulb2MatRef.current = lamp2.bulbMat;
    lampLight1Ref.current = lamp1.spot;
    lampLight2Ref.current = lamp2.spot;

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
      if (k === 'e' && interactTarget) setActiveModal(interactTarget);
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

      player.current.position.x = Math.max(-10, Math.min(10, player.current.position.x));
      player.current.position.z = Math.max(-8, Math.min(8, player.current.position.z));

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

  // 10. REAL-TIME CONTINUOUS ATMOSPHERE ENGINE (Responds directly to Time of Day & Clouds Sliders!)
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

    // Parse timeOfDay string (e.g. "6:30 PM", "10:30 AM", "09:30 PM") into decimal 24-hr format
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

    // Calculate Sun's position along an arc across the sky
    // 6:00 AM (East horizon) -> 12:00 PM (Zenith 90°) -> 6:00 PM / 18:00 (West horizon)
    const dayProgress = (hour - 6.0) / 12.0; // 0 at 6am, 0.5 at noon, 1.0 at 6pm
    const sunAngle = dayProgress * Math.PI; // 0 to PI
    const sunRadius = 24.0;
    const sunX = -Math.cos(sunAngle) * sunRadius;
    const sunY = Math.sin(sunAngle) * sunRadius;
    const sunZ = 5.0 - Math.sin(sunAngle) * 4.0;

    const isDayTime = hour >= 5.5 && hour < 19.5;
    const isSunset = hour >= 17.0 && hour <= 19.8; // 5:00 PM to 7:45 PM (covers 6:30 PM!)
    const isSunrise = hour >= 5.0 && hour <= 7.0;
    const isNight = hour >= 20.0 || hour < 5.0;

    // 1. Position Sun & Moon
    if (isDayTime) {
      sunLight.position.set(sunX, Math.max(sunY, 1.5), sunZ);
      if (sunMesh) {
        sunMesh.visible = cloudFraction < 0.85;
        sunMesh.position.copy(sunLight.position);
      }
      if (moonMesh) moonMesh.visible = false;
      if (stars) stars.visible = false;
    } else {
      // Night time
      if (sunMesh) sunMesh.visible = false;
      if (moonMesh) moonMesh.visible = true;
      if (stars) stars.visible = true;
    }

    // 2. Sky Color & Atmospheric Fog
    let skyColor = new THREE.Color(0x38bdf8);
    let fogColor = new THREE.Color(0xbbe1fa);

    if (isNight || activeWeather === 'Night') {
      skyColor.setHex(0x020617); // Deep black night sky
      fogColor.setHex(0x020617);
      sunLight.intensity = 0.0;
      ambientLight.intensity = 0.25;
      ambientLight.color.setHex(0x1e293b);
      if (sunRays) sunRays.visible = false;
    } else if (isSunset || activeWeather === 'Evening') {
      // 6:30 PM DRAMATIC SUNSET: Crimson & Golden Orange
      skyColor.setHex(0xc2410c); // Rich burnt orange
      fogColor.setHex(0x9a3412);
      sunLight.intensity = Math.max(0.4, 2.2 * (1 - cloudFraction));
      sunLight.color.setHex(0xf97316); // Golden orange sunlight
      ambientLight.intensity = 0.85;
      ambientLight.color.setHex(0x9a3412);
      if (sunMesh) sunMesh.material.color.setHex(0xea580c);
      if (sunRays) {
        sunRays.visible = cloudFraction < 0.5;
        sunRays.children.forEach(r => r.material.color.setHex(0xf97316));
      }
    } else if (isSunrise) {
      // Sunrise Dawn: Pinkish Amber
      skyColor.setHex(0xf472b6);
      fogColor.setHex(0xfbcfe8);
      sunLight.intensity = 1.8 * (1 - cloudFraction);
      sunLight.color.setHex(0xfde047);
      ambientLight.intensity = 0.9;
    } else {
      // Normal Day: Clear Blue to Overcast Grey based on Cloud Slider!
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

    // 3. Rain Activation (Triggered if activeWeather === 'Rainy' OR clouds > 80%)
    if (rain) {
      rain.visible = activeWeather === 'Rainy' || cloudFraction > 0.8;
    }

    // 4. WORKBENCH LIGHT BULBS: Turn ON automatically in Evening/Night or when dark!
    const needsBulbs = isNight || isSunset || cloudFraction > 0.75 || activeWeather === 'Night' || activeWeather === 'Evening';
    const lampIntensity = needsBulbs ? 3.5 : 0.0;
    const bulbEmissive = needsBulbs ? 1.5 : 0.0;

    if (lampLight1Ref.current) lampLight1Ref.current.intensity = lampIntensity;
    if (lampLight2Ref.current) lampLight2Ref.current.intensity = lampIntensity;
    if (lampBulb1MatRef.current) lampBulb1MatRef.current.emissiveIntensity = bulbEmissive;
    if (lampBulb2MatRef.current) lampBulb2MatRef.current.emissiveIntensity = bulbEmissive;

  }, [timeOfDay, clouds, sunlight, activeWeather]);

  // 11. DYNAMIC COMPONENT SYNCHRONIZATION: Copy 2D Placed Components & Wires onto the 3D Table!
  useEffect(() => {
    if (!componentsGroupRef.current || !wiresGroupRef.current) return;

    const compGroup = componentsGroupRef.current;
    const wireGroup = wiresGroupRef.current;

    while (compGroup.children.length > 0) compGroup.remove(compGroup.children[0]);
    while (wireGroup.children.length > 0) wireGroup.remove(wireGroup.children[0]);
    componentsList.current = [];

    if (placedComponents.length === 0) {
      // Empty Table Marker
      const holoGeo = new THREE.BoxGeometry(2.0, 0.02, 1.0);
      const holoMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true });
      const holo = new THREE.Mesh(holoGeo, holoMat);
      holo.position.set(0, 0.92, 0.4);
      compGroup.add(holo);
      return;
    }

    // Breadboard base
    const bbMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 0.04, 0.65),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 })
    );
    bbMesh.position.set(0.1, 0.91, 0.55);
    bbMesh.castShadow = true;
    bbMesh.receiveShadow = true;
    compGroup.add(bbMesh);

    const comp3dPosMap = {};

    placedComponents.forEach((comp, idx) => {
      const tX = -1.5 + (idx % 5) * 0.75;
      const tZ = 0.2 + Math.floor(idx / 5) * 0.5;
      const pos3D = new THREE.Vector3(tX, 0.95, tZ);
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
          new THREE.BoxGeometry(1.1, 0.04, 0.8),
          new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85 })
        );
        frame.rotation.x = 0.5;
        frame.position.y = 0.25;
        frame.castShadow = true;
        sGroup.add(frame);

        const cells = new THREE.Mesh(
          new THREE.PlaneGeometry(1.02, 0.72),
          new THREE.MeshPhysicalMaterial({ color: 0x072852, metalness: 0.9, roughness: 0.1, clearcoat: 1.0 })
        );
        cells.rotation.x = -Math.PI / 2 + 0.5;
        cells.position.set(0, 0.27, 0.01);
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

        const mScreen = new THREE.Mesh(
          new THREE.PlaneGeometry(0.2, 0.1),
          new THREE.MeshBasicMaterial({ color: 0xd9f99d })
        );
        mScreen.position.set(0, 0.28, 0.08);
        mScreen.rotation.x = -0.3;
        mGroup.add(mScreen);
        compGroup.add(mGroup);
      } else if (comp.type === 'led') {
        const ledGroup = new THREE.Group();
        ledGroup.position.copy(pos3D);

        const ledMesh = new THREE.Mesh(
          new THREE.SphereGeometry(0.04, 16, 16),
          new THREE.MeshBasicMaterial({ color: 0x22c55e })
        );
        ledMesh.position.y = 0.04;
        ledGroup.add(ledMesh);

        const ledLight = new THREE.PointLight(0x22c55e, 2.0, 1.2);
        ledLight.position.y = 0.08;
        ledGroup.add(ledLight);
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

    wires.forEach((wire) => {
      const p1 = comp3dPosMap[wire.fromComp];
      const p2 = comp3dPosMap[wire.toComp];
      if (!p1 || !p2) return;

      const start = new THREE.Vector3(p1.x, p1.y + 0.08, p1.z);
      const end = new THREE.Vector3(p2.x, p2.y + 0.08, p2.z);
      const mid = new THREE.Vector3(
        (start.x + end.x) / 2,
        Math.max(start.y, end.y) + 0.15,
        (start.z + end.z) / 2
      );

      const curve = new THREE.CatmullRomCurve3([start, mid, end]);
      const tubeGeo = new THREE.TubeGeometry(curve, 16, 0.008, 8, false);
      const tubeMat = new THREE.MeshStandardMaterial({ 
        color: wire.color === '#22c55e' ? 0x22c55e : 0xef4444, 
        roughness: 0.4 
      });
      const wireMesh = new THREE.Mesh(tubeGeo, tubeMat);
      wireMesh.castShadow = true;
      wireGroup.add(wireMesh);
    });

  }, [placedComponents, wires]);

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

      {/* Proximity Interaction Popup */}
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

      {/* Modal Inspector */}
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
                <span className="text-slate-400">Component Type:</span>
                <span className="text-sky-300 font-bold">{activeModal.type}</span>
              </div>
              <div className="flex justify-between bg-slate-950 p-2 rounded-lg">
                <span className="text-slate-400">Operating Voltage:</span>
                <span className="text-amber-300 font-bold">{voltage.toFixed(2)} V</span>
              </div>
              <div className="flex justify-between bg-slate-950 p-2 rounded-lg">
                <span className="text-slate-400">Operating Current:</span>
                <span className="text-cyan-300 font-bold">{current.toFixed(2)} A</span>
              </div>
              <div className="flex justify-between bg-slate-950 p-2 rounded-lg">
                <span className="text-slate-400">Environment Sunlight:</span>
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
