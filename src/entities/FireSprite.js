// ============================================================
// FireSprite.js — Small flying enemy, sinusoidal movement
// ============================================================

import * as THREE from 'three';
import { FIRE_SPRITE, WORLD } from '../constants.js';

export class FireSprite {
  constructor(scene) {
    this.scene = scene;
    this.health = FIRE_SPRITE.HEALTH;
    this.alive = true;
    this.score = FIRE_SPRITE.SCORE;
    this.time = 0;
    this.spinOnHit = 0;

    this.group = new THREE.Group();
    this._buildModel();

    // Spawn position
    this.startX = (Math.random() - 0.5) * 10;
    this.startY = -1 + Math.random() * 5;
    this.group.position.set(this.startX, this.startY, -40 - Math.random() * 20);
    this.phaseOffset = Math.random() * Math.PI * 2;

    scene.add(this.group);
  }

  _buildModel() {
    // Flame body — multiple overlapping spheres for flame look
    const flameMat = new THREE.MeshStandardMaterial({
      color: FIRE_SPRITE.COLOR,
      emissive: 0xff2200,
      emissiveIntensity: 1.5,
      transparent: true,
      opacity: 0.9,
      flatShading: true
    });

    const innerMat = new THREE.MeshStandardMaterial({
      color: 0xffcc00,
      emissive: 0xffaa00,
      emissiveIntensity: 2,
      transparent: true,
      opacity: 0.85
    });

    // Core
    const coreGeo = new THREE.SphereGeometry(FIRE_SPRITE.SIZE * 0.4, 8, 6);
    const core = new THREE.Mesh(coreGeo, innerMat);
    this.group.add(core);

    // Outer flames
    for (let i = 0; i < 5; i++) {
      const size = FIRE_SPRITE.SIZE * (0.3 + Math.random() * 0.3);
      const flameGeo = new THREE.SphereGeometry(size, 6, 4);
      const flame = new THREE.Mesh(flameGeo, flameMat);
      flame.position.set(
        (Math.random() - 0.5) * 0.3,
        Math.random() * 0.3,
        (Math.random() - 0.5) * 0.3
      );
      flame.userData.basePos = flame.position.clone();
      flame.userData.animSpeed = 2 + Math.random() * 3;
      flame.userData.animIdx = i;
      this.group.add(flame);
    }

    // Eyes (cute)
    for (let side = -1; side <= 1; side += 2) {
      const eyeGeo = new THREE.SphereGeometry(0.06, 6, 6);
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
      const eye = new THREE.Mesh(eyeGeo, eyeMat);
      eye.position.set(side * 0.12, 0.1, -0.25);
      this.group.add(eye);
    }

    // Point light
    this.light = new THREE.PointLight(0xff4400, 1, 4);
    this.group.add(this.light);

    this.group.scale.setScalar(FIRE_SPRITE.SIZE);
  }

  update(dt) {
    if (!this.alive) return;
    this.time += dt;

    // Move toward player (positive z)
    this.group.position.z += FIRE_SPRITE.SPEED * dt + WORLD.SCROLL_SPEED * dt;

    // Sinusoidal movement
    this.group.position.x = this.startX +
      Math.sin(this.time * FIRE_SPRITE.FREQUENCY + this.phaseOffset) * FIRE_SPRITE.AMPLITUDE;
    this.group.position.y = this.startY +
      Math.cos(this.time * FIRE_SPRITE.FREQUENCY * 0.7 + this.phaseOffset) * 0.5;

    // Animate flame parts
    this.group.children.forEach(child => {
      if (child.userData.basePos) {
        child.position.y = child.userData.basePos.y +
          Math.sin(this.time * child.userData.animSpeed) * 0.1;
        child.scale.setScalar(0.8 + Math.sin(this.time * child.userData.animSpeed + child.userData.animIdx) * 0.2);
      }
    });

    // Flicker light
    this.light.intensity = 0.8 + Math.sin(this.time * 8) * 0.4;

    // Spin when hit
    if (this.spinOnHit > 0) {
      this.spinOnHit -= dt;
      this.group.rotation.y += dt * 20;
      this.group.rotation.x += dt * 15;
    }

    // Remove if past player
    if (this.group.position.z > 10) {
      this.alive = false;
    }
  }

  takeDamage(amount) {
    this.health -= amount;
    this.spinOnHit = 0.5;
    if (this.health <= 0) {
      this.alive = false;
      return true; // killed
    }
    return false;
  }

  getPosition() {
    return this.group.position.clone();
  }

  getBoundingSphere() {
    return new THREE.Sphere(this.group.position.clone(), FIRE_SPRITE.SIZE * 0.5);
  }

  dispose() {
    this.scene.remove(this.group);
    this.group.traverse(child => {
      if (child.geometry) child.geometry.dispose();
      if (child.material) child.material.dispose();
    });
  }
}
