// input.js — keyboard state for two players on one keyboard.
// One job: keys object (keydown true / keyup false), short input buffer, double-tap dash.
// Never relies on keydown repeat; e.repeat is ignored; arrows and Space are preventDefaulted.

export const keys = {};

const BUFFER_MS = 120;
const DOUBLE_TAP_MS = 280;

// Buffered presses: { code, time } — an attack pressed slightly early still comes out.
const buffer = [];
let lastTap = {};

export function isDown(code) {
  return !!keys[code];
}

export function pressBuffered(code, nowMs) {
  for (const b of buffer) {
    if (b.code === code && nowMs - b.time <= BUFFER_MS) return true;
  }
  return false;
}

export function consumeBuffer(code) {
  for (let i = 0; i < buffer.length; i++) {
    if (buffer[i].code === code) { buffer.splice(i, 1); return true; }
  }
  return false;
}

export function pruneBuffer(nowMs) {
  while (buffer.length && nowMs - buffer[0].time > BUFFER_MS) buffer.shift();
}

// Returns true when this keydown is the second tap of a quick double-tap (dash).
export function doubleTapped(code, nowMs) {
  const prev = lastTap[code] || 0;
  lastTap[code] = nowMs;
  return nowMs - prev <= DOUBLE_TAP_MS && nowMs - prev > 30;
}

// Double-tap dash queue: set on keydown (not per frame), consumed by fighters.
const dashTaps = new Set();
export function queueDashTap(code) {
  dashTaps.add(code);
}
export function consumeDashTap(code) {
  if (dashTaps.has(code)) { dashTaps.delete(code); return true; }
  return false;
}

export const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
  jab: 'KeyF', kick: 'KeyG', special: 'KeyH', dash: 'ShiftLeft',
};
export const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
  jab: 'KeyJ', kick: 'KeyK', special: 'KeyL', dash: 'ShiftRight',
};

const PREVENT_DEFAULT = new Set([
  'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space',
]);

export function installInput(onAnyKey) {
  window.addEventListener('keydown', (e) => {
    if (PREVENT_DEFAULT.has(e.code)) e.preventDefault();
    if (e.repeat) return;
    keys[e.code] = true;
    const now = performance.now();
    buffer.push({ code: e.code, time: now });
    if (buffer.length > 24) buffer.shift();
    if (doubleTapped(e.code, now)) queueDashTap(e.code);
    if (onAnyKey) onAnyKey(e.code, now);
  });
  window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
  });
  window.addEventListener('blur', () => {
    for (const k of Object.keys(keys)) keys[k] = false;
  });
}
