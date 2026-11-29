import { clamp, dot, normalize, rotate } from '../math.js';

export function detectCollision(a, b) {
  if (a.fixed && b.fixed) return null;
  const reach = a.boundingRadius + b.boundingRadius + 1;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  if (dx * dx + dy * dy > reach * reach) return null;
  if (a.shape === 'circle' && b.shape === 'circle') return circleCircle(a, b);
  if (a.shape === 'rect' && b.shape === 'rect') return rectRect(a, b);
  if (a.shape === 'circle') return circleRect(a, b);
  return rectCircle(a, b);
}

function circleCircle(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const radii = a.r + b.r;
  const d2 = dx * dx + dy * dy;
  if (d2 >= radii * radii) return null;
  const d = Math.sqrt(d2) || 0.0001;
  const nx = dx / d;
  const ny = dy / d;
  const overlap = radii - d;
  return {
    a, b, nx, ny, penetration: overlap,
    px: a.x + nx * (a.r - overlap * 0.5),
    py: a.y + ny * (a.r - overlap * 0.5),
  };
}

function axesOf(body) {
  const c = Math.cos(body.angle);
  const s = Math.sin(body.angle);
  return [{ x: c, y: s }, { x: -s, y: c }];
}

function projection(vertices, x, y) {
  let min = Infinity;
  let max = -Infinity;
  for (const p of vertices) {
    const value = dot(p.x, p.y, x, y);
    min = Math.min(min, value);
    max = Math.max(max, value);
  }
  return { min, max };
}

function rectRect(a, b) {
  const vertsA = a.vertices();
  const vertsB = b.vertices();
  let overlap = Infinity;
  let axis = null;
  for (const raw of [...axesOf(a), ...axesOf(b)]) {
    const n = normalize(raw.x, raw.y);
    const pa = projection(vertsA, n.x, n.y);
    const pb = projection(vertsB, n.x, n.y);
    const amount = Math.min(pa.max, pb.max) - Math.max(pa.min, pb.min);
    if (amount <= 0) return null;
    if (amount < overlap) {
      overlap = amount;
      axis = { x: n.x, y: n.y };
    }
  }
  if (dot(b.x - a.x, b.y - a.y, axis.x, axis.y) < 0) {
    axis.x *= -1;
    axis.y *= -1;
  }
  const touching = [];
  for (const p of vertsA) if (b.containsPoint(p.x, p.y, 0.7)) touching.push(p);
  for (const p of vertsB) if (a.containsPoint(p.x, p.y, 0.7)) touching.push(p);
  let px = (a.x + b.x) * 0.5;
  let py = (a.y + b.y) * 0.5;
  if (touching.length) {
    px = touching.reduce((sum, p) => sum + p.x, 0) / touching.length;
    py = touching.reduce((sum, p) => sum + p.y, 0) / touching.length;
  }
  return { a, b, nx: axis.x, ny: axis.y, penetration: overlap, px, py };
}

function localDirectionToWorld(body, x, y) {
  const p = rotate(x, y, body.angle);
  return p;
}

function circleRect(circle, rect) {
  const local = rect.worldToLocal(circle.x, circle.y);
  const hw = rect.w / 2;
  const hh = rect.h / 2;
  const qx = clamp(local.x, -hw, hw);
  const qy = clamp(local.y, -hh, hh);
  let ox = local.x - qx;
  let oy = local.y - qy;
  const outside2 = ox * ox + oy * oy;
  let penetration;
  if (outside2 > circle.r * circle.r) return null;
  if (outside2 < 1e-9) {
    const gapX = hw - Math.abs(local.x);
    const gapY = hh - Math.abs(local.y);
    if (gapX < gapY) {
      ox = local.x >= 0 ? 1 : -1;
      oy = 0;
      penetration = circle.r + gapX;
    } else {
      ox = 0;
      oy = local.y >= 0 ? 1 : -1;
      penetration = circle.r + gapY;
    }
  } else {
    const outside = Math.sqrt(outside2);
    ox /= outside;
    oy /= outside;
    penetration = circle.r - outside;
  }
  const rectToCircle = localDirectionToWorld(rect, ox, oy);
  const closest = rect.localToWorld(qx, qy);
  return {
    a: circle, b: rect,
    nx: -rectToCircle.x,
    ny: -rectToCircle.y,
    penetration,
    px: closest.x,
    py: closest.y,
  };
}

function rectCircle(rect, circle) {
  const contact = circleRect(circle, rect);
  if (!contact) return null;
  return {
    a: rect, b: circle,
    nx: -contact.nx,
    ny: -contact.ny,
    penetration: contact.penetration,
    px: contact.px,
    py: contact.py,
  };
}

export function collideParticleWithBody(px, py, radius, body) {
  if (body.shape === 'circle') {
    const dx = px - body.x;
    const dy = py - body.y;
    const d = Math.hypot(dx, dy) || 0.0001;
    const penetration = radius + body.r - d;
    if (penetration <= 0) return null;
    return {
      nx: dx / d,
      ny: dy / d,
      penetration,
      px: body.x + dx / d * body.r,
      py: body.y + dy / d * body.r,
    };
  }
  const local = body.worldToLocal(px, py);
  const hw = body.w / 2;
  const hh = body.h / 2;
  const qx = clamp(local.x, -hw, hw);
  const qy = clamp(local.y, -hh, hh);
  let ox = local.x - qx;
  let oy = local.y - qy;
  const d2 = ox * ox + oy * oy;
  if (d2 > radius * radius) return null;
  let penetration;
  if (d2 < 1e-9) {
    const gapX = hw - Math.abs(local.x);
    const gapY = hh - Math.abs(local.y);
    if (gapX < gapY) {
      ox = local.x >= 0 ? 1 : -1;
      oy = 0;
      penetration = radius + gapX;
    } else {
      ox = 0;
      oy = local.y >= 0 ? 1 : -1;
      penetration = radius + gapY;
    }
  } else {
    const d = Math.sqrt(d2);
    ox /= d;
    oy /= d;
    penetration = radius - d;
  }
  const n = localDirectionToWorld(body, ox, oy);
  const closest = body.localToWorld(qx, qy);
  return { nx: n.x, ny: n.y, penetration, px: closest.x, py: closest.y };
}
