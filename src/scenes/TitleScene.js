// ============================================================
// TitleScene.js — 3D animated title with dragon flying around
// ============================================================

import * as THREE from 'three';

export class TitleScene {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.time = 0;
    this.active = false;
    this._build();
  }

  _build() {
    // Floating dragon silhouette for title screen ambience
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0xff6600,
      emissive: 0xff3300,
      emissiveIntensity: 0.5,
      flatShading: true,
      transparent: true,
      opacity: 0.3
    });

    // Simple dragon shape orbiting
    const dragonGeo = new THREE.ConeGeometry(0.5, 1.5, 6);
    this.titleDragon = new THREE.Mesh(dragonGeo, bodyMat);
    this.group.add(this.titleDragon);

    // Lava particles in background
    const particleMat = new THREE.MeshBasicMaterial({
      color: 0xff4400,
      transparent: true,
      opacity: 0.4
    });
    this.bgParticles = [];
    for (let i = 0; i < 20; i++) {
      const geo = new THREE.SphereGeometry(0.1 + Math.random() * 0.2, 4, 4);
      const p = new THREE.Mesh(geo, particleMat.clone());
      p.position.set(
        (Math.random() - 0.5) * 15,
        -5 + Math.random() * 2,
        -5 - Math.random() * 20
      );
      p.userData.speed = 0.5 + Math.random() * 1.5;
      p.userData.baseY = p.position.y;
      this.group.add(p);
      this.bgParticles.push(p);
    }
  }

  show() {
    this.active = true;
    this.scene.add(this.group);
  }

  hide() {
    this.active = false;
    this.scene.remove(this.group);
  }

  update(dt) {
    if (!this.active) return;
    this.time += dt;

    // Dragon orbits
    if (this.titleDragon) {
      this.titleDragon.position.x = Math.sin(this.time * 0.5) * 5;
      this.titleDragon.position.y = 2 + Math.sin(this.time * 0.8) * 1;
      this.titleDragon.position.z = -10 + Math.cos(this.time * 0.5) * 5;
      this.titleDragon.rotation.y = this.time * 0.5 + Math.PI / 2;
    }

    // Background particles float up
    for (const p of this.bgParticles) {
      p.position.y += p.userData.speed * dt;
      p.material.opacity = 0.4 * (1 - (p.position.y - p.userData.baseY) / 5);
      if (p.position.y > p.userData.baseY + 5) {
        p.position.y = p.userData.baseY;
        p.position.x = (Math.random() - 0.5) * 15;
      }
    }
  }

  dispose() {
    this.hide();
    this.group.traverse(child => {
      if (child.geometry) child.geometry.dispose();
      if (child.material) child.material.dispose();
    });
  }
}
