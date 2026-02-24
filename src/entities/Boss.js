// ============================================================
// Boss.js — One-eyed monster with tentacles, candy chase mechanic
// ============================================================

import * as THREE from 'three';
import { BOSS, PROJECTILE, WORLD } from '../constants.js';

export class Boss {
  constructor(scene, type = 'mini') {
    this.scene = scene;
    this.type = type;
    this.isFinal = type === 'final';

    this.health = this.isFinal ? BOSS.FINAL_HEALTH : BOSS.MINI_HEALTH;
    this.maxHealth = this.health;
    this.tentacleCount = this.isFinal ? BOSS.FINAL_TENTACLES : BOSS.MINI_TENTACLES;
    this.score = this.isFinal ? BOSS.FINAL_SCORE : BOSS.MINI_SCORE;

    this.alive = true;
    this.active = false;
    this.time = 0;
    this.lastShot = 0;
    this.spinOnHit = 0;

    // Candy chase state
    this.chasingCandy = false;
    this.candyTarget = null;
    this.dizzy = false;
    this.dizzyTimer = 0;

    // Movement
    this.targetPos = new THREE.Vector3(0, 1, -25);
    this.entryProgress = 0;

    this.group = new THREE.Group();
    this.tentacles = [];
    this.heartParticles = [];
    this._buildModel();

    this.group.position.set(0, 0, -50);
    scene.add(this.group);
  }

  _buildModel() {
    const bodyMat = new THREE.MeshStandardMaterial({
      color: BOSS.BODY_COLOR,
      roughness: 0.7,
      metalness: 0.1,
      flatShading: true
    });

    const size = this.isFinal ? 2.5 : 1.8;

    // Body — blobby mass
    const bodyGeo = new THREE.SphereGeometry(size, 12, 10);
    const bPos = bodyGeo.attributes.position;
    for (let i = 0; i < bPos.count; i++) {
      const y = bPos.getY(i);
      // Flatten top, bulge bottom
      const distort = 0.85 + Math.random() * 0.3;
      bPos.setX(i, bPos.getX(i) * distort);
      bPos.setZ(i, bPos.getZ(i) * distort);
    }
    bodyGeo.computeVertexNormals();
    this.bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
    this.group.add(this.bodyMesh);

    // THE EYE — the centerpiece
    this.eyeGroup = new THREE.Group();

    // Eye socket
    const socketGeo = new THREE.SphereGeometry(size * 0.45, 12, 12);
    const socketMat = new THREE.MeshStandardMaterial({
      color: 0x220022, roughness: 0.5
    });
    const socket = new THREE.Mesh(socketGeo, socketMat);
    this.eyeGroup.add(socket);

    // Eyeball
    const eyeGeo = new THREE.SphereGeometry(size * 0.38, 12, 12);
    const eyeMat = new THREE.MeshStandardMaterial({
      color: 0xffffcc, roughness: 0.3, metalness: 0.1
    });
    this.eyeball = new THREE.Mesh(eyeGeo, eyeMat);
    this.eyeGroup.add(this.eyeball);

    // Iris
    const irisGeo = new THREE.SphereGeometry(size * 0.22, 10, 10);
    const irisMat = new THREE.MeshStandardMaterial({
      color: 0xff0000, emissive: 0xff0000, emissiveIntensity: 0.5
    });
    this.iris = new THREE.Mesh(irisGeo, irisMat);
    this.iris.position.z = -size * 0.2;
    this.eyeGroup.add(this.iris);

    // Pupil
    const pupilGeo = new THREE.SphereGeometry(size * 0.12, 8, 8);
    const pupilMat = new THREE.MeshStandardMaterial({
      color: 0x000000, roughness: 0.2
    });
    this.pupil = new THREE.Mesh(pupilGeo, pupilMat);
    this.pupil.position.z = -size * 0.3;
    this.eyeGroup.add(this.pupil);

    // Eye glow light
    this.eyeLight = new THREE.PointLight(BOSS.EYE_COLOR, 3, 15);
    this.eyeLight.position.z = -size * 0.3;
    this.eyeGroup.add(this.eyeLight);

    this.eyeGroup.position.set(0, size * 0.3, -size * 0.5);
    this.group.add(this.eyeGroup);

    // Tentacles
    for (let i = 0; i < this.tentacleCount; i++) {
      const tentacle = this._buildTentacle(size);
      const angle = (i / this.tentacleCount) * Math.PI * 2;
      tentacle.position.set(
        Math.cos(angle) * size * 0.7,
        -size * 0.6,
        Math.sin(angle) * size * 0.7
      );
      tentacle.userData.angle = angle;
      tentacle.userData.index = i;
      this.group.add(tentacle);
      this.tentacles.push(tentacle);
    }

    // Mouth (beneath eye)
    const mouthGeo = new THREE.TorusGeometry(size * 0.2, size * 0.05, 6, 12, Math.PI);
    const mouthMat = new THREE.MeshStandardMaterial({
      color: 0x330033, roughness: 0.8
    });
    const mouth = new THREE.Mesh(mouthGeo, mouthMat);
    mouth.position.set(0, -size * 0.1, -size * 0.7);
    mouth.rotation.x = Math.PI;
    this.group.add(mouth);

    // Warts/bumps on body
    for (let i = 0; i < 8; i++) {
      const wGeo = new THREE.SphereGeometry(size * 0.1, 6, 6);
      const wMat = new THREE.MeshStandardMaterial({
        color: 0x443355, roughness: 0.8, flatShading: true
      });
      const wart = new THREE.Mesh(wGeo, wMat);
      const phi = Math.random() * Math.PI;
      const theta = Math.random() * Math.PI * 2;
      wart.position.set(
        Math.sin(phi) * Math.cos(theta) * size * 0.95,
        Math.cos(phi) * size * 0.8,
        Math.sin(phi) * Math.sin(theta) * size * 0.95
      );
      this.group.add(wart);
    }

    const bossScale = this.isFinal ? 1.2 : 0.9;
    this.group.scale.setScalar(bossScale);
  }

