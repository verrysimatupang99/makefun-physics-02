import { connectBodies } from '../physics/joints.js';

export function addFloor(world, x, y, w, h = 70, material = 'slag') {
  return world.addRect(material, x + w / 2, y + h / 2, w, h, { fixed: true, tags: ['ground'] });
}

export function addWall(world, x, y, w, h, material = 'slag') {
  return world.addRect(material, x + w / 2, y + h / 2, w, h, { fixed: true, tags: ['masonry'] });
}

export function addInvisibleBounds(world) {
  world.addRect('slag', -80, 360, 90, 760, { fixed: true, ghost: true, tags: ['bounds'] });
  world.addRect('slag', 1360, 360, 90, 760, { fixed: true, ghost: true, tags: ['bounds'] });
}

export function addBeam(world, material, x, y, w, h, angle = 0, options = {}) {
  return world.addRect(material, x, y, w, h, { ...options, angle });
}

export function addBlock(world, material, x, y, w, h, options = {}) {
  return world.addRect(material, x, y, w, h, options);
}

export function addBall(world, material, x, y, r, options = {}) {
  return world.addCircle(material, x, y, r, options);
}

export function addCrate(world, x, y, size = 42, options = {}) {
  return world.addRect('oak', x, y, size, size, { ...options, crate: true });
}

export function addEmitter(world, kind, x, y, angle = 0, options = {}) {
  return world.addRect('copper', x, y, 48, 18, { ...options, angle, emitter: kind, aim: options.aim ?? 0 });
}

export function addMagnet(world, x, y, options = {}) {
  return world.addCircle('copper', x, y, 20, { ...options, magnet: true });
}

export function addBomb(world, x, y, options = {}) {
  return world.addCircle('powder', x, y, 17, { ...options, bomb: true });
}

export function addRocket(world, x, y, angle = 0, options = {}) {
  return world.addRect('powder', x, y, 52, 14, { ...options, angle, rocket: true });
}

export function addWheel(world, x, y, r = 25, options = {}) {
  return world.addCircle('oak', x, y, r, { ...options, wheel: true });
}

export function addBalloon(world, x, y, options = {}) {
  return world.addCircle('canvas', x, y, 28, { ...options, balloon: true });
}

export function localPoint(body, wx, wy) {
  return body ? body.worldToLocal(wx, wy) : { x: wx, y: wy };
}

export function cableBetween(world, type, bodyA, bodyB, ax, ay, bx, by, extra = {}) {
  const la = localPoint(bodyA, ax, ay);
  const lb = localPoint(bodyB, bx, by);
  return connectBodies(world, type, bodyA, bodyB, la.x, la.y, lb.x, lb.y, extra);
}

export function pinAt(world, bodyA, bodyB, wx, wy, extra = {}) {
  const la = localPoint(bodyA, wx, wy);
  const lb = localPoint(bodyB, wx, wy);
  return connectBodies(world, 'pin', bodyA, bodyB, la.x, la.y, lb.x, lb.y, {
    restLength: 0,
    breakForce: 1800,
    ...extra,
  });
}

export function pistonBetween(world, bodyA, bodyB, ax, ay, bx, by, extra = {}) {
  const la = localPoint(bodyA, ax, ay);
  const lb = localPoint(bodyB, bx, by);
  return connectBodies(world, 'piston', bodyA, bodyB, la.x, la.y, lb.x, lb.y, {
    amplitude: 22,
    speed: 1.8,
    ...extra,
  });
}

export function makeCrateStack(world, x, y, columns, rows, size = 40, tag = null) {
  const crates = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < columns; col++) {
      const crate = addCrate(world, x + col * (size + 3) + (row % 2) * 6, y - row * (size + 2), size, {
        tags: tag ? [tag] : [],
      });
      crates.push(crate);
    }
  }
  return crates;
}

export function addRivetGirder(world, x, y, w, angle = 0, options = {}) {
  return addBeam(world, 'steel', x, y, w, 14, angle, options);
}

export function addGlassPanel(world, x, y, w, angle = 0, options = {}) {
  return addBeam(world, 'glass', x, y, w, 10, angle, options);
}

export function addBasin(world, x, y, w, h, options = {}) {
  const wall = options.wall ?? 18;
  addBlock(world, 'slag', x + w / 2, y + h + wall / 2, w + wall * 2, wall, { fixed: true, tags: ['basin-rim'] });
  addBlock(world, 'slag', x - wall / 2, y + h / 2, wall, h + wall, { fixed: true, tags: ['basin-rim'] });
  addBlock(world, 'slag', x + w + wall / 2, y + h / 2, wall, h + wall, { fixed: true, tags: ['basin-rim'] });
  return world.addFluidZone(x, y, w, h, options);
}

export function addTargetZone(world, zone, label) {
  world.addTargetZone(zone, label);
}

export function addTrussTower(world, x, baseY, height, width = 58, options = {}) {
  const material = options.material ?? 'steel';
  const fixed = options.fixed ?? options.static ?? true;
  const segments = Math.max(2, Math.round(height / 92));
  const parts = [];
  const step = height / segments;
  for (let i = 0; i < segments; i++) {
    const y = baseY - (i + 0.5) * step;
    for (const side of [-1, 1]) {
      parts.push(addBeam(world, material, x + side * width / 2, y, 13, step + 8, 0, { fixed, tags: options.tags ?? ['tower-piece'] }));
    }
    parts.push(addBeam(world, material, x, y, width + 18, 9, i % 2 ? 0.62 : -0.62, { fixed, tags: options.tags ?? ['tower-piece'] }));
    parts.push(addBeam(world, material, x, y - step * 0.24, width + 8, 8, i % 2 ? -0.62 : 0.62, { fixed, tags: options.tags ?? ['tower-piece'] }));
  }
  return parts;
}
