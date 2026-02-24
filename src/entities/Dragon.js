// ============================================================
// Dragon.js — Player dragon with composite geometry model
// ============================================================

import * as THREE from 'three';
import { DRAGON, PROJECTILE } from '../constants.js';

export class Dragon {
  constructor(scene, colorName = 'pink') {
    this.scene = scene;
    this.colorName = colorName;
    this.colors = DRAGON.COLORS[colorName] || DRAGON.COLORS.pink;

    this.health = DRAGON.HEALTH;
    this.maxHealth = DRAGON.HEALTH;
    this.alive = true;
    this.invulnerable = false;
    this.invulnTimer = 0;

    this.lastShootTime = 0;
    this.lastCandyTime = 0;
    this.lastTailTime = 0;

    this.position = new THREE.Vector3(0, 0, 0);
    this.velocity = new THREE.Vector3(0, 0, 0);
    this.targetX = 0;
    this.targetY = 0;
    this.tiltX = 0;
    this.tiltZ = 0;

    this.wingAngle = 0;
    this.tailAngle = 0;
    this.breathGlow = 0;

    this.group = new THREE.Group();
    this._buildModel();
    this.scene.add(this.group);

    // Rim light for readability
    this.rimLight = new THREE.PointLight(0xffffff, 0.5, 5);
    this.rimLight.position.set(0, 1, 2);
    this.group.add(this.rimLight);
  }

