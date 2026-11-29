// combat.js — hit resolution: hitbox vs hurtbox, damage, hitstun, knockback, combo.
// One job: given two fighters, decide whether an active attack lands this step.

import { COMBO_WINDOW, CHIP_DAMAGE, SHOCKWAVE } from './config.js';

function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function resolveHits(attacker, defender, effects, onHit) {
  const hitbox = attacker.activeHitbox();
  if (!hitbox || attacker.attack.hitDone) return false;
  const hurt = defender.hurtbox();
  let landed = false;
  let damage = hitbox.def.damage;
  let knockback = hitbox.def.knockback;
  let hitstun = hitbox.def.hitstun;

  if (boxesOverlap(hitbox, hurt)) {
    landed = true;
  } else if (attacker.attack.name === 'special' && attacker.kind === 'oni' && !attacker.attack.shockDone) {
    // Oni shockwave: radial area around the impact point.
    const cx = attacker.x + attacker.facing * 90;
    const cy = attacker.y - 40;
    const dcx = Math.max(hurt.x, Math.min(cx, hurt.x + hurt.w));
    const dcy = Math.max(hurt.y, Math.min(cy, hurt.y + hurt.h));
    const dist = Math.hypot(cx - dcx, cy - dcy);
    if (dist <= SHOCKWAVE.radius) {
      damage = SHOCKWAVE.damage;
      knockback = SHOCKWAVE.knockback;
      hitstun = SHOCKWAVE.hitstun;
      landed = true;
    }
  }
  if (!landed) return false;

  const blocked = defender.blocking && defender.onGround && defender.state !== 'attack';
  const finalDamage = blocked ? CHIP_DAMAGE : damage;
  const dir = attacker.facing;
  const ix = Math.max(hitbox.x, hurt.x);
  const iy = Math.min(hitbox.y + hitbox.h, hurt.y + hurt.h) - 20;

  if (defender.takeHit(finalDamage, blocked ? 0 : knockback, blocked ? 0 : hitstun, dir, blocked)) {
    attacker.attack.hitDone = true;
    if (attacker.attack.name === 'special' && attacker.kind === 'oni') attacker.attack.shockDone = true;
    if (blocked) {
      defender.combo = 0;
      effects.spawnSpark(ix, iy, '#ffffff');
    } else {
      attacker.meter = Math.min(100, attacker.meter + 8);
      defender.meter = Math.min(100, defender.meter + 4);
      attacker.combo += 1;
      attacker.comboTimer = COMBO_WINDOW;
      effects.spawnSpark(ix, iy, attacker.cfg.color);
      effects.addHitstop(hitbox.def.hitstop);
      effects.addShake(hitbox.def.shake);
      if (attacker.attack.name === 'special') {
        effects.spawnBurst(ix, iy, attacker.cfg.color, 18, 420);
        effects.addShake(12);
      }
    }
    if (onHit) onHit(attacker, defender, finalDamage, blocked);
    return true;
  }
  return false;
}

// Body push: fighters never overlap; shove each other apart.
export function bodyPush(a, b) {
  const ah = a.hurtbox();
  const bh = b.hurtbox();
  if (ah.y + ah.h < bh.y + 10) return; // different heights (one jumping over)
  const overlap = (ah.x + ah.w / 2) - (bh.x + bh.w / 2);
  const minDist = (a.cfg.w + b.cfg.w) / 2 - 4;
  if (Math.abs(overlap) < minDist) {
    const push = (minDist - Math.abs(overlap)) / 2;
    const dir = overlap >= 0 ? 1 : -1;
    a.x += dir * push;
    b.x -= dir * push;
    a.clampArena();
    b.clampArena();
  }
}
