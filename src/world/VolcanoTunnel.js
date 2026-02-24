// ============================================================
// VolcanoTunnel.js — Modular scrolling tunnel segments
// ============================================================

import * as THREE from 'three';
import { WORLD } from '../constants.js';

export class VolcanoTunnel {
  constructor(scene) {
    this.scene = scene;
    this.segments = [];
    this.segmentLength = WORLD.TUNNEL_LENGTH;
    this.totalSegments = WORLD.TUNNEL_SEGMENTS;
    this.scrollSpeed = WORLD.SCROLL_SPEED;

    this._createMaterials();
    this._createSegments();
  }

  _createMaterials() {
    // Rocky tunnel walls
    this.wallMaterial = new THREE.MeshStandardMaterial({
      color: 0x442211,
      roughness: 0.9,
      metalness: 0.1,
      side: THREE.BackSide,
      flatShading: true
    });

    // Tunnel floor with warm emission
    this.floorMaterial = new THREE.MeshStandardMaterial({
      color: 0x331100,
      roughness: 0.8,
      metalness: 0.2,
      flatShading: true
    });
  }

  _createSegments() {
    for (let i = 0; i < this.totalSegments; i++) {
      const segment = this._buildSegment();
      segment.position.z = -i * this.segmentLength;
      this.scene.add(segment);
      this.segments.push(segment);
    }
  }

  _buildSegment() {
    const group = new THREE.Group();

    // Half-cylinder canyon walls (open top)
    const wallGeo = new THREE.CylinderGeometry(
      WORLD.TUNNEL_RADIUS,
      WORLD.TUNNEL_RADIUS + 1,
      this.segmentLength,
      16, 4,
      true,
      Math.PI * 0.1,
      Math.PI * 0.8
    );
    wallGeo.rotateX(Math.PI / 2);

    // Displace vertices for rocky look
    const pos = wallGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const noise = (Math.random() - 0.5) * 0.8;
      pos.setX(i, x + noise * 0.3);
      pos.setY(i, y + noise * 0.3);
      pos.setZ(i, z + noise * 0.2);
    }
    wallGeo.computeVertexNormals();

    const wallLeft = new THREE.Mesh(wallGeo, this.wallMaterial);
    group.add(wallLeft);

    // Right wall (mirror)
    const wallGeo2 = wallGeo.clone();
    const wallRight = new THREE.Mesh(wallGeo2, this.wallMaterial);
    wallRight.rotation.z = Math.PI;
    group.add(wallRight);

    // Floor plane
    const floorGeo = new THREE.PlaneGeometry(
      WORLD.TUNNEL_RADIUS * 2.2,
      this.segmentLength,
      8, 8
    );
    // Displace floor vertices
    const fPos = floorGeo.attributes.position;
    for (let i = 0; i < fPos.count; i++) {
      const y = fPos.getY(i);
      fPos.setZ(i, (Math.random() - 0.5) * 0.3);
    }
    floorGeo.computeVertexNormals();

    const floor = new THREE.Mesh(floorGeo, this.floorMaterial);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = WORLD.LAVA_Y - 0.5;
    group.add(floor);

    // Ceiling rocks
    for (let j = 0; j < 5; j++) {
      const rockGeo = new THREE.DodecahedronGeometry(
        0.5 + Math.random() * 1.5,
        0
      );
      const rockMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color().setHSL(0.05, 0.5, 0.15 + Math.random() * 0.1),
        roughness: 0.95,
        flatShading: true
      });
      const rock = new THREE.Mesh(rockGeo, rockMat);
      rock.position.set(
        (Math.random() - 0.5) * WORLD.TUNNEL_RADIUS * 1.5,
        5 + Math.random() * 3,
        (Math.random() - 0.5) * this.segmentLength * 0.8
      );
      rock.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);
      group.add(rock);
    }

    return group;
  }

  update(dt) {
    const move = this.scrollSpeed * dt;
    for (const seg of this.segments) {
      seg.position.z += move;
      if (seg.position.z > this.segmentLength) {
        // Recycle segment to back
        let minZ = Infinity;
        for (const s of this.segments) {
          if (s.position.z < minZ) minZ = s.position.z;
        }
        seg.position.z = minZ - this.segmentLength;
      }
    }
  }

  dispose() {
    for (const seg of this.segments) {
      this.scene.remove(seg);
      seg.traverse(child => {
        if (child.geometry) child.geometry.dispose();
        if (child.material) {
          if (Array.isArray(child.material)) child.material.forEach(m => m.dispose());
          else child.material.dispose();
        }
      });
    }
    this.segments = [];
  }
}
