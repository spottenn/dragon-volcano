// ============================================================
// RockGolem.js — Larger enemy, shoots back, 3 HP
// ============================================================

import * as THREE from 'three';
import { ROCK_GOLEM, WORLD, PROJECTILE } from '../constants.js';

export class RockGolem {
  constructor(scene) {
    this.scene = scene;
    this.health = ROCK_GOLEM.HEALTH;
    this.maxHealth = ROCK_GOLEM.HEALTH;
    this.alive = true;
    this.score = ROCK_GOLEM.SCORE;
    this.time = 0;
    this.lastShot = 0;
    this.spinOnHit = 0;

    this.group = new THREE.Group();
    this._buildModel();

    this.group.position.set(
      (Math.random() - 0.5) * 8,
      -1 + Math.random() * 4,
      -40 - Math.random() * 20
    );

    scene.add(this.group);
  }

  _buildModel() {
    const rockMat = new THREE.MeshStandardMaterial({
      color: ROCK_GOLEM.COLOR,
      roughness: 0.95,
      metalness: 0.1,
      flatShading: true
    });

    const glowMat = new THREE.MeshStandardMaterial({
      color: 0xff6600,
      emissive: 0xff4400,
      emissiveIntensity: 1,
      flatShading: true
    });

    // Body — chunky rock
    const bodyGeo = new THREE.DodecahedronGeometry(ROCK_GOLEM.SIZE * 0.5, 1);
    const pos = bodyGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const scale = 0.8 + Math.random() * 0.4;
      pos.setX(i, pos.getX(i) * scale);
      pos.setY(i, pos.getY(i) * scale);
    }
    bodyGeo.computeVertexNormals();
    const body = new THREE.Mesh(bodyGeo, rockMat);
    this.group.add(body);

    // Lava cracks (glowing lines simulated with thin meshes)
    for (let i = 0; i < 4; i++) {
      const crackGeo = new THREE.BoxGeometry(0.05, 0.3 + Math.random() * 0.3, 0.05);
      const crack = new THREE.Mesh(crackGeo, glowMat);
      crack.position.set(
        (Math.random() - 0.5) * 0.4,
        (Math.random() - 0.5) * 0.4,
        -0.25
      );
      crack.rotation.z = Math.random() * Math.PI;
      this.group.add(crack);
    }

    // Eyes (angry orange)
    for (let side = -1; side <= 1; side += 2) {
      const eyeGeo = new THREE.SphereGeometry(0.08, 6, 6);
      const eye = new THREE.Mesh(eyeGeo, glowMat);
      eye.position.set(side * 0.2, 0.15, -0.35);
      this.group.add(eye);
    }

    // Arms — rocky protrusions
    for (let side = -1; side <= 1; side += 2) {
      const armGeo = new THREE.DodecahedronGeometry(0.25, 0);
      const arm = new THREE.Mesh(armGeo, rockMat);
      arm.position.set(side * 0.55, -0.1, 0);
      arm.userData.side = side;
      arm.userData.baseRot = 0;
      this.group.add(arm);
    }

    // Legs
    for (let side = -1; side <= 1; side += 2) {
      const legGeo = new THREE.BoxGeometry(0.2, 0.3, 0.2);
      const leg = new THREE.Mesh(legGeo, rockMat);
      leg.position.set(side * 0.2, -0.5, 0);
      this.group.add(leg);
    }

    this.group.scale.setScalar(ROCK_GOLEM.SIZE);
  }

  update(dt, playerPos) {
    if (!this.alive) return null;
    this.time += dt;

    // Move toward player
    this.group.position.z += ROCK_GOLEM.SPEED * dt + WORLD.SCROLL_SPEED * dt;

    // Slight bob
    this.group.position.y += Math.sin(this.time * 1.5) * dt * 0.5;

    // Rotate to face player direction slightly
    if (playerPos) {
      const angle = Math.atan2(
        playerPos.x - this.group.position.x,
        playerPos.z - this.group.position.z
      );
      this.group.rotation.y += (angle - this.group.rotation.y) * dt * 2;
    }

    // Spin on hit
    if (this.spinOnHit > 0) {
      this.spinOnHit -= dt;
      this.group.rotation.y += dt * 15;
      this.group.rotation.z += dt * 10;
    }

    // Remove if past player
    if (this.group.position.z > 10) {
      this.alive = false;
      return null;
    }

    // Shooting
    const now = performance.now();
    if (playerPos && now - this.lastShot > ROCK_GOLEM.SHOOT_INTERVAL) {
      this.lastShot = now;
      const dir = playerPos.clone().sub(this.group.position).normalize();
      return {
        type: 'enemy',
        position: this.group.position.clone().add(dir.clone().multiplyScalar(0.5)),
        direction: dir,
        speed: PROJECTILE.ENEMY_SHOT_SPEED,
        damage: 1,
        color: PROJECTILE.ENEMY_SHOT_COLOR,
        owner: 'enemy'
      };
    }
    return null;
  }

  takeDamage(amount) {
    this.health -= amount;
    this.spinOnHit = 0.5;
    if (this.health <= 0) {
      this.alive = false;
      return true;
    }
    return false;
  }

  getPosition() {
    return this.group.position.clone();
  }

  getBoundingSphere() {
    return new THREE.Sphere(this.group.position.clone(), ROCK_GOLEM.SIZE * 0.5);
  }

  dispose() {
    this.scene.remove(this.group);
    this.group.traverse(child => {
      if (child.geometry) child.geometry.dispose();
      if (child.material) child.material.dispose();
    });
  }
}
