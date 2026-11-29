import {
  addFloor,
  addWall,
  addInvisibleBounds,
  addBeam,
  addBlock,
  addBall,
  addCrate,
  addEmitter,
  addMagnet,
  addBomb,
  addRocket,
  addWheel,
  addBalloon,
  cableBetween,
  pinAt,
  pistonBetween,
  makeCrateStack,
  addRivetGirder,
  addGlassPanel,
  addBasin,
  addTargetZone,
  addTrussTower,
} from './yardBuilders.js';

export const PROVING_GROUNDS = [
  {
    id: 'crane',
    name: 'Counterweight Crane',
    epithet: 'glasshouse demolition contract',
    brief: 'Swing the chained breaker into the crown-glass warehouse without snapping the boom.',
    contracts: [
      { id: 'glasshouse-breaker', name: 'Glasshouse Breaker', text: 'Shatter 8 tagged crown-glass pieces', type: 'destroy-tag', tag: 'glasshouse', goal: 8, reward: 90 },
      { id: 'bell-in-basin', name: 'Bell in the Basin', text: 'Drop the brass bell into the copper catch zone', type: 'tag-in-zone', tag: 'brass-bell', zone: { x: 1084, y: 602, w: 104, h: 56 }, goal: 1, reward: 70 },
    ],
    build: buildCounterweightCrane,
  },
  {
    id: 'ferry',
    name: 'Paddlewheel Ferry',
    epithet: 'buoyancy and cargo contract',
    brief: 'Float crates across the sluice basin while the motorized wheel chews the water.',
    contracts: [
      { id: 'cargo-across', name: 'Three Crates Across', text: 'Land 3 cargo crates inside the east landing', type: 'tag-in-zone', tag: 'ferry-cargo', zone: { x: 1102, y: 494, w: 118, h: 126 }, goal: 3, reward: 100 },
      { id: 'dry-deck', name: 'Dry Deck Watch', text: 'Keep one cork pontoon above the waterline for 8 s', type: 'sustain-tag', tag: 'ferry-pontoon', zone: { x: 390, y: 0, w: 790, h: 520 }, seconds: 8, goal: 8, reward: 60 },
    ],
    build: buildPaddlewheelFerry,
  },
  {
    id: 'powderhouse',
    name: 'Powderhouse Hoist',
    epithet: 'pulley, counterweight and blast contract',
    brief: 'Hoist volatile kegs with a rope-and-counterweight rig, or fail loudly.',
    contracts: [
      { id: 'lift-the-keg', name: 'Lift the Marked Keg', text: 'Raise the brass-banded powder keg above the upper tramline', type: 'tag-above', tag: 'marked-keg', y: 292, goal: 1, reward: 120 },
      { id: 'powder-chain', name: 'Chain-Fire Drill', text: 'Detonate 4 powder bodies in one sustained chain', type: 'destroy-tag', tag: 'powderhouse', goal: 4, reward: 90 },
    ],
    build: buildPowderhouseHoist,
  },
  {
    id: 'aqueduct',
    name: 'Aqueduct Fuse',
    epithet: 'fire spread and quenching contract',
    brief: 'Carry flame over a timber flume, then use the elevated sluice to boil it dead.',
    contracts: [
      { id: 'steam-smith', name: 'Steam Smith', text: 'Create 65 steam flashes where water meets fire', type: 'steam-count', goal: 65, reward: 110 },
      { id: 'flume-keeper', name: 'Flume Keeper', text: 'Burn 6 pieces of the oak flume', type: 'destroy-tag', tag: 'oak-flume', goal: 6, reward: 70 },
    ],
    build: buildAqueductFuse,
  },
  {
    id: 'magnet',
    name: 'Magnet Foundry',
    epithet: 'ferrous trajectory contract',
    brief: 'Tune opposed magnets and motorized gears to thread bearings through the brass hoop.',
    contracts: [
      { id: 'thread-three', name: 'Thread Three Bearings', text: 'Pass 3 steel bearings through the floating hoop', type: 'tag-in-zone', tag: 'foundry-bearing', zone: { x: 758, y: 276, w: 68, h: 76 }, goal: 3, reward: 130 },
      { id: 'flux-catch', name: 'Flux Catch', text: 'Hold any bearing in the upper catch tray for 4 s', type: 'sustain-tag', tag: 'foundry-bearing', zone: { x: 984, y: 210, w: 128, h: 82 }, seconds: 4, goal: 4, reward: 80 },
    ],
    build: buildMagnetFoundry,
  },
  {
    id: 'trestle',
    name: 'Trestle Collapse Test',
    epithet: 'load propagation contract',
    brief: 'Run the slag cart over a hand-pinned timber trestle and read the collapse in the joints.',
    contracts: [
      { id: 'drop-span', name: 'Drop the Span', text: 'Force 8 tagged trestle parts below the chasm line', type: 'tag-below', tag: 'trestle-span', y: 570, goal: 8, reward: 120 },
      { id: 'cart-clear', name: 'Cart Clear', text: 'Get the slag cart onto the east abutment', type: 'tag-in-zone', tag: 'slag-cart', zone: { x: 1054, y: 470, w: 152, h: 118 }, goal: 1, reward: 100 },
    ],
    build: buildTrestleCollapseTest,
  },
];

