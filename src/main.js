// ============================================================
// main.js — Bootstrap the game
// ============================================================

import { Game } from './Game.js';

// Prevent scrolling and bouncing on mobile
document.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
document.addEventListener('contextmenu', (e) => e.preventDefault());

// Create and initialize the game
const game = new Game();
game.init().catch(err => {
  console.error('Failed to initialize game:', err);
});
