// ============================================================
// Projectile.js — All projectile types with trails
// ============================================================

import * as THREE from 'three';
import { PROJECTILE } from '../constants.js';

export class ProjectileManager {
  constructor(scene) {
    this.scene = scene;
    this.projectiles = [];
    this.trailParticles = [];
  }

  spawn(data) {
    const proj = new Projectile(this.scene, data);
    this.projectiles.push(proj);
    return proj;
  }

  update(dt) {
    const now = performance.now();
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.update(dt);

      // Remove if expired or out of bounds
      if (now - p.spawnTime > PROJECTILE.LIFETIME ||
          Math.abs(p.mesh.position.z) > 60 ||
          Math.abs(p.mesh.position.x) > 15 ||
          Math.abs(p.mesh.position.y) > 12) {
        p.dispose();
        this.projectiles.splice(i, 1);
      }
    }

    // Update trail particles
    for (let i = this.trailParticles.length - 1; i >= 0; i--) {
      const tp = this.trailParticles[i];
      tp.life -= dt;
      if (tp.life <= 0) {
        this.scene.remove(tp.mesh);
        tp.mesh.geometry.dispose();
        tp.mesh.material.dispose();
        this.trailParticles.splice(i, 1);
      } else {
        tp.mesh.material.opacity = tp.life / tp.maxLife;
        tp.mesh.scale.multiplyScalar(0.96);
      }
    }
  }

  getProjectiles() {
    return this.projectiles;
  }

  removeProjectile(proj) {
    const idx = this.projectiles.indexOf(proj);
    if (idx !== -1) {
      proj.dispose();
      this.projectiles.splice(idx, 1);
    }
  }

  clear() {
    for (const p of this.projectiles) p.dispose();
    this.projectiles = [];
    for (const tp of this.trailParticles) {
      this.scene.remove(tp.mesh);
      tp.mesh.geometry.dispose();
      tp.mesh.material.dispose();
    }
    this.trailParticles = [];
  }

  dispose() {
    this.clear();
  }
}

class Projectile {
  constructor(scene, data) {
    this.scene = scene;
    this.type = data.type;
    this.direction = data.direction.clone().normalize();
    this.speed = data.speed;
    this.damage = data.damage;
    this.owner = data.owner;
    this.spawnTime = performance.now();
    this.time = 0;
    this.isCandy = data.type === 'candy';

    this._buildMesh(data);
    this.mesh.position.copy(data.position);
    scene.add(this.mesh);
  }

  _buildMesh(data) {
    if (this.type === 'lemonade') {
      // Yellow lemonade drop
      const geo = new THREE.SphereGeometry(0.15, 8, 6);
      geo.scale(1, 1, 1.5);
      const mat = new THREE.MeshStandardMaterial({
        color: data.color,
        emissive: data.color,
        emissiveIntensity: 0.8,
        transparent: true,
        opacity: 0.9
      });
      this.mesh = new THREE.Mesh(geo, mat);

      // Inner glow
      const glowGeo = new THREE.SphereGeometry(0.25, 6, 6);
      const glowMat = new THREE.MeshBasicMaterial({
        color: data.color,
        transparent: true,
        opacity: 0.3
      });
      const glow = new THREE.Mesh(glowGeo, glowMat);
      this.mesh.add(glow);

    } else if (this.type === 'candy') {
      // Colorful candy — wrapped shape
      this.mesh = new THREE.Group();
      const bodyGeo = new THREE.SphereGeometry(0.2, 8, 6);
      const bodyMat = new THREE.MeshStandardMaterial({
        color: data.color,
        emissive: data.color,
        emissiveIntensity: 0.5,
        metalness: 0.3,
        roughness: 0.3
      });
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      this.mesh.add(body);

      // Wrapper ends
      for (let side = -1; side <= 1; side += 2) {
        const wrapGeo = new THREE.ConeGeometry(0.12, 0.2, 6);
        const wrapMat = new THREE.MeshStandardMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0.6
        });
        const wrap = new THREE.Mesh(wrapGeo, wrapMat);
        wrap.position.x = side * 0.25;
        wrap.rotation.z = side * Math.PI / 2;
        this.mesh.add(wrap);
      }

      // Point light
      const light = new THREE.PointLight(data.color, 1, 3);
      this.mesh.add(light);

    } else {
      // Enemy projectile — orange fireball
      const geo = new THREE.SphereGeometry(0.12, 6, 6);
      const mat = new THREE.MeshStandardMaterial({
        color: data.color || PROJECTILE.ENEMY_SHOT_COLOR,
        emissive: data.color || PROJECTILE.ENEMY_SHOT_COLOR,
        emissiveIntensity: 1,
        transparent: true,
        opacity: 0.9
      });
      this.mesh = new THREE.Mesh(geo, mat);

      const glowGeo = new THREE.SphereGeometry(0.2, 6, 6);
      const glowMat = new THREE.MeshBasicMaterial({
        color: 0xff4400,
        transparent: true,
        opacity: 0.25
      });
      this.mesh.add(new THREE.Mesh(glowGeo, glowMat));
    }
  }

  update(dt) {
    this.time += dt;
    const move = this.direction.clone().multiplyScalar(this.speed * dt);
    this.mesh.position.add(move);

    // Spin candy
    if (this.isCandy) {
      this.mesh.rotation.x += dt * 5;
      this.mesh.rotation.y += dt * 7;
      this.mesh.rotation.z += dt * 3;
    }

    // Wobble lemonade
    if (this.type === 'lemonade') {
      this.mesh.rotation.z = Math.sin(this.time * 10) * 0.1;
    }
  }

  getPosition() {
    return this.mesh.position.clone();
  }

  getBoundingSphere() {
    const radius = this.isCandy ? 0.25 : 0.15;
    return new THREE.Sphere(this.mesh.position.clone(), radius);
  }

  dispose() {
    this.scene.remove(this.mesh);
    if (this.mesh.geometry) this.mesh.geometry.dispose();
    if (this.mesh.material) {
      if (Array.isArray(this.mesh.material)) this.mesh.material.forEach(m => m.dispose());
      else if (this.mesh.material.dispose) this.mesh.material.dispose();
    }
    if (this.mesh.traverse) {
      this.mesh.traverse(child => {
        if (child !== this.mesh) {
          if (child.geometry) child.geometry.dispose();
          if (child.material) child.material.dispose();
        }
      });
    }
  }
}