export function loadProvingGround(world, id = 'crane') {
  const scene = PROVING_GROUNDS.find((entry) => entry.id === id) ?? PROVING_GROUNDS[0];
  world.clear(scene.id.length * 173 + 19);
  addInvisibleBounds(world);
  scene.build(world);
  return scene;
}

function buildCounterweightCrane(world) {
  addFloor(world, 0, 650, 1280, 80);
  addWall(world, 92, 586, 122, 64, 'slag');
  addTrussTower(world, 328, 650, 462, 62, { fixed: true, material: 'steel', tags: ['crane-tower'] });
  addRivetGirder(world, 474, 176, 306, 0, { fixed: true, tags: ['crane-boom'] });
  addRivetGirder(world, 392, 205, 170, -0.43, { fixed: true, tags: ['crane-boom'] });
  addBlock(world, 'slag', 226, 560, 92, 72, { fixed: true, tags: ['counterweight'] });
  addBlock(world, 'steel', 278, 516, 48, 40, { fixed: true, tags: ['crane-winch'] });

  const breaker = addBall(world, 'steel', 676, 474, 31, { tags: ['breaker-ball'], vx: 80, vy: -12 });
  cableBetween(world, 'chain', null, breaker, 606, 181, 676, 474, { restLength: 306, breakStrain: 0.16, breakForce: 3600, label: 'breaker chain' });
  const bell = addBall(world, 'brass', 1034, 410, 18, { tags: ['brass-bell'], vy: 10, bell: true });
  cableBetween(world, 'rope', null, bell, 994, 226, 1034, 410, { restLength: 190, breakStrain: 0.24, breakForce: 960, label: 'bell rope' });

  buildGlasshouse(world);
  addTargetZone(world, { x: 1084, y: 602, w: 104, h: 56 }, 'BELL BASIN');
  addEmitter(world, 'water', 1118, 574, -2.5, { fixed: true, tags: ['deluge-nozzle'] });
  addRocket(world, 514, 622, -0.28, { tags: ['loose-rocket'] });
  addMagnet(world, 420, 606, { polarity: 1, tags: ['loose-magnet'] });
}

