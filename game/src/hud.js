// hud.js — health bars, meter, names, timer, round pips, banners, K.O. / WINNER text.
// One job: everything drawn on top of the fight (the interface, not the fighters).

import { CANVAS_W, CANVAS_H, PALETTE, ROUND_TIME } from './config.js';

function bar(ctx, x, y, w, h, frac, color, bg) {
  ctx.fillStyle = bg || 'rgba(0,0,0,0.65)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
}

export function drawHud(ctx, game) {
  const { p1, p2, timer, round, banner, bannerTimer } = game;
  ctx.save();
  ctx.textBaseline = 'alphabetic';

  // Health bars (P1 drains right-to-left from the right edge, P2 left-to-right).
  const bw = 480, bh = 26, by = 26;
  bar(ctx, 40, by, bw, bh, p1.hp / 100, p1.hp > 30 ? '#22d3ee' : '#ef4444');
  // P1 fill anchored right: redraw right-aligned.
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  ctx.fillRect(40, by, bw, bh);
  ctx.fillStyle = p1.hp > 30 ? '#22d3ee' : '#ef4444';
  const p1w = bw * (p1.hp / 100);
  ctx.fillRect(40 + bw - p1w, by, p1w, bh);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.strokeRect(40, by, bw, bh);

  bar(ctx, CANVAS_W - 40 - bw, by, bw, bh, p2.hp / 100, p2.hp > 30 ? '#ff00ff' : '#ef4444');

  // Names above health bars.
  ctx.font = 'bold 22px monospace';
  ctx.fillStyle = PALETTE.white;
  ctx.textAlign = 'left';
  ctx.fillText('KAZE', 42, by - 6);
  ctx.textAlign = 'right';
  ctx.fillText('ONI-MECHA', CANVAS_W - 42, by - 6);
  ctx.textAlign = 'center';

  // Meter bars below health bars.
  const mw = 300, mh = 10;
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  ctx.fillRect(40, by + bh + 6, mw, mh);
  ctx.fillStyle = p1.meter >= 100 ? '#fde047' : '#22d3ee';
  ctx.fillRect(40, by + bh + 6, mw * (p1.meter / 100), mh);
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.strokeRect(40, by + bh + 6, mw, mh);
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  ctx.fillRect(CANVAS_W - 40 - mw, by + bh + 6, mw, mh);
  ctx.fillStyle = p2.meter >= 100 ? '#fde047' : '#ff00ff';
  ctx.fillRect(CANVAS_W - 40 - mw, by + bh + 6, mw * (p2.meter / 100), mh);
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.strokeRect(CANVAS_W - 40 - mw, by + bh + 6, mw, mh);
  ctx.font = 'bold 11px monospace';
  ctx.fillStyle = '#cbd5e1';
  ctx.textAlign = 'left';
  ctx.fillText(p1.meter >= 100 ? 'SPECIAL READY — H' : 'METER', 42, by + bh + 32);
  ctx.textAlign = 'right';
  ctx.fillText(p2.meter >= 100 ? 'SPECIAL READY — L' : 'METER', CANVAS_W - 42, by + bh + 32);
  ctx.textAlign = 'center';

  // Timer in the middle.
  ctx.font = 'bold 44px monospace';
  ctx.fillStyle = PALETTE.white;
  ctx.fillText(String(Math.max(0, Math.ceil(timer))), CANVAS_W / 2, 62);
  ctx.font = 'bold 14px monospace';
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText('ROUND ' + round, CANVAS_W / 2, 84);

  // Round pips under the timer.
  for (let i = 0; i < 2; i++) {
    ctx.beginPath();
    ctx.arc(CANVAS_W / 2 - 14 + i * 28, 100, 7, 0, Math.PI * 2);
    ctx.fillStyle = p1.roundsWon > i ? '#22d3ee' : 'rgba(255,255,255,0.25)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(CANVAS_W / 2 - 14 + i * 28, 100, 7, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.stroke();
  }
  // P2 pips (magenta) to the right of P1's.
  for (let i = 0; i < 2; i++) {
    ctx.beginPath();
    ctx.arc(CANVAS_W / 2 + 42 + i * 28, 100, 7, 0, Math.PI * 2);
    ctx.fillStyle = p2.roundsWon > i ? '#ff00ff' : 'rgba(255,255,255,0.25)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.stroke();
  }

  // Combo counters, big on the attacker's side.
  if (p1.combo >= 2) drawCombo(ctx, p1.combo, 200, 300, '#fde047');
  if (p2.combo >= 2) drawCombo(ctx, p2.combo, CANVAS_W - 200, 300, '#fde047');

  // Banner text (round intro / draw / winner).
  if (banner && bannerTimer > 0) {
    const scale = banner.big ? 1 + (1 - Math.min(1, bannerTimer)) * 0.15 : 1;
    ctx.save();
    ctx.translate(CANVAS_W / 2, CANVAS_H / 2 - 60);
    ctx.scale(scale, scale);
    ctx.font = 'bold 72px monospace';
    ctx.textAlign = 'center';
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#000000';
    ctx.strokeText(banner.text, 0, 0);
    ctx.fillStyle = banner.color || PALETTE.yellow;
    ctx.fillText(banner.text, 0, 0);
    ctx.restore();
    if (banner.sub) {
      ctx.font = 'bold 30px monospace';
      ctx.fillStyle = PALETTE.white;
      ctx.textAlign = 'center';
      ctx.fillText(banner.sub, CANVAS_W / 2, CANVAS_H / 2 + 10);
    }
  }
  ctx.restore();
}

