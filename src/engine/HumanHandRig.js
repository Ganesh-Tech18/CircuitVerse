import * as THREE from 'three';

/**
 * HumanHandRig.js
 * First-Person Dual Technician Arm & Hand system (inspired by Truck Simulators & Tactile Engineering Sims).
 * Arms extend naturally from the bottom-left and bottom-right of the user's viewport towards the workbench,
 * providing immersive hands-on circuit assembly, wire routing, and component placement animations.
 */
export class HumanHandRig {
  constructor(scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    this.root.name = 'technician_arms_rig';
    this.scene.add(this.root);

    // Active animation state
    this.currentAnim = null;
    this.sparks = [];
    this.idleTime = 0;
    this.isEnabled = true;

    // Build realistic Left and Right arms
    this.leftArm = this._buildArmMesh('left');
    this.rightArm = this._buildArmMesh('right');
    this.root.add(this.leftArm);
    this.root.add(this.rightArm);

    // Build Spark Particle System
    this._buildSparkSystem();

    // Default resting positions (relative to player/table)
    this.defaultLeftRest = new THREE.Vector3(-0.45, 0.95, 0.75);
    this.defaultRightRest = new THREE.Vector3(0.45, 0.95, 0.75);
    this.leftArm.position.copy(this.defaultLeftRest);
    this.rightArm.position.copy(this.defaultRightRest);
  }

