import { STAGE } from '../config.js';
import { makeRandom } from '../math.js';
import { collideParticleWithBody } from './collision.js';

let particleSerial = 1;
const random = makeRandom(734021);

const GRANULAR = new Set(['water', 'oil', 'sand']);
const BEHAVIOR = {
  water: { gravity: 1, drag: 0.992, rise: 0, wander: 2, radius: 4.2, life: 12 },
  oil: { gravity: 0.96, drag: 0.989, rise: 0, wander: 1, radius: 3.9, life: 11 },
  sand: { gravity: 1, drag: 0.986, rise: 0, wander: 0, radius: 3.3, life: 14 },
  fire: { gravity: -0.08, drag: 0.965, rise: 155, wander: 27, radius: 4.8, life: 1.15 },
  smoke: { gravity: -0.12, drag: 0.972, rise: 95, wander: 19, radius: 5.2, life: 3.7 },
  steam: { gravity: -0.16, drag: 0.97, rise: 220, wander: 32, radius: 5.6, life: 2.8 },
  spark: { gravity: 0.58, drag: 0.985, rise: 0, wander: 10, radius: 2.1, life: 1.2 },
  debris: { gravity: 1, drag: 0.992, rise: 0, wander: 0, radius: 3.1, life: 7 },
  dust: { gravity: 0.45, drag: 0.978, rise: 4, wander: 8, radius: 5.4, life: 5 },
};

export class FoundryParticle {
  constructor(type, x, y, vx = 0, vy = 0, options = {}) {
    const behavior = BEHAVIOR[type] ?? BEHAVIOR.debris;
    this.id = particleSerial++;
    this.type = type;
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.r = options.r ?? behavior.radius;
    this.life = options.life ?? behavior.life;
    this.maxLife = this.life;
    this.mass = options.mass ?? 1;
    this.seed = options.seed ?? random() * 1000;
    this.dead = false;
  }
}

export class ParticleField {
  constructor() {
    this.particles = [];
    this.spawned = {};
  }

  clear() {
    this.particles.length = 0;
    this.spawned = {};
  }

  spawn(type, x, y, vx = 0, vy = 0, options = {}) {
    if (this.particles.length >= STAGE.maxParticles) {
      const index = this.particles.findIndex((p) => p.type !== 'debris');
      if (index >= 0) this.particles.splice(index, 1);
      else this.particles.shift();
    }
    const particle = new FoundryParticle(type, x, y, vx, vy, options);
    this.particles.push(particle);
    this.spawned[type] = (this.spawned[type] ?? 0) + 1;
    return particle;
  }

  burst(type, x, y, count, speed = 100, spread = Math.PI * 2, angle = 0, options = {}) {
    for (let i = 0; i < count; i++) {
      const a = angle + (random() - 0.5) * spread;
      const velocity = speed * (0.35 + random() * 0.95);
      this.spawn(
        type,
        x + (random() - 0.5) * 8,
        y + (random() - 0.5) * 8,
        Math.cos(a) * velocity,
        Math.sin(a) * velocity,
        options,
      );
    }
  }

  step(dt, world) {
    this.integrate(dt, world);
    this.solveGranularPairs(dt);
    this.collideWithBodies(dt, world);
    this.particles = this.particles.filter((p) => !p.dead && p.life > 0 && p.x > -220 && p.x < 1600 && p.y < 990);
  }

