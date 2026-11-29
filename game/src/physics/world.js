import { STAGE } from '../config.js';
import { clamp, dot, normalize } from '../math.js';
import { FoundryBody, resetBodySerial } from './body.js';
import { detectCollision } from './collision.js';
import { ParticleField, resetParticleSerial } from './particles.js';
import { resetLinkageSerial } from './joints.js';
import { updateBuoyancy, updateMachines, updateMagnetism } from '../systems/machines.js';
import { processStructuralDamage, updateCombustion } from '../systems/fireDamage.js';

export class PhysicsWorld {
  constructor() {
    this.gravity = STAGE.gravity;
    this.time = 0;
    this.bodies = [];
    this.joints = [];
    this.fluidZones = [];
    this.effects = [];
    this.events = [];
    this.particles = new ParticleField();
    this.shake = 0;
    this.seed = 1;
    this.stats = this.blankStats();
  }

  blankStats() {
    return {
      collisions: 0,
      fractures: 0,
      snaps: 0,
      explosions: 0,
      steam: 0,
      ignitions: 0,
      peakTension: 0,
      destroyedTags: new Map(),
    };
  }

  clear(seed = 1) {
    resetBodySerial();
    resetParticleSerial();
    resetLinkageSerial();
    this.bodies.length = 0;
    this.joints.length = 0;
    this.fluidZones.length = 0;
    this.effects.length = 0;
    this.events.length = 0;
    this.particles.clear();
    this.time = 0;
    this.shake = 0;
    this.seed = seed;
    this.stats = this.blankStats();
  }

  addBody(options) {
    if (this.bodies.length >= STAGE.maxBodies) {
      const index = this.bodies.findIndex((body) => !body.fixed && !body.tags.has('essential'));
      if (index >= 0) this.removeBody(this.bodies[index]);
    }
    const body = options instanceof FoundryBody ? options : new FoundryBody(options);
    this.bodies.push(body);
    return body;
  }

  addRect(material, x, y, w, h, options = {}) {
    return this.addBody({ ...options, material, shape: 'rect', x, y, w, h });
  }

  addCircle(material, x, y, r, options = {}) {
    return this.addBody({ ...options, material, shape: 'circle', x, y, r });
  }

  addFluidZone(x, y, w, h, options = {}) {
    const zone = { x, y, w, h, visual: options.visual !== false, label: options.label ?? 'basin' };
    this.fluidZones.push(zone);
    if (options.fill !== false) {
      const spacing = options.spacing ?? 17;
      const nx = Math.max(1, Math.floor((w - 18) / spacing));
      const ny = Math.max(1, Math.floor((h - 14) / spacing));
      for (let iy = 0; iy < ny; iy++) {
        for (let ix = 0; ix < nx; ix++) {
          const px = x + 9 + (ix + 0.5) * ((w - 18) / nx) + (iy % 2 ? 2.5 : -2.5);
          const py = y + 8 + (iy + 0.5) * ((h - 14) / ny);
          this.particles.spawn('water', px, py, 0, 0, { life: 16 + ((ix + iy) % 7) });
        }
      }
    }
    return zone;
  }

  addTargetZone(zone, label) {
    this.effects.push({ type: 'zone', zone, label, ttl: Infinity, maxTtl: Infinity });
  }

  removeBody(body) {
    const index = this.bodies.indexOf(body);
    if (index === -1) return;
    this.bodies.splice(index, 1);
    this.joints = this.joints.filter((joint) => joint.bodyA !== body && joint.bodyB !== body);
    for (const tag of body.tags) this.stats.destroyedTags.set(tag, (this.stats.destroyedTags.get(tag) ?? 0) + 1);
  }

  findBodyAt(x, y, padding = 0) {
    for (let i = this.bodies.length - 1; i >= 0; i--) {
      const body = this.bodies[i];
      if (!body.ghost && body.containsPoint(x, y, padding)) return body;
    }
    return null;
  }

  nearestBody(x, y, radius = 30, filter = null) {
    let best = null;
    let bestDistance = radius;
    for (const body of this.bodies) {
      if (body.ghost || (filter && !filter(body))) continue;
      const distance = Math.hypot(body.x - x, body.y - y) - body.boundingRadius * 0.35;
      if (distance < bestDistance) {
        best = body;
        bestDistance = distance;
      }
    }
    return best;
  }

  bodiesWithTag(tag) {
    return this.bodies.filter((body) => body.tags.has(tag));
  }

