import { clamp, makeRandom } from '../math.js';
import { FoundryBody } from '../physics/body.js';

const random = makeRandom(918347);

export function updateCombustion(world, dt) {
  for (const body of [...world.bodies]) {
    const flammable = body.material.flammability > 0;
    const cooling = body.wetness * 1.9 + body.material.heatCapacity * 0.06;
    body.heat = Math.max(0, body.heat - cooling * dt * 0.22);
    if (!body.burning && flammable && body.heat > 0.76 + body.material.flammability * 0.35) igniteBody(world, body, 'heat');
    if (!body.burning) continue;
    body.char = Math.min(1.7, body.char + dt * 0.105 * body.material.flammability);
    body.heat = Math.min(3.2, body.heat + dt * 0.34);
    body.integrity -= dt * 0.018 * body.material.flammability;
    if (random() < dt * (10 + body.material.flammability * 15)) {
      const lx = (random() - 0.5) * (body.shape === 'rect' ? body.w : body.r * 1.4);
      const ly = (random() - 0.5) * (body.shape === 'rect' ? body.h : body.r * 1.4);
      const p = body.localToWorld(lx, ly);
      world.particles.spawn('fire', p.x, p.y, (random() - 0.5) * 28, -48 - random() * 42, { life: 0.95 });
    }
    for (const other of world.bodies) {
      if (other === body || other.material.flammability <= 0) continue;
      const reach = body.boundingRadius + other.boundingRadius + 30;
      const dx = other.x - body.x;
      const dy = other.y - body.y;
      if (dx * dx + dy * dy < reach * reach) other.heat = Math.min(3, other.heat + dt * body.material.flammability * 0.5);
    }
    if (body.char > 1.18 || body.integrity <= 0.02) {
      if ((body.shape === 'rect' && Math.min(body.w, body.h) > 12) || body.crate) fractureBody(world, body, 'burnout');
      else world.removeBody(body);
    }
  }
  quenchFlameParticles(world, dt);
  heatOilParticles(world, dt);
}

export function igniteBody(world, body, cause = 'flame') {
  if (body.burning || body.material.flammability <= 0) return;
  body.burning = true;
  body.heat = Math.max(body.heat, 1.2);
  world.events.push({ type: 'ignite', x: body.x, y: body.y, body, cause });
  world.particles.burst('fire', body.x, body.y, 7, 80, Math.PI * 2, -Math.PI / 2, { life: 0.7 });
}

function quenchFlameParticles(world, dt) {
  const particles = world.particles.particles;
  for (const flame of particles) {
    if ((flame.type !== 'fire' && flame.type !== 'spark') || flame.dead) continue;
    for (const water of particles) {
      if (water.type !== 'water' || water.dead) continue;
      const dx = water.x - flame.x;
      const dy = water.y - flame.y;
      if (dx * dx + dy * dy > 324) continue;
      flame.dead = true;
      water.dead = true;
      world.stats.steam += 1;
      world.particles.spawn('steam', flame.x, flame.y, (water.vx + flame.vx) * 0.08, -70 - random() * 55, { life: 2.5 });
      break;
    }
  }
}

function heatOilParticles(world, dt) {
  const particles = world.particles.particles;
  for (const oil of particles) {
    if (oil.type !== 'oil' || oil.dead) continue;
    for (const flame of particles) {
      if ((flame.type !== 'fire' && flame.type !== 'spark') || flame.dead) continue;
      const dx = flame.x - oil.x;
      const dy = flame.y - oil.y;
      if (dx * dx + dy * dy > 120) continue;
      oil.type = 'fire';
      oil.life = Math.min(oil.life, 1.1);
      oil.vy -= 50;
      break;
    }
  }
}

