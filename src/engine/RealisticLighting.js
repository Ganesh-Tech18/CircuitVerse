import * as THREE from 'three';

/**
 * Realistic Celestial & Atmospheric Lighting Engine
 * Manages physical directional sun, moon, atmospheric fog, dynamic soft shadows,
 * and realistic Kelvin color temperatures based on Time of Day and Weather.
 */
export class RealisticLighting {
  constructor(scene, renderer) {
    this.scene = scene;
    this.renderer = renderer;

    // 1. Configure Renderer for Physically Based Tone Mapping & Soft Shadows
    if (this.renderer) {
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.10;
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFShadowMap;
    }

    // 2. Primary Directional Sun Light
    this.sunLight = new THREE.DirectionalLight(0xfffaed, 3.4);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 0.5;
    this.sunLight.shadow.camera.far = 60;
    this.sunLight.shadow.camera.left = -12;
    this.sunLight.shadow.camera.right = 12;
    this.sunLight.shadow.camera.top = 12;
    this.sunLight.shadow.camera.bottom = -12;
    this.sunLight.shadow.bias = -0.0004;
    this.sunLight.shadow.radius = 2.5; // Soft shadow filter radius
    this.scene.add(this.sunLight);

    // 3. Directional Moon Light (Cool Night Fill)
    this.moonLight = new THREE.DirectionalLight(0x93c5fd, 0.45);
    this.moonLight.position.set(10, 18, -12);
    this.moonLight.castShadow = false;
    this.moonLight.visible = false;
    this.scene.add(this.moonLight);

    // 4. Ambient Hemispherical Sky Light
    this.hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 1.2);
    this.scene.add(this.hemiLight);

    // 5. Celestial 3D Sun & Moon Visual Meshes
    const sunGeo = new THREE.SphereGeometry(1.8, 32, 32);
    const sunMat = new THREE.MeshBasicMaterial({ color: 0xffea00 });
    this.sunMesh = new THREE.Mesh(sunGeo, sunMat);
    this.scene.add(this.sunMesh);

    // Realistic Sun Glow Corona Flare
    const coronaGeo = new THREE.SphereGeometry(3.6, 24, 24);
    const coronaMat = new THREE.MeshBasicMaterial({
      color: 0xffedd5,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide
    });
    this.sunCorona = new THREE.Mesh(coronaGeo, coronaMat);
    this.scene.add(this.sunCorona);

