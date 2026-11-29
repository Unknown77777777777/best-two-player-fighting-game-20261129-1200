// stage.js — procedural cyberpunk rooftop backdrop: sky, moon, skyline, roof, neon rain.
// One job: draw the stage every frame from the seeded PRNG; no external assets.

import { CANVAS_W, CANVAS_H, FLOOR_Y, PALETTE } from './config.js';

const BUILDINGS = [];
const WINDOWS = [];
let rain = [];
let seeded = false;

function buildCity(rand) {
  BUILDINGS.length = 0; WINDOWS.length = 0;
  let x = -20;
  while (x < CANVAS_W + 40) {
    const w = 60 + rand() * 110;
    const h = 120 + rand() * 260;
    const lit = rand() < 0.5;
    BUILDINGS.push({ x, w, h, lit });
    const cols = Math.max(2, Math.floor(w / 22));
    const rows = Math.max(3, Math.floor(h / 26));
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < rows; r++) {
        if (rand() < 0.38) {
          WINDOWS.push({
            x: x + 6 + c * 22, y: FLOOR_Y - h + 10 + r * 26,
            color: rand() < 0.6 ? '#22d3ee' : (rand() < 0.5 ? '#ff00ff' : '#fde047'),
            alpha: 0.35 + rand() * 0.6,
          });
        }
      }
    }
    x += w + 8 + rand() * 30;
  }
}

export function initStage(rand) {
  buildCity(rand);
  rain = [];
  for (let i = 0; i < 60; i++) {
    rain.push({
      x: rand() * CANVAS_W, y: rand() * CANVAS_H,
      len: 14 + rand() * 22, speed: 520 + rand() * 320,
      color: rand() < 0.6 ? '#22d3ee' : '#ff00ff', alpha: 0.25 + rand() * 0.45,
    });
  }
  seeded = true;
}

export function updateRain(dt) {
  if (!seeded) return;
  for (const drop of rain) {
    drop.y += drop.speed * dt;
    drop.x -= drop.speed * dt * 0.12;
    if (drop.y > CANVAS_H) { drop.y = -30; drop.x = Math.random() * CANVAS_W + 80; }
    if (drop.x < -40) drop.x = CANVAS_W + 20;
  }
}

export function drawStage(ctx, t) {
  // Sky gradient.
  const sky = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_W, FLOOR_Y + 4);

  // Big moon with faint craters.
  const mx = 1020, my = 150, mr = 88;
  const moonGlow = ctx.createRadialGradient(mx, my, mr * 0.4, mx, my, mr * 2.2);
  moonGlow.addColorStop(0, 'rgba(253, 224, 71, 0.28)');
  moonGlow.addColorStop(1, 'rgba(253, 224, 71, 0)');
  ctx.fillStyle = moonGlow;
  ctx.fillRect(mx - mr * 2.4, my - mr * 2.4, mr * 4.8, mr * 4.8);
  ctx.fillStyle = '#f5e9c8';
  ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(180, 160, 110, 0.5)';
  for (const [cx, cy, cr] of [[-28, -18, 14], [22, 8, 18], [-6, 34, 10], [38, -30, 9]]) {
    ctx.beginPath(); ctx.arc(mx + cx, my + cy, cr, 0, Math.PI * 2); ctx.fill();
  }

  // Skyline silhouettes with lit windows.
  for (const b of BUILDINGS) {
    ctx.fillStyle = b.lit ? '#0d1330' : '#080b1d';
    ctx.fillRect(b.x, FLOOR_Y - b.h, b.w, b.h);
    // Antenna on some roofs.
    if (b.w > 90) {
      ctx.fillStyle = '#0d1330';
      ctx.fillRect(b.x + b.w / 2 - 2, FLOOR_Y - b.h - 26, 4, 26);
      ctx.fillStyle = (Math.floor(t * 2) % 2 === 0) ? '#ff0044' : '#550011';
      ctx.beginPath(); ctx.arc(b.x + b.w / 2, FLOOR_Y - b.h - 28, 3, 0, Math.PI * 2); ctx.fill();
    }
  }
  for (const w of WINDOWS) {
    ctx.globalAlpha = w.alpha;
    ctx.fillStyle = w.color;
    ctx.fillRect(w.x, w.y, 10, 13);
  }
  ctx.globalAlpha = 1;

  // Rooftop floor with perspective lines and neon puddles.
  const floor = ctx.createLinearGradient(0, FLOOR_Y, 0, CANVAS_H);
  floor.addColorStop(0, '#141a38');
  floor.addColorStop(1, '#05070f');
  ctx.fillStyle = floor;
  ctx.fillRect(0, FLOOR_Y, CANVAS_W, CANVAS_H - FLOOR_Y);
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, FLOOR_Y); ctx.lineTo(CANVAS_W, FLOOR_Y); ctx.stroke();
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.12)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 7; i++) {
    const x = (i / 6) * CANVAS_W;
    ctx.beginPath(); ctx.moveTo(x, FLOOR_Y); ctx.lineTo(x + (x - CANVAS_W / 2) * 0.25, CANVAS_H); ctx.stroke();
  }
  // Neon puddles reflecting the fighters' colours.
  ctx.fillStyle = 'rgba(34, 211, 238, 0.10)';
  ctx.beginPath(); ctx.ellipse(380, 668, 150, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255, 0, 255, 0.10)';
  ctx.beginPath(); ctx.ellipse(920, 672, 170, 10, 0, 0, Math.PI * 2); ctx.fill();

  // Neon rain: thin vertical streaks, no shadowBlur (cheap).
  ctx.lineWidth = 1.5;
  for (const drop of rain) {
    ctx.strokeStyle = drop.color;
    ctx.globalAlpha = drop.alpha;
    ctx.beginPath();
    ctx.moveTo(drop.x, drop.y);
    ctx.lineTo(drop.x - drop.len * 0.12, drop.y + drop.len);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
