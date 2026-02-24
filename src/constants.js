// ============================================================
// constants.js — All game balance numbers, colors, timing
// ============================================================

export const GAME_STATES = {
  LOADING: 'loading',
  TITLE: 'title',
  LOBBY: 'lobby',
  SELECT: 'select',
  PLAYING: 'playing',
  CELEBRATION: 'celebration',
  VICTORY: 'victory',
  GAMEOVER: 'gameover'
};

// Dragon
export const DRAGON = {
  SPEED: 8,
  MAX_X: 6,
  MAX_Y: 4,
  HEALTH: 3,
  SHOOT_COOLDOWN: 200,
  CANDY_COOLDOWN: 800,
  TAIL_COOLDOWN: 600,
  TAIL_RANGE: 2.5,
  TAIL_DAMAGE: 2,
  INVULN_TIME: 1500,
  WING_SPEED: 6,
  COLORS: {
    pink: { body: 0xff66aa, belly: 0xffaacc, wing: 0xff88bb },
    yellow: { body: 0xffcc33, belly: 0xffee88, wing: 0xffdd55 },
    rainbow: { body: 0x66ccff, belly: 0xaaffcc, wing: 0xff88ff }
  }
};

// Projectiles
export const PROJECTILE = {
  LEMONADE_SPEED: 30,
  LEMONADE_DAMAGE: 1,
  LEMONADE_COLOR: 0xffee44,
  CANDY_SPEED: 18,
  CANDY_DAMAGE: 2,
  CANDY_COLORS: [0xff4488, 0x44ff88, 0x4488ff, 0xffcc44, 0xff44ff],
  ENEMY_SHOT_SPEED: 12,
  ENEMY_SHOT_COLOR: 0xff6600,
  LIFETIME: 4000
};

// Enemies
export const FIRE_SPRITE = {
  HEALTH: 1,
  SPEED: 3,
  AMPLITUDE: 2,
  FREQUENCY: 2,
  SCORE: 100,
  COLOR: 0xff4400,
  SIZE: 0.6
};

export const ROCK_GOLEM = {
  HEALTH: 3,
  SPEED: 2,
  SHOOT_INTERVAL: 2000,
  SCORE: 300,
  COLOR: 0x886644,
  SIZE: 1.2
};

export const BOSS = {
  MINI_HEALTH: 15,
  MINI_TENTACLES: 4,
  FINAL_HEALTH: 40,
  FINAL_TENTACLES: 6,
  CANDY_CHASE_SPEED: 10,
  DIZZY_DURATION: 2000,
  SHOOT_INTERVAL: 1500,
  EYE_COLOR: 0xff0000,
  BODY_COLOR: 0x553366,
  MINI_SCORE: 1000,
  FINAL_SCORE: 5000
};

// Waves
export const WAVES = [
  { // Wave 1
    fireSprites: 8,
    rockGolems: 2,
    spawnInterval: 1500,
    hasBoss: true,
    bossType: 'mini'
  },
  { // Wave 2
    fireSprites: 12,
    rockGolems: 4,
    spawnInterval: 1200,
    hasBoss: true,
    bossType: 'mini'
  },
  { // Wave 3
    fireSprites: 16,
    rockGolems: 6,
    spawnInterval: 1000,
    hasBoss: true,
    bossType: 'mini'
  },
  { // Wave 4 — Final Boss
    fireSprites: 6,
    rockGolems: 2,
    spawnInterval: 2000,
    hasBoss: true,
    bossType: 'final'
  }
];

// World
export const WORLD = {
  TUNNEL_RADIUS: 10,
  TUNNEL_LENGTH: 40,
  TUNNEL_SEGMENTS: 4,
  SCROLL_SPEED: 8,
  LAVA_Y: -5,
  STALACTITE_COUNT: 20,
  OBSTACLE_COUNT: 8,
  FOG_NEAR: 15,
  FOG_FAR: 50
};

// AI Companion
export const AI = {
  FIRE_INTERVAL: 400,
  FOLLOW_DISTANCE: 2,
  FOLLOW_OFFSET_X: -2.5,
  BARREL_ROLL_CHANCE: 0.003,
  BARREL_ROLL_DURATION: 800
};

// Celebration
export const CELEBRATION = {
  DURATION: 4000,
  TEXTS: ['YEAH!', 'WOOHOO!', 'DANCE PARTY!', 'RADICAL!', 'GROOVY!', 'AWESOME!'],
  CONFETTI_COUNT: 100,
  CONFETTI_COLORS: [0xff4444, 0x44ff44, 0x4444ff, 0xffff44, 0xff44ff, 0x44ffff]
};

// Loading Tips
export const LOADING_TIPS = [
  "The boss's favorite candy is sour gummy worms",
  "Dragons are 40% lemonade by volume",
  "Rock golems just want a hug (don't hug them)",
  "Fire sprites are actually kind of cute up close",
  "The volcano is powered by pure silly energy",
  "Tail whips are 200% more effective when you go 'WHOOSH'",
  "The one-eyed monster has zero depth perception",
  "Candy: the ultimate weapon against evil",
  "Lemonade blasts are lemon-scented for your pleasure",
  "Dancing rocks are a natural volcanic phenomenon",
  "The dragons' tiny arms make everything harder",
  "Two dragons are better than one (usually)",
];

// Performance
export const PERF = {
  MAX_PIXEL_RATIO: 2,
  SHADOW_MAP_SIZE: 512,
  MAX_PARTICLES: 500,
  POOL_PROJECTILES: 50,
  POOL_PARTICLES: 200,
  TARGET_FPS: 60
};
