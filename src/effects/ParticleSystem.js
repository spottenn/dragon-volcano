// ============================================================
// ParticleSystem.js — Hit sparks, trails, explosions
// ============================================================

import * as THREE from 'three';

export class ParticleSystem {
  constructor(scene) {
    this.scene = scene;
    this.emitters = [];
  }

  spawnExplosion(position, color = 0xff6600, count = 15) {
    const particles = [];
    const geo = new THREE.SphereGeometry(0.08, 4, 4);

    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: color,
        transparent: true,
        opacity: 1
      });
      const p = new THREE.Mesh(geo, mat);
      p.position.copy(position);

      const dir = new THREE.Vector3(
        (Math.random() - 0.5) * 2,
        (Math.random() - 0.5) * 2,
        (Math.random() - 0.5) * 2
      ).normalize();

      p.userData.velocity = dir.multiplyScalar(3 + Math.random() * 5);
      p.userData.life = 0.5 + Math.random() * 0.5;
      p.userData.maxLife = p.userData.life;

      this.scene.add(p);
      particles.push(p);
    }

    this.emitters.push({
      particles,
      geometry: geo
    });
  }

  spawnHitSparks(position, color = 0xffcc00, count = 8) {
    const particles = [];
    const geo = new THREE.BoxGeometry(0.05, 0.05, 0.15);

    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: color,
        transparent: true,
        opacity: 1
      });
      const p = new THREE.Mesh(geo, mat);
      p.position.copy(position);

      const dir = new THREE.Vector3(
        (Math.random() - 0.5),
        Math.random() * 0.5,
        (Math.random() - 0.5)
      ).normalize();

      p.userData.velocity = dir.multiplyScalar(4 + Math.random() * 4);
      p.userData.life = 0.3 + Math.random() * 0.3;
      p.userData.maxLife = p.userData.life;
      p.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);

      this.scene.add(p);
      particles.push(p);
    }

    this.emitters.push({ particles, geometry: geo });
  }

  spawnTailWhipArc(position, radius) {
    const particles = [];
    const geo = new THREE.SphereGeometry(0.1, 4, 4);

    const count = 20;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const mat = new THREE.MeshBasicMaterial({
        color: 0xff8833,
        transparent: true,
        opacity: 0.8
      });
      const p = new THREE.Mesh(geo, mat);
      p.position.set(
        position.x + Math.cos(angle) * radius * (0.5 + Math.random() * 0.5),
        position.y + (Math.random() - 0.5) * 0.5,
        position.z + Math.sin(angle) * radius * (0.5 + Math.random() * 0.5)
      );
      p.userData.velocity = new THREE.Vector3(
        Math.cos(angle) * 2,
        Math.random(),
        Math.sin(angle) * 2
      );
      p.userData.life = 0.3;
      p.userData.maxLife = 0.3;

      this.scene.add(p);
      particles.push(p);
    }

    this.emitters.push({ particles, geometry: geo });
  }

  update(dt) {
    for (let e = this.emitters.length - 1; e >= 0; e--) {
      const emitter = this.emitters[e];
      let allDead = true;

      for (let i = emitter.particles.length - 1; i >= 0; i--) {
        const p = emitter.particles[i];
        p.userData.life -= dt;

        if (p.userData.life <= 0) {
          this.scene.remove(p);
          p.material.dispose();
          emitter.particles.splice(i, 1);
        } else {
          allDead = false;
          const t = p.userData.life / p.userData.maxLife;
          p.material.opacity = t;
          p.position.add(p.userData.velocity.clone().multiplyScalar(dt));
          p.userData.velocity.y -= 5 * dt; // gravity
          p.scale.setScalar(t);
        }
      }

      if (allDead || emitter.particles.length === 0) {
        emitter.geometry.dispose();
        this.emitters.splice(e, 1);
      }
    }
  }

  dispose() {
    for (const emitter of this.emitters) {
      for (const p of emitter.particles) {
        this.scene.remove(p);
        p.material.dispose();
      }
      emitter.geometry.dispose();
    }
    this.emitters = [];
  }
}
