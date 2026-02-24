// ============================================================
// Obstacles.js — Stalactites, floating rocks
// ============================================================

import * as THREE from 'three';
import { WORLD } from '../constants.js';

export class Obstacles {
  constructor(scene) {
    this.scene = scene;
    this.stalactites = [];
    this.floatingRocks = [];

    this._createStalactites();
    this._createFloatingRocks();
  }

  _createStalactites() {
    for (let i = 0; i < WORLD.STALACTITE_COUNT; i++) {
      const height = 1 + Math.random() * 3;
      const radius = 0.2 + Math.random() * 0.4;
      const geo = new THREE.ConeGeometry(radius, height, 5, 1);
      const mat = new THREE.MeshStandardMaterial({
        color: new THREE.Color().setHSL(0.06, 0.4, 0.12 + Math.random() * 0.08),
        roughness: 0.9,
        flatShading: true
      });
      const stalactite = new THREE.Mesh(geo, mat);
      stalactite.rotation.z = Math.PI; // point downward
      stalactite.position.set(
        (Math.random() - 0.5) * WORLD.TUNNEL_RADIUS * 1.6,
        6 + Math.random() * 2,
        -Math.random() * 80
      );
      this.scene.add(stalactite);
      this.stalactites.push(stalactite);
    }
  }

  _createFloatingRocks() {
    for (let i = 0; i < WORLD.OBSTACLE_COUNT; i++) {
      const rock = this._buildRock();
      rock.position.set(
        (Math.random() - 0.5) * 10,
        -2 + Math.random() * 6,
        -10 - Math.random() * 70
      );
      rock.userData.bobSpeed = 0.5 + Math.random() * 1;
      rock.userData.bobOffset = Math.random() * Math.PI * 2;
      rock.userData.baseY = rock.position.y;
      rock.userData.rotSpeed = (Math.random() - 0.5) * 0.5;
      // Hitbox radius for collision
      rock.userData.radius = 1.0;
      this.scene.add(rock);
      this.floatingRocks.push(rock);
    }
  }

  _buildRock() {
    const group = new THREE.Group();
    // Main rock body
    const mainGeo = new THREE.DodecahedronGeometry(0.8, 1);
    // Displace for rough look
    const pos = mainGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const scale = 0.85 + Math.random() * 0.3;
      pos.setX(i, pos.getX(i) * scale);
      pos.setY(i, pos.getY(i) * scale);
      pos.setZ(i, pos.getZ(i) * scale);
    }
    mainGeo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      color: new THREE.Color().setHSL(0.06, 0.3, 0.2 + Math.random() * 0.1),
      roughness: 0.85,
      flatShading: true
    });
    const main = new THREE.Mesh(mainGeo, mat);
    group.add(main);

    // Small detail rocks
    for (let i = 0; i < 3; i++) {
      const detGeo = new THREE.DodecahedronGeometry(0.2 + Math.random() * 0.3, 0);
      const det = new THREE.Mesh(detGeo, mat);
      det.position.set(
        (Math.random() - 0.5) * 0.8,
        (Math.random() - 0.5) * 0.8,
        (Math.random() - 0.5) * 0.8
      );
      group.add(det);
    }

    return group;
  }

  update(dt, time) {
    // Scroll stalactites
    for (const s of this.stalactites) {
      s.position.z += WORLD.SCROLL_SPEED * dt;
      if (s.position.z > 15) {
        s.position.z -= 90;
        s.position.x = (Math.random() - 0.5) * WORLD.TUNNEL_RADIUS * 1.6;
      }
    }

    // Scroll and bob floating rocks
    for (const rock of this.floatingRocks) {
      rock.position.z += WORLD.SCROLL_SPEED * dt;
      rock.position.y = rock.userData.baseY +
        Math.sin(time * rock.userData.bobSpeed + rock.userData.bobOffset) * 0.5;
      rock.rotation.y += rock.userData.rotSpeed * dt;

      if (rock.position.z > 15) {
        rock.position.z -= 80;
        rock.position.x = (Math.random() - 0.5) * 10;
        rock.userData.baseY = -2 + Math.random() * 6;
      }
    }
  }

  getObstacles() {
    return this.floatingRocks;
  }

  dispose() {
    for (const s of this.stalactites) {
      this.scene.remove(s);
      s.geometry.dispose();
      s.material.dispose();
    }
    for (const r of this.floatingRocks) {
      this.scene.remove(r);
      r.traverse(child => {
        if (child.geometry) child.geometry.dispose();
        if (child.material) child.material.dispose();
      });
    }
  }
}