export function processStructuralDamage(world, dt) {
  const doomed = [];
  for (const body of world.bodies) {
    if (body.fixed || body.ghost) continue;
    const impact = body.lastImpact;
    if (impact > body.material.strength * 0.32) {
      const severity = impact / Math.max(1, body.material.strength);
      body.crack = Math.min(3, body.crack + severity * dt * 9);
      body.integrity -= severity * dt * (body.material.brittle ? 2.4 : 0.9);
      if (body.material.brittle && severity > 0.7) body.integrity -= 0.08;
      if (body.bomb && severity > 1.3 && body.fuse < 0) body.fuse = 0.16 + random() * 0.28;
    }
    if (body.integrity <= 0 || body.crack >= (body.material.brittle ? 1.2 : 2.7)) doomed.push(body);
  }
  for (const body of doomed) {
    if (world.bodies.includes(body)) fractureBody(world, body, 'impact');
  }
}

export function fractureBody(world, body, reason = 'impact') {
  if (!world.bodies.includes(body)) return [];
  if (body.bomb) {
    body.fuse = Math.min(body.fuse < 0 ? 0.03 : body.fuse, 0.03);
    return [];
  }
  if (body.sandbag) {
    world.removeBody(body);
    world.particles.burst('sand', body.x, body.y, 34, 105, Math.PI * 2, -Math.PI / 2, { life: 13 });
    world.events.push({ type: 'shatter', x: body.x, y: body.y, body, reason });
    return [];
  }
  const pieces = [];
  const speed = Math.hypot(body.vx, body.vy);
  const canSplit = body.generation < 2 && body.shape === 'rect' && Math.max(body.w, body.h) > 28 && Math.min(body.w, body.h) > 7;
  world.removeBody(body);
  world.events.push({ type: body.material.brittle ? 'shatter' : 'fracture', x: body.x, y: body.y, body, reason });
  const debrisType = body.material.brittle ? 'spark' : 'debris';
  world.particles.burst(debrisType, body.x, body.y, body.material.brittle ? 20 : 10, 130 + speed * 0.2, Math.PI * 2, 0, { life: body.material.brittle ? 1.4 : 5.5 });
  if (body.material.brittle) world.particles.burst('debris', body.x, body.y, 16, 180, Math.PI * 2, 0, { life: 5 });
  if (!canSplit) return pieces;
  const horizontal = body.w >= body.h;
  const count = body.material.brittle ? 3 : horizontal && body.w > body.h * 2.2 ? 3 : 2;
  for (let i = 0; i < count; i++) {
    const fraction = (i - (count - 1) / 2);
    const childW = horizontal ? body.w / count * 0.9 : body.w;
    const childH = horizontal ? body.h : body.h / count * 0.9;
    const offsetX = horizontal ? fraction * body.w / count * 0.92 : 0;
    const offsetY = horizontal ? 0 : fraction * body.h / count * 0.92;
    const p = body.localToWorld(offsetX, offsetY);
    const piece = new FoundryBody({
      material: body.materialKey,
      shape: 'rect',
      x: p.x,
      y: p.y,
      w: childW,
      h: childH,
      angle: body.angle + (random() - 0.5) * 0.12,
      vx: body.vx + (random() - 0.5) * 70,
      vy: body.vy - 20 - random() * 70,
      av: body.av + (random() - 0.5) * 4,
      tags: [...body.tags],
      generation: body.generation + 1,
      heat: body.heat,
      crack: body.crack * 0.35,
      integrity: 0.72,
      crate: body.crate && count === 2,
    });
    world.addBody(piece);
    pieces.push(piece);
  }
  for (const joint of world.joints) {
    if (joint.bodyA === body || joint.bodyB === body) joint.cut(world, 'fracture');
  }
  for (const other of world.bodies) {
    if (pieces.includes(other) || other.materialKey !== body.materialKey) continue;
    const d = Math.hypot(other.x - body.x, other.y - body.y);
    if (d < body.boundingRadius + other.boundingRadius + 38) other.crack = Math.min(3, other.crack + 0.32);
  }
  return pieces;
}
