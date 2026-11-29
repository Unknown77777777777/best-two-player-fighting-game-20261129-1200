// fighter.js — the Fighter class: state, hurtbox, attacks, block, dash, jump, drawing.
// One job: one fighter's body, movement and pose. Hit resolution lives in combat.js.

import { FLOOR_Y, ARENA_LEFT, ARENA_RIGHT, MOVES, ONI_SPECIAL, FIGHTERS, METER } from './config.js';
import { isDown, pressBuffered, consumeBuffer, consumeDashTap } from './input.js';

export const POSE = {
  IDLE: 'idle', WALK: 'walk', JUMP: 'jump', BLOCK: 'block',
  JAB: 'jab', KICK: 'kick', SPECIAL: 'special', HIT: 'hit', KO: 'ko', DASH: 'dash',
};

export class Fighter {
  constructor(kind, x, controls) {
    this.kind = kind; // 'kaze' | 'oni'
    this.cfg = FIGHTERS[kind];
    this.controls = controls;
    this.x = x;
    this.y = FLOOR_Y; // feet position
    this.vx = 0; this.vy = 0;
    this.facing = kind === 'kaze' ? 1 : -1;
    this.hp = 100;
    this.meter = 0;
    this.state = 'idle';
    this.pose = POSE.IDLE;
    this.onGround = true;
    this.blocking = false;
    this.attack = null; // { name, def, frame, hitDone, shockDone }
    this.attackFrame = 0;
    this.hitstun = 0;
    this.invuln = 0; // dash i-frames
    this.dashTime = 0;
    this.dashDir = 1;
    this.dashCooldown = 0;
    this.dashDistance = 0;
    this.walkPhase = 0;
    this.idlePhase = Math.random() * 6;
    this.combo = 0;
    this.comboTimer = 0;
    this.roundsWon = 0;
    this.specialFx = 0; // seconds left of visible special effect
  }

  reset(x) {
    this.x = x; this.y = FLOOR_Y; this.vx = 0; this.vy = 0;
    this.hp = 100; this.meter = 0;
    this.state = 'idle'; this.pose = POSE.IDLE;
    this.onGround = true; this.blocking = false;
    this.attack = null; this.attackFrame = 0;
    this.hitstun = 0; this.invuln = 0; this.dashTime = 0; this.dashCooldown = 0;
    this.combo = 0; this.comboTimer = 0; this.specialFx = 0;
  }

  hurtbox() {
    const h = this.blocking ? this.cfg.crouchH : this.cfg.h;
    return { x: this.x - this.cfg.w / 2, y: this.y - h, w: this.cfg.w, h };
  }

  moveDef(name) {
    if (name === 'special' && this.kind === 'oni') return ONI_SPECIAL;
    return MOVES[name];
  }

  startAttack(name) {
    const def = this.moveDef(name);
    if (name === 'special') {
      if (this.meter < METER.max) return false;
      this.meter = 0;
      this.specialFx = 0.6;
    }
    this.attack = { name, def, frame: 0, hitDone: false, shockDone: false };
    this.attackFrame = 0;
    this.state = 'attack';
    this.pose = name === 'jab' ? POSE.JAB : name === 'kick' ? POSE.KICK : POSE.SPECIAL;
    return true;
  }

  isAttackActive() {
    if (!this.attack) return false;
    const f = this.attack.frame;
    return f >= this.attack.def.startup && f < this.attack.def.startup + this.attack.def.active;
  }

  // Hitbox of the current attack while it is in its active frames; null otherwise.
  activeHitbox() {
    if (!this.isAttackActive() || !this.attack) return null;
    const { name, def } = this.attack;
    const dir = this.facing;
    const hx = this.x + (dir > 0 ? this.cfg.w / 2 : -this.cfg.w / 2 - def.range);
    if (name === 'special' && this.kind === 'kaze') {
      return { x: dir > 0 ? this.x : this.x - def.range, y: this.y - 190, w: def.range, h: 140, name, def };
    }
    if (name === 'special' && this.kind === 'oni') {
      return { x: this.x - 80, y: this.y - 300, w: 160, h: 300, name, def };
    }
    const h = name === 'kick' ? 46 : 40;
    const y = name === 'kick' ? this.y - 95 : this.y - 130;
    return { x: dir > 0 ? this.x + this.cfg.w / 2 : this.x - this.cfg.w / 2 - def.range, y, w: def.range, h, name, def };
  }