  _buildModel() {
    const { body: bodyColor, belly: bellyColor, wing: wingColor } = this.colors;
    const bodyMat = new THREE.MeshStandardMaterial({
      color: bodyColor, roughness: 0.6, metalness: 0.1, flatShading: true
    });
    const bellyMat = new THREE.MeshStandardMaterial({
      color: bellyColor, roughness: 0.5, metalness: 0.05, flatShading: true
    });
    const wingMat = new THREE.MeshStandardMaterial({
      color: wingColor, roughness: 0.4, metalness: 0.05, flatShading: true, side: THREE.DoubleSide,
      transparent: true, opacity: 0.85
    });
    const eyeWhite = new THREE.MeshStandardMaterial({
      color: 0xffffff, roughness: 0.3
    });
    const eyePupil = new THREE.MeshStandardMaterial({
      color: 0x111111, roughness: 0.3
    });
    const hornMat = new THREE.MeshStandardMaterial({
      color: 0xffcc88, roughness: 0.7, flatShading: true
    });

    // Body — elongated sphere
    const bodyGeo = new THREE.SphereGeometry(0.7, 8, 6);
    bodyGeo.scale(1, 0.8, 1.4);
    this.bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
    this.group.add(this.bodyMesh);

    // Belly
    const bellyGeo = new THREE.SphereGeometry(0.5, 8, 4);
    bellyGeo.scale(0.8, 0.6, 1.1);
    const belly = new THREE.Mesh(bellyGeo, bellyMat);
    belly.position.set(0, -0.2, 0.1);
    this.group.add(belly);

    // Head
    const headGeo = new THREE.SphereGeometry(0.45, 8, 6);
    headGeo.scale(0.9, 0.85, 1);
    this.head = new THREE.Mesh(headGeo, bodyMat);
    this.head.position.set(0, 0.25, -0.8);
    this.group.add(this.head);

    // Snout
    const snoutGeo = new THREE.SphereGeometry(0.2, 6, 4);
    snoutGeo.scale(0.8, 0.6, 1.2);
    const snout = new THREE.Mesh(snoutGeo, bodyMat);
    snout.position.set(0, -0.05, -0.35);
    this.head.add(snout);

    // Nostrils
    for (let side = -1; side <= 1; side += 2) {
      const nostrilGeo = new THREE.SphereGeometry(0.04, 4, 4);
      const nostril = new THREE.Mesh(nostrilGeo, eyePupil);
      nostril.position.set(side * 0.08, 0.02, -0.4);
      this.head.add(nostril);
    }

    // Eyes
    for (let side = -1; side <= 1; side += 2) {
      const eyeGroup = new THREE.Group();
      const eyeW = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), eyeWhite);
      const eyeP = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 6), eyePupil);
      eyeP.position.z = -0.08;
      eyeGroup.add(eyeW);
      eyeGroup.add(eyeP);
      eyeGroup.position.set(side * 0.22, 0.15, -0.25);
      this.head.add(eyeGroup);
    }

    // Horns
    for (let side = -1; side <= 1; side += 2) {
      const hornGeo = new THREE.ConeGeometry(0.06, 0.3, 5);
      const horn = new THREE.Mesh(hornGeo, hornMat);
      horn.position.set(side * 0.18, 0.35, -0.05);
      horn.rotation.z = side * -0.3;
      horn.rotation.x = -0.3;
      this.head.add(horn);
    }

    // Tiny arms (hilariously small)
    for (let side = -1; side <= 1; side += 2) {
      const armGroup = new THREE.Group();
      const upperArm = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.04, 0.25, 5),
        bodyMat
      );
      upperArm.position.y = -0.12;
      armGroup.add(upperArm);
      // Tiny hand
      const hand = new THREE.Mesh(
        new THREE.SphereGeometry(0.05, 5, 5),
        bellyMat
      );
      hand.position.y = -0.25;
      armGroup.add(hand);
      armGroup.position.set(side * 0.55, -0.1, -0.3);
      armGroup.rotation.z = side * 0.5;
      this.group.add(armGroup);
    }

    // Legs
    for (let side = -1; side <= 1; side += 2) {
      const legGroup = new THREE.Group();
      const leg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.1, 0.08, 0.35, 5),
        bodyMat
      );
      leg.position.y = -0.17;
      legGroup.add(leg);
      const foot = new THREE.Mesh(
        new THREE.SphereGeometry(0.1, 5, 5),
        bellyMat
      );
      foot.position.set(0, -0.35, -0.05);
      foot.scale.set(1.2, 0.6, 1.4);
      legGroup.add(foot);
      legGroup.position.set(side * 0.35, -0.55, 0.2);
      this.group.add(legGroup);
    }

    // Wings
    this.leftWing = this._buildWing(wingMat);
    this.leftWing.position.set(-0.5, 0.2, 0.2);
    this.group.add(this.leftWing);

    this.rightWing = this._buildWing(wingMat);
    this.rightWing.position.set(0.5, 0.2, 0.2);
    this.rightWing.scale.x = -1;
    this.group.add(this.rightWing);

    // Tail
    this.tailGroup = new THREE.Group();
    const tailSegments = 5;
    let prevPos = new THREE.Vector3(0, 0, 0);
    for (let i = 0; i < tailSegments; i++) {
      const t = i / tailSegments;
      const radius = 0.15 * (1 - t * 0.7);
      const segGeo = new THREE.SphereGeometry(radius, 6, 4);
      const seg = new THREE.Mesh(segGeo, bodyMat);
      seg.position.set(0, -t * 0.15, 0.4 + i * 0.25);
      this.tailGroup.add(seg);
    }
    // Tail tip (spade shape)
    const tipGeo = new THREE.ConeGeometry(0.12, 0.2, 4);
    const tipMat = new THREE.MeshStandardMaterial({
      color: bodyColor, roughness: 0.6, flatShading: true
    });
    const tip = new THREE.Mesh(tipGeo, tipMat);
    tip.position.set(0, -0.1 * tailSegments * 0.15, 0.4 + tailSegments * 0.25);
    tip.rotation.x = Math.PI / 2;
    this.tailGroup.add(tip);
    this.group.add(this.tailGroup);

    // Scale the whole dragon
    this.group.scale.setScalar(1.2);
    // Face toward camera (dragon flies toward -z, camera behind)
    this.group.rotation.y = Math.PI;
  }

  _buildWing(material) {
    const wing = new THREE.Group();

    // Wing membrane using a custom shape
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(0.1, 0.5);
    shape.lineTo(0.6, 0.8);
    shape.lineTo(1.2, 0.6);
    shape.lineTo(1.4, 0.1);
    shape.lineTo(1.0, -0.1);
    shape.lineTo(0.5, -0.05);
    shape.lineTo(0, 0);

    const extrudeSettings = { depth: 0.02, bevelEnabled: false };
    const wingGeo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
    const wingMesh = new THREE.Mesh(wingGeo, material);
    wingMesh.rotation.y = 0.2;
    wing.add(wingMesh);

    // Wing bones
    const boneMat = new THREE.MeshStandardMaterial({
      color: 0xddaa66, roughness: 0.7, flatShading: true
    });
    for (let i = 0; i < 3; i++) {
      const boneGeo = new THREE.CylinderGeometry(0.015, 0.01, 0.8 + i * 0.2, 4);
      const bone = new THREE.Mesh(boneGeo, boneMat);
      bone.position.set(0.2 + i * 0.35, 0.3, 0.01);
      bone.rotation.z = -0.3 + i * 0.15;
      wing.add(bone);
    }

    return wing;
  }

  setColor(colorName) {
    this.colorName = colorName;
    this.colors = DRAGON.COLORS[colorName] || DRAGON.COLORS.pink;
    // Update materials
    this.group.traverse(child => {
      if (child.isMesh && child.material && !child.material._isEye) {
        if (child.material.color) {
          // Simple re-color based on position
        }
      }
    });
  }

  update(dt, input, time) {
    if (!this.alive) return;

    // Invulnerability timer
    if (this.invulnerable) {
      this.invulnTimer -= dt * 1000;
      if (this.invulnTimer <= 0) {
        this.invulnerable = false;
        this.group.visible = true;
      } else {
        // Blink effect
        this.group.visible = Math.floor(this.invulnTimer / 100) % 2 === 0;
      }
    }

    // Movement
    if (input) {
      this.targetX = input.moveX * DRAGON.MAX_X;
      this.targetY = input.moveY * DRAGON.MAX_Y;
    }

    // Smooth movement
    const lerpSpeed = 5;
    this.position.x += (this.targetX - this.position.x) * lerpSpeed * dt;
    this.position.y += (this.targetY - this.position.y) * lerpSpeed * dt;

    // Clamp
    this.position.x = THREE.MathUtils.clamp(this.position.x, -DRAGON.MAX_X, DRAGON.MAX_X);
    this.position.y = THREE.MathUtils.clamp(this.position.y, -DRAGON.MAX_Y, DRAGON.MAX_Y);

    this.group.position.copy(this.position);

    // Tilt based on movement
    const targetTiltZ = -input.moveX * 0.4;
    const targetTiltX = input.moveY * 0.2;
    this.tiltZ += (targetTiltZ - this.tiltZ) * 4 * dt;
    this.tiltX += (targetTiltX - this.tiltX) * 4 * dt;
    this.group.rotation.z = this.tiltZ;
    this.group.rotation.x = this.tiltX;

    // Wing flap animation
    this.wingAngle = Math.sin(time * DRAGON.WING_SPEED) * 0.4 + 0.1;
    if (this.leftWing) this.leftWing.rotation.z = -this.wingAngle;
    if (this.rightWing) this.rightWing.rotation.z = this.wingAngle;

    // Tail sway
    this.tailAngle = Math.sin(time * 3) * 0.15;
    if (this.tailGroup) {
      this.tailGroup.rotation.x = this.tailAngle;
      this.tailGroup.rotation.y = Math.sin(time * 2) * 0.1;
    }

    // Head bob
    if (this.head) {
      this.head.rotation.x = Math.sin(time * 2) * 0.05;
    }
  }

  canShoot(now) {
    return now - this.lastShootTime >= DRAGON.SHOOT_COOLDOWN;
  }

  canShootCandy(now) {
    return now - this.lastCandyTime >= DRAGON.CANDY_COOLDOWN;
  }

  canTailWhip(now) {
    return now - this.lastTailTime >= DRAGON.TAIL_COOLDOWN;
  }

  shoot(now) {
    this.lastShootTime = now;
    return {
      type: 'lemonade',
      position: this.position.clone().add(new THREE.Vector3(0, 0, -1.5)),
      direction: new THREE.Vector3(0, 0, -1),
      speed: PROJECTILE.LEMONADE_SPEED,
      damage: PROJECTILE.LEMONADE_DAMAGE,
      color: PROJECTILE.LEMONADE_COLOR,
      owner: 'player'
    };
  }

  shootCandy(now) {
    this.lastCandyTime = now;
    const colorIdx = Math.floor(Math.random() * PROJECTILE.CANDY_COLORS.length);
    return {
      type: 'candy',
      position: this.position.clone().add(new THREE.Vector3(0, 0, -1.5)),
      direction: new THREE.Vector3(0, 0, -1),
      speed: PROJECTILE.CANDY_SPEED,
      damage: PROJECTILE.CANDY_DAMAGE,
      color: PROJECTILE.CANDY_COLORS[colorIdx],
      owner: 'player'
    };
  }

  tailWhip(now) {
    this.lastTailTime = now;
    // Return tail whip data for collision checking
    return {
      position: this.position.clone(),
      radius: DRAGON.TAIL_RANGE,
      damage: DRAGON.TAIL_DAMAGE
    };
  }

  takeDamage(amount = 1) {
    if (this.invulnerable || !this.alive) return false;
    this.health -= amount;
    this.invulnerable = true;
    this.invulnTimer = DRAGON.INVULN_TIME;

    if (this.health <= 0) {
      this.health = 0;
      this.alive = false;
      this.group.visible = false;
    }
    return true;
  }

  reset() {
    this.health = DRAGON.HEALTH;
    this.alive = true;
    this.invulnerable = false;
    this.group.visible = true;
    this.position.set(0, 0, 0);
    this.targetX = 0;
    this.targetY = 0;
  }

  getPosition() {
    return this.position.clone();
  }

  getBoundingSphere() {
    return new THREE.Sphere(this.position.clone(), 0.6);
  }

  dispose() {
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
