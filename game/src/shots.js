// shots.js — deterministic staging for screenshots: ?shot=duel|special|ko&seed=N.
// One job: position one frozen, readable scene per shot name. No gameplay logic here.

import { P1_START_X, P2_START_X, FLOOR_Y } from './config.js';

export function applyShot(game, shot) {
  if (!shot) return false;
  if (shot === 'duel') {
    game.state = 'fight';
    game.p1.reset(480);
    game.p2.reset(800);
    game.p1.x = 480; game.p2.x = 800;
    game.p1.facing = 1; game.p2.facing = -1;
    game.timer = 60;
    game.round = 1;
    game.banner = null;
    return true;
  }
  if (shot === 'special') {
    game.state = 'fight';
    game.p1.reset(380);
    game.p2.reset(860);
    game.p1.facing = 1; game.p2.facing = -1;
    game.p1.meter = 100; game.p2.meter = 100;
    game.timer = 60;
    game.round = 1;
    game.banner = null;
    // Kaze mid-special, pinned mid-active so the slash arc is wide and visible.
    game.p1.startAttack('special');
    game.p1.attack.frame = game.p1.attack.def.startup + 5;
    game.holdSpecial = true;
    game.p2.pose = 'block';
    game.p2.blocking = true;
    game.p2.state = 'block';
    return true;
  }
  if (shot === 'ko') {
    game.state = 'roundEnd';
    game.p1.reset(P1_START_X);
    game.p2.reset(P2_START_X);
    game.p2.hp = 0;
    game.p2.state = 'ko';
    game.p2.pose = 'ko';
    game.p1.roundsWon = 1;
    game.round = 1;
    game.timer = 42;
    game.banner = { text: 'K.O.!', sub: 'WINNER — KAZE   1 - 0', color: '#fde047', big: true };
    game.bannerTimer = 99; // stays up for the screenshot
    game.roundEndTimer = 99;
    game.matchWinner = null;
    return true;
  }
  return false;
}