  countTag(tag) {
    return this.bodiesWithTag(tag).length;
  }

  step(dt) {
    this.events = [];
    this.time += dt;
    updateMachines(this, dt);
    updateMagnetism(this, dt);
    updateBuoyancy(this, dt);
    for (const joint of this.joints) joint.applyBehavior(this, dt, this.time);
    for (const body of this.bodies) body.integrateForces(dt, this.gravity);
    for (const body of this.bodies) body.integrate(dt);
    for (let iteration = 0; iteration < STAGE.solverIterations; iteration++) {
      for (const joint of this.joints) joint.solve(dt);
      this.solveCollisions(dt, iteration);
    }
    for (const joint of this.joints) {
      joint.updateFailure(dt, this);
      this.stats.peakTension = Math.max(this.stats.peakTension, joint.tension);
    }
    processStructuralDamage(this, dt);
    updateCombustion(this, dt);
    this.particles.step(dt, this);
    this.updateEffects(dt);
    this.removeEscapedBodies();
    this.consumeStatEvents();
  }

  solveCollisions(dt, iteration) {
    const bodies = this.bodies;
    for (let i = 0; i < bodies.length; i++) {
      const a = bodies[i];
      for (let j = i + 1; j < bodies.length; j++) {
        const b = bodies[j];
        if ((a.fixed && b.fixed) || a.noCollide.has(b.id) || b.noCollide.has(a.id)) continue;
        const contact = detectCollision(a, b);
        if (contact) this.resolveContact(contact, dt, iteration);
      }
    }
  }

  resolveContact(contact, dt, iteration) {
    const { a, b, nx, ny, penetration, px, py } = contact;
    const inverseMass = a.invMass + b.invMass;
    if (inverseMass <= 0) return;
    const slop = 0.35;
    const percent = iteration === 0 ? 0.46 : 0.2;
    const correction = Math.max(penetration - slop, 0) * percent / inverseMass;
    if (!a.fixed) {
      a.x -= nx * correction * a.invMass;
      a.y -= ny * correction * a.invMass;
    }
    if (!b.fixed) {
      b.x += nx * correction * b.invMass;
      b.y += ny * correction * b.invMass;
    }

    const raX = px - a.x;
    const raY = py - a.y;
    const rbX = px - b.x;
    const rbY = py - b.y;
    const va = a.velocityAt(raX, raY);
    const vb = b.velocityAt(rbX, rbY);
    const rvx = vb.x - va.x;
    const rvy = vb.y - va.y;
    const normalSpeed = dot(rvx, rvy, nx, ny);
    if (normalSpeed > 0) return;
    const raCrossN = raX * ny - raY * nx;
    const rbCrossN = rbX * ny - rbY * nx;
    const normalMass = inverseMass + raCrossN * raCrossN * a.invInertia + rbCrossN * rbCrossN * b.invInertia;
    if (normalMass <= 0) return;
    const restitution = Math.abs(normalSpeed) > 48 ? Math.max(a.material.restitution, b.material.restitution) : 0;
    let impulse = -(1 + restitution) * normalSpeed / normalMass;
    impulse /= 1.28;
    const ix = impulse * nx;
    const iy = impulse * ny;
    a.applyImpulse(-ix, -iy, raX, raY);
    b.applyImpulse(ix, iy, rbX, rbY);

    const va2 = a.velocityAt(raX, raY);
    const vb2 = b.velocityAt(rbX, rbY);
    const rx = vb2.x - va2.x;
    const ry = vb2.y - va2.y;
    const tangentSpeedX = rx - dot(rx, ry, nx, ny) * nx;
    const tangentSpeedY = ry - dot(rx, ry, nx, ny) * ny;
    const tangent = normalize(tangentSpeedX, tangentSpeedY);
    if (tangent.length > 0.001) {
      const raCrossT = raX * tangent.y - raY * tangent.x;
      const rbCrossT = rbX * tangent.y - rbY * tangent.x;
      const tangentMass = inverseMass + raCrossT * raCrossT * a.invInertia + rbCrossT * rbCrossT * b.invInertia;
      let frictionImpulse = -dot(rx, ry, tangent.x, tangent.y) / Math.max(1e-6, tangentMass);
      const mu = Math.sqrt(a.material.friction * b.material.friction);
      frictionImpulse = clamp(frictionImpulse, -impulse * mu, impulse * mu);
      const fx = frictionImpulse * tangent.x;
      const fy = frictionImpulse * tangent.y;
      a.applyImpulse(-fx, -fy, raX, raY);
      b.applyImpulse(fx, fy, rbX, rbY);
    }

    const impact = Math.abs(impulse);
    if (impact > 5) {
      a.markImpact(impact * 0.27);
      b.markImpact(impact * 0.27);
      if (impact > 33 && iteration === 0) {
        this.stats.collisions += 1;
        this.events.push({ type: 'impact', x: px, y: py, strength: impact, a, b });
      }
    }
  }

