import { MATERIALS } from '../config.js';
import { rotate, TAU } from '../math.js';

let bodySerial = 1;

export class FoundryBody {
  constructor(options) {
    const materialKey = options.material ?? 'oak';
    this.id = bodySerial++;
    this.shape = options.shape ?? 'rect';
    this.materialKey = materialKey;
    this.material = MATERIALS[materialKey] ?? MATERIALS.oak;
    this.x = options.x ?? 0;
    this.y = options.y ?? 0;
    this.angle = options.angle ?? 0;
    this.w = options.w ?? 40;
    this.h = options.h ?? 20;
    this.r = options.r ?? 12;
    this.fixed = Boolean(options.fixed ?? options.static);
    this.ghost = Boolean(options.ghost);
    this.tags = new Set(options.tags ?? []);
    this.name = options.name ?? this.material.label;
    this.vx = options.vx ?? 0;
    this.vy = options.vy ?? 0;
    this.av = options.av ?? 0;
    this.fx = 0;
    this.fy = 0;
    this.torque = 0;
    this.age = 0;
    this.heat = options.heat ?? 0;
    this.wetness = 0;
    this.burning = false;
    this.char = 0;
    this.crack = options.crack ?? 0;
    this.integrity = options.integrity ?? 1;
    this.lastImpact = 0;
    this.impactMemory = 0;
    this.generation = options.generation ?? 0;
    this.crate = Boolean(options.crate);
    this.wheel = Boolean(options.wheel);
    this.motor = Boolean(options.motor);
    this.motorSpeed = options.motorSpeed ?? 3;
    this.magnet = Boolean(options.magnet);
    this.polarity = options.polarity ?? 1;
    this.balloon = Boolean(options.balloon);
    this.rocket = Boolean(options.rocket);
    this.rocketFuel = options.rocketFuel ?? (this.rocket ? 2.4 : 0);
    this.ignited = Boolean(options.ignited);
    this.bomb = Boolean(options.bomb);
    this.fuse = options.fuse ?? -1;
    this.emitter = options.emitter ?? null;
    this.aim = options.aim ?? 0;
    this.oil = Boolean(options.oil);
    this.sandbag = Boolean(options.sandbag);
    this.bell = Boolean(options.bell);
    this.colorShift = options.colorShift ?? 0;
    this.noCollide = new Set();
    this.computeMass();
  }

  computeMass() {
    const area = this.shape === 'circle' ? Math.PI * this.r * this.r : this.w * this.h;
    this.mass = this.fixed ? Infinity : Math.max(0.28, area * this.material.density / 900);
    this.invMass = this.fixed ? 0 : 1 / this.mass;
    if (this.shape === 'circle') this.inertia = this.fixed ? Infinity : 0.5 * this.mass * this.r * this.r;
    else this.inertia = this.fixed ? Infinity : this.mass * (this.w * this.w + this.h * this.h) / 12;
    this.invInertia = this.fixed ? 0 : 1 / this.inertia;
    this.boundingRadius = this.shape === 'circle' ? this.r : Math.hypot(this.w, this.h) * 0.5;
  }

  localToWorld(lx, ly) {
    const p = rotate(lx, ly, this.angle);
    return { x: this.x + p.x, y: this.y + p.y };
  }

  worldToLocal(wx, wy) {
    return rotate(wx - this.x, wy - this.y, -this.angle);
  }

  velocityAt(rx, ry) {
    return { x: this.vx - this.av * ry, y: this.vy + this.av * rx };
  }

  applyImpulse(ix, iy, rx = 0, ry = 0) {
    if (this.fixed) return;
    this.vx += ix * this.invMass;
    this.vy += iy * this.invMass;
    this.av += (rx * iy - ry * ix) * this.invInertia;
    this.impactMemory += Math.hypot(ix, iy);
  }

  applyForce(fx, fy, rx = 0, ry = 0) {
    if (this.fixed) return;
    this.fx += fx;
    this.fy += fy;
    this.torque += rx * fy - ry * fx;
  }

  integrateForces(dt, gravity) {
    if (this.fixed) return;
    this.vx += this.fx * this.invMass * dt;
    this.vy += (gravity + this.fy * this.invMass) * dt;
    this.av += this.torque * this.invInertia * dt;
    const linearDrag = this.wetness > 0.2 ? 0.986 : 0.999;
    this.vx *= linearDrag;
    this.vy *= linearDrag;
    this.av *= 0.995;
    const speed = Math.hypot(this.vx, this.vy);
    if (speed > 1550) {
      this.vx = this.vx / speed * 1550;
      this.vy = this.vy / speed * 1550;
    }
    this.av = Math.max(-20, Math.min(20, this.av));
  }

  integrate(dt) {
    if (!this.fixed) {
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this.angle += this.av * dt;
      if (this.angle > TAU || this.angle < -TAU) this.angle %= TAU;
    }
    this.age += dt;
    this.fx = 0;
    this.fy = 0;
    this.torque = 0;
    this.lastImpact *= 0.66;
    this.impactMemory *= 0.72;
    this.wetness = Math.max(0, this.wetness - dt * 0.12);
  }

  containsPoint(px, py, padding = 0) {
    if (this.shape === 'circle') return Math.hypot(px - this.x, py - this.y) <= this.r + padding;
    const p = this.worldToLocal(px, py);
    return Math.abs(p.x) <= this.w / 2 + padding && Math.abs(p.y) <= this.h / 2 + padding;
  }

  vertices() {
    if (this.shape !== 'rect') return [];
    const hw = this.w / 2;
    const hh = this.h / 2;
    return [
      this.localToWorld(-hw, -hh),
      this.localToWorld(hw, -hh),
      this.localToWorld(hw, hh),
      this.localToWorld(-hw, hh),
    ];
  }

  markImpact(strength) {
    this.lastImpact = Math.max(this.lastImpact, strength);
    this.impactMemory += strength * 0.22;
  }
}

export function resetBodySerial() {
  bodySerial = 1;
}