  _buildTentacle(bodySize) {
    const tentGroup = new THREE.Group();
    const segments = 8;
    const segLength = bodySize * 0.25;
    const tentMat = new THREE.MeshStandardMaterial({
      color: 0x664488, roughness: 0.6, flatShading: true
    });

    for (let i = 0; i < segments; i++) {
      const t = i / segments;
      const radius = 0.15 * (1 - t * 0.6) * bodySize * 0.3;
      const segGeo = new THREE.SphereGeometry(radius, 6, 4);
      const seg = new THREE.Mesh(segGeo, tentMat);
      seg.position.y = -i * segLength;
      seg.userData.segIndex = i;
      tentGroup.add(seg);

      // Suction cups on bottom segments
      if (i > 2 && i % 2 === 0) {
        const cupGeo = new THREE.SphereGeometry(radius * 0.5, 4, 4);
        const cupMat = new THREE.MeshStandardMaterial({
          color: 0x886699, roughness: 0.4
        });
        const cup = new THREE.Mesh(cupGeo, cupMat);
        cup.position.set(0, -i * segLength, radius * 0.8);
        tentGroup.add(cup);
      }
    }

    return tentGroup;
  }

  activate() {
    this.active = true;
    this.entryProgress = 0;
  }

  update(dt, playerPos, candyProjectiles) {
    if (!this.alive) return null;
    this.time += dt;

    // Entry animation
    if (this.entryProgress < 1) {
      this.entryProgress += dt * 0.3;
      this.group.position.z = THREE.MathUtils.lerp(-50, this.targetPos.z, Math.min(this.entryProgress, 1));
      this.group.position.y = this.targetPos.y;
      return null;
    }

    // Idle movement
    if (!this.chasingCandy && !this.dizzy) {
      this.group.position.x = Math.sin(this.time * 0.5) * 3;
      this.group.position.y = this.targetPos.y + Math.sin(this.time * 0.7) * 1;
    }

    // Eye tracking
    if (playerPos && !this.dizzy) {
      const lookTarget = this.chasingCandy && this.candyTarget ?
        this.candyTarget.clone() : playerPos.clone();
      const dir = lookTarget.sub(this.group.position).normalize();
      this.iris.position.x = dir.x * 0.3;
      this.iris.position.y = dir.y * 0.3;
      this.pupil.position.x = dir.x * 0.35;
      this.pupil.position.y = dir.y * 0.35;
    }

    // Tentacle animation
    for (const tent of this.tentacles) {
      tent.children.forEach(seg => {
        if (seg.userData.segIndex !== undefined) {
          const i = seg.userData.segIndex;
          const wave = Math.sin(this.time * 2 + tent.userData.angle + i * 0.5) * 0.1 * i;
          seg.position.x = wave;
          seg.position.z = Math.cos(this.time * 1.5 + tent.userData.index + i * 0.3) * 0.05 * i;
        }
      });
    }

    // Candy chase mechanic
    if (!this.dizzy && candyProjectiles && candyProjectiles.length > 0) {
      let nearestCandy = null;
      let nearestDist = Infinity;
      for (const candy of candyProjectiles) {
        const dist = this.group.position.distanceTo(candy.getPosition());
        if (dist < 20 && dist < nearestDist) {
          nearestDist = dist;
          nearestCandy = candy;
        }
      }

      if (nearestCandy) {
        this.chasingCandy = true;
        this.candyTarget = nearestCandy.getPosition();
        // Chase candy
        const dir = this.candyTarget.clone().sub(this.group.position).normalize();
        this.group.position.add(dir.multiplyScalar(BOSS.CANDY_CHASE_SPEED * dt));

        // Check if eaten
        if (nearestDist < 2) {
          this._becomeStunned();
          return { type: 'candy_eaten', candy: nearestCandy };
        }
      } else {
        this.chasingCandy = false;
      }
    }

    // Dizzy state
    if (this.dizzy) {
      this.dizzyTimer -= dt * 1000;

      // Wobble animation
      this.group.rotation.z = Math.sin(this.time * 10) * 0.2;
      this.group.rotation.x = Math.cos(this.time * 8) * 0.15;

      // Spiral eyes
      this.iris.rotation.z = this.time * 15;
      this.pupil.rotation.z = -this.time * 20;

      // Float hearts
      this._updateHearts(dt);

      // Eye light turns pink
      this.eyeLight.color.setHex(0xff88cc);

      if (this.dizzyTimer <= 0) {
        this.dizzy = false;
        this.group.rotation.z = 0;
        this.group.rotation.x = 0;
        this.eyeLight.color.setHex(BOSS.EYE_COLOR);
        this._clearHearts();
      }
      return null;
    }

    // Shooting (when not dizzy)
    const now = performance.now();
    if (playerPos && now - this.lastShot > BOSS.SHOOT_INTERVAL && !this.chasingCandy) {
      this.lastShot = now;
      return this._createAttack(playerPos);
    }

    // Spin on hit
    if (this.spinOnHit > 0) {
      this.spinOnHit -= dt;
      this.bodyMesh.rotation.y += dt * 8;
    }

    return null;
  }