  explode(x, y, radius, power, options = {}) {
    this.stats.explosions += 1;
    this.shake = Math.max(this.shake, Math.min(18, power / 68));
    this.effects.push({ type: 'shockwave', x, y, ttl: 0.58, maxTtl: 0.58, radius });
    this.effects.push({ type: 'flash', x, y, ttl: 0.24, maxTtl: 0.24, radius: radius * 0.55 });
    this.events.push({ type: 'explosion', x, y, radius, power });
    for (const body of [...this.bodies]) {
      if (body.fixed) continue;
      const dx = body.x - x;
      const dy = body.y - y;
      const distance = Math.max(10, Math.hypot(dx, dy));
      if (distance > radius + body.boundingRadius) continue;
      const falloff = clamp(1 - distance / (radius + body.boundingRadius), 0, 1);
      const impulse = power * body.mass * (0.32 + falloff * 0.95);
      body.applyImpulse(dx / distance * impulse, dy / distance * impulse - impulse * 0.18, (x - body.x) * 0.08, (y - body.y) * 0.08);
      body.heat = Math.min(3, body.heat + falloff * 1.8);
      body.crack = Math.min(3, body.crack + falloff * 1.6);
      body.integrity -= falloff * (body.material.brittle ? 0.95 : 0.36);
      if (body.bomb && body !== options.cause && body.fuse < 0) body.fuse = 0.12 + falloff * 0.25;
    }
    for (const joint of this.joints) {
      const a = joint.anchorA();
      const b = joint.anchorB();
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const distance = Math.hypot(mx - x, my - y);
      if (distance < radius * 0.78 && power * (1 - distance / radius) > joint.breakForce * 0.18) joint.cut(this, 'blast');
    }
    for (const p of this.particles.particles) {
      const dx = p.x - x;
      const dy = p.y - y;
      const distance = Math.max(5, Math.hypot(dx, dy));
      if (distance > radius) continue;
      const impulse = power * (1 - distance / radius) * 0.55;
      p.vx += dx / distance * impulse;
      p.vy += dy / distance * impulse;
      if (p.type === 'water' && distance < radius * 0.55) {
        p.type = 'steam';
        p.life = Math.min(p.life, 2.4);
        this.stats.steam += 1;
      }
    }
    this.particles.burst('fire', x, y, 26, 270, Math.PI * 2, -Math.PI / 2, { life: 0.8 });
    this.particles.burst('smoke', x, y, 24, 165, Math.PI * 2, -Math.PI / 2, { life: 3.4 });
    this.particles.burst('spark', x, y, 38, 390, Math.PI * 2, 0, { life: 1.1 });
    this.particles.burst('debris', x, y, 20, 270, Math.PI * 2, 0, { life: 6 });
  }

  updateEffects(dt) {
    for (const effect of this.effects) {
      if (effect.ttl !== Infinity) effect.ttl -= dt;
    }
    this.effects = this.effects.filter((effect) => effect.ttl > 0);
    this.shake = Math.max(0, this.shake - dt * 28);
  }

  removeEscapedBodies() {
    for (const body of [...this.bodies]) {
      if (!body.fixed && (body.y > 990 || body.x < -280 || body.x > 1640)) this.removeBody(body);
    }
  }

  consumeStatEvents() {
    for (const event of this.events) {
      if (event.type === 'snap') this.stats.snaps += 1;
      if (event.type === 'fracture' || event.type === 'shatter') this.stats.fractures += 1;
      if (event.type === 'ignite') this.stats.ignitions += 1;
    }
  }

  summaryCounts() {
    return {
      bodies: this.bodies.filter((body) => !body.ghost).length,
      joints: this.joints.filter((joint) => !joint.broken).length,
      particles: this.particles.particles.length,
      fractures: this.stats.fractures,
      snaps: this.stats.snaps,
      explosions: this.stats.explosions,
      steam: this.stats.steam,
    };
  }
}