function buildGlasshouse(world) {
  const foundation = addBlock(world, 'slag', 910, 626, 302, 30, { fixed: true, tags: ['glasshouse-foundation'] });
  const leftPost = addBeam(world, 'oak', 790, 553, 16, 116, 0, { tags: ['glasshouse-frame'] });
  const rightPost = addBeam(world, 'oak', 1030, 553, 16, 116, 0, { tags: ['glasshouse-frame'] });
  const roofLeft = addBeam(world, 'oak', 850, 499, 126, 14, -0.18, { tags: ['glasshouse-frame'] });
  const roofRight = addBeam(world, 'oak', 970, 499, 126, 14, 0.18, { tags: ['glasshouse-frame'] });
  const panes = [
    { x: 830, y: 557, topX: 830, topY: 503 },
    { x: 890, y: 552, topX: 890, topY: 492 },
    { x: 950, y: 552, topX: 950, topY: 492 },
    { x: 1010, y: 557, topX: 1010, topY: 503 },
  ].map((spec) => ({
    ...spec,
    body: addGlassPanel(world, spec.x, spec.y, 102, Math.PI / 2, { tags: ['glasshouse'] }),
  }));
  const roofGlassLeft = addGlassPanel(world, 850, 497, 110, -0.18, { tags: ['glasshouse'] });
  const roofGlassRight = addGlassPanel(world, 970, 497, 110, 0.18, { tags: ['glasshouse'] });
  const gableA = addGlassPanel(world, 910, 474, 46, 0, { tags: ['glasshouse'] });
  const gableB = addGlassPanel(world, 910, 486, 46, 0, { tags: ['glasshouse'] });

  pinAt(world, leftPost, foundation, 790, 611, { breakForce: 1850 });
  pinAt(world, rightPost, foundation, 1030, 611, { breakForce: 1850 });
  pinAt(world, leftPost, roofLeft, 790, 510, { breakForce: 1600 });
  pinAt(world, rightPost, roofRight, 1030, 510, { breakForce: 1600 });
  pinAt(world, roofLeft, roofRight, 910, 488, { breakForce: 1700 });
  for (const pane of panes) {
    pinAt(world, pane.body, foundation, pane.x, 611, { breakForce: 950 });
    pinAt(world, pane.body, pane.x < 910 ? roofGlassLeft : roofGlassRight, pane.topX, pane.topY, { breakForce: 850 });
  }
  pinAt(world, gableA, roofGlassLeft, 888, 474, { breakForce: 700 });
  pinAt(world, gableA, roofGlassRight, 932, 474, { breakForce: 700 });
  pinAt(world, gableB, roofGlassLeft, 888, 486, { breakForce: 700 });
  pinAt(world, gableB, roofGlassRight, 932, 486, { breakForce: 700 });

  makeCrateStack(world, 840, 590, 3, 2, 38, 'glasshouse-cargo');
  addBlock(world, 'cork', 1004, 600, 70, 20, { tags: ['loose-cork'] });
  addBomb(world, 945, 596, { tags: ['powder-cache'], fuse: -1 });
}

function buildPaddlewheelFerry(world) {
  addFloor(world, 0, 650, 330, 80);
  addFloor(world, 1210, 650, 70, 80);
  addFloor(world, 1100, 606, 180, 40, 'slag');
  addBasin(world, 342, 510, 844, 136, { label: 'ferry basin', spacing: 18 });
  addWall(world, 300, 594, 44, 56, 'slag');
  addWall(world, 1184, 566, 30, 84, 'slag');
  const pontoonA = addBlock(world, 'cork', 560, 494, 86, 22, { tags: ['ferry-pontoon'] });
  const pontoonB = addBlock(world, 'cork', 668, 494, 86, 22, { tags: ['ferry-pontoon'] });
  const deck = addBeam(world, 'oak', 614, 468, 174, 16, 0, { tags: ['ferry-deck'], vx: 18 });
  pinAt(world, pontoonA, deck, 560, 484, { breakForce: 1800 });
  pinAt(world, pontoonB, deck, 668, 484, { breakForce: 1800 });
  const wheel = addWheel(world, 510, 494, 31, { motor: true, motorSpeed: 5.2, tags: ['paddlewheel'] });
  pinAt(world, wheel, deck, 536, 474, { breakForce: 2200 });
  pistonBetween(world, null, deck, 394, 416, 552, 466, { restLength: 178, amplitude: 9, speed: 1.4, breakForce: 1400, label: 'harbor governor' });
  addCrate(world, 594, 430, 39, { tags: ['ferry-cargo'] });
  addCrate(world, 636, 430, 39, { tags: ['ferry-cargo'] });
  addCrate(world, 616, 390, 39, { tags: ['ferry-cargo'] });
  addBall(world, 'rubber', 704, 430, 15, { tags: ['deck-ball'] });
  addBeam(world, 'steel', 716, 462, 56, 11, 0.12, { tags: ['loose-girder'] });
  addTargetZone(world, { x: 1102, y: 494, w: 118, h: 126 }, 'EAST LANDING');
  addEmitter(world, 'water', 890, 476, -2.8, { fixed: true, tags: ['basin-fountain'] });
  addMagnet(world, 1042, 540, { polarity: -1, fixed: true, tags: ['mooring-magnet'] });
}

