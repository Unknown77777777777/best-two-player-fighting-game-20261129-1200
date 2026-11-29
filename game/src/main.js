// main.js — boot: canvas, rAF + fixed timestep loop, screen state machine.
// One job: own the game object, the loop and the transitions between screens.

import { CANVAS_W, CANVAS_H, FLOOR_Y, STEP, ROUND_TIME, P1_START_X, P2_START_X, METER } from './config.js';
import { installInput, keys, P1_KEYS, P2_KEYS, pruneBuffer } from './input.js';
import { mulberry32, seedFromUrl, shotFromUrl } from './rng.js';
import { initStage, updateRain, drawStage } from './stage.js';
import { Fighter } from './fighter.js';
import { resolveHits, bodyPush } from './combat.js';
import { Effects } from './effects.js';
import { drawHud, drawTitle, drawMatchEnd } from './hud.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const rand = mulberry32(seedFromUrl());
initStage(rand);

const game = {
  state: 'title', // title | roundIntro | fight | roundEnd | matchEnd
  p1: new Fighter('kaze', P1_START_X, P1_KEYS),
  p2: new Fighter('oni', P2_START_X, P2_KEYS),
  timer: ROUND_TIME,
  round: 1,
  banner: null,
  bannerTimer: 0,
  roundEndTimer: 0,
  matchWinner: null,
  roundWinner: null,
  holdSpecial: false,
  time: 0,
};
window.__game = game;

const effects = new Effects();

function roundName() {
  const deciding = game.p1.roundsWon === 1 || game.p2.roundsWon === 1;
  if (game.round === 3 || deciding) return 'FINAL ROUND';
  return 'ROUND ' + game.round;
}

function startRound() {
  game.p1.reset(P1_START_X);
  game.p2.reset(P2_START_X);
  game.p1.facing = 1; game.p2.facing = -1;
  game.timer = ROUND_TIME;
  game.state = 'roundIntro';
  game.banner = { text: roundName(), sub: null, color: '#ffffff', big: false };
  game.bannerTimer = 1.2;
  game.roundWinner = null;
}

function endRound(winner, draw) {
  game.roundWinner = winner;
  game.state = 'roundEnd';
  game.roundEndTimer = 2.5;
  if (draw) {
    game.banner = { text: 'DRAW — REMATCH', sub: null, color: '#ffffff', big: false };
    game.bannerTimer = 2.5;
    return;
  }
  const loser = winner === game.p1 ? game.p2 : game.p1;
  loser.state = 'ko';
  loser.pose = 'ko';
  loser.attack = null;
  winner.roundsWon += 1;
  effects.startSlowmo(1.5);
  effects.addShake(12);
  game.banner = {
    text: 'K.O.!',
    sub: 'WINNER — ' + winner.cfg.name + '   ' + game.p1.roundsWon + ' - ' + game.p2.roundsWon,
    color: '#fde047', big: true,
  };
  game.bannerTimer = 2.5;
}

function advanceAfterRound() {
  if (game.roundWinner === null) { // draw: replay the same round
    startRound();
    return;
  }
  if (game.p1.roundsWon >= 2 || game.p2.roundsWon >= 2) {
    game.matchWinner = game.p1.roundsWon >= 2 ? game.p1 : game.p2;
    game.state = 'matchEnd';
    return;
  }
  game.round += 1;
  startRound();
}

function onAnyKey(code, nowMs) {
  if (game.state === 'title') {
    startRound();
    return;
  }
  if (game.state === 'matchEnd' && code === 'KeyR') {
    game.p1.roundsWon = 0; game.p2.roundsWon = 0;
    game.round = 1;
    game.matchWinner = null;
    startRound();
    return;
  }
  if (game.state === 'roundEnd' && code === 'Enter') {
    advanceAfterRound();
  }
}

installInput(onAnyKey);

