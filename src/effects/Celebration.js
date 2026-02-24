// ============================================================
// Celebration.js — Dancing objects + confetti between waves
// ============================================================

import * as THREE from 'three';
import { CELEBRATION } from '../constants.js';

export class Celebration {
  constructor(scene) {
    this.scene = scene;
    this.dancers = [];
    this.confetti = [];
    this.active = false;
    this.timer = 0;
    this.textEl = document.getElementById('celebration-text');
    this.textTimer = 0;
    this.currentTextIdx = 0;
  }

  start() {
    this.active = true;
    this.timer = CELEBRATION.DURATION;
    this.textTimer = 0;
    this.currentTextIdx = 0;

    this._spawnDancers();
    this._spawnConfetti();
    this._showText();
  }

  _spawnDancers() {
    // Dancing rocks with stick legs
    for (let i = 0; i < 6; i++) {
      const dancer = new THREE.Group();

      // Rock body
      const bodyGeo = new THREE.DodecahedronGeometry(0.4 + Math.random() * 0.3, 0);
      const bodyMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color().setHSL(Math.random() * 0.1, 0.3, 0.2 + Math.random() * 0.1),
        roughness: 0.9,
        flatShading: true
      });
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      dancer.add(body);

      // Googly eyes
      for (let side = -1; side <= 1; side += 2) {
        const eyeW = new THREE.Mesh(
          new THREE.SphereGeometry(0.08, 6, 6),
          new THREE.MeshBasicMaterial({ color: 0xffffff })
        );
        eyeW.position.set(side * 0.12, 0.15, -0.3);
        dancer.add(eyeW);
        const eyeP = new THREE.Mesh(
          new THREE.SphereGeometry(0.04, 4, 4),
          new THREE.MeshBasicMaterial({ color: 0x111111 })
        );
        eyeP.position.set(side * 0.12, 0.15, -0.37);
        dancer.add(eyeP);
      }

      // Stick legs!
      for (let side = -1; side <= 1; side += 2) {
        const legGroup = new THREE.Group();
        const legGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.4, 4);
        const legMat = new THREE.MeshBasicMaterial({ color: 0x332211 });
        const leg = new THREE.Mesh(legGeo, legMat);
        leg.position.y = -0.2;
        legGroup.add(leg);

        // Tiny foot
        const footGeo = new THREE.BoxGeometry(0.1, 0.03, 0.12);
        const foot = new THREE.Mesh(footGeo, legMat);
        foot.position.y = -0.42;
        legGroup.add(foot);

        legGroup.position.set(side * 0.15, -0.25, 0);
        legGroup.userData.side = side;
        dancer.add(legGroup);
      }

      dancer.position.set(
        (Math.random() - 0.5) * 12,
        -3 + Math.random() * 2,
        -10 - Math.random() * 20
      );
      dancer.userData.danceSpeed = 3 + Math.random() * 4;
      dancer.userData.danceStyle = Math.floor(Math.random() * 3);
      dancer.userData.phase = Math.random() * Math.PI * 2;

      this.scene.add(dancer);
      this.dancers.push(dancer);
    }
  }

  _spawnConfetti() {
    const colors = CELEBRATION.CONFETTI_COLORS;
    for (let i = 0; i < CELEBRATION.CONFETTI_COUNT; i++) {
      const geo = new THREE.PlaneGeometry(0.1 + Math.random() * 0.15, 0.05 + Math.random() * 0.1);
      const mat = new THREE.MeshBasicMaterial({
        color: colors[Math.floor(Math.random() * colors.length)],
        transparent: true,
        opacity: 1,
        side: THREE.DoubleSide
      });
      const confetti = new THREE.Mesh(geo, mat);
      confetti.position.set(
        (Math.random() - 0.5) * 16,
        8 + Math.random() * 5,
        -5 - Math.random() * 25
      );
      confetti.userData.fallSpeed = 1 + Math.random() * 3;
      confetti.userData.swaySpeed = 2 + Math.random() * 4;
      confetti.userData.swayAmp = 0.5 + Math.random();
      confetti.userData.rotSpeed = new THREE.Vector3(
        (Math.random() - 0.5) * 5,
        (Math.random() - 0.5) * 5,
        (Math.random() - 0.5) * 5
      );

      this.scene.add(confetti);
      this.confetti.push(confetti);
    }
  }

  _showText() {
    const text = CELEBRATION.TEXTS[Math.floor(Math.random() * CELEBRATION.TEXTS.length)];
    this.textEl.textContent = text;
    this.textEl.style.display = 'block';
    this.textEl.style.animation = 'none';
    void this.textEl.offsetWidth; // trigger reflow
    this.textEl.style.animation = 'celebBounce 0.5s ease-out';
  }

  update(dt) {
    if (!this.active) return;

    this.timer -= dt * 1000;
    const time = (CELEBRATION.DURATION - this.timer) / 1000;

    // Dance animation
    for (const dancer of this.dancers) {
      const speed = dancer.userData.danceSpeed;
      const phase = dancer.userData.phase;
      const style = dancer.userData.danceStyle;

      switch (style) {
        case 0: // Bouncing
          dancer.position.y += Math.abs(Math.sin(time * speed + phase)) * dt * 3;
          dancer.rotation.z = Math.sin(time * speed * 0.5 + phase) * 0.3;
          break;
        case 1: // Spinning
          dancer.rotation.y += speed * dt;
          dancer.position.y += Math.sin(time * speed + phase) * dt;
          break;
        case 2: // Side to side
          dancer.position.x += Math.sin(time * speed + phase) * dt * 2;
          dancer.rotation.z = Math.sin(time * speed + phase) * 0.4;
          break;
      }

      // Animate stick legs
      dancer.children.forEach(child => {
        if (child.userData.side !== undefined) {
          child.rotation.x = Math.sin(time * speed * 2 + phase + child.userData.side) * 0.6;
        }
      });
    }

    // Confetti fall
    for (const c of this.confetti) {
      c.position.y -= c.userData.fallSpeed * dt;
      c.position.x += Math.sin(time * c.userData.swaySpeed) * c.userData.swayAmp * dt;
      c.rotation.x += c.userData.rotSpeed.x * dt;
      c.rotation.y += c.userData.rotSpeed.y * dt;
      c.rotation.z += c.userData.rotSpeed.z * dt;

      // Reset if fell too far
      if (c.position.y < -6) {
        c.position.y = 8 + Math.random() * 3;
        c.position.x = (Math.random() - 0.5) * 16;
      }
    }

    // Cycle text
    this.textTimer += dt * 1000;
    if (this.textTimer > 1000) {
      this.textTimer = 0;
      this._showText();
    }

    if (this.timer <= 0) {
      this.stop();
    }
  }

  stop() {
    this.active = false;
    this.textEl.style.display = 'none';

    for (const d of this.dancers) {
      this.scene.remove(d);
      d.traverse(child => {
        if (child.geometry) child.geometry.dispose();
        if (child.material) child.material.dispose();
      });
    }
    this.dancers = [];

    for (const c of this.confetti) {
      this.scene.remove(c);
      c.geometry.dispose();
      c.material.dispose();
    }
    this.confetti = [];
  }

  isActive() {
    return this.active;
  }

  dispose() {
    this.stop();
  }
}