  integrate(dt, world) {
    for (const p of this.particles) {
      p.life -= dt;
      if (p.life <= 0) {
        p.dead = true;
        continue;
      }
      const behavior = BEHAVIOR[p.type] ?? BEHAVIOR.debris;
      p.vy += world.gravity * behavior.gravity * dt;
      if (behavior.rise) p.vy -= behavior.rise * dt;
      p.vx += Math.sin(p.seed + p.life * 5.9) * behavior.wander * dt;
      const drag = Math.pow(behavior.drag, dt * 60);
      p.vx *= drag;
      p.vy *= drag;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.type === 'fire' && random() < dt * 2.4) {
        this.spawn('smoke', p.x, p.y - 3, p.vx * 0.14 + (random() - 0.5) * 16, p.vy * 0.1 - 26, { life: 2.9 });
      }
    }
  }

  solveGranularPairs(dt) {
    const cell = 18;
    const grid = new Map();
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!GRANULAR.has(p.type) || p.dead) continue;
      const key = `${Math.floor(p.x / cell)},${Math.floor(p.y / cell)}`;
      if (!grid.has(key)) grid.set(key, []);
      grid.get(key).push(i);
    }
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!GRANULAR.has(p.type) || p.dead) continue;
      const cx = Math.floor(p.x / cell);
      const cy = Math.floor(p.y / cell);
      for (let gx = cx - 1; gx <= cx + 1; gx++) {
        for (let gy = cy - 1; gy <= cy + 1; gy++) {
          const bucket = grid.get(`${gx},${gy}`);
          if (!bucket) continue;
          for (const j of bucket) {
            if (j <= i) continue;
            const q = this.particles[j];
            if (!q.dead) this.separatePair(p, q, dt);
          }
        }
      }
    }
  }

  separatePair(p, q, dt) {
    const dx = q.x - p.x;
    const dy = q.y - p.y;
    const target = (p.r + q.r) * (p.type === 'water' && q.type === 'water' ? 1.04 : 0.92);
    const d2 = dx * dx + dy * dy;
    if (d2 >= target * target || d2 < 1e-8) return;
    const d = Math.sqrt(d2);
    const nx = dx / d;
    const ny = dy / d;
    const overlap = (target - d) * 0.5;
    const liquid = p.type === 'water' || q.type === 'water' || p.type === 'oil' || q.type === 'oil';
    const pressure = liquid ? 0.34 : 0.53;
    p.x -= nx * overlap * pressure;
    p.y -= ny * overlap * pressure;
    q.x += nx * overlap * pressure;
    q.y += ny * overlap * pressure;
    const rvx = q.vx - p.vx;
    const rvy = q.vy - p.vy;
    const closing = rvx * nx + rvy * ny;
    if (closing < 0) {
      const impulse = -closing * (liquid ? 0.18 : 0.37);
      p.vx -= nx * impulse;
      p.vy -= ny * impulse;
      q.vx += nx * impulse;
      q.vy += ny * impulse;
    }
    if (!liquid) {
      const tx = -ny;
      const ty = nx;
      const shear = (rvx * tx + rvy * ty) * 0.08;
      p.vx += tx * shear;
      p.vy += ty * shear;
      q.vx -= tx * shear;
      q.vy -= ty * shear;
    }
  }

  collideWithBodies(dt, world) {
    for (const p of this.particles) {
      if (p.dead || p.type === 'smoke' || p.type === 'steam' || p.type === 'dust') continue;
      for (const body of world.bodies) {
        if (body.ghost) continue;
        const broad = body.boundingRadius + p.r + 2;
        const dx = p.x - body.x;
        const dy = p.y - body.y;
        if (dx * dx + dy * dy > broad * broad) continue;
        const hit = collideParticleWithBody(p.x, p.y, p.r, body);
        if (!hit) continue;
        p.x += hit.nx * hit.penetration;
        p.y += hit.ny * hit.penetration;
        const normalSpeed = p.vx * hit.nx + p.vy * hit.ny;
        if (normalSpeed < 0) {
          const bounce = p.type === 'water' || p.type === 'oil' ? 0.08 : p.type === 'sand' ? 0.18 : 0.35;
          p.vx -= (1 + bounce) * normalSpeed * hit.nx;
          p.vy -= (1 + bounce) * normalSpeed * hit.ny;
          const tx = -hit.ny;
          const ty = hit.nx;
          const tangent = p.vx * tx + p.vy * ty;
          const friction = p.type === 'sand' ? 0.33 : 0.08;
          p.vx -= tangent * friction * tx;
          p.vy -= tangent * friction * ty;
          if (!body.fixed) body.applyImpulse(-hit.nx * normalSpeed * p.mass * 0.018, -hit.ny * normalSpeed * p.mass * 0.018, hit.px - body.x, hit.py - body.y);
        }
        if (p.type === 'water') {
          body.wetness = Math.min(1.8, body.wetness + dt * 5.8);
          body.heat = Math.max(0, body.heat - dt * 3.5);
        } else if (p.type === 'fire' || p.type === 'spark') {
          body.heat = Math.min(3, body.heat + dt * (p.type === 'fire' ? 2.2 : 0.8));
        } else if (p.type === 'oil') {
          body.wetness = Math.min(1.2, body.wetness + dt * 1.5);
        }
        break;
      }
    }
  }
}

export function resetParticleSerial() {
  particleSerial = 1;
}
