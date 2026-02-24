// ============================================================
// TouchControls.js — nipplejs joystick + HTML shoot/tail buttons
// ============================================================

import nipplejs from 'nipplejs';

export class TouchControls {
  constructor() {
    this.moveX = 0;
    this.moveY = 0;
    this.shooting = false;
    this.candyShooting = false;
    this.tailWhip = false;
    this.joystick = null;
    this.active = false;

    // Keyboard support for desktop
    this.keys = {};
    this._setupKeyboard();
  }

  activate() {
    if (this.active) return;
    this.active = true;

    const controlsEl = document.getElementById('touch-controls');
    controlsEl.classList.add('active');

    // Create nipplejs joystick
    const zone = document.getElementById('joystick-zone');
    this.joystick = nipplejs.create({
      zone: zone,
      mode: 'dynamic',
      position: { left: '25%', top: '50%' },
      color: 'rgba(255,150,50,0.5)',
      size: 120,
      restOpacity: 0.5,
      fadeTime: 100
    });

    this.joystick.on('move', (evt, data) => {
      if (data && data.vector) {
        this.moveX = data.vector.x;
        this.moveY = data.vector.y;
      }
    });

    this.joystick.on('end', () => {
      this.moveX = 0;
      this.moveY = 0;
    });

    // Shoot button
    const shootBtn = document.getElementById('btn-shoot-touch');
    shootBtn.addEventListener('touchstart', (e) => { e.preventDefault(); this.shooting = true; });
    shootBtn.addEventListener('touchend', (e) => { e.preventDefault(); this.shooting = false; });
    shootBtn.addEventListener('touchcancel', () => { this.shooting = false; });
    shootBtn.addEventListener('mousedown', (e) => { e.preventDefault(); this.shooting = true; });
    shootBtn.addEventListener('mouseup', () => { this.shooting = false; });

    // Candy button
    const candyBtn = document.getElementById('btn-candy-touch');
    candyBtn.addEventListener('touchstart', (e) => { e.preventDefault(); this.candyShooting = true; });
    candyBtn.addEventListener('touchend', (e) => { e.preventDefault(); this.candyShooting = false; });
    candyBtn.addEventListener('touchcancel', () => { this.candyShooting = false; });
    candyBtn.addEventListener('mousedown', (e) => { e.preventDefault(); this.candyShooting = true; });
    candyBtn.addEventListener('mouseup', () => { this.candyShooting = false; });

    // Tail button
    const tailBtn = document.getElementById('btn-tail-touch');
    tailBtn.addEventListener('touchstart', (e) => { e.preventDefault(); this.tailWhip = true; });
    tailBtn.addEventListener('touchend', (e) => { e.preventDefault(); this.tailWhip = false; });
    tailBtn.addEventListener('touchcancel', () => { this.tailWhip = false; });
    tailBtn.addEventListener('mousedown', (e) => { e.preventDefault(); this.tailWhip = true; });
    tailBtn.addEventListener('mouseup', () => { this.tailWhip = false; });
  }

  deactivate() {
    if (!this.active) return;
    this.active = false;
    if (this.joystick) {
      this.joystick.destroy();
      this.joystick = null;
    }
    const controlsEl = document.getElementById('touch-controls');
    controlsEl.classList.remove('active');
    this.moveX = 0;
    this.moveY = 0;
    this.shooting = false;
    this.candyShooting = false;
    this.tailWhip = false;
  }

  _setupKeyboard() {
    window.addEventListener('keydown', (e) => { this.keys[e.code] = true; });
    window.addEventListener('keyup', (e) => { this.keys[e.code] = false; });
  }

  getInput() {
    let mx = this.moveX;
    let my = this.moveY;
    let shoot = this.shooting;
    let candy = this.candyShooting;
    let tail = this.tailWhip;

    // Keyboard overrides
    if (this.keys['ArrowLeft'] || this.keys['KeyA']) mx = -1;
    if (this.keys['ArrowRight'] || this.keys['KeyD']) mx = 1;
    if (this.keys['ArrowUp'] || this.keys['KeyW']) my = 1;
    if (this.keys['ArrowDown'] || this.keys['KeyS']) my = -1;
    if (this.keys['Space'] || this.keys['KeyZ']) shoot = true;
    if (this.keys['KeyX'] || this.keys['KeyC']) candy = true;
    if (this.keys['ShiftLeft'] || this.keys['KeyV']) tail = true;

    return { moveX: mx, moveY: my, shoot, candy, tail };
  }
}
