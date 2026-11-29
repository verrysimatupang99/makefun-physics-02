import { clamp, makeRandom, TAU } from '../math.js';

const random = makeRandom(52911);

export function updateMachines(world, dt) {
  for (const body of world.bodies) {
    if (body.motor) updateMotor(world, body, dt);
    if (body.balloon) updateBalloon(world, body, dt);
    if (body.rocket) updateRocket(world, body, dt);
    if (body.bomb) updateBomb(world, body, dt);
    if (body.emitter) updateEmitter(world, body, dt);
    if (body.oil && (body.crack > 0.8 || body.burning) && random() < dt * 16) {
      body.crack = Math.min(2, body.crack + dt * 0.25);
      world.particles.spawn('oil', body.x + (random() - 0.5) * body.w, body.y + body.h * 0.35, (random() - 0.5) * 35, 40 + random() * 45, { life: 9 });
    }
  }
}

function updateMotor(world, body, dt) {
  if (body.fixed) return;
  const error = body.motorSpeed - body.av;
  body.av += clamp(error * 3.8 * dt, -0.24, 0.24);
  const submerged = world.fluidZones.some((zone) => body.x > zone.x && body.x < zone.x + zone.w && body.y > zone.y && body.y < zone.y + zone.h);
  if (submerged) {
    body.vx += Math.cos(body.angle) * body.motorSpeed * body.mass * dt * 3.2;
    if (random() < dt * 24) {
      const rim = body.localToWorld(0, body.r * 0.85);
      world.particles.spawn('water', rim.x, rim.y, -body.motorSpeed * 8 + (random() - 0.5) * 70, -70 - random() * 80, { life: 2.8 });
    }
  }
}

function updateBalloon(world, body, dt) {
  if (body.fixed) return;
  const lift = world.gravity * body.mass * 1.92;
  body.applyForce(0, -lift, 0, 0);
  body.av += Math.sin(world.time * 1.7 + body.id) * dt * 0.05;
}

function updateRocket(world, body, dt) {
  if (!body.ignited || body.rocketFuel <= 0 || body.fixed) return;
  body.rocketFuel -= dt;
  const thrust = 2950 * body.mass;
  const c = Math.cos(body.angle);
  const s = Math.sin(body.angle);
  body.applyForce(c * thrust, s * thrust, 0, 0);
  body.av += Math.sin(world.time * 31 + body.id) * dt * 0.5;
  const tail = body.localToWorld(-body.w * 0.55, 0);
  for (let i = 0; i < 2; i++) {
    world.particles.spawn('fire', tail.x, tail.y, -c * (150 + random() * 90) + (random() - 0.5) * 40, -s * 140 + (random() - 0.5) * 40, { life: 0.65 });
    if (random() < 0.55) world.particles.spawn('smoke', tail.x, tail.y, -c * 70 + (random() - 0.5) * 30, -s * 50 - 20, { life: 3.4 });
  }
  if (body.rocketFuel <= 0) world.events.push({ type: 'burnout', x: body.x, y: body.y, body });
}

function updateBomb(world, body, dt) {
  if (body.fuse < 0) return;
  body.fuse -= dt;
  const tip = body.localToWorld(body.r * 0.45, -body.r * 0.78);
  if (random() < dt * 28) world.particles.spawn('spark', tip.x, tip.y, (random() - 0.5) * 75, -30 - random() * 80, { life: 0.8 });
  if (body.fuse <= 0) {
    world.removeBody(body);
    world.explode(body.x, body.y, 168, 410, { cause: body });
  }
}

function updateEmitter(world, body, dt) {
  const water = body.emitter === 'water';
  const rate = water ? 66 : 34;
  body.emitClock = (body.emitClock ?? 0) + dt * rate;
  const angle = body.angle + body.aim;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const mouth = body.localToWorld(body.w * 0.58, 0);
  while (body.emitClock >= 1) {
    body.emitClock -= 1;
    if (water) {
      const speed = 410 + random() * 90;
      world.particles.spawn('water', mouth.x, mouth.y, c * speed + (random() - 0.5) * 25, s * speed + (random() - 0.5) * 25, { life: 8 });
    } else {
      const speed = 70 + random() * 58;
      world.particles.spawn('fire', mouth.x, mouth.y, c * speed + (random() - 0.5) * 34, s * speed + (random() - 0.5) * 34, { life: 1.05 });
    }
  }
}

export function updateMagnetism(world, dt) {
  const magnets = world.bodies.filter((body) => body.magnet);
  if (!magnets.length) return;
  for (const magnet of magnets) {
    for (const body of world.bodies) {
      if (body === magnet || body.fixed) continue;
      const dx = magnet.x - body.x;
      const dy = magnet.y - body.y;
      const d2 = dx * dx + dy * dy;
      const range = 235;
      if (d2 > range * range || d2 < 4) continue;
      const distance = Math.sqrt(d2);
      const nx = dx / distance;
      const ny = dy / distance;
      if (body.material.magnetic) {
        const pull = (1 - distance / range) ** 1.45 * 1900 * Math.min(body.mass, 12);
        body.applyForce(nx * pull, ny * pull, 0, 0);
        if (random() < dt * 3 && distance < 110) world.particles.spawn('spark', body.x, body.y, -nx * 40 + (random() - 0.5) * 30, -ny * 40 + (random() - 0.5) * 30, { life: 0.45 });
      }
      if (body.magnet) {
        const sign = body.polarity === magnet.polarity ? -1 : 1;
        const force = sign * (1 - distance / range) ** 1.25 * 1900 * Math.min(body.mass, magnet.mass === Infinity ? 10 : magnet.mass);
        body.applyForce(-nx * force, -ny * force, 0, 0);
      }
    }
  }
}

export function updateBuoyancy(world, dt) {
  for (const zone of world.fluidZones) {
    for (const body of world.bodies) {
      if (body.fixed || body.ghost) continue;
      if (body.x < zone.x - body.boundingRadius || body.x > zone.x + zone.w + body.boundingRadius) continue;
      if (body.y < zone.y - body.boundingRadius || body.y > zone.y + zone.h + body.boundingRadius) continue;
      const depth = clamp((body.y + body.boundingRadius - zone.y) / (body.boundingRadius * 2), 0, 1);
      if (depth <= 0) continue;
      const density = Math.max(0.12, body.material.density);
      const lift = -world.gravity * body.mass * depth / density;
      body.applyForce(0, lift * 0.92, 0, 0);
      body.vx *= Math.pow(0.982, dt * 60 * depth);
      body.vy *= Math.pow(0.965, dt * 60 * depth);
      body.av *= Math.pow(0.975, dt * 60 * depth);
      body.wetness = Math.min(1.8, body.wetness + dt * depth * 3);
      const surfaceBand = Math.abs(body.y - zone.y) < body.boundingRadius * 0.7;
      if (surfaceBand && Math.abs(body.vy) > 42 && random() < dt * 12) {
        world.particles.burst('water', body.x, zone.y, 5, 90, Math.PI * 0.8, -Math.PI / 2, { life: 1.8 });
      }
    }
  }
}
