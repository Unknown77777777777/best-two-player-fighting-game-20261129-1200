// effects.js — particles, hit sparks, screen shake, hitstop, slow-mo, afterimages.
// One job: every juice effect, reused arrays, at most 150 particles on screen.

export const MAX_PARTICLES = 150;

export class Effects {
  constructor() {
    this.particles = [];
    this.sparks = [];
    this.afterimages = [];
    this.shakeAmp = 0;
    this.shakeTime = 0;
    this.hitstopFrames = 0;
    this.timescale = 1;
    this.slowmoTime = 0;
  }

  addShake(amp) {
    this.shakeAmp = Math.max(this.shakeAmp, amp);
    this.shakeTime = 0.3;
  }

  addHitstop(frames) {
    this.hitstopFrames = Math.max(this.hitstopFrames, frames);
  }

  startSlowmo(duration) {
    this.timescale = 0.25;
    this.slowmoTime = duration;
  }

  spawnSpark(x, y, color) {
    const n = 8 + Math.floor(Math.random() * 7);
    for (let i = 0; i < n; i++) {
      if (this.particles.length >= MAX_PARTICLES) return;
      const a = Math.random() * Math.PI * 2;
      const sp = 180 + Math.random() * 380;
      this.particles.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60,
        life: 0.25, maxLife: 0.25, size: 2 + Math.random() * 3,
        color: Math.random() < 0.5 ? '#fde047' : (color || '#ffffff'),
      });
    }
    this.sparks.push({ x, y, life: 0.25, maxLife: 0.25 });
  }

  spawnBurst(x, y, color, count, speed) {
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= MAX_PARTICLES) return;
      const a = Math.random() * Math.PI * 2;
      const sp = (speed || 300) * (0.4 + Math.random() * 0.8);
      this.particles.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: 0.5, maxLife: 0.5, size: 2 + Math.random() * 4, color,
      });
    }
  }

  addAfterimage(x, y, pose, facing, color, w, h) {
    this.afterimages.push({ x, y, pose, facing, color, w, h, life: 0.22, maxLife: 0.22 });
    if (this.afterimages.length > 12) this.afterimages.shift();
  }

  update(dt) {
    if (this.hitstopFrames > 0) this.hitstopFrames--;
    if (this.slowmoTime > 0) {
      this.slowmoTime -= dt;
      if (this.slowmoTime <= 0) this.timescale = 1;
    }
    if (this.shakeTime > 0) {
      this.shakeTime -= dt;
      if (this.shakeTime <= 0) this.shakeAmp = 0;
    }
    for (const p of this.particles) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 500 * dt; p.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const s of this.sparks) s.life -= dt;
    this.sparks = this.sparks.filter((s) => s.life > 0);
    for (const a of this.afterimages) a.life -= dt;
    this.afterimages = this.afterimages.filter((a) => a.life > 0);
  }

  shakeOffset() {
    if (this.shakeAmp <= 0) return { x: 0, y: 0 };
    const k = this.shakeTime / 0.3;
    return {
      x: (Math.random() * 2 - 1) * this.shakeAmp * k,
      y: (Math.random() * 2 - 1) * this.shakeAmp * k,
    };
  }

  drawParticles(ctx) {
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
    for (const s of this.sparks) {
      const k = s.life / s.maxLife;
      ctx.strokeStyle = '#ffffff';
      ctx.globalAlpha = k;
      ctx.lineWidth = 2;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + 0.3;
        const r1 = 6, r2 = 6 + 26 * k;
        ctx.beginPath();
        ctx.moveTo(s.x + Math.cos(a) * r1, s.y + Math.sin(a) * r1);
        ctx.lineTo(s.x + Math.cos(a) * r2, s.y + Math.sin(a) * r2);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  drawAfterimages(ctx, drawFighterBody) {
    for (const a of this.afterimages) {
      ctx.globalAlpha = (a.life / a.maxLife) * 0.45;
      drawFighterBody(ctx, a, true);
    }
    ctx.globalAlpha = 1;
  }
}