function drawCombo(ctx, n, x, y, color) {
  ctx.save();
  ctx.font = 'bold 44px monospace';
  ctx.textAlign = 'center';
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#000000';
  ctx.strokeText(n + ' HIT!', x, y);
  ctx.fillStyle = color;
  ctx.fillText(n + ' HIT!', x, y);
  ctx.restore();
}

export function drawTitle(ctx, t) {
  ctx.save();
  ctx.fillStyle = 'rgba(5, 7, 15, 0.55)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.textAlign = 'center';
  const pulse = 1 + Math.sin(t * 3) * 0.03;
  ctx.save();
  ctx.translate(CANVAS_W / 2, 190);
  ctx.scale(pulse, pulse);
  ctx.font = 'bold 96px monospace';
  ctx.shadowColor = '#22d3ee';
  ctx.shadowBlur = 30;
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#000000';
  ctx.strokeText('NEON RONIN', 0, 0);
  ctx.fillStyle = PALETTE.white;
  ctx.fillText('NEON RONIN', 0, 0);
  ctx.restore();
  ctx.shadowBlur = 0;
  ctx.font = 'bold 28px monospace';
  ctx.fillStyle = '#fde047';
  ctx.fillText('Duel di Atap Kota — 2 Players, 1 Keyboard', CANVAS_W / 2, 250);
  ctx.font = '20px monospace';
  ctx.fillStyle = PALETTE.white;
  ctx.fillText('P1 KAZE (cyan):  A/D gerak   W lompat   S block   F pukul   G tendang   H spesial   Shift dash', CANVAS_W / 2, 330);
  ctx.fillText('P2 ONI-MECHA (magenta):  ←/→ gerak   ↑ lompat   ↓ block   J pukul   K tendang   L spesial   Shift dash', CANVAS_W / 2, 365);
  ctx.font = 'bold 24px monospace';
  ctx.fillStyle = Math.floor(t * 1.6) % 2 === 0 ? '#ffffff' : '#22d3ee';
  ctx.fillText('Tekan tombol apa pun untuk mulai', CANVAS_W / 2, 450);
  ctx.font = '18px monospace';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('Best of 3 — pertama menang 2 ronde. Block tahan S / ↓. Spesial butuh meter penuh.', CANVAS_W / 2, 500);
  ctx.restore();
}

export function drawMatchEnd(ctx, winnerName, winnerColor) {
  ctx.save();
  ctx.fillStyle = 'rgba(5, 7, 15, 0.6)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.textAlign = 'center';
  ctx.font = 'bold 64px monospace';
  ctx.shadowColor = winnerColor;
  ctx.shadowBlur = 26;
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#000000';
  ctx.strokeText(winnerName + ' WINS THE MATCH', CANVAS_W / 2, 320);
  ctx.fillStyle = PALETTE.white;
  ctx.fillText(winnerName + ' WINS THE MATCH', CANVAS_W / 2, 320);
  ctx.shadowBlur = 0;
  ctx.font = 'bold 26px monospace';
  ctx.fillStyle = '#fde047';
  ctx.fillText('Tekan R untuk rematch', CANVAS_W / 2, 400);
  ctx.restore();
}