  _buildArmMesh(side = 'right') {
    const isRight = side === 'right';
    const armGroup = new THREE.Group();
    armGroup.name = `arm_${side}`;

    // 1. Materials
    const skinMat = new THREE.MeshStandardMaterial({
      color: 0xdfa373,
      roughness: 0.55,
      metalness: 0.05
    });

    const sleeveMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b, // Dark Navy Tech Coat
      roughness: 0.75,
      metalness: 0.1
    });

    const cuffMat = new THREE.MeshStandardMaterial({
      color: 0x0284c7, // ESD Blue Tech Trim
      roughness: 0.35,
      metalness: 0.2
    });

    const metalMat = new THREE.MeshStandardMaterial({
      color: 0xd4d4d8,
      metalness: 0.9,
      roughness: 0.15
    });

    // 2. Forearm (Extending from viewer's chest forward onto the table)
    // Cylinder oriented along Z with a natural 25° forward/downward incline
    const forearmGroup = new THREE.Group();
    forearmGroup.rotation.x = -Math.PI / 7; // Angled forward towards table
    forearmGroup.rotation.y = isRight ? -Math.PI / 16 : Math.PI / 16;

    // Sleeve
    const sleeveGeo = new THREE.CylinderGeometry(0.065, 0.085, 0.45, 16);
    const sleeve = new THREE.Mesh(sleeveGeo, sleeveMat);
    sleeve.position.set(0, 0, 0.22);
    sleeve.rotation.x = Math.PI / 2;
    sleeve.castShadow = true;
    forearmGroup.add(sleeve);

    // ESD Blue Wrist Cuff
    const cuffGeo = new THREE.CylinderGeometry(0.066, 0.068, 0.04, 16);
    const cuff = new THREE.Mesh(cuffGeo, cuffMat);
    cuff.position.set(0, 0, 0.02);
    cuff.rotation.x = Math.PI / 2;
    forearmGroup.add(cuff);

    // Watch / ESD Strap on left wrist or right wrist
    if (!isRight) {
      const watch = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.015, 0.032), metalMat);
      watch.position.set(0, 0.068, 0.04);
      forearmGroup.add(watch);
    }

    // Bare Wrist
    const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 0.06, 14), skinMat);
    wrist.position.set(0, 0, -0.03);
    wrist.rotation.x = Math.PI / 2;
    forearmGroup.add(wrist);

    // 3. Palm & Hand
    const handGroup = new THREE.Group();
    handGroup.position.set(0, 0, -0.06);

    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.035, 0.095), skinMat);
    palm.position.set(0, -0.01, -0.045);
    palm.castShadow = true;
    handGroup.add(palm);

    // 4. Fingers (Natural Truck-Sim Grip / Precision Electronics Pose)
    const fingerMat = skinMat;
    const fingerDefs = [
      { name: 'index', x: isRight ? -0.028 : 0.028, z: -0.095, len: 0.075 },
      { name: 'middle', x: isRight ? -0.008 : 0.008, z: -0.098, len: 0.080 },
      { name: 'ring', x: isRight ? 0.014 : -0.014, z: -0.092, len: 0.072 },
      { name: 'pinky', x: isRight ? 0.034 : -0.034, z: -0.085, len: 0.060 }
    ];

    fingerDefs.forEach((fd) => {
      const fGroup = new THREE.Group();
      fGroup.position.set(fd.x, -0.01, fd.z);

      const phalanx1 = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.010, fd.len * 0.55, 8), fingerMat);
      phalanx1.position.set(0, -0.012, -fd.len * 0.25);
      phalanx1.rotation.x = Math.PI / 4;
      fGroup.add(phalanx1);

      const phalanx2 = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.008, fd.len * 0.45, 8), fingerMat);
      phalanx2.position.set(0, -0.032, -fd.len * 0.55);
      phalanx2.rotation.x = Math.PI / 2.5;
      fGroup.add(phalanx2);

      handGroup.add(fGroup);
    });

    // Opposing Thumb
    const thumbGroup = new THREE.Group();
    thumbGroup.position.set(isRight ? 0.046 : -0.046, -0.012, -0.03);
    thumbGroup.rotation.set(0.3, isRight ? -0.7 : 0.7, isRight ? 0.4 : -0.4);

    const thumb1 = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.012, 0.045, 8), fingerMat);
    thumb1.position.set(0, 0, -0.02);
    thumb1.rotation.x = Math.PI / 3;
    thumbGroup.add(thumb1);

    const thumb2 = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.010, 0.035, 8), fingerMat);
    thumb2.position.set(0, -0.02, -0.04);
    thumb2.rotation.x = Math.PI / 2;
    thumbGroup.add(thumb2);

    handGroup.add(thumbGroup);

    // Dupont jumper pin tool (visible when right hand connects wires)
    if (isRight) {
      const toolGroup = new THREE.Group();
      toolGroup.name = 'jumper_tool';
      toolGroup.position.set(-0.015, -0.04, -0.11);

      // Dupont black shell
      const shell = new THREE.Mesh(
        new THREE.BoxGeometry(0.018, 0.018, 0.065),
        new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.4 })
      );
      toolGroup.add(shell);

      // Gold pin tip
      const pinTip = new THREE.Mesh(
        new THREE.CylinderGeometry(0.003, 0.003, 0.035, 8),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.9, roughness: 0.1 })
      );
      pinTip.rotation.x = Math.PI / 2;
      pinTip.position.set(0, 0, -0.045);
      toolGroup.add(pinTip);

      handGroup.add(toolGroup);
    }

    forearmGroup.add(handGroup);
    armGroup.add(forearmGroup);

    return armGroup;
  }

  _buildSparkSystem() {
    const maxSparks = 60;
    const geom = new THREE.BufferGeometry();
    const pos = new Float32Array(maxSparks * 3);
    geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));

    const mat = new THREE.PointsMaterial({
      color: 0x38bdf8,
      size: 0.045,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending
    });

    this.sparkPoints = new THREE.Points(geom, mat);
    this.sparkPoints.visible = false;
    this.root.add(this.sparkPoints);
  }

  _emitSparks(originPos, count = 25) {
    this.sparkPoints.visible = true;
    for (let i = 0; i < count; i++) {
      this.sparks.push({
        x: originPos.x,
        y: originPos.y,
        z: originPos.z,
        vx: (Math.random() - 0.5) * 1.5,
        vy: 0.5 + Math.random() * 1.2,
        vz: (Math.random() - 0.5) * 1.5,
        life: 0.25 + Math.random() * 0.2
      });
    }
  }

  /**
   * Animates technician connecting a wire between two pins
   */
  animateWireConnect(pinAPos, pinBPos, wireColor = '#22c55e', onComplete) {
    if (!this.isEnabled) {
      if (onComplete) onComplete();
      return;
    }

    this.currentAnim = {
      type: 'wire',
      startTime: performance.now(),
      duration: 1.6, // 1.6 seconds total smooth action
      pA: pinAPos.clone(),
      pB: pinBPos.clone(),
      onComplete,
      sparkedA: false,
      sparkedB: false
    };
  }

  /**
   * Animates technician placing a component onto the table
   */
  animateComponentPlace(targetPos, onComplete) {
    if (!this.isEnabled) {
      if (onComplete) onComplete();
      return;
    }

    this.currentAnim = {
      type: 'place',
      startTime: performance.now(),
      duration: 1.1,
      target: targetPos.clone(),
      onComplete,
      sparked: false
    };
  }

  /**
   * Main per-frame update loop
   */
  update(dt, camera = null, tablePos = null) {
    this.idleTime += dt;

    // Dynamic base resting position calculation based on camera or workbench
    let baseRefPos = new THREE.Vector3(0, 0.85, 0.35);
    if (tablePos) {
      baseRefPos.set(tablePos.x, tablePos.y, tablePos.z);
    }

    const restL = new THREE.Vector3(baseRefPos.x - 0.45, baseRefPos.y + 0.12, baseRefPos.z + 0.55);
    const restR = new THREE.Vector3(baseRefPos.x + 0.45, baseRefPos.y + 0.12, baseRefPos.z + 0.55);

    // Natural subtle breathing / resting sway (Truck Simulator feel)
    const swayY = Math.sin(this.idleTime * 1.8) * 0.008;
    const swayX = Math.cos(this.idleTime * 1.2) * 0.005;

    this.leftArm.position.set(restL.x + swayX, restL.y + swayY, restL.z);

    // Handle Active Action Animation
    if (this.currentAnim) {
      const elapsed = (performance.now() - this.currentAnim.startTime) / 1000;
      const t = Math.min(1, elapsed / this.currentAnim.duration);

      if (this.currentAnim.type === 'wire') {
        const { pA, pB } = this.currentAnim;

        if (t < 0.45) {
          // Swoop to Pin A
          const sub = t / 0.45;
          const ease = Math.sin((sub * Math.PI) / 2);
          this.rightArm.position.lerpVectors(restR, new THREE.Vector3(pA.x, pA.y + 0.04, pA.z + 0.08), ease);
          this.rightArm.position.y += Math.sin(sub * Math.PI) * 0.12;

          if (sub > 0.9 && !this.currentAnim.sparkedA) {
            this._emitSparks(pA, 20);
            this.currentAnim.sparkedA = true;
          }
        } else if (t < 0.85) {
          // Route wire from Pin A to Pin B
          const sub = (t - 0.45) / 0.40;
          const ease = sub * sub * (3 - 2 * sub);
          this.rightArm.position.lerpVectors(
            new THREE.Vector3(pA.x, pA.y + 0.04, pA.z + 0.08),
            new THREE.Vector3(pB.x, pB.y + 0.04, pB.z + 0.08),
            ease
          );
          this.rightArm.position.y += Math.sin(sub * Math.PI) * 0.08;

          if (sub > 0.9 && !this.currentAnim.sparkedB) {
            this._emitSparks(pB, 20);
            this.currentAnim.sparkedB = true;
          }
        } else {
          // Retract back to resting view
          const sub = (t - 0.85) / 0.15;
          const ease = sub * sub;
          this.rightArm.position.lerpVectors(new THREE.Vector3(pB.x, pB.y + 0.04, pB.z + 0.08), restR, ease);
        }

        if (t >= 1) {
          if (this.currentAnim.onComplete) this.currentAnim.onComplete();
          this.currentAnim = null;
        }
      } else if (this.currentAnim.type === 'place') {
        const { target } = this.currentAnim;
        if (t < 0.65) {
          const sub = t / 0.65;
          const ease = Math.sin((sub * Math.PI) / 2);
          this.rightArm.position.lerpVectors(restR, new THREE.Vector3(target.x, target.y + 0.05, target.z + 0.06), ease);
          this.rightArm.position.y += Math.sin(sub * Math.PI) * 0.15;

          if (sub > 0.85 && !this.currentAnim.sparked) {
            this._emitSparks(target, 12);
            this.currentAnim.sparked = true;
          }
        } else {
          const sub = (t - 0.65) / 0.35;
          const ease = sub * sub;
          this.rightArm.position.lerpVectors(new THREE.Vector3(target.x, target.y + 0.05, target.z + 0.06), restR, ease);
        }

        if (t >= 1) {
          if (this.currentAnim.onComplete) this.currentAnim.onComplete();
          this.currentAnim = null;
        }
      }
    } else {
      // Resting position for right arm
      this.rightArm.position.set(restR.x - swayX, restR.y + swayY, restR.z);
    }

    // Update Spark Particles
    if (this.sparks.length > 0) {
      const posArr = this.sparkPoints.geometry.attributes.position.array;
      let activeCount = 0;

      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const s = this.sparks[i];
        s.life -= dt;
        if (s.life <= 0) {
          this.sparks.splice(i, 1);
          continue;
        }
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.z += s.vz * dt;
        s.vy -= 4.5 * dt; // Gravity

        if (activeCount < 60) {
          posArr[activeCount * 3] = s.x;
          posArr[activeCount * 3 + 1] = s.y;
          posArr[activeCount * 3 + 2] = s.z;
          activeCount++;
        }
      }

      this.sparkPoints.geometry.attributes.position.needsUpdate = true;
      if (this.sparks.length === 0) {
        this.sparkPoints.visible = false;
      }
    }
  }

  dispose() {
    if (this.root && this.root.parent) {
      this.root.parent.remove(this.root);
    }
  }
}
