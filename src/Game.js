// ============================================================
// Game.js — State machine, main loop, orchestrates everything
// ============================================================

import * as THREE from 'three';
import { GAME_STATES, DRAGON, WAVES, PERF, PROJECTILE, LOADING_TIPS } from './constants.js';
import { Dragon } from './entities/Dragon.js';
import { AIDragon } from './entities/AIDragon.js';
import { EnemyManager } from './entities/EnemyManager.js';
import { ProjectileManager } from './entities/Projectile.js';
import { VolcanoTunnel } from './world/VolcanoTunnel.js';
import { Lava } from './world/Lava.js';
import { Obstacles } from './world/Obstacles.js';
import { ParticleSystem } from './effects/ParticleSystem.js';
import { Celebration } from './effects/Celebration.js';
import { PostProcessing } from './effects/PostProcessing.js';
import { TouchControls } from './ui/TouchControls.js';
import { HUD } from './ui/HUD.js';
import { LobbyUI } from './ui/LobbyUI.js';
import { AudioManager } from './audio/AudioManager.js';
import { PeerManager } from './network/PeerManager.js';
import { GameSync } from './network/GameSync.js';
import { Mobile } from './utils/Mobile.js';
import { TitleScene } from './scenes/TitleScene.js';

export class Game {
  constructor() {
    this.state = GAME_STATES.LOADING;
    this.canvas = document.getElementById('game-canvas');
    this.mobile = new Mobile();
    this.clock = new THREE.Clock();
    this.time = 0;

    this.isMultiplayer = false;
    this.isSolo = false;
    this.selectedColor = 'pink';
    this.remoteColor = 'yellow';
    this.currentWave = 0;

    this._initRenderer();
    this._initScene();
    this._initSystems();
    this._initUI();
    this._setupEventListeners();
  }