  startDash(dir, effects) {
    if (this.dashCooldown > 0 || this.state === 'attack' || this.state === 'hitstun' || this.state === 'ko') return;
    this.dashTime = this.cfg.dashTime;
    this.dashDir = dir;
    this.dashCooldown = this.cfg.dashCooldown;
    this.invuln = 0.12;
    this.dashDistance = 0;
    this.state = 'dash';
    this.pose = POSE.DASH;
    if (effects) effects.addAfterimage(this.x, this.y, this.pose, this.facing, this.cfg.color, this.cfg.w, this.cfg.h);
  }

  takeHit(damage, knockback, hitstun, dir, blocked) {
    if (this.invuln > 0 || this.state === 'ko') return false;
    this.hp = Math.max(0, this.hp - damage);
    if (!blocked) {
      this.hitstun = hitstun;
      this.state = 'hitstun';
      this.pose = POSE.HIT;
      this.attack = null;
      this.vx = dir * knockback;
    }
    return true;
  }

  update(dt, opponent, effects, nowMs) {
    const c = this.controls;
    if (this.invuln > 0) this.invuln -= dt;
    if (this.dashCooldown > 0) this.dashCooldown -= dt;
    if (this.specialFx > 0) this.specialFx -= dt;
    if (this.comboTimer > 0) { this.comboTimer -= dt; if (this.comboTimer <= 0) this.combo = 0; }

    // Face the opponent, always.
    this.facing = opponent.x >= this.x ? 1 : -1;

    if (this.state === 'ko') {
      this.vx *= 0.9;
      this.x += this.vx * dt;
      this.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, this.x));
      return;
    }

    if (this.hitstun > 0) {
      this.hitstun -= dt;
      this.x += this.vx * dt;
      this.vx *= 0.86;
      if (this.hitstun <= 0) { this.state = 'idle'; this.pose = POSE.IDLE; this.vx = 0; }
      this.clampArena();
      return;
    }

    if (this.state === 'dash') {
      this.dashTime -= dt;
      const step = (this.cfg.dashDist / this.cfg.dashTime) * dt;
      this.x += this.dashDir * step;
      this.dashDistance += step;
      if (effects && Math.random() < 0.6) {
        effects.addAfterimage(this.x, this.y, POSE.DASH, this.facing, this.cfg.color, this.cfg.w, this.cfg.h);
      }
      if (this.dashTime <= 0) { this.state = 'idle'; this.pose = POSE.IDLE; }
      this.clampArena();
      return;
    }

    if (this.state === 'attack' && this.attack) {
      this.attack.frame++;
      const total = this.attack.def.startup + this.attack.def.active + this.attack.def.recovery;
      if (this.attack.frame >= total) {
        this.attack = null; this.state = 'idle'; this.pose = POSE.IDLE;
      }
      return;
    }

    // Idle / walk / jump / block.
    this.blocking = isDown(c.block) && this.onGround;
    this.pose = this.blocking ? POSE.BLOCK : POSE.IDLE;
    this.state = this.blocking ? 'block' : (this.onGround ? 'idle' : 'jump');

    let move = 0;
    if (isDown(c.left)) move -= 1;
    if (isDown(c.right)) move += 1;

    // Double-tap dash on movement keys.
    if (consumeDashTap(c.left)) this.startDash(-1, effects);
    if (consumeDashTap(c.right)) this.startDash(1, effects);
    if (pressBuffered(c.dash, nowMs)) { consumeBuffer(c.dash); this.startDash(move !== 0 ? move : this.facing, effects); }

    if (this.state === 'dash') return; // dash just started

    if (!this.blocking) {
      this.vx = move * this.cfg.speed;
      this.x += this.vx * dt;
      if (move !== 0 && this.onGround) {
        this.pose = POSE.WALK;
        this.walkPhase += dt * 10;
      }
    } else {
      this.vx = 0;
    }

    if (isDown(c.jump) && this.onGround && !this.blocking) {
      this.vy = -this.cfg.jumpV;
      this.onGround = false;
      this.pose = POSE.JUMP;
      this.state = 'jump';
    }

    if (!this.onGround) {
      this.vy += this.cfg.gravity * dt;
      this.y += this.vy * dt;
      this.pose = POSE.JUMP;
      if (this.y >= FLOOR_Y) { this.y = FLOOR_Y; this.vy = 0; this.onGround = true; this.pose = POSE.IDLE; this.state = 'idle'; }
    }

    // Attacks (buffered, so a press slightly early still comes out).
    if (this.onGround || true) {
      if (pressBuffered(c.jab, nowMs)) { consumeBuffer(c.jab); this.startAttack('jab'); }
      else if (pressBuffered(c.kick, nowMs)) { consumeBuffer(c.kick); this.startAttack('kick'); }
      else if (pressBuffered(c.special, nowMs)) {
        consumeBuffer(c.special);
        if (this.meter >= METER.max) this.startAttack('special');
      }
    }
    this.idlePhase += dt;
    this.clampArena();
  }

  clampArena() {
    this.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, this.x));
  }

  // ---- drawing ----

  draw(ctx, effects) {
    const cfg = this.cfg;
    const color = cfg.color;
    ctx.save();
    ctx.translate(this.x, this.y);
    if (this.state === 'ko') ctx.rotate(-Math.PI / 2 * this.facing);
    ctx.scale(this.facing, 1);
    this.drawBody(ctx, { pose: this.pose, color, w: cfg.w, h: cfg.h, kind: this.kind, phase: this.idlePhase, walk: this.walkPhase });
    ctx.restore();
    // Special effect arcs, drawn in world space (not mirrored).
    if (this.attack && this.attack.name === 'special' && this.isAttackActive()) {
      if (this.kind === 'kaze') this.drawIaiSlash(ctx);
      else this.drawRocketUppercut(ctx);
    } else if (this.specialFx > 0 && this.kind === 'oni' && this.state !== 'attack') {
      this.drawShockwave(ctx, 1 - this.specialFx / 0.6);
    }
  }

  drawBody(ctx, body, ghost) {
    const { pose, color, kind } = body;
    const h = kind === 'oni' ? 170 : 150;
    const bob = pose === 'idle' ? Math.sin(body.phase * 2) * 2 : 0;
    ctx.save();
    ctx.translate(0, -bob);
    ctx.shadowColor = color;
    ctx.shadowBlur = ghost ? 0 : 18;
    ctx.fillStyle = ghost ? color : '#0a0a12';
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;

    if (pose === 'ko') {
      // Lying flat: drawn in the frame rotated 90 deg around the feet, so the
      // body's long axis runs along local y (horizontal in world space).
      ctx.beginPath(); ctx.ellipse(0, -40, 14, 55, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -108, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
      return;
    }

    const crouch = pose === 'block';
    const top = crouch ? -110 : -h;
    const lean = pose === 'hit' ? -8 : pose === 'jab' || pose === 'kick' ? 8 : 0;

    // Legs.
    ctx.beginPath();
    if (crouch) {
      ctx.moveTo(-6, -52); ctx.lineTo(-22, 0); ctx.lineTo(-12, 0); ctx.lineTo(2, -46);
      ctx.moveTo(6, -52); ctx.lineTo(24, 0); ctx.lineTo(14, 0); ctx.lineTo(10, -46);
    } else if (pose === 'jump') {
      ctx.moveTo(-6, -70); ctx.lineTo(-26, -18); ctx.lineTo(-14, -12); ctx.lineTo(0, -60);
      ctx.moveTo(6, -70); ctx.lineTo(26, -30); ctx.lineTo(16, -22); ctx.lineTo(8, -60);
    } else if (pose === 'walk') {
      const s = Math.sin(body.walk);
      ctx.moveTo(-6, -72); ctx.lineTo(-14 + s * 12, 0); ctx.lineTo(-4 + s * 12, 0); ctx.lineTo(2, -64);
      ctx.moveTo(6, -72); ctx.lineTo(16 - s * 12, 0); ctx.lineTo(6 - s * 12, 0); ctx.lineTo(10, -64);
    } else {
      ctx.moveTo(-8, -72); ctx.lineTo(-18, 0); ctx.lineTo(-8, 0); ctx.lineTo(0, -66);
      ctx.moveTo(8, -72); ctx.lineTo(20, 0); ctx.lineTo(10, 0); ctx.lineTo(12, -66);
    }
    ctx.fill(); ctx.stroke();

    // Torso.
    const torsoW = kind === 'oni' ? 46 : 34;
    ctx.beginPath();
    ctx.moveTo(-torsoW / 2 + lean, top + 34);
    ctx.lineTo(torsoW / 2 + lean, top + 34);
    ctx.lineTo(torsoW / 2 + 2 + lean, -70);
    ctx.lineTo(-torsoW / 2 + 2 + lean, -70);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    // Belt / sash.
    ctx.fillStyle = color;
    ctx.fillRect(-torsoW / 2 + lean, -78, torsoW, 6);
    ctx.fillStyle = ghost ? color : '#0a0a12';

    // Head.
    const hx = lean, hy = top + 14;
    ctx.beginPath(); ctx.arc(hx, hy, kind === 'oni' ? 17 : 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Eyes (glowing slits).
    ctx.fillStyle = color;
    ctx.fillRect(hx + 2, hy - 3, 8, 3);
    ctx.fillStyle = ghost ? color : '#0a0a12';

    if (kind === 'kaze') {
      // Headband tails + flowing scarf.
      const wave = Math.sin(body.phase * 5) * 6;
      ctx.strokeStyle = color; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(hx - 8, hy - 6);
      ctx.quadraticCurveTo(hx - 34, hy - 2 + wave, hx - 58, hy + 8 + wave);
      ctx.stroke();
      ctx.lineWidth = 2.5;
      // Katana on the back.
      ctx.strokeStyle = '#cfe8ff'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(hx - 10, top + 40); ctx.lineTo(hx + 16, top - 6); ctx.stroke();
      ctx.strokeStyle = color; ctx.lineWidth = 2.5;
    } else {
      // Oni horns.
      ctx.beginPath();
      ctx.moveTo(hx - 12, hy - 10); ctx.quadraticCurveTo(hx - 26, hy - 34, hx - 14, hy - 38);
      ctx.quadraticCurveTo(hx - 12, hy - 24, hx - 4, hy - 14); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(hx + 12, hy - 10); ctx.quadraticCurveTo(hx + 26, hy - 34, hx + 14, hy - 38);
      ctx.quadraticCurveTo(hx + 12, hy - 24, hx + 4, hy - 14); ctx.closePath(); ctx.fill(); ctx.stroke();
      // Shoulder armor.
      ctx.beginPath(); ctx.arc(-torsoW / 2 + lean, top + 40, 12, Math.PI / 2, Math.PI * 1.5); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(torsoW / 2 + lean, top + 40, 12, -Math.PI / 2, Math.PI / 2); ctx.fill(); ctx.stroke();
    }

    // Arms / weapon by pose.
    ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.lineCap = 'round';
    if (pose === 'jab') {
      ctx.beginPath(); ctx.moveTo(8 + lean, top + 52); ctx.lineTo(66, top + 52); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-8, top + 52); ctx.lineTo(-20, top + 78); ctx.stroke();
    } else if (pose === 'kick') {
      ctx.beginPath(); ctx.moveTo(8 + lean, top + 52); ctx.lineTo(30, top + 66); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-8, top + 52); ctx.lineTo(-22, top + 80); ctx.stroke();
      // Extended leg (drawn separately in world space below via leg line).
      ctx.beginPath(); ctx.moveTo(10, -70); ctx.lineTo(96, -52); ctx.lineTo(96, -40); ctx.lineTo(8, -58); ctx.closePath();
      ctx.fillStyle = ghost ? color : '#0a0a12'; ctx.fill(); ctx.stroke();
    } else if (pose === 'special' && kind === 'kaze') {
      ctx.beginPath(); ctx.moveTo(8 + lean, top + 52); ctx.lineTo(58, top + 30); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-8, top + 52); ctx.lineTo(-18, top + 84); ctx.stroke();
    } else if (pose === 'special' && kind === 'oni') {
      ctx.beginPath(); ctx.moveTo(10 + lean, top + 52); ctx.lineTo(34, top - 6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-8, top + 52); ctx.lineTo(-24, top + 80); ctx.stroke();
    } else if (pose === 'block') {
      ctx.beginPath(); ctx.moveTo(8, top + 52); ctx.lineTo(26, top + 66); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-8, top + 52); ctx.lineTo(-26, top + 66); ctx.stroke();
      // Block guard shimmer.
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(30, top + 70, 26, -Math.PI / 2, Math.PI / 2); ctx.stroke();
    } else if (pose === 'hit') {
      ctx.beginPath(); ctx.moveTo(8 + lean, top + 52); ctx.lineTo(30, top + 30); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-8, top + 52); ctx.lineTo(-28, top + 30); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(8 + lean, top + 52); ctx.lineTo(20, top + 82); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-8, top + 52); ctx.lineTo(-18, top + 82); ctx.stroke();
    }
    ctx.restore();
  }

  drawIaiSlash(ctx) {
    // Giant curving cyan blade arc sweeping across the screen.
    const progress = this.attack ? (this.attack.frame - this.attack.def.startup) / this.attack.def.active : 0.5;
    const dir = this.facing;
    const baseX = this.x + dir * 40;
    const sweep = progress * 520;
    ctx.save();
    ctx.shadowColor = '#22d3ee';
    ctx.shadowBlur = 26;
    ctx.strokeStyle = '#a5f3fc';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    const startX = baseX;
    const endX = baseX + dir * sweep;
    const midX = (startX + endX) / 2;
    const arcY = this.y - 150 - Math.sin(progress * Math.PI) * 60;
    ctx.moveTo(startX, this.y - 120);
    ctx.quadraticCurveTo(midX, arcY - 90, endX, this.y - 130);
    ctx.stroke();
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(startX, this.y - 100);
    ctx.quadraticCurveTo(midX, arcY - 60, endX, this.y - 110);
    ctx.stroke();
    // Afterimage trail.
    ctx.globalAlpha = 0.35;
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.moveTo(startX - dir * 60, this.y - 90);
    ctx.quadraticCurveTo(midX - dir * 40, arcY - 40, endX - dir * 80, this.y - 100);
    ctx.stroke();
    ctx.restore();
  }

  drawRocketUppercut(ctx) {
    const progress = this.attack ? (this.attack.frame - this.attack.def.startup) / this.attack.def.active : 0.5;
    const cx = this.x + this.facing * 90;
    const cy = this.y - 260;
    ctx.save();
    ctx.shadowColor = '#ff00ff';
    ctx.shadowBlur = 26;
    // Rocket flame column.
    const flame = ctx.createLinearGradient(cx, cy + 140, cx, cy - 60);
    flame.addColorStop(0, '#fde047');
    flame.addColorStop(0.5, '#ff7a00');
    flame.addColorStop(1, '#ff00ff');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(cx - 26, cy + 140);
    ctx.quadraticCurveTo(cx - 40, cy + 40, cx, cy - 60 - progress * 40);
    ctx.quadraticCurveTo(cx + 40, cy + 40, cx + 26, cy + 140);
    ctx.closePath(); ctx.fill();
    // Shockwave ring.
    const r = 30 + progress * 200;
    ctx.globalAlpha = 1 - progress * 0.7;
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(cx, this.y - 40, r, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#ff00ff';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(cx, this.y - 40, r * 0.75, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  drawShockwave(ctx, progress) {
    const cx = this.x + this.facing * 90;
    const r = 30 + progress * 200;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - progress);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(cx, this.y - 40, r, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
}
