import { clamp, dot, normalize } from '../math.js';

let linkageSerial = 1;

export class Linkage {
  constructor(options) {
    this.id = linkageSerial++;
    this.type = options.type ?? 'rope';
    this.bodyA = options.bodyA ?? null;
    this.bodyB = options.bodyB ?? null;
    this.ax = options.ax ?? 0;
    this.ay = options.ay ?? 0;
    this.bx = options.bx ?? 0;
    this.by = options.by ?? 0;
    this.worldAx = options.worldAx;
    this.worldAy = options.worldAy;
    this.worldBx = options.worldBx;
    this.worldBy = options.worldBy;
    this.restLength = Math.max(0, options.restLength ?? 80);
    this.baseLength = this.restLength;
    this.beta = options.beta ?? 0.16;
    this.breakStrain = options.breakStrain ?? (this.type === 'chain' ? 0.13 : this.type === 'rope' ? 0.23 : 0.7);
    this.breakForce = options.breakForce ?? (this.type === 'chain' ? 2400 : this.type === 'rope' ? 1150 : 1900);
    this.springPower = options.springPower ?? 44;
    this.amplitude = options.amplitude ?? 26;
    this.speed = options.speed ?? 2.1;
    this.phase = options.phase ?? 0;
    this.tension = 0;
    this.strain = 0;
    this.strainTime = 0;
    this.broken = false;
    this.age = 0;
    this.label = options.label ?? this.type;
    this.tags = new Set(options.tags ?? []);
  }

  anchorA() {
    if (!this.bodyA) return { x: this.worldAx ?? this.ax, y: this.worldAy ?? this.ay };
    return this.bodyA.localToWorld(this.ax, this.ay);
  }

  anchorB() {
    if (!this.bodyB) return { x: this.worldBx ?? this.bx, y: this.worldBy ?? this.by };
    return this.bodyB.localToWorld(this.bx, this.by);
  }

  velocityOf(body, anchor) {
    if (!body) return { x: 0, y: 0 };
    return body.velocityAt(anchor.x - body.x, anchor.y - body.y);
  }

  applyBehavior(world, dt, time) {
    if (this.broken) return;
    this.age += dt;
    if (this.type === 'piston') this.restLength = this.baseLength + Math.sin(time * this.speed + this.phase) * this.amplitude;
    if (this.type !== 'spring') return;
    const a = this.anchorA();
    const b = this.anchorB();
    const n = normalize(b.x - a.x, b.y - a.y);
    if (!n.length) return;
    const extension = n.length - this.restLength;
    const va = this.velocityOf(this.bodyA, a);
    const vb = this.velocityOf(this.bodyB, b);
    const damping = dot(vb.x - va.x, vb.y - va.y, n.x, n.y) * 3.1;
    const force = clamp(extension * this.springPower - damping, -2600, 2600);
    if (this.bodyA) this.bodyA.applyForce(n.x * force, n.y * force, a.x - this.bodyA.x, a.y - this.bodyA.y);
    if (this.bodyB) this.bodyB.applyForce(-n.x * force, -n.y * force, b.x - this.bodyB.x, b.y - this.bodyB.y);
    this.tension = Math.abs(force);
  }

  solve(dt) {
    if (this.broken || this.type === 'spring') return false;
    const a = this.anchorA();
    const b = this.anchorB();
    const n = normalize(b.x - a.x, b.y - a.y);
    if (n.length < 0.001) return false;
    const error = n.length - this.restLength;
    this.strain = this.restLength > 0 ? Math.abs(error) / this.restLength : 0;
    if (this.type === 'rope' && error <= 0) {
      this.tension *= 0.82;
      return false;
    }
    const raX = this.bodyA ? a.x - this.bodyA.x : 0;
    const raY = this.bodyA ? a.y - this.bodyA.y : 0;
    const rbX = this.bodyB ? b.x - this.bodyB.x : 0;
    const rbY = this.bodyB ? b.y - this.bodyB.y : 0;
    const invA = this.bodyA?.invMass ?? 0;
    const invB = this.bodyB?.invMass ?? 0;
    const crossA = raX * n.y - raY * n.x;
    const crossB = rbX * n.y - rbY * n.x;
    const effectiveMass = invA + invB + crossA * crossA * (this.bodyA?.invInertia ?? 0) + crossB * crossB * (this.bodyB?.invInertia ?? 0);
    if (effectiveMass <= 0) return false;
    const va = this.velocityOf(this.bodyA, a);
    const vb = this.velocityOf(this.bodyB, b);
    const closing = dot(vb.x - va.x, vb.y - va.y, n.x, n.y);
    const wantedVelocity = -this.beta * error / dt;
    let impulse = (wantedVelocity - closing) / effectiveMass;
    const cap = this.type === 'pin' ? 1000 : this.type === 'chain' ? 720 : this.type === 'piston' ? 900 : 480;
    impulse = clamp(impulse, -cap, cap);
    const ix = n.x * impulse;
    const iy = n.y * impulse;
    if (this.bodyA) this.bodyA.applyImpulse(-ix, -iy, raX, raY);
    if (this.bodyB) this.bodyB.applyImpulse(ix, iy, rbX, rbY);
    this.tension = Math.max(this.tension * 0.94, Math.abs(impulse) / Math.max(dt, 1e-5) * 0.045);
    return true;
  }

  updateFailure(dt, world) {
    if (this.broken) return;
    const overloaded = this.strain > this.breakStrain || this.tension > this.breakForce;
    this.strainTime = overloaded ? this.strainTime + dt : Math.max(0, this.strainTime - dt * 2.4);
    if (this.strainTime > 0.09) this.cut(world, 'strain');
  }

  cut(world, reason = 'cut') {
    if (this.broken) return;
    this.broken = true;
    const a = this.anchorA();
    const b = this.anchorB();
    world?.events.push({ type: 'snap', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, reason, joint: this });
  }
}

export function connectBodies(world, type, bodyA, bodyB, ax, ay, bx, by, extra = {}) {
  const pa = bodyA ? bodyA.localToWorld(ax, ay) : { x: ax, y: ay };
  const pb = bodyB ? bodyB.localToWorld(bx, by) : { x: bx, y: by };
  const measured = Math.max(3, Math.hypot(pb.x - pa.x, pb.y - pa.y));
  const joint = new Linkage({
    type,
    bodyA,
    bodyB,
    ax: bodyA ? ax : 0,
    ay: bodyA ? ay : 0,
    bx: bodyB ? bx : 0,
    by: bodyB ? by : 0,
    worldAx: bodyA ? undefined : ax,
    worldAy: bodyA ? undefined : ay,
    worldBx: bodyB ? undefined : bx,
    worldBy: bodyB ? undefined : by,
    restLength: extra.restLength ?? measured,
    ...extra,
  });
  world.joints.push(joint);
  return joint;
}

export function resetLinkageSerial() {
  linkageSerial = 1;
}
