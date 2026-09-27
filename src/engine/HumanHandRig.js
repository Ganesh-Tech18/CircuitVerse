import * as THREE from 'three';

/**
 * HumanHandRig
 * Articulated 3D Human Technician Hand system for realistic circuit building animations.
 * Provides lifelike hand gestures for inserting jumper wires and placing electronics components.
 */
export class HumanHandRig {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.group.visible = false;
    scene.add(this.group);

    // Active animation state
    this.currentAnim = null; // { type: 'wire' | 'place', startTime, duration, ... }
    this.sparks = [];

    this._buildHandMesh();
    this._buildSparkSystem();
  }

  _buildHandMesh() {
    // 1. Materials
    const skinMat = new THREE.MeshStandardMaterial({
      color: 0xdfa373,
      roughness: 0.58,
      metalness: 0.06
    });
    this.skinMat = skinMat;

    const sleeveMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b, // Dark Navy Tech Lab Coat Sleeve
      roughness: 0.75,
      metalness: 0.1
    });

    const cuffTrimMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8, // Electric Blue Tech Trim
      roughness: 0.3,
      metalness: 0.3
    });

    const dupontShellMat = new THREE.MeshStandardMaterial({
      color: 0x09090b, // Black Dupont Connector Plastic
      roughness: 0.4
    });

    const pinGoldMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b, // Gold Pin Tip
      metalness: 0.9,
      roughness: 0.2
    });

    // 2. Forearm & Sleeve
    const sleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.062, 0.082, 0.38, 16),
      sleeveMat
    );
    sleeve.position.set(0, 0.22, -0.05);
    sleeve.rotation.x = 0.25;
    sleeve.castShadow = true;
    this.group.add(sleeve);

    const cuff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.066, 0.035, 16),
      cuffTrimMat
    );
    cuff.position.set(0, 0.05, -0.015);
    cuff.rotation.x = 0.25;
    this.group.add(cuff);

    // 3. Wrist & Palm
    const wrist = new THREE.Mesh(
      new THREE.SphereGeometry(0.042, 12, 12),
      skinMat
    );
    wrist.position.set(0, 0.02, 0);
    wrist.scale.set(1, 0.75, 1.1);
    this.group.add(wrist);

    const palm = new THREE.Mesh(
      new THREE.BoxGeometry(0.078, 0.032, 0.082),
      skinMat
    );
    palm.position.set(0, -0.02, 0.04);
    palm.castShadow = true;
    this.group.add(palm);

    // 4. Fingers (Pinch Pose for holding wire / components)
    // Thumb (Opposing pinch)
    const thumbJoint = new THREE.Group();
    thumbJoint.position.set(-0.042, -0.025, 0.035);
    thumbJoint.rotation.set(-0.35, 0.65, -0.45);

    const thumbProximal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.011, 0.013, 0.038, 10),
      skinMat
    );
    thumbProximal.position.set(0, -0.018, 0);
    thumbJoint.add(thumbProximal);

    const thumbDistal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.009, 0.011, 0.032, 10),
      skinMat
    );
    thumbDistal.position.set(0, -0.042, 0.008);
    thumbDistal.rotation.x = -0.3;
    thumbJoint.add(thumbDistal);
    this.group.add(thumbJoint);

    // Index Finger (Pinching towards thumb)
    const indexJoint = new THREE.Group();
    indexJoint.position.set(-0.026, -0.028, 0.082);
    indexJoint.rotation.set(0.75, -0.22, 0.2);

    const indexProx = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.011, 0.034, 10), skinMat);
    indexProx.position.set(0, -0.016, 0);
    indexJoint.add(indexProx);

    const indexMid = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.009, 0.028, 10), skinMat);
    indexMid.position.set(0, -0.038, 0.008);
    indexMid.rotation.x = 0.5;
    indexJoint.add(indexMid);
    this.group.add(indexJoint);

    // Middle, Ring, Pinky (Natural curled resting grip)
    const otherFingers = [
      { x: -0.002, rot: 1.1, len: 0.036 },
      { x: 0.022,  rot: 1.25, len: 0.032 },
      { x: 0.042,  rot: 1.35, len: 0.026 }
    ];
    otherFingers.forEach((f) => {
      const joint = new THREE.Group();
      joint.position.set(f.x, -0.025, 0.08);
      joint.rotation.set(f.rot, 0.1, -0.1);

      const segment = new THREE.Mesh(
        new THREE.CylinderGeometry(0.008, 0.010, f.len, 10),
        skinMat
      );
      segment.position.set(0, -f.len * 0.5, 0);
      joint.add(segment);
      this.group.add(joint);
    });

    // 5. Pinched Dupont Jumper Wire Connector Plug
    const toolGroup = new THREE.Group();
    toolGroup.position.set(-0.032, -0.082, 0.075);
    this.toolGroup = toolGroup;

    // Dupont Plastic Housing
    const dupontShell = new THREE.Mesh(
      new THREE.BoxGeometry(0.018, 0.055, 0.018),
      dupontShellMat
    );
    dupontShell.position.set(0, 0.025, 0);
    toolGroup.add(dupontShell);

    // Gold Contact Pin Tip
    const pinTip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.003, 0.003, 0.03, 8),
      pinGoldMat
    );
    pinTip.position.set(0, -0.012, 0);
    toolGroup.add(pinTip);

    // Flexible trailing wire strand from hand
    const wireGeo = new THREE.CylinderGeometry(0.0035, 0.0035, 0.28, 8);
    this.wireMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.4 });
    const wireStrand = new THREE.Mesh(wireGeo, this.wireMat);
    wireStrand.position.set(0, 0.18, -0.04);
    wireStrand.rotation.x = -0.5;
    toolGroup.add(wireStrand);

    this.group.add(toolGroup);
  }

  _buildSparkSystem() {
    this.sparkGroup = new THREE.Group();
    this.scene.add(this.sparkGroup);

    // Pool of spark meshes
    this.sparkPool = [];
    const sparkGeo = new THREE.SphereGeometry(0.012, 8, 8);
    for (let i = 0; i < 24; i++) {
      const sparkMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.95
      });
      const spark = new THREE.Mesh(sparkGeo, sparkMat);
      spark.visible = false;
      this.sparkGroup.add(spark);
      this.sparkPool.push({
        mesh: spark,
        active: false,
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 0.35
      });
    }
  }

  emitSparks(pos, colorHex = 0x38bdf8, count = 12) {
    let emitted = 0;
    for (const s of this.sparkPool) {
      if (!s.active) {
        s.active = true;
        s.mesh.visible = true;
        s.mesh.position.copy(pos);
        s.mesh.material.color.setHex(colorHex);
        s.life = 0;
        s.maxLife = 0.25 + Math.random() * 0.15;
        s.vel.set(
          (Math.random() - 0.5) * 1.8,
          0.8 + Math.random() * 1.6,
          (Math.random() - 0.5) * 1.8
        );
        emitted++;
        if (emitted >= count) break;
      }
    }
  }

  /**
   * Animate a wire connection between Pin A and Pin B with the human technician hand!
   */
  animateWireConnect(pinAPos, pinBPos, wireColor = '#22c55e', onComplete = null) {
    if (this.wireMat) {
      this.wireMat.color.set(wireColor);
    }
    this.group.visible = true;
    this.toolGroup.visible = true;

    this.currentAnim = {
      type: 'wire',
      startPos: pinAPos.clone(),
      endPos: pinBPos.clone(),
      time: 0,
      totalDuration: 1.4, // Fast, snappy ~1.4 seconds
      sparkAEmitted: false,
      sparkBEmitted: false,
      onComplete
    };

    // Position hand initially above Pin A
    this.group.position.set(pinAPos.x, pinAPos.y + 0.45, pinAPos.z + 0.25);
    this.group.rotation.set(-0.25, 0, 0);
  }

  /**
   * Animate a component placement onto the workbench / breadboard with human hand!
   */
  animateComponentPlace(targetPos, onComplete = null) {
    this.group.visible = true;
    this.toolGroup.visible = false; // Hide wire tool, hand is placing component body

    this.currentAnim = {
      type: 'place',
      targetPos: targetPos.clone(),
      time: 0,
      totalDuration: 0.95,
      sparkEmitted: false,
      onComplete
    };

    this.group.position.set(targetPos.x, targetPos.y + 0.40, targetPos.z + 0.20);
    this.group.rotation.set(-0.2, 0, 0);
  }

  /**
   * Per-frame animation tick
   */
  update(dt) {
    // 1. Update Spark Particle Physics
    for (const s of this.sparkPool) {
      if (s.active) {
        s.life += dt;
        s.mesh.position.addScaledVector(s.vel, dt);
        s.vel.y -= dt * 6.5; // gravity
        const progress = s.life / s.maxLife;
        s.mesh.material.opacity = Math.max(0, 1.0 - progress);
        const scale = Math.max(0.1, 1.0 - progress * 0.8);
        s.mesh.scale.set(scale, scale, scale);

        if (s.life >= s.maxLife) {
          s.active = false;
          s.mesh.visible = false;
        }
      }
    }

    if (!this.currentAnim) return;

    const anim = this.currentAnim;
    anim.time += dt;
    const progress = Math.min(1.0, anim.time / anim.totalDuration);

    if (anim.type === 'wire') {
      // Phase 1: 0.0 -> 0.35 (Descend onto Pin A)
      if (progress < 0.35) {
        const p = progress / 0.35;
        const ease = p * p * (3 - 2 * p); // smoothstep
        this.group.position.lerpVectors(
          new THREE.Vector3(anim.startPos.x, anim.startPos.y + 0.35, anim.startPos.z + 0.22),
          new THREE.Vector3(anim.startPos.x, anim.startPos.y + 0.08, anim.startPos.z + 0.05),
          ease
        );

        if (p > 0.85 && !anim.sparkAEmitted) {
          anim.sparkAEmitted = true;
          this.emitSparks(anim.startPos, 0x38bdf8, 14);
        }
      }
      // Phase 2: 0.35 -> 0.75 (Lift and carry wire in arc to Pin B)
      else if (progress < 0.75) {
        const p = (progress - 0.35) / 0.40;
        const ease = p * p * (3 - 2 * p);

        // Parabolic arc above the tabletop
        const arcY = Math.sin(p * Math.PI) * 0.18;
        const curX = THREE.MathUtils.lerp(anim.startPos.x, anim.endPos.x, ease);
        const curZ = THREE.MathUtils.lerp(anim.startPos.z, anim.endPos.z, ease);
        const baseY = THREE.MathUtils.lerp(anim.startPos.y, anim.endPos.y, ease);

        this.group.position.set(curX, baseY + 0.09 + arcY, curZ + 0.06);

        if (p > 0.85 && !anim.sparkBEmitted) {
          anim.sparkBEmitted = true;
          this.emitSparks(anim.endPos, 0x22c55e, 14);
        }
      }
      // Phase 3: 0.75 -> 1.0 (Insert into Pin B, release, and retract)
      else {
        const p = (progress - 0.75) / 0.25;
        const ease = p * p;
        this.group.position.lerpVectors(
          new THREE.Vector3(anim.endPos.x, anim.endPos.y + 0.08, anim.endPos.z + 0.05),
          new THREE.Vector3(anim.endPos.x, anim.endPos.y + 0.50, anim.endPos.z + 0.35),
          ease
        );
      }
    } else if (anim.type === 'place') {
      // Phase 1: 0.0 -> 0.5 (Press component onto table / breadboard)
      if (progress < 0.5) {
        const p = progress / 0.5;
        const ease = p * p * (3 - 2 * p);
        this.group.position.lerpVectors(
          new THREE.Vector3(anim.targetPos.x, anim.targetPos.y + 0.35, anim.targetPos.z + 0.20),
          new THREE.Vector3(anim.targetPos.x, anim.targetPos.y + 0.07, anim.targetPos.z + 0.04),
          ease
        );

        if (p > 0.85 && !anim.sparkEmitted) {
          anim.sparkEmitted = true;
          this.emitSparks(anim.targetPos, 0xf59e0b, 10);
        }
      }
      // Phase 2: 0.5 -> 1.0 (Release & retract upward)
      else {
        const p = (progress - 0.5) / 0.5;
        const ease = p * p;
        this.group.position.lerpVectors(
          new THREE.Vector3(anim.targetPos.x, anim.targetPos.y + 0.07, anim.targetPos.z + 0.04),
          new THREE.Vector3(anim.targetPos.x, anim.targetPos.y + 0.45, anim.targetPos.z + 0.30),
          ease
        );
      }
    }

    if (progress >= 1.0) {
      this.group.visible = false;
      const cb = anim.onComplete;
      this.currentAnim = null;
      if (cb) cb();
    }
  }

  dispose() {
    if (this.group.parent) {
      this.group.parent.remove(this.group);
    }
    if (this.sparkGroup.parent) {
      this.sparkGroup.parent.remove(this.sparkGroup);
    }
  }
}