  _initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    const pr = this.mobile.getPixelRatio(PERF.MAX_PIXEL_RATIO);
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
  }

  _initScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x1a0505);
    this.scene.fog = new THREE.Fog(0x1a0505, 15, 50);

    this.camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.1, 100);
    this.camera.position.set(0, 2, 8);
    this.camera.lookAt(0, 0, -10);

    // Lighting
    this.ambientLight = new THREE.AmbientLight(0x442211, 0.6);
    this.scene.add(this.ambientLight);

    this.dirLight = new THREE.DirectionalLight(0xffaa66, 1.0);
    this.dirLight.position.set(0, 10, -5);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.set(PERF.SHADOW_MAP_SIZE, PERF.SHADOW_MAP_SIZE);
    this.dirLight.shadow.camera.near = 1;
    this.dirLight.shadow.camera.far = 30;
    this.dirLight.shadow.camera.left = -15;
    this.dirLight.shadow.camera.right = 15;
    this.dirLight.shadow.camera.top = 15;
    this.dirLight.shadow.camera.bottom = -15;
    this.scene.add(this.dirLight);

    this.lavaGlow = new THREE.PointLight(0xff4400, 2, 20);
    this.lavaGlow.position.set(0, -4, 0);
    this.scene.add(this.lavaGlow);

    this.skyLight = new THREE.PointLight(0x3344aa, 0.5, 25);
    this.skyLight.position.set(0, 10, 0);
    this.scene.add(this.skyLight);
  }

  _initSystems() {
    this.audio = new AudioManager();
    this.controls = new TouchControls();
    this.hud = new HUD();
    this.lobbyUI = new LobbyUI();
    this.particles = new ParticleSystem(this.scene);
    this.celebration = new Celebration(this.scene);
    this.postProcessing = new PostProcessing(this.renderer, this.scene, this.camera);

    // Title scene 3D backdrop
    this.titleScene = new TitleScene(this.scene);

    this.peerManager = new PeerManager();
    this.gameSync = null;

    this.tunnel = null;
    this.lava = null;
    this.obstacles = null;
    this.player = null;
    this.companion = null;
    this.enemyManager = null;
    this.projectileManager = null;
    this.remoteDragon = null;
  }

  _initUI() {
    document.getElementById('btn-solo').addEventListener('click', () => {
      this.audio.init();
      this.audio.resume();
      this.audio.playMenuClick();
      this.isSolo = true;
      this.isMultiplayer = false;
      this._transitionTo(GAME_STATES.SELECT);
    });

    document.getElementById('btn-multi').addEventListener('click', () => {
      this.audio.init();
      this.audio.resume();
      this.audio.playMenuClick();
      this.isSolo = false;
      this.isMultiplayer = true;
      this._transitionTo(GAME_STATES.LOBBY);
    });

    this.lobbyUI.onCreateRoom = async () => {
      this.audio.playMenuClick();
      try {
        const code = await this.peerManager.createRoom();
        this.lobbyUI.showRoomCode(code);
        this.peerManager.onConnect = () => {
          this.lobbyUI.showConnected();
          this.gameSync = new GameSync(this.peerManager);
          this._setupMultiplayerHandlers();
          setTimeout(() => this._transitionTo(GAME_STATES.SELECT), 1000);
        };
      } catch (e) {
        this.lobbyUI.showError('Failed to create room. Try again.');
      }
    };

    this.lobbyUI.onJoinRoom = async (code) => {
      this.audio.playMenuClick();
      try {
        await this.peerManager.joinRoom(code);
        this.peerManager.onConnect = () => {
          this.gameSync = new GameSync(this.peerManager);
          this._setupMultiplayerHandlers();
          this._transitionTo(GAME_STATES.SELECT);
        };
        if (this.peerManager.connected) {
          this.gameSync = new GameSync(this.peerManager);
          this._setupMultiplayerHandlers();
          this._transitionTo(GAME_STATES.SELECT);
        }
      } catch (e) {
        this.lobbyUI.showError('Could not find room. Check code.');
      }
    };

    this.lobbyUI.onBack = () => {
      this.audio.playMenuClick();
      this.peerManager.disconnect();
      this._transitionTo(GAME_STATES.TITLE);
    };

    const options = document.querySelectorAll('.dragon-option');
    options.forEach(opt => {
      opt.addEventListener('click', () => {
        this.audio.playMenuClick();
        options.forEach(o => o.classList.remove('selected'));
        opt.classList.add('selected');
        this.selectedColor = opt.dataset.color;
        if (this.gameSync) this.gameSync.sendColor(this.selectedColor);
      });
    });
    options[0].classList.add('selected');

    document.getElementById('btn-start-game').addEventListener('click', () => {
      this.audio.playMenuClick();
      if (this.gameSync) this.gameSync.sendReady(this.selectedColor);
      this._startGame();
    });

    document.getElementById('btn-retry').addEventListener('click', () => {
      this.audio.playMenuClick();
      this._startGame();
    });
    document.getElementById('btn-gameover-menu').addEventListener('click', () => {
      this.audio.playMenuClick();
      this._cleanupGame();
      this._transitionTo(GAME_STATES.TITLE);
    });
    document.getElementById('btn-victory-menu').addEventListener('click', () => {
      this.audio.playMenuClick();
      this._cleanupGame();
      this._transitionTo(GAME_STATES.TITLE);
    });
  }

  _setupMultiplayerHandlers() {
    if (!this.gameSync) return;

    this.gameSync.onRemoteUpdate = (state) => {
      if (this.remoteDragon) {
        this.remoteDragon.targetX = state.position.x;
        this.remoteDragon.targetY = state.position.y;
        this.remoteDragon.health = state.health;
        this.remoteDragon.alive = state.alive;
        if (!state.alive) this.remoteDragon.group.visible = false;
      }
    };

    this.gameSync.onRemoteAction = (action, data) => {
      switch (action) {
        case 'shoot':
          if (this.projectileManager) {
            this.projectileManager.spawn({
              type: data.projectileType || 'lemonade',
              position: new THREE.Vector3(data.position.x, data.position.y, data.position.z),
              direction: new THREE.Vector3(data.direction.x, data.direction.y, data.direction.z),
              speed: PROJECTILE.LEMONADE_SPEED,
              damage: PROJECTILE.LEMONADE_DAMAGE,
              color: data.color || PROJECTILE.LEMONADE_COLOR,
              owner: 'remote'
            });
          }
          break;
        case 'candy':
          if (this.projectileManager) {
            this.projectileManager.spawn({
              type: 'candy',
              position: new THREE.Vector3(data.position.x, data.position.y, data.position.z),
              direction: new THREE.Vector3(data.direction.x, data.direction.y, data.direction.z),
              speed: PROJECTILE.CANDY_SPEED,
              damage: PROJECTILE.CANDY_DAMAGE,
              color: data.color || PROJECTILE.CANDY_COLORS[0],
              owner: 'remote'
            });
          }
          break;
        case 'color':
          this.remoteColor = data.color;
          break;
        case 'ready':
          this.remoteColor = data.color;
          break;
      }
    };

    this.gameSync.onWaveSync = (wave) => {
      if (!this.peerManager.isHost) {
        this.currentWave = wave;
      }
    };
  }

  _setupEventListeners() {
    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this.postProcessing.resize(window.innerWidth, window.innerHeight);
    });

    const resumeAudio = () => {
      this.audio.init();
      this.audio.resume();
    };
    window.addEventListener('touchstart', resumeAudio, { once: true });
    window.addEventListener('click', resumeAudio, { once: true });
  }

  _transitionTo(newState) {
    document.getElementById('title-screen').classList.remove('active');
    document.getElementById('lobby-screen').classList.remove('active');
    document.getElementById('select-screen').classList.remove('active');
    document.getElementById('gameover-screen').classList.remove('active');
    document.getElementById('victory-screen').classList.remove('active');
    this.hud.hide();

    // Manage title scene 3D backdrop
    if (newState === GAME_STATES.TITLE || newState === GAME_STATES.LOBBY || newState === GAME_STATES.SELECT) {
      this.titleScene.show();
    } else {
      this.titleScene.hide();
    }

    switch (newState) {
      case GAME_STATES.TITLE:
        document.getElementById('title-screen').classList.add('active');
        break;
      case GAME_STATES.LOBBY:
        this.lobbyUI.show();
        break;
      case GAME_STATES.SELECT:
        document.getElementById('select-screen').classList.add('active');
        break;
      case GAME_STATES.PLAYING:
        this.hud.show();
        break;
      case GAME_STATES.GAMEOVER:
        document.getElementById('gameover-screen').classList.add('active');
        this.controls.deactivate();
        break;
      case GAME_STATES.VICTORY:
        document.getElementById('final-score').textContent = `Score: ${this.hud.getScore().toLocaleString()}`;
        document.getElementById('victory-screen').classList.add('active');
        this.controls.deactivate();
        break;
    }

    this.state = newState;
  }

  _startGame() {
    this._cleanupGame();
    this.titleScene.hide();

    this.tunnel = new VolcanoTunnel(this.scene);
    this.lava = new Lava(this.scene);
    this.obstacles = new Obstacles(this.scene);
    this.projectileManager = new ProjectileManager(this.scene);
    this.enemyManager = new EnemyManager(this.scene);

    this.player = new Dragon(this.scene, this.selectedColor);

    if (this.isSolo) {
      const aiColor = this.selectedColor === 'yellow' ? 'pink' : 'yellow';
      this.companion = new AIDragon(this.scene, aiColor);
      this.companion.setFollowTarget(this.player);
      this.companion.position.set(-2.5, 0, 0);
    } else if (this.isMultiplayer) {
      this.remoteDragon = new Dragon(this.scene, this.remoteColor);
      this.remoteDragon.position.set(-2.5, 0, 0);
    }

    this.currentWave = 0;
    this.hud.resetScore();
    this.hud.updateHearts(this.player.health, this.player.maxHealth);
    this.hud.updateWave(1);
    this.controls.activate();
    this.enemyManager.startWave(0);
    this._transitionTo(GAME_STATES.PLAYING);
  }

  _cleanupGame() {
    if (this.tunnel) { this.tunnel.dispose(); this.tunnel = null; }
    if (this.lava) { this.lava.dispose(); this.lava = null; }
    if (this.obstacles) { this.obstacles.dispose(); this.obstacles = null; }
    if (this.player) { this.player.dispose(); this.player = null; }
    if (this.companion) { this.companion.dispose(); this.companion = null; }
    if (this.remoteDragon) { this.remoteDragon.dispose(); this.remoteDragon = null; }
    if (this.enemyManager) { this.enemyManager.dispose(); this.enemyManager = null; }
    if (this.projectileManager) { this.projectileManager.dispose(); this.projectileManager = null; }
    this.particles.dispose();
    this.celebration.dispose();
    this.controls.deactivate();
    this.hud.hideBossBar();
  }

  _update(dt) {
    this.time += dt;

    // Title scene backdrop
    this.titleScene.update(dt);

    if (this.state === GAME_STATES.PLAYING) {
      this._updatePlaying(dt);
    } else if (this.state === GAME_STATES.CELEBRATION) {
      this._updateCelebration(dt);
    }

    this.particles.update(dt);

    if (this.tunnel) this.tunnel.update(dt);
    if (this.lava) this.lava.update(dt);
    if (this.obstacles) this.obstacles.update(dt, this.time);

    if (this.lavaGlow) {
      this.lavaGlow.intensity = 1.5 + Math.sin(this.time * 2) * 0.5;
    }
  }

  _updatePlaying(dt) {
    const input = this.controls.getInput();
    const now = performance.now();

    // Player
    if (this.player && this.player.alive) {
      this.player.update(dt, input, this.time);

      // Shoot lemonade
      if (input.shoot && this.player.canShoot(now)) {
        const projData = this.player.shoot(now);
        this.projectileManager.spawn(projData);
        this.audio.playShoot();
        if (this.gameSync) this.gameSync.sendShoot(projData);
      }

      // Shoot candy
      if (input.candy && this.player.canShootCandy(now)) {
        const candyData = this.player.shootCandy(now);
        this.projectileManager.spawn(candyData);
        this.audio.playCandy();
        if (this.gameSync) this.gameSync.sendCandy(candyData);
      }

      // Tail whip
      if (input.tail && this.player.canTailWhip(now)) {
        const tailData = this.player.tailWhip(now);
        this.audio.playTailWhip();
        this.particles.spawnTailWhipArc(tailData.position, tailData.radius);
        this._checkTailWhipHits(tailData);
        if (this.gameSync) this.gameSync.sendTailWhip(tailData.position);
      }

      if (this.gameSync) this.gameSync.sendState(this.player);
    }

    // AI companion
    if (this.companion && this.companion.alive) {
      const aliveEnemies = this.enemyManager ? this.enemyManager.getAliveEnemies() : [];
      const boss = this.enemyManager ? this.enemyManager.getBoss() : null;
      const allTargets = [...aliveEnemies];
      if (boss && boss.alive) allTargets.push(boss);

      this.companion.updateAI(dt, this.time, allTargets, (projData) => {
        if (this.projectileManager) this.projectileManager.spawn(projData);
      });
    }

    // Remote dragon
    if (this.remoteDragon) {
      const fakeInput = {
        moveX: this.remoteDragon.targetX / DRAGON.MAX_X,
        moveY: this.remoteDragon.targetY / DRAGON.MAX_Y
      };
      this.remoteDragon.update(dt, fakeInput, this.time);
    }

    // Enemies
    const playerPos = this.player ? this.player.getPosition() : new THREE.Vector3();
    if (this.enemyManager) {
      this.enemyManager.update(dt, playerPos, (shotData) => {
        if (this.projectileManager) {
          this.projectileManager.spawn(shotData);
          this.audio.playEnemyShoot();
        }
      });
    }

    // Boss candy chase logic
    const boss = this.enemyManager ? this.enemyManager.getBoss() : null;
    if (boss && boss.alive && boss.active && this.projectileManager) {
      const candyProjs = this.projectileManager.getProjectiles().filter(p => p.isCandy);
      const result = boss.update(0, playerPos, candyProjs);
      if (result) {
        if (result.type === 'candy_eaten') {
          this.projectileManager.removeProjectile(result.candy);
          this.audio.playBossStun();
          this.postProcessing.shake(0.2, 0.3);
        } else if (result.type === 'shots') {
          for (const shot of result.shots) {
            this.projectileManager.spawn(shot);
          }
          this.audio.playEnemyShoot();
        }
      }
      this.hud.showBossBar(boss.health, boss.maxHealth);
    } else {
      this.hud.hideBossBar();
    }

    // Projectiles
    if (this.projectileManager) this.projectileManager.update(dt);

    // Collisions
    this._checkCollisions();

    // HUD update
    if (this.player) {
      this.hud.updateHearts(this.player.health, this.player.maxHealth);
    }

    // Game over check
    if (this.player && !this.player.alive) {
      const companionAlive = (this.companion && this.companion.alive) ||
                             (this.remoteDragon && this.remoteDragon.alive);
      if (!companionAlive) {
        this.audio.playGameOver();
        this.state = 'dying';
        setTimeout(() => this._transitionTo(GAME_STATES.GAMEOVER), 1500);
      }
    }

    // Wave completion check
    if (this.enemyManager && this.enemyManager.isWaveComplete()) {
      if (this.currentWave >= WAVES.length - 1) {
        this.audio.playVictory();
        this.state = 'winning';
        setTimeout(() => this._transitionTo(GAME_STATES.VICTORY), 2000);
      } else {
        this.audio.playCelebration();
        this.celebration.start();
        this.state = GAME_STATES.CELEBRATION;
        if (this.gameSync) this.gameSync.sendWaveState(this.currentWave, 'celebration');
      }
    }
  }

  _updateCelebration(dt) {
    this.celebration.update(dt);

    const input = this.controls.getInput();
    if (this.player && this.player.alive) {
      this.player.update(dt, input, this.time);
    }
    if (this.companion && this.companion.alive) {
      this.companion.updateAI(dt, this.time, [], null);
    }
    if (this.remoteDragon) {
      const fakeInput = {
        moveX: this.remoteDragon.targetX / DRAGON.MAX_X,
        moveY: this.remoteDragon.targetY / DRAGON.MAX_Y
      };
      this.remoteDragon.update(dt, fakeInput, this.time);
    }

    if (!this.celebration.isActive()) {
      this.currentWave++;
      if (this.enemyManager) this.enemyManager.startWave(this.currentWave);
      this.hud.updateWave(this.currentWave + 1);
      this.state = GAME_STATES.PLAYING;
      if (this.gameSync) this.gameSync.sendWaveState(this.currentWave, 'playing');
    }
  }

  _checkCollisions() {
    if (!this.player || !this.projectileManager || !this.enemyManager) return;

    const projectiles = this.projectileManager.getProjectiles();
    const enemies = this.enemyManager.getAliveEnemies();
    const boss = this.enemyManager.getBoss();
    const playerSphere = this.player.alive ? this.player.getBoundingSphere() : null;
    const companionSphere = (this.companion && this.companion.alive) ?
      this.companion.getBoundingSphere() : null;

    // Iterate backward since we may remove projectiles
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const proj = projectiles[i];
      if (!proj) continue;
      const projSphere = proj.getBoundingSphere();

      // Player/AI/Remote projectiles vs enemies
      if (proj.owner === 'player' || proj.owner === 'ai' || proj.owner === 'remote') {
        let hitSomething = false;

        for (const enemy of enemies) {
          if (!enemy.alive) continue;
          if (projSphere.intersectsSphere(enemy.getBoundingSphere())) {
            const killed = enemy.takeDamage(proj.damage);
            this.particles.spawnHitSparks(proj.getPosition(), 0xffcc00);
            this.audio.playEnemyHit();
            this.projectileManager.removeProjectile(proj);
            hitSomething = true;
            if (killed) {
              this.hud.addScore(enemy.score);
              this.particles.spawnExplosion(enemy.getPosition(), 0xff6600);
              this.audio.playExplosion();
            }
            break;
          }
        }

        // vs boss (non-candy)
        if (!hitSomething && boss && boss.alive && !proj.isCandy) {
          if (projSphere.intersectsSphere(boss.getBoundingSphere())) {
            const killed = boss.takeDamage(proj.damage);
            this.particles.spawnHitSparks(proj.getPosition(), 0xff44ff);
            this.audio.playEnemyHit();
            this.projectileManager.removeProjectile(proj);
            if (killed) {
              this.hud.addScore(boss.score);
              this.particles.spawnExplosion(boss.getPosition(), 0xff00ff, 30);
              this.audio.playExplosion();
            }
          }
        }
        continue;
      }

      // Enemy/boss shots vs player(s)
      if (proj.owner === 'enemy' || proj.owner === 'boss') {
        if (playerSphere && projSphere.intersectsSphere(playerSphere)) {
          const hit = this.player.takeDamage(1);
          if (hit) {
            this.audio.playDamage();
            this.postProcessing.shake(0.4, 0.3);
            this.particles.spawnHitSparks(this.player.getPosition(), 0xff0000);
          }
          this.projectileManager.removeProjectile(proj);
          continue;
        }
        if (companionSphere && projSphere.intersectsSphere(companionSphere)) {
          this.companion.takeDamage(1);
          this.particles.spawnHitSparks(this.companion.getPosition(), 0xff0000);
          this.projectileManager.removeProjectile(proj);
          continue;
        }
      }
    }

    // Player vs floating rocks
    if (this.obstacles && playerSphere) {
      for (const rock of this.obstacles.getObstacles()) {
        const rockSphere = new THREE.Sphere(rock.position.clone(), rock.userData.radius || 1.0);
        if (playerSphere.intersectsSphere(rockSphere)) {
          const hit = this.player.takeDamage(1);
          if (hit) {
            this.audio.playDamage();
            this.postProcessing.shake(0.3, 0.2);
            this.particles.spawnHitSparks(this.player.getPosition(), 0xff4400);
          }
        }
      }
    }

    // Player vs enemies (contact damage)
    if (playerSphere) {
      for (const enemy of enemies) {
        if (!enemy.alive) continue;
        if (playerSphere.intersectsSphere(enemy.getBoundingSphere())) {
          const hit = this.player.takeDamage(1);
          if (hit) {
            this.audio.playDamage();
            this.postProcessing.shake(0.3, 0.2);
          }
        }
      }
    }
  }

  _checkTailWhipHits(tailData) {
    if (!this.enemyManager) return;
    const enemies = this.enemyManager.getAliveEnemies();
    const boss = this.enemyManager.getBoss();
    const tailSphere = new THREE.Sphere(tailData.position, tailData.radius);

    for (const enemy of enemies) {
      if (!enemy.alive) continue;
      if (tailSphere.intersectsSphere(enemy.getBoundingSphere())) {
        const killed = enemy.takeDamage(tailData.damage);
        this.particles.spawnHitSparks(enemy.getPosition(), 0xff8833);
        this.audio.playEnemyHit();
        if (killed) {
          this.hud.addScore(enemy.score);
          this.particles.spawnExplosion(enemy.getPosition(), 0xff6600);
          this.audio.playExplosion();
        }
      }
    }

    if (boss && boss.alive) {
      if (tailSphere.intersectsSphere(boss.getBoundingSphere())) {
        boss.takeDamage(tailData.damage);
        this.particles.spawnHitSparks(boss.getPosition(), 0xff88ff);
        this.audio.playEnemyHit();
      }
    }
  }

  run() {
    const loop = () => {
      requestAnimationFrame(loop);
      const dt = Math.min(this.clock.getDelta(), 0.05);
      this._update(dt);
      this.postProcessing.render(dt);
    };
    loop();
  }

  async init() {
    const loadingBar = document.getElementById('loading-bar');
    const loadingTip = document.getElementById('loading-tip');
    const loadingScreen = document.getElementById('loading-screen');

    let tipIdx = 0;
    const tipInterval = setInterval(() => {
      tipIdx = (tipIdx + 1) % LOADING_TIPS.length;
      loadingTip.textContent = LOADING_TIPS[tipIdx];
    }, 2000);

    for (let i = 0; i <= 100; i += 5) {
      loadingBar.style.width = i + '%';
      await new Promise(r => setTimeout(r, 40));
    }

    clearInterval(tipInterval);
    loadingScreen.classList.add('hidden');
    setTimeout(() => { loadingScreen.style.display = 'none'; }, 500);

    this._transitionTo(GAME_STATES.TITLE);
    this.run();
  }
}
