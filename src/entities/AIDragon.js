// ============================================================
// AIDragon.js — AI companion dragon
// ============================================================

import * as THREE from 'three';
import { Dragon } from './Dragon.js';
import { AI, DRAGON, PROJECTILE } from '../constants.js';

export class AIDragon extends Dragon {
  constructor(scene, colorName = 'yellow') {
    super(scene, colorName);
    this.isAI = true;
    this.fireTimer = 0;
    this.barrelRolling = false;
    this.barrelRollTimer = 0;
    this.barrelRollAngle = 0;
    this.targetEnemy = null;
    this.wanderAngle = 0;
    this.followTarget = null;
  }

  setFollowTarget(playerDragon) {
    this.followTarget = playerDragon;
  }

  updateAI(dt, time, enemies, projectileCallback) {
    if (!this.alive) return;

    // Follow player dragon with offset
    if (this.followTarget) {
      const playerPos = this.followTarget.getPosition();
      const offsetX = AI.FOLLOW_OFFSET_X;
      const offsetY = Math.sin(time * 1.5) * 0.5;
      this.targetX = THREE.MathUtils.clamp(
        playerPos.x + offsetX,
        -DRAGON.MAX_X, DRAGON.MAX_X
      );
      this.targetY = THREE.MathUtils.clamp(
        playerPos.y + offsetY,
        -DRAGON.MAX_Y, DRAGON.MAX_Y
      );
    }

    // Smooth AI movement
    const input = {
      moveX: (this.targetX) / DRAGON.MAX_X,
      moveY: (this.targetY) / DRAGON.MAX_Y
    };

    this.update(dt, input, time);

    // Barrel roll for fun
    if (!this.barrelRolling && Math.random() < AI.BARREL_ROLL_CHANCE) {
      this.barrelRolling = true;
      this.barrelRollTimer = AI.BARREL_ROLL_DURATION;
      this.barrelRollAngle = 0;
    }
    if (this.barrelRolling) {
      this.barrelRollTimer -= dt * 1000;
      const progress = 1 - (this.barrelRollTimer / AI.BARREL_ROLL_DURATION);
      this.group.rotation.z = progress * Math.PI * 2;
      if (this.barrelRollTimer <= 0) {
        this.barrelRolling = false;
        this.group.rotation.z = 0;
      }
    }

    // Auto-fire at enemies
    this.fireTimer += dt * 1000;
    if (this.fireTimer >= AI.FIRE_INTERVAL && enemies.length > 0) {
      this.fireTimer = 0;
      // Find nearest enemy
      let nearest = null;
      let nearestDist = Infinity;
      for (const e of enemies) {
        if (!e.alive) continue;
        const dist = this.position.distanceTo(e.getPosition());
        if (dist < nearestDist) {
          nearestDist = dist;
          nearest = e;
        }
      }
      if (nearest) {
        const dir = nearest.getPosition().sub(this.position).normalize();
        const projectile = {
          type: 'lemonade',
          position: this.position.clone().add(dir.clone().multiplyScalar(1.5)),
          direction: dir,
          speed: PROJECTILE.LEMONADE_SPEED,
          damage: PROJECTILE.LEMONADE_DAMAGE,
          color: PROJECTILE.LEMONADE_COLOR,
          owner: 'ai'
        };
        if (projectileCallback) projectileCallback(projectile);
      }
    }

    // Occasionally tail whip if enemy is close
    const now = performance.now();
    if (enemies.length > 0 && this.canTailWhip(now)) {
      for (const e of enemies) {
        if (!e.alive) continue;
        if (this.position.distanceTo(e.getPosition()) < DRAGON.TAIL_RANGE) {
          this.tailWhip(now);
          break;
        }
      }
    }
  }
}
