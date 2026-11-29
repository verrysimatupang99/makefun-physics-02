export const TAU = Math.PI * 2;

export function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function dot(ax, ay, bx, by) {
  return ax * bx + ay * by;
}

export function rotate(x, y, angle) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return { x: x * c - y * s, y: x * s + y * c };
}

export function normalize(x, y) {
  const length = Math.hypot(x, y);
  if (length < 1e-9) return { x: 0, y: 0, length: 0 };
  return { x: x / length, y: y / length, length };
}

export function cross(ax, ay, bx, by) {
  return ax * by - ay * bx;
}

export function hash01(seed) {
  let x = Math.imul(seed | 0, 0x9e3779b1) ^ 0x85ebca6b;
  x ^= x >>> 13;
  x = Math.imul(x, 0xc2b2ae35);
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}

export function makeRandom(seed = 1) {
  let state = seed >>> 0 || 1;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function pointInRect(x, y, rx, ry, rw, rh) {
  return x >= rx && x <= rx + rw && y >= ry && y <= ry + rh;
}

export function distanceToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const lengthSq = dx * dx + dy * dy || 1;
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / lengthSq, 0, 1);
  const x = ax + dx * t;
  const y = ay + dy * t;
  return Math.hypot(px - x, py - y);
}

export function snap(value, increment) {
  return Math.round(value / increment) * increment;
}