function updateFight(dt, nowMs) {
  game.timer -= dt;
  // Passive meter gain.
  game.p1.meter = Math.min(100, game.p1.meter + METER.passivePerSec * dt);
  game.p2.meter = Math.min(100, game.p2.meter + METER.passivePerSec * dt);

  game.p1.update(dt, game.p2, effects, nowMs);
  game.p2.update(dt, game.p1, effects, nowMs);

  if (game.holdSpecial) {
    // Staging: keep Kaze's slash frozen mid-active, Oni blocking.
    if (game.p1.attack) game.p1.attack.frame = game.p1.attack.def.startup + 5;
    game.p2.blocking = true;
    game.p2.pose = 'block';
    game.p2.state = 'block';
  }

  resolveHits(game.p1, game.p2, effects);
  resolveHits(game.p2, game.p1, effects);
  bodyPush(game.p1, game.p2);

  if (game.p1.hp <= 0 || game.p2.hp <= 0) {
    endRound(game.p1.hp <= 0 ? game.p2 : game.p1, false);
    return;
  }
  if (game.timer <= 0) {
    game.timer = 0;
    if (game.p1.hp === game.p2.hp) endRound(null, true);
    else endRound(game.p1.hp > game.p2.hp ? game.p1 : game.p2, false);
  }
}

function step(dt, nowMs) {
  game.time += dt;
  updateRain(dt);
  effects.update(dt);
  pruneBuffer(nowMs);

  if (game.state === 'roundIntro') {
    game.bannerTimer -= dt;
    game.p1.idlePhase += dt;
    game.p2.idlePhase += dt;
    if (game.bannerTimer <= 0) {
      game.banner = null;
      game.state = 'fight';
    }
    return;
  }
  if (game.state === 'fight') {
    updateFight(dt, nowMs);
    return;
  }
  if (game.state === 'roundEnd') {
    game.bannerTimer -= dt;
    game.roundEndTimer -= dt;
    // Loser stays down; winner idles.
    game.p1.idlePhase += dt;
    game.p2.idlePhase += dt;
    if (game.roundEndTimer <= 0) advanceAfterRound();
    return;
  }
  // title / matchEnd: only ambient animation.
  game.p1.idlePhase += dt;
  game.p2.idlePhase += dt;
}

function render() {
  ctx.save();
  const shake = effects.shakeOffset();
  ctx.translate(shake.x, shake.y);
  drawStage(ctx, game.time);
  effects.drawAfterimages(ctx, (c, a) => {
    // Ghost silhouette: reuse the fighter body draw via a temp pose object.
    c.save();
    c.translate(a.x, a.y);
    c.scale(a.facing, 1);
    c.fillStyle = a.color;
    c.globalAlpha = 1;
    c.beginPath();
    c.ellipse(0, -a.h / 2, a.w * 0.7, a.h / 2, 0, 0, Math.PI * 2);
    c.fill();
    c.restore();
  });
  // Draw the loser first so the winner overlaps on KO.
  if (game.state === 'roundEnd' || game.state === 'matchEnd') {
    const loser = game.roundWinner === game.p1 ? game.p2 : game.p1;
    const winner = game.roundWinner === game.p1 ? game.p1 : game.p2;
    if (game.roundWinner) { loser.draw(ctx, effects); winner.draw(ctx, effects); }
    else { game.p1.draw(ctx, effects); game.p2.draw(ctx, effects); }
  } else {
    game.p1.draw(ctx, effects);
    game.p2.draw(ctx, effects);
  }
  effects.drawParticles(ctx);
  ctx.restore();

  if (game.state !== 'title') drawHud(ctx, game);
  if (game.state === 'title') drawTitle(ctx, game.time);
  if (game.state === 'matchEnd' && game.matchWinner) {
    drawMatchEnd(ctx, game.matchWinner.cfg.name, game.matchWinner.cfg.color);
  }
}

// Deterministic staging first, then the loop.
const shot = shotFromUrl();
const staged = applyShot(game, shot);

let last = performance.now();
let acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - last) / 1000;
  last = now;
  if (dt > 0.25) dt = 0.25;
  const scaled = dt * effects.timescale;
  if (effects.hitstopFrames > 0) {
    // Hitstop: freeze logic, keep rendering.
    effects.update(0);
    render();
    return;
  }
  acc += scaled;
  let guard = 0;
  while (acc >= STEP && guard < 5) {
    step(STEP, now);
    acc -= STEP;
    guard++;
  }
  render();
}
requestAnimationFrame(frame);