  _createAttack(playerPos) {
    const shots = [];
    const dir = playerPos.clone().sub(this.group.position).normalize();
    // 2-projectile arc
    for (let i = -1; i <= 1; i += 2) {
      const spread = new THREE.Vector3(dir.x + i * 0.2, dir.y, dir.z).normalize();
      shots.push({
        type: 'enemy',
        position: this.group.position.clone().add(spread.clone().multiplyScalar(2)),
        direction: spread,
        speed: PROJECTILE.ENEMY_SHOT_SPEED * 0.8,
        damage: 1,
        color: 0xff00ff,
        owner: 'boss'
      });
    }
    return { type: 'shots', shots };
  }

  _becomeStunned() {
    this.dizzy = true;
    this.dizzyTimer = BOSS.DIZZY_DURATION;
    this.chasingCandy = false;
    this.candyTarget = null;
    this._spawnHearts();
  }

  _spawnHearts() {
    for (let i = 0; i < 5; i++) {
      const heartGeo = new THREE.ShapeGeometry(this._heartShape());
      const heartMat = new THREE.MeshBasicMaterial({
        color: 0xff4488, transparent: true, opacity: 1, side: THREE.DoubleSide
      });
      const heart = new THREE.Mesh(heartGeo, heartMat);
      heart.position.copy(this.eyeGroup.position).add(this.group.position);
      heart.position.x += (Math.random() - 0.5) * 2;
      heart.userData.speed = 1 + Math.random() * 2;
      heart.userData.wobble = Math.random() * Math.PI * 2;
      heart.scale.setScalar(0.3 + Math.random() * 0.3);
      this.scene.add(heart);
      this.heartParticles.push(heart);
    }
  }

  _heartShape() {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.bezierCurveTo(0.25, 0.25, 0.5, 0.1, 0.5, -0.1);
    shape.bezierCurveTo(0.5, -0.3, 0.25, -0.4, 0, -0.2);
    shape.bezierCurveTo(-0.25, -0.4, -0.5, -0.3, -0.5, -0.1);
    shape.bezierCurveTo(-0.5, 0.1, -0.25, 0.25, 0, 0);
    return shape;
  }

  _updateHearts(dt) {
    for (const h of this.heartParticles) {
      h.position.y += h.userData.speed * dt;
      h.position.x += Math.sin(this.time * 3 + h.userData.wobble) * dt * 0.5;
      h.material.opacity -= dt * 0.5;
      h.rotation.z = Math.sin(this.time * 2 + h.userData.wobble) * 0.3;
    }
  }

  _clearHearts() {
    for (const h of this.heartParticles) {
      this.scene.remove(h);
      h.geometry.dispose();
      h.material.dispose();
    }
    this.heartParticles = [];
  }

  takeDamage(amount) {
    // Extra damage when dizzy
    const mult = this.dizzy ? 2 : 1;
    this.health -= amount * mult;
    this.spinOnHit = 0.3;

    if (this.health <= 0) {
      this.health = 0;
      this.alive = false;
      return true;
    }
    return false;
  }

  getPosition() {
    return this.group.position.clone();
  }

  getBoundingSphere() {
    const r = this.isFinal ? 3 : 2;
    return new THREE.Sphere(this.group.position.clone(), r);
  }

  isDizzy() {
    return this.dizzy;
  }

  dispose() {
    this._clearHearts();
    this.scene.remove(this.group);
    this.group.traverse(child => {
      if (child.geometry) child.geometry.dispose();
      if (child.material) {
        if (Array.isArray(child.material)) child.material.forEach(m => m.dispose());
        else child.material.dispose();
      }
    });
  }
}