function buildPowderhouseHoist(world) {
  addFloor(world, 0, 650, 450, 80);
  addFloor(world, 778, 650, 502, 80);
  addWall(world, 0, 320, 260, 330, 'slag');
  addWall(world, 1040, 360, 240, 290, 'slag');
  addRivetGirder(world, 590, 212, 420, 0, { fixed: true, tags: ['hoist-tram'] });
  addRivetGirder(world, 466, 244, 164, -0.55, { fixed: true, tags: ['hoist-brace'] });
  addTrussTower(world, 420, 650, 420, 58, { fixed: true, material: 'steel', tags: ['hoist-tower'] });

  const platform = addBeam(world, 'oak', 640, 514, 132, 18, 0, { tags: ['hoist-platform'] });
  const counterweight = addBlock(world, 'slag', 492, 432, 54, 62, { tags: ['counterweight'] });
  cableBetween(world, 'rope', null, platform, 558, 214, 594, 512, { restLength: 302, breakStrain: 0.2, breakForce: 1240, label: 'platform rope' });
  cableBetween(world, 'rope', null, counterweight, 512, 214, 492, 430, { restLength: 220, breakStrain: 0.2, breakForce: 1500, label: 'counterweight rope' });
  addBomb(world, 642, 480, { tags: ['marked-keg', 'powderhouse'], fuse: -1 });
  addBlock(world, 'brass', 642, 480, 34, 7, { tags: ['keg-band'] });
  addCrate(world, 694, 482, 38, { tags: ['hoist-cargo'] });
  const balloon = addBalloon(world, 640, 352, { tags: ['hoist-balloon'] });
  cableBetween(world, 'rope', balloon, platform, 640, 380, 640, 505, { restLength: 126, breakForce: 950, label: 'lift tether' });

  for (let i = 0; i < 5; i++) addBomb(world, 1100 + (i % 2) * 42, 590 - Math.floor(i / 2) * 38, { tags: ['powderhouse'], fuse: -1 });
  makeCrateStack(world, 1080, 622, 3, 2, 38, 'powder-crates');
  addEmitter(world, 'fire', 998, 620, -0.8, { fixed: true, tags: ['warning-torch'] });
  addRocket(world, 206, 590, -0.7, { tags: ['signal-rocket'] });
  addTargetZone(world, { x: 520, y: 258, w: 190, h: 36 }, 'UPPER TRAMLINE');
}

function buildAqueductFuse(world) {
  addFloor(world, 0, 650, 1280, 80);
  addWall(world, 92, 410, 108, 240, 'slag');
  addWall(world, 1114, 442, 92, 208, 'slag');
  addBasin(world, 130, 306, 244, 86, { label: 'header tank', spacing: 18 });
  addBeam(world, 'oak', 412, 402, 272, 16, 0.18, { fixed: true, tags: ['oak-flume'] });
  addBeam(world, 'oak', 640, 456, 272, 16, 0.22, { fixed: true, tags: ['oak-flume'] });
  addBeam(world, 'oak', 872, 500, 282, 16, 0.08, { fixed: true, tags: ['oak-flume'] });
  addBeam(world, 'oak', 362, 470, 18, 162, 0, { fixed: true, tags: ['oak-flume'] });
  addBeam(world, 'oak', 570, 530, 18, 140, 0, { fixed: true, tags: ['oak-flume'] });
  addBeam(world, 'oak', 790, 554, 18, 112, 0, { fixed: true, tags: ['oak-flume'] });
  addEmitter(world, 'water', 352, 330, 0.16, { fixed: true, tags: ['header-spout'] });
  addEmitter(world, 'fire', 1078, 560, -2.72, { fixed: true, tags: ['cinder-igniter'] });
  addBlock(world, 'copper', 926, 586, 34, 48, { oil: true, tags: ['oil-drum'] });
  addBlock(world, 'copper', 968, 586, 34, 48, { oil: true, tags: ['oil-drum'] });
  addBeam(world, 'oak', 1012, 606, 96, 14, 0, { tags: ['oak-flume'] });
  addBeam(world, 'glass', 704, 598, 96, 10, Math.PI / 2, { tags: ['inspection-glass'] });
  addBall(world, 'rubber', 522, 420, 15, { tags: ['loose-ball'] });
  addTargetZone(world, { x: 442, y: 350, w: 530, h: 84 }, 'FLUME RUN');
}

