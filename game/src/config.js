// config.js — constants for NEON RONIN: canvas, palette, frame data, damage, positions.
// One job: every tunable number lives here so the rest of the game reads it, never magic numbers.

export const CANVAS_W = 1280;
export const CANVAS_H = 720;
export const FLOOR_Y = 600;
export const ARENA_LEFT = 60;
export const ARENA_RIGHT = 1220;
export const ROUND_TIME = 60;
export const FPS = 60;
export const STEP = 1 / 60;

export const PALETTE = {
  skyTop: '#0b1026',
  skyBottom: '#1a0b2e',
  ground: '#05070f',
  cyan: '#22d3ee',
  magenta: '#ff00ff',
  yellow: '#fde047',
  white: '#ffffff',
  black: '#05070f',
};

export const P1_START_X = 320;
export const P2_START_X = 960;

// Frame data: startup / active / recovery in frames at 60 fps.
export const MOVES = {
  jab:     { startup: 5,  active: 3,  recovery: 8,  range: 70,  damage: 5,  knockback: 60,  hitstun: 0.25, hitstop: 3, shake: 4 },
  kick:    { startup: 9,  active: 4,  recovery: 14, range: 110, damage: 8,  knockback: 140, hitstun: 0.35, hitstop: 4, shake: 7 },
  special: { startup: 14, active: 10, recovery: 24, range: 520, damage: 22, knockback: 320, hitstun: 0.6,  hitstop: 6, shake: 12 },
};

// Oni's special differs: slower startup, vertical column + radial shockwave.
export const ONI_SPECIAL = { startup: 16, active: 8, recovery: 28, range: 160, damage: 22, knockback: 320, hitstun: 0.6, hitstop: 6, shake: 12 };
export const SHOCKWAVE = { radius: 200, damage: 12, knockback: 200, hitstun: 0.4 };

export const FIGHTERS = {
  kaze: {
    name: 'KAZE', title: 'Ronin Biru-Cyan', color: '#22d3ee',
    w: 56, h: 150, crouchH: 110, speed: 260, jumpV: 820, gravity: 2200,
    dashDist: 150, dashTime: 0.18, dashCooldown: 0.8,
  },
  oni: {
    name: 'ONI-MECHA', title: 'Oni Merah-Magenta', color: '#ff00ff',
    w: 72, h: 170, crouchH: 110, speed: 180, jumpV: 760, gravity: 2200,
    dashDist: 130, dashTime: 0.18, dashCooldown: 0.8,
  },
};

export const METER = { onHit: 8, onHurt: 4, passivePerSec: 1, max: 100, specialCost: 100 };
export const CHIP_DAMAGE = 1;
export const COMBO_WINDOW = 1.2;
