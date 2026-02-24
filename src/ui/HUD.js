// ============================================================
// HUD.js — Health hearts, wave indicator, score overlay
// ============================================================

export class HUD {
  constructor() {
    this.hudEl = document.getElementById('hud');
    this.heartsEl = document.getElementById('hud-hearts');
    this.waveEl = document.getElementById('hud-wave');
    this.scoreEl = document.getElementById('hud-score');
    this.bossBarEl = document.getElementById('hud-boss-bar');
    this.bossBarFill = document.getElementById('boss-bar-fill');
    this.score = 0;
  }

  show() {
    this.hudEl.classList.add('active');
  }

  hide() {
    this.hudEl.classList.remove('active');
  }

  updateHearts(current, max) {
    this.heartsEl.innerHTML = '';
    for (let i = 0; i < max; i++) {
      const heart = document.createElement('span');
      heart.className = 'heart' + (i >= current ? ' lost' : '');
      heart.textContent = i < current ? '\u2764\uFE0F' : '\uD83E\uDD0D';
      this.heartsEl.appendChild(heart);
    }
  }

  updateWave(wave) {
    this.waveEl.textContent = `WAVE ${wave}`;
  }

  addScore(points) {
    this.score += points;
    this.scoreEl.textContent = this.score.toLocaleString();
  }

  resetScore() {
    this.score = 0;
    this.scoreEl.textContent = '0';
  }

  showBossBar(current, max) {
    this.bossBarEl.classList.add('active');
    const pct = Math.max(0, (current / max) * 100);
    this.bossBarFill.style.width = pct + '%';
  }

  hideBossBar() {
    this.bossBarEl.classList.remove('active');
  }

  getScore() {
    return this.score;
  }
}
