import * as THREE from 'three';

/**
 * Lightweight Rigid-Body and Player Physics Engine
 * Handles real kinematic gravity (-9.81 m/s²), ground collisions, inertia,
 * player first/third person movement, and raycast distance calculations
 * for ultrasonic and PIR sensors.
 */
export class PhysicsEngine {
  constructor() {
    this.gravity = -9.81; // m/s²
    this.player = {
      position: new THREE.Vector3(0, 1.6, 2.7),
      velocity: new THREE.Vector3(0, 0, 0),
      isGrounded: true,
      height: 1.6,
      crouchHeight: 1.0,
      isCrouching: false,
      walkSpeed: 3.5,
      runSpeed: 6.5,
      jumpImpulse: 4.8
    };

    // Camera modes: 'fpp' (First Person) | 'tpp' (Third Person) | 'orbit' (Workbench Inspection)
    this.cameraMode = 'fpp';
    this.orbitRadius = 2.8;
    this.orbitTheta = 0;   // Horizontal angle
    this.orbitPhi = 0.55;  // Vertical pitch angle
    this.orbitTarget = new THREE.Vector3(0, 0.95, 0.35); // Focus on workbench
  }

  /**
   * Update kinematic player physics with delta time (alias for updatePlayer)
   */
  update(dt, keys, rotation) {
    return this.updatePlayer(dt, keys, rotation);
  }

  /**
   * Update kinematic player physics with delta time
   */
  updatePlayer(dt, keys, rotation) {
    if (this.cameraMode === 'orbit') {
      return; // Player physics frozen during inspection orbit
    }

    const p = this.player;

    // 1. Calculate horizontal movement direction relative to camera yaw
    const forward = new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotation.y);
    const right = new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotation.y);

    const moveDir = new THREE.Vector3();
    if (keys.w || keys.arrowup) moveDir.add(forward);
    if (keys.s || keys.arrowdown) moveDir.sub(forward);
    if (keys.d || keys.arrowright) moveDir.add(right);
    if (keys.a || keys.arrowleft) moveDir.sub(right);

    if (moveDir.lengthSq() > 0) {
      moveDir.normalize();
    }

    const currentSpeed = keys.shift ? p.runSpeed : p.walkSpeed;
    const targetVx = moveDir.x * currentSpeed;
    const targetVz = moveDir.z * currentSpeed;

    // Apply smooth acceleration / damping
    p.velocity.x += (targetVx - p.velocity.x) * Math.min(1, dt * 12.0);
    p.velocity.z += (targetVz - p.velocity.z) * Math.min(1, dt * 12.0);

    // 2. Jump Impulse
    if (keys.space && p.isGrounded) {
      p.velocity.y = p.jumpImpulse;
      p.isGrounded = false;
    }

    // 3. Gravity Acceleration
    if (!p.isGrounded) {
      p.velocity.y += this.gravity * dt;
    }

    // 4. Integrate Position
    p.position.x += p.velocity.x * dt;
    p.position.y += p.velocity.y * dt;
    p.position.z += p.velocity.z * dt;

    // 5. Ground Collision Check
    const floorY = p.isCrouching ? p.crouchHeight : p.height;
    if (p.position.y <= floorY) {
      p.position.y = floorY;
      p.velocity.y = 0;
      p.isGrounded = true;
    } else {
      p.isGrounded = false;
    }

    // 6. Workbench Bounds Collision (Prevent clipping through the table)
    const tableMinX = -2.3, tableMaxX = 2.3;
    const tableMinZ = -0.8, tableMaxZ = 1.6;
    if (
      p.position.x > tableMinX && p.position.x < tableMaxX &&
      p.position.z > tableMinZ && p.position.z < tableMaxZ &&
      p.position.y < 1.7
    ) {
      // Push player outside table boundary
      if (p.position.z > 0.4) p.position.z = Math.max(p.position.z, tableMaxZ + 0.1);
      else p.position.z = Math.min(p.position.z, tableMinZ - 0.1);
    }
  }

  /**
   * Update Camera Position based on Active Camera Mode
   */
  updateCamera(camera, rotation) {
    if (!camera) return;

    if (this.cameraMode === 'fpp') {
      // First Person: Camera placed directly at player eyes
      camera.position.copy(this.player.position);
      camera.rotation.copy(rotation);
    } else if (this.cameraMode === 'tpp') {
      // Third Person: Camera tracks slightly above and behind character
      const offset = new THREE.Vector3(0, 0.6, 2.5).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotation.y);
      camera.position.copy(this.player.position).add(offset);
      camera.rotation.copy(rotation);
    } else if (this.cameraMode === 'orbit') {
      // Orbit Inspection Camera focused on workbench
      const cx = this.orbitTarget.x + this.orbitRadius * Math.sin(this.orbitPhi) * Math.sin(this.orbitTheta);
      const cy = this.orbitTarget.y + this.orbitRadius * Math.cos(this.orbitPhi);
      const cz = this.orbitTarget.z + this.orbitRadius * Math.sin(this.orbitPhi) * Math.cos(this.orbitTheta);

      camera.position.set(cx, cy, cz);
      camera.lookAt(this.orbitTarget);
    }
  }

  /**
   * Compute 3D distance between player and target position
   */
  getDistanceTo(pos) {
    if (!pos) return 999;
    return this.player.position.distanceTo(pos);
  }

  /**
   * Check if player is currently in motion
   */
  isPlayerMoving() {
    return Math.abs(this.player.velocity.x) > 0.1 || Math.abs(this.player.velocity.z) > 0.1;
  }
}