function buildMagnetFoundry(world) {
  addFloor(world, 0, 650, 1280, 80);
  addWall(world, 0, 560, 300, 90, 'slag');
  addWall(world, 1030, 538, 250, 112, 'slag');
  addBeam(world, 'steel', 390, 548, 240, 14, -0.22, { fixed: true, tags: ['bearing-rail'] });
  addBeam(world, 'steel', 626, 496, 240, 14, -0.12, { fixed: true, tags: ['bearing-rail'] });
  addBeam(world, 'steel', 914, 478, 240, 14, 0.18, { fixed: true, tags: ['bearing-rail'] });
  addBeam(world, 'steel', 1042, 294, 146, 12, 0, { fixed: true, tags: ['catch-tray'] });
  addMagnet(world, 540, 424, { polarity: 1, fixed: true, tags: ['fixed-magnet'] });
  addMagnet(world, 728, 396, { polarity: -1, fixed: true, tags: ['fixed-magnet'] });
  addMagnet(world, 900, 410, { polarity: 1, tags: ['loose-magnet'] });
  const gearA = addWheel(world, 312, 566, 28, { motor: true, motorSpeed: 4.8, tags: ['foundry-gear'] });
  const gearB = addWheel(world, 366, 540, 22, { motor: true, motorSpeed: -5.8, tags: ['foundry-gear'] });
  pinAt(world, gearA, null, 312, 566, { breakForce: 3000 });
  pinAt(world, gearB, null, 366, 540, { breakForce: 3000 });
  for (let i = 0; i < 9; i++) addBall(world, 'steel', 190 + i * 28, 528 - (i % 3) * 22, 10, { tags: ['foundry-bearing'], vx: 52 + i * 5, vy: -18 });
  addTargetZone(world, { x: 758, y: 276, w: 68, h: 76 }, 'BRASS HOOP');
  addTargetZone(world, { x: 984, y: 210, w: 128, h: 82 }, 'CATCH TRAY');
  addEmitter(world, 'fire', 1188, 592, -2.1, { fixed: true, tags: ['forge-flame'] });
}

function buildTrestleCollapseTest(world) {
  addFloor(world, 0, 650, 372, 80);
  addFloor(world, 1032, 650, 248, 80);
  addWall(world, 320, 470, 52, 180, 'slag');
  addWall(world, 1032, 470, 54, 180, 'slag');
  const deckY = 470;
  const deckPieces = [];
  for (let i = 0; i < 7; i++) {
    const x = 430 + i * 88;
    const piece = addBeam(world, 'oak', x, deckY, 96, 15, 0, { tags: ['trestle-span'] });
    deckPieces.push(piece);
    if (i > 0) pinAt(world, deckPieces[i - 1], piece, x - 44, deckY, { breakForce: 1250, label: 'trestle pin' });
  }
  for (const x of [458, 604, 750, 896]) {
    const postA = addBeam(world, 'oak', x - 18, 548, 15, 168, 0.14, { tags: ['trestle-span'] });
    const postB = addBeam(world, 'oak', x + 18, 548, 15, 168, -0.14, { tags: ['trestle-span'] });
    const brace = addBeam(world, 'oak', x, 548, 120, 10, 0.72, { tags: ['trestle-span'] });
    pinAt(world, postA, postB, x, 500, { breakForce: 900 });
    pinAt(world, brace, postA, x - 32, 548, { breakForce: 760 });
    cableBetween(world, 'rope', postA, postB, x - 18, 594, x + 18, 594, { restLength: 36, breakStrain: 0.18, breakForce: 720 });
  }
  const cartDeck = addBeam(world, 'steel', 322, 420, 104, 16, 0, { tags: ['slag-cart'], vx: 92 });
  const wheelA = addWheel(world, 288, 442, 15, { motor: true, motorSpeed: 4.4, tags: ['slag-cart-wheel'] });
  const wheelB = addWheel(world, 356, 442, 15, { motor: true, motorSpeed: 4.4, tags: ['slag-cart-wheel'] });
  pinAt(world, wheelA, cartDeck, 288, 430, { breakForce: 1900 });
  pinAt(world, wheelB, cartDeck, 356, 430, { breakForce: 1900 });
  addBlock(world, 'slag', 322, 390, 52, 44, { tags: ['slag-cart', 'slag-load'], vx: 82 });
  addEmitter(world, 'water', 1006, 420, 2.72, { fixed: true, tags: ['chasm-spray'] });
  addTargetZone(world, { x: 1054, y: 470, w: 152, h: 118 }, 'EAST ABUTMENT');
}

export function buildOpenYard(world) {
  addFloor(world, 0, 650, 1280, 80);
  addWall(world, 0, 586, 140, 64, 'slag');
  addWall(world, 1140, 586, 140, 64, 'slag');
  addBasin(world, 820, 548, 300, 98, { label: 'practice basin', spacing: 18 });
  addEmitter(world, 'water', 846, 516, 1.2, { fixed: true, tags: ['practice-spout'] });
  makeCrateStack(world, 420, 620, 3, 2, 40, 'practice-crates');
}
