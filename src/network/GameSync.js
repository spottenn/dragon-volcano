// ============================================================
// GameSync.js — State sync protocol for multiplayer
// ============================================================

export class GameSync {
  constructor(peerManager) {
    this.peer = peerManager;
    this.onRemoteUpdate = null;
    this.onRemoteAction = null;
    this.onWaveSync = null;
    this.sendRate = 1000 / 20; // 20 ticks per second
    this.lastSend = 0;

    this.remoteState = {
      position: { x: 0, y: 0, z: 0 },
      health: 3,
      alive: true,
      color: 'yellow'
    };

    this.peer.onMessage = (data) => this._handleMessage(data);
  }

  _handleMessage(data) {
    if (!data || !data.type) return;

    switch (data.type) {
      case 'state':
        this.remoteState = data.state;
        if (this.onRemoteUpdate) this.onRemoteUpdate(this.remoteState);
        break;

      case 'shoot':
        if (this.onRemoteAction) this.onRemoteAction('shoot', data);
        break;

      case 'candy':
        if (this.onRemoteAction) this.onRemoteAction('candy', data);
        break;

      case 'tail':
        if (this.onRemoteAction) this.onRemoteAction('tail', data);
        break;

      case 'hit':
        if (this.onRemoteAction) this.onRemoteAction('hit', data);
        break;

      case 'wave':
        if (this.onWaveSync) this.onWaveSync(data.wave, data.subState);
        break;

      case 'ready':
        if (this.onRemoteAction) this.onRemoteAction('ready', data);
        break;

      case 'color':
        this.remoteState.color = data.color;
        if (this.onRemoteAction) this.onRemoteAction('color', data);
        break;

      case 'boss_damage':
        if (this.onRemoteAction) this.onRemoteAction('boss_damage', data);
        break;

      case 'enemy_kill':
        if (this.onRemoteAction) this.onRemoteAction('enemy_kill', data);
        break;
    }
  }

  sendState(dragon) {
    const now = performance.now();
    if (now - this.lastSend < this.sendRate) return;
    this.lastSend = now;

    this.peer.send({
      type: 'state',
      state: {
        position: {
          x: dragon.position.x,
          y: dragon.position.y,
          z: dragon.position.z
        },
        health: dragon.health,
        alive: dragon.alive,
        color: dragon.colorName,
        tiltX: dragon.tiltX,
        tiltZ: dragon.tiltZ
      }
    });
  }

  sendShoot(projectileData) {
    this.peer.send({
      type: 'shoot',
      position: {
        x: projectileData.position.x,
        y: projectileData.position.y,
        z: projectileData.position.z
      },
      direction: {
        x: projectileData.direction.x,
        y: projectileData.direction.y,
        z: projectileData.direction.z
      },
      projectileType: projectileData.type,
      color: projectileData.color
    });
  }

  sendCandy(projectileData) {
    this.peer.send({
      type: 'candy',
      position: {
        x: projectileData.position.x,
        y: projectileData.position.y,
        z: projectileData.position.z
      },
      direction: {
        x: projectileData.direction.x,
        y: projectileData.direction.y,
        z: projectileData.direction.z
      },
      color: projectileData.color
    });
  }

  sendTailWhip(position) {
    this.peer.send({
      type: 'tail',
      position: { x: position.x, y: position.y, z: position.z }
    });
  }

  sendWaveState(wave, subState) {
    this.peer.send({
      type: 'wave',
      wave: wave,
      subState: subState
    });
  }

  sendReady(color) {
    this.peer.send({
      type: 'ready',
      color: color
    });
  }

  sendColor(color) {
    this.peer.send({
      type: 'color',
      color: color
    });
  }

  sendBossDamage(amount) {
    this.peer.send({
      type: 'boss_damage',
      amount: amount
    });
  }

  sendEnemyKill(enemyId, score) {
    this.peer.send({
      type: 'enemy_kill',
      id: enemyId,
      score: score
    });
  }

  getRemoteState() {
    return this.remoteState;
  }
}