    const moonGeo = new THREE.SphereGeometry(1.4, 32, 32);
    const moonMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });
    this.moonMesh = new THREE.Mesh(moonGeo, moonMat);
    this.moonMesh.position.set(12, 18, -12);
    this.moonMesh.visible = false;
    this.scene.add(this.moonMesh);

    // 6. Dynamic Volumetric Crepuscular Sun Rays (Gentle, Non-Blinding Atmosphere)
    this.sunRaysGroup = new THREE.Group();
    this.sunRayBeams = [];
    this.sunRaysEnabled = true;

    const rayConfigs = [
      { radiusTop: 0.15, radiusBottom: 2.2, height: 20, rotZ: 0.04, rotX: 0.03, baseOpacity: 0.035 },
      { radiusTop: 0.25, radiusBottom: 2.8, height: 22, rotZ: -0.05, rotX: -0.02, baseOpacity: 0.025 },
      { radiusTop: 0.10, radiusBottom: 1.8, height: 19, rotZ: 0.08, rotX: -0.04, baseOpacity: 0.040 },
      { radiusTop: 0.28, radiusBottom: 3.2, height: 24, rotZ: -0.09, rotX: 0.06, baseOpacity: 0.020 },
      { radiusTop: 0.16, radiusBottom: 2.4, height: 21, rotZ: 0.02, rotX: -0.07, baseOpacity: 0.030 },
      { radiusTop: 0.20, radiusBottom: 2.6, height: 22, rotZ: -0.03, rotX: 0.05, baseOpacity: 0.028 },
    ];

    rayConfigs.forEach((cfg, idx) => {
      const coneGeo = new THREE.CylinderGeometry(cfg.radiusTop, cfg.radiusBottom, cfg.height, 20, 1, true);
      coneGeo.translate(0, -cfg.height / 2, 0); // Origin at sun apex
      const coneMat = new THREE.MeshBasicMaterial({
        color: 0xfffaed,
        transparent: true,
        opacity: cfg.baseOpacity,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const beam = new THREE.Mesh(coneGeo, coneMat);
      beam.rotation.z = cfg.rotZ;
      beam.rotation.x = cfg.rotX;
      beam.userData = { baseOpacity: cfg.baseOpacity, phase: idx * 1.1 };
      this.sunRaysGroup.add(beam);
      this.sunRayBeams.push(beam);
    });

    this.scene.add(this.sunRaysGroup);

    // 7. Dynamic Atmosphere Fog
    this.fog = new THREE.FogExp2(0x94a3b8, 0.004);
    this.scene.fog = this.fog;
  }

  /**
   * Update celestial positions and atmosphere based on time and weather
   */
  update({ decimalHour = 12.0, sunlight = 850, clouds = 0, weather = 'Sunny' } = {}) {
    const isNight = decimalHour < 5.8 || decimalHour >= 19.5;
    const isDawn = decimalHour >= 5.8 && decimalHour < 7.8;
    const isDusk = decimalHour >= 17.5 && decimalHour < 19.5;
    const isOvercast = clouds > 70 || weather === 'Rainy';

    // 1. Calculate Sun Position across the sky dome
    const sunProgress = (decimalHour - 5.8) / (19.5 - 5.8); // 0 at dawn, 1 at dusk
    const sunAngle = sunProgress * Math.PI;

    const sunDist = 28;
    const sunX = -Math.cos(sunAngle) * sunDist * 0.9;
    const sunY = Math.max(-2, Math.sin(sunAngle) * sunDist * 0.95);
    const sunZ = 6 - Math.cos(sunAngle) * 8;

    this.sunLight.position.set(sunX, Math.max(1, sunY), sunZ);
    this.sunMesh.position.set(sunX, sunY, sunZ);

    // 2. Dynamic Color Temperature & Irradiance
    let sunColor = 0xfffaed; // 5600K High Noon White
    let skyBgColor = 0x38bdf8; // Sky Blue
    let fogColor = 0xbbe1fa;
    let exposure = 1.10;

    if (isNight) {
      sunColor = 0x1e293b;
      skyBgColor = 0x050811; // Deep Space Obsidian
      fogColor = 0x090d16;
      exposure = 0.55;

      this.sunLight.visible = false;
      this.sunMesh.visible = false;
      this.moonLight.visible = true;
      this.moonMesh.visible = true;
      this.hemiLight.color.setHex(0x1e293b);
      this.hemiLight.groundColor.setHex(0x050811);
      this.hemiLight.intensity = 0.35;
    } else if (isDawn) {
      // Golden sunrise (2800K)
      sunColor = 0xfdba74;
      skyBgColor = 0xfb923c;
      fogColor = 0xfed7aa;
      exposure = 0.95;

      this.sunLight.visible = true;
      this.sunMesh.visible = true;
      this.moonLight.visible = false;
      this.moonMesh.visible = false;
      this.hemiLight.color.setHex(0xfdba74);
      this.hemiLight.groundColor.setHex(0x334155);
      this.hemiLight.intensity = 1.0;
    } else if (isDusk) {
      // Crimson / burnt-orange sunset (2200K)
      sunColor = 0xea580c;
      skyBgColor = 0xc2410c;
      fogColor = 0xf97316;
      exposure = 0.92;

      this.sunLight.visible = true;
      this.sunMesh.visible = true;
      this.moonLight.visible = false;
      this.moonMesh.visible = false;
      this.hemiLight.color.setHex(0xf97316);
      this.hemiLight.groundColor.setHex(0x1e293b);
      this.hemiLight.intensity = 0.9;
    } else {
      // High Daytime
      this.sunLight.visible = true;
      this.sunMesh.visible = true;
      this.moonLight.visible = false;
      this.moonMesh.visible = false;

      if (isOvercast) {
        sunColor = 0xcfd8dc;
        skyBgColor = 0x475569; // Overcast Slate
        fogColor = 0x64748b;
        exposure = 0.85;
        this.hemiLight.intensity = 0.85;
      } else {
        sunColor = 0xfffaed;
        skyBgColor = 0x38bdf8;
        fogColor = 0xbbe1fa;
        exposure = 1.15;
        this.hemiLight.intensity = 1.25;
      }
    }

    // 3. Cloud & Sunlight Intensity Attenuation
    const cloudAtten = Math.max(0.12, 1 - (clouds / 110));
    const effectiveSunIntensity = (sunlight / 800) * 3.4 * cloudAtten;
    this.sunLight.intensity = isNight ? 0 : Math.max(0.2, effectiveSunIntensity);
    this.sunLight.color.setHex(sunColor);

    // 4. Update Fog Density
    if (weather === 'Rainy') {
      this.fog.density = 0.018; // Dense rain atmosphere
    } else if (clouds > 60) {
      this.fog.density = 0.008;
    } else {
      this.fog.density = 0.0035; // Crisp clear air
    }
    this.fog.color.setHex(fogColor);

    // 5. Update Sun Corona & Dynamic Sun Rays (God Rays)
    if (this.sunCorona) {
      this.sunCorona.position.set(sunX, sunY, sunZ);
      this.sunCorona.visible = !isNight && weather !== 'Rainy';
      this.sunCorona.material.color.setHex(sunColor);
    }

    if (this.sunRaysGroup) {
      if (isNight || weather === 'Rainy' || !this.sunRaysEnabled) {
        this.sunRaysGroup.visible = false;
      } else {
        this.sunRaysGroup.visible = true;
        this.sunRaysGroup.position.set(sunX, sunY, sunZ);

        // Aim crepuscular beams gracefully across the upper sky dome, well above workbench
        const target = new THREE.Vector3(0, 4.2, 0.35);
        const dir = target.clone().sub(this.sunRaysGroup.position).normalize();
        const baseDir = new THREE.Vector3(0, -1, 0);
        const quat = new THREE.Quaternion().setFromUnitVectors(baseDir, dir);
        this.sunRaysGroup.quaternion.copy(quat);

        const rayColor = isDusk ? 0xf97316 : (isDawn ? 0xfdba74 : (isOvercast ? 0xdbeafe : 0xfffaed));
        const rayIntensity = isOvercast ? 0.35 : (weather === 'Sunny' ? 1.0 : 0.7);

        this.sunRayBeams.forEach((beam) => {
          beam.material.color.setHex(rayColor);
          beam.userData.currentMultiplier = rayIntensity;
        });
      }
    }

    // 6. Update Scene Background and Tone Mapping Exposure
    this.scene.background = new THREE.Color(skyBgColor);
    if (this.renderer) {
      this.renderer.toneMappingExposure = exposure;
    }
  }

  /**
   * Gently animate atmospheric sun rays with very subtle, non-distracting pulse
   */
  animateSunRays(time, dt = 0.016) {
    if (!this.sunRaysGroup || !this.sunRaysGroup.visible || !this.sunRaysEnabled) return;

    this.sunRayBeams.forEach((beam) => {
      const p = beam.userData.phase || 0;
      const mult = beam.userData.currentMultiplier ?? 1.0;
      const pulse = Math.sin(time * 0.0012 + p) * 0.006;
      beam.material.opacity = Math.max(0.008, (beam.userData.baseOpacity + pulse) * mult);
      beam.rotation.y += dt * 0.015;
    });
  }

  setSunRaysEnabled(enabled = true) {
    this.sunRaysEnabled = enabled;
    if (this.sunRaysGroup) {
      this.sunRaysGroup.visible = enabled;
    }
  }

  /**
   * Set Shadow Quality based on Graphics Preset (Low, Medium, High, Ultra)
   */
  setQualityPreset(preset = 'HIGH') {
    if (!this.renderer) return;

    if (preset === 'LOW') {
      this.renderer.shadowMap.enabled = false;
      this.sunLight.castShadow = false;
      this.renderer.setPixelRatio(1.0);
    } else if (preset === 'MEDIUM') {
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFShadowMap;
      this.sunLight.castShadow = true;
      this.sunLight.shadow.mapSize.width = 1024;
      this.sunLight.shadow.mapSize.height = 1024;
      this.renderer.setPixelRatio(1.0);
    } else if (preset === 'HIGH') {
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFShadowMap;
      this.sunLight.castShadow = true;
      this.sunLight.shadow.mapSize.width = 2048;
      this.sunLight.shadow.mapSize.height = 2048;
      this.sunLight.shadow.radius = 2.5;
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    } else if (preset === 'ULTRA') {
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFShadowMap;
      this.sunLight.castShadow = true;
      this.sunLight.shadow.mapSize.width = 4096;
      this.sunLight.shadow.mapSize.height = 4096;
      this.sunLight.shadow.radius = 3.5;
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2.0));
    }
  }
}
