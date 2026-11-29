import { addEmitter, addBlock, addRocket, addMagnet, addBall, addBomb } from './scenes/yardBuilders.js';

export function prepareScreenshotScenario(world, shotName, loadScene) {
  if (!shotName) return null;
  const recipe = SHOT_RECIPES[shotName];
  if (!recipe) return null;
  const scene = loadScene(recipe.scene);
  recipe.decorate?.(world);
  for (let step = 0; step < recipe.steps; step++) {
    for (const action of recipe.actions) if (action.step === step) action.run(world);
    world.step(1 / 60);
  }
  return scene;
}

export const SHOT_NAMES = Object.freeze({
  cover: 'cover',
  ferry: 'ferry',
  aqueduct: 'aqueduct',
  magnet: 'magnet',
  trestle: 'trestle',
});

const SHOT_RECIPES = {
  cover: {
    scene: 'crane',
    steps: 130,
    decorate(world) {
      addEmitter(world, 'fire', 756, 626, -1.15, { fixed: true, tags: ['cover-torch'] });
      addBlock(world, 'copper', 1002, 586, 34, 48, { oil: true, tags: ['cover-oil'] });
      addMagnet(world, 455, 604, { polarity: -1, tags: ['cover-magnet'] });
      addRocket(world, 536, 622, -0.45, { tags: ['cover-rocket'] });
      addBall(world, 'rubber', 730, 585, 16, { tags: ['cover-ball'] });
      for (const pane of world.bodiesWithTag('glasshouse')) pane.crack = 0.18;
    },
    actions: [
      { step: 8, run(world) {
        const breaker = world.bodiesWithTag('breaker-ball')[0];
        if (breaker) {
          breaker.vx += 165;
          breaker.vy -= 34;
        }
      } },
      { step: 82, run(world) {
        for (const rocket of [...world.bodiesWithTag('cover-rocket'), ...world.bodiesWithTag('loose-rocket')]) rocket.ignited = true;
      } },
      { step: 108, run(world) {
        const bomb = world.bodiesWithTag('powder-cache')[0] ?? world.addCircle('powder', 945, 596, 15, { bomb: true });
        bomb.fuse = 0.01;
      } },
      { step: 124, run(world) {
        world.particles.particles.splice(0, 220);
        world.particles.burst('fire', 890, 565, 68, 72, Math.PI * 1.5, -Math.PI / 2, { life: 1.35, r: 7 });
        world.particles.burst('smoke', 930, 540, 18, 70, Math.PI * 1.4, -Math.PI / 2, { life: 3.6 });
      } },
    ],
  },
  ferry: {
    scene: 'ferry',
    steps: 236,
    decorate(world) {
      addBall(world, 'steel', 732, 408, 10, { vx: -20, vy: -20, tags: ['shot-bearing'] });
    },
    actions: [
      { step: 30, run(world) {
        for (const cargo of world.bodiesWithTag('ferry-cargo')) cargo.vx += 24;
      } },
      { step: 88, run(world) {
        world.particles.burst('water', 515, 494, 44, 180, Math.PI * 0.9, -0.4, { life: 4.5 });
        for (const cargo of world.bodiesWithTag('ferry-cargo')) cargo.vx += 34;
      } },
      { step: 142, run(world) {
        world.particles.burst('water', 548, 504, 38, 155, Math.PI * 0.8, -0.7, { life: 4.2 });
      } },
    ],
  },
  aqueduct: {
    scene: 'aqueduct',
    steps: 270,
    decorate(world) {
      addBomb(world, 964, 552, { tags: ['aqueduct-powder'], fuse: -1 });
    },
    actions: [
      { step: 52, run(world) {
        for (const piece of world.bodiesWithTag('oak-flume').slice(-2)) piece.heat = 1.4;
      } },
      { step: 190, run(world) {
        const bomb = world.bodiesWithTag('aqueduct-powder')[0];
        if (bomb) bomb.fuse = 0.04;
      } },
    ],
  },
  magnet: {
    scene: 'magnet',
    steps: 164,
    decorate(world) {
      addEmitter(world, 'water', 1138, 584, -2.65, { fixed: true, tags: ['magnet-quench'] });
    },
    actions: [
      { step: 16, run(world) {
        for (const [index, bearing] of world.bodiesWithTag('foundry-bearing').entries()) {
          bearing.vx += 285 + index * 20;
          bearing.vy -= 210 + (index % 3) * 72;
        }
      } },
      { step: 82, run(world) {
        for (const [index, bearing] of world.bodiesWithTag('foundry-bearing').entries()) {
          bearing.vx += 95 + index * 8;
          bearing.vy -= 85 + (index % 2) * 35;
        }
      } },
      { step: 120, run(world) {
        const loose = world.bodiesWithTag('loose-magnet')[0];
        if (loose) loose.vy -= 120;
      } },
    ],
  },
  trestle: {
    scene: 'trestle',
    steps: 260,
    decorate(world) {
      for (const part of world.bodiesWithTag('slag-cart')) part.mass *= 1.35;
    },
    actions: [
      { step: 4, run(world) {
        for (const part of world.bodiesWithTag('slag-cart')) part.vx += 168;
      } },
      { step: 116, run(world) {
        world.particles.burst('dust', 650, 392, 46, 92, Math.PI, -Math.PI / 2, { life: 6 });
      } },
      { step: 182, run(world) {
        world.particles.burst('spark', 690, 422, 24, 130, Math.PI * 1.5, -Math.PI / 2, { life: 1.4 });
      } },
    ],
  },
};
