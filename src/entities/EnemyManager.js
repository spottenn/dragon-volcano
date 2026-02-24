// ============================================================
// EnemyManager.js — Spawning, waves, boss management
// ============================================================

import { WAVES, WORLD } from '../constants.js';
import { FireSprite } from './FireSprite.js';
import { RockGolem } from './RockGolem.js';
import { Boss } from './Boss.js';

export class EnemyManager {
  constructor(scene) {
    this.scene = scene;
    this.enemies = [];
    this.boss = null;
    this.currentWave = 0;
    this.spawnTimer = 0;
    this.spawnedFireSprites = 0;
    this.spawnedRockGolems = 0;
    this.waveComplete = false;
    this.bossSpawned = false;
    this.allEnemiesSpawned = false;
  }

  startWave(waveIndex) {
    this.currentWave = waveIndex;
    this.spawnTimer = 0;
    this.spawnedFireSprites = 0;
    this.spawnedRockGolems = 0;
    this.waveComplete = false;
    this.bossSpawned = false;
    this.allEnemiesSpawned = false;

    // Clear remaining enemies
    for (const e of this.enemies) e.dispose();
    this.enemies = [];
    if (this.boss) {
      this.boss.dispose();
      this.boss = null;
    }
  }

  update(dt, playerPos, projectileCallback) {
    const wave = WAVES[this.currentWave];
    if (!wave) return;

    // Spawn enemies
    if (!this.allEnemiesSpawned) {
      this.spawnTimer += dt * 1000;
      if (this.spawnTimer >= wave.spawnInterval) {
        this.spawnTimer = 0;
        this._spawnNext(wave);
      }
    }

    // Check if we should spawn boss
    if (this.allEnemiesSpawned && !this.bossSpawned && wave.hasBoss) {
      // Wait for all regular enemies to die
      const allDead = this.enemies.every(e => !e.alive);
      if (allDead) {
        this._spawnBoss(wave.bossType);
        this.bossSpawned = true;
      }
    }

    // Update enemies
    for (const enemy of this.enemies) {
      if (!enemy.alive) continue;

      if (enemy instanceof RockGolem) {
        const shotData = enemy.update(dt, playerPos);
        if (shotData && projectileCallback) {
          projectileCallback(shotData);
        }
      } else {
        enemy.update(dt);
      }
    }

    // Update boss
    let bossResult = null;
    if (this.boss && this.boss.alive) {
      bossResult = this.boss.update(dt, playerPos, null); // candy handled in Game
    }

    // Clean up dead enemies
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      if (!this.enemies[i].alive) {
        this.enemies[i].dispose();
        this.enemies.splice(i, 1);
      }
    }

    // Check wave completion
    if (this.bossSpawned && this.boss && !this.boss.alive) {
      this.waveComplete = true;
    }
    if (!wave.hasBoss && this.allEnemiesSpawned && this.enemies.length === 0) {
      this.waveComplete = true;
    }

    return bossResult;
  }

  _spawnNext(wave) {
    const totalFS = wave.fireSprites;
    const totalRG = wave.rockGolems;

    if (this.spawnedFireSprites < totalFS) {
      const sprite = new FireSprite(this.scene);
      this.enemies.push(sprite);
      this.spawnedFireSprites++;
    } else if (this.spawnedRockGolems < totalRG) {
      const golem = new RockGolem(this.scene);
      this.enemies.push(golem);
      this.spawnedRockGolems++;
    } else {
      this.allEnemiesSpawned = true;
    }
  }

  _spawnBoss(type) {
    this.boss = new Boss(this.scene, type);
    this.boss.activate();
  }

  getAliveEnemies() {
    return this.enemies.filter(e => e.alive);
  }

  getBoss() {
    return this.boss;
  }

  isWaveComplete() {
    return this.waveComplete;
  }

  dispose() {
    for (const e of this.enemies) e.dispose();
    this.enemies = [];
    if (this.boss) {
      this.boss.dispose();
      this.boss = null;
    }
  }
}
