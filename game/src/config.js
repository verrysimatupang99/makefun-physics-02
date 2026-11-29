export const STAGE = {
  width: 1280,
  height: 720,
  gravity: 780,
  fixedDt: 1 / 60,
  solverIterations: 6,
  maxBodies: 180,
  maxParticles: 980,
};

export const PALETTE = {
  ink: '#0b1518',
  deepInk: '#050d10',
  panel: '#122226',
  bone: '#eadcb8',
  boneDim: '#aa9f86',
  brass: '#d7a64a',
  copper: '#b96b3f',
  ember: '#f07a32',
  flame: '#ffc65d',
  sluice: '#39c9bd',
  deepWater: '#126f79',
  oxidized: '#58a78e',
  rust: '#a95431',
  steel: '#9fb5bb',
  coldSteel: '#5c737b',
  oak: '#9c6638',
  oakLight: '#ca9254',
  slag: '#77736a',
  glass: '#a9ebe5',
  cork: '#c99a53',
  rubber: '#273033',
  canvas: '#766d55',
  danger: '#df5645',
  powder: '#56392f',
};

export const MATERIALS = {
  oak: {
    label: 'kiln-oak', density: 0.56, strength: 48, friction: 0.64, restitution: 0.16,
    flammability: 0.82, heatCapacity: 0.72, magnetic: false, color: PALETTE.oak, edge: '#54351e',
    detail: 'grain, tarred ends, moderate load',
  },
  steel: {
    label: 'cold steel', density: 2.72, strength: 185, friction: 0.42, restitution: 0.24,
    flammability: 0, heatCapacity: 0.38, magnetic: true, color: PALETTE.steel, edge: '#334950',
    detail: 'riveted, dense, magnetically active',
  },
  slag: {
    label: 'slag stone', density: 2.12, strength: 122, friction: 0.86, restitution: 0.08,
    flammability: 0, heatCapacity: 0.5, magnetic: false, color: PALETTE.slag, edge: '#3d3c37',
    detail: 'fractious aggregate with brutal grip',
  },
  glass: {
    label: 'crown glass', density: 1.08, strength: 18, friction: 0.26, restitution: 0.2,
    flammability: 0, heatCapacity: 0.32, magnetic: false, brittle: true, color: PALETTE.glass, edge: '#dcffff',
    detail: 'transparent, rings once, then spiders',
  },
  rubber: {
    label: 'vulcan rubber', density: 0.5, strength: 70, friction: 0.9, restitution: 0.82,
    flammability: 0.18, heatCapacity: 0.7, magnetic: false, color: PALETTE.rubber, edge: '#d2a24c',
    detail: 'high rebound, high traction',
  },
  cork: {
    label: 'cork float', density: 0.22, strength: 30, friction: 0.58, restitution: 0.22,
    flammability: 0.46, heatCapacity: 0.62, magnetic: false, color: PALETTE.cork, edge: '#735126',
    detail: 'porous, light, rides high in water',
  },
  brass: {
    label: 'cast brass', density: 2.34, strength: 116, friction: 0.38, restitution: 0.3,
    flammability: 0, heatCapacity: 0.3, magnetic: false, color: PALETTE.brass, edge: '#70521f',
    detail: 'rings bright and ignores magnets',
  },
  copper: {
    label: 'verdigris copper', density: 2.45, strength: 104, friction: 0.4, restitution: 0.26,
    flammability: 0, heatCapacity: 0.24, magnetic: false, color: PALETTE.oxidized, edge: '#245c52',
    detail: 'heat-moving nozzles, drums and coils',
  },
  canvas: {
    label: 'tarred canvas', density: 0.32, strength: 20, friction: 0.76, restitution: 0.08,
    flammability: 0.64, heatCapacity: 0.86, magnetic: false, color: PALETTE.canvas, edge: '#3a3529',
    detail: 'soft shell filled with loose grit',
  },
  powder: {
    label: 'powder casing', density: 0.92, strength: 28, friction: 0.5, restitution: 0.18,
    flammability: 1, heatCapacity: 0.4, magnetic: false, explosive: true, color: PALETTE.powder, edge: '#f07a32',
    detail: 'impact armed; heat makes it articulate',
  },
};

export const TOOL_DEFS = [
  { id: 'oak-beam', label: 'Kiln-oak beam', short: 'OAK', key: '1', category: 'structure', kind: 'rect', material: 'oak', w: 118, h: 15, behavior: 'burns, flexes, carries moderate load', icon: 'beam' },
  { id: 'steel-girder', label: 'Riveted girder', short: 'STEEL', key: '2', category: 'structure', kind: 'rect', material: 'steel', w: 124, h: 13, behavior: 'very heavy, magnetic, nearly rigid', icon: 'girder' },
  { id: 'glass-pane', label: 'Crown glass pane', short: 'GLASS', key: '3', category: 'structure', kind: 'rect', material: 'glass', w: 92, h: 10, behavior: 'transparent and brittle; cracks propagate', icon: 'glass' },
  { id: 'slag-block', label: 'Slag block', short: 'SLAG', key: '4', category: 'structure', kind: 'rect', material: 'slag', w: 48, h: 38, behavior: 'dense, rough, excellent ballast', icon: 'block' },
  { id: 'timber-crate', label: 'Timber crate', short: 'CRATE', key: '5', category: 'structure', kind: 'rect', material: 'oak', w: 42, h: 42, crate: true, behavior: 'stackable cargo; burns and splinters', icon: 'crate' },
  { id: 'cork-float', label: 'Cork pontoon', short: 'CORK', key: '6', category: 'structure', kind: 'rect', material: 'cork', w: 76, h: 20, behavior: 'floats high, light enough to toss', icon: 'float' },
  { id: 'rubber-ball', label: 'Vulcan ball', short: 'BALL', key: '7', category: 'structure', kind: 'circle', material: 'rubber', r: 16, behavior: 'bounces hard and grips walls', icon: 'ball' },
  { id: 'steel-bearing', label: 'Steel bearing', short: 'BEARING', key: '8', category: 'structure', kind: 'circle', material: 'steel', r: 10, behavior: 'small, dense, magnetically pulled', icon: 'bearing' },
  { id: 'brass-bell', label: 'Brass bell', short: 'BELL', key: '9', category: 'structure', kind: 'circle', material: 'brass', r: 18, bell: true, behavior: 'non-magnetic weight with a bright ring', icon: 'bell' },

  { id: 'paddle-wheel', label: 'Paddle wheel', short: 'WHEEL', key: '0', category: 'linkage', kind: 'circle', material: 'oak', r: 25, wheel: true, motor: true, behavior: 'motorized spokes bite water and loose parts', icon: 'wheel' },
  { id: 'rope', label: 'Tarred rope', short: 'ROPE', key: 'q', category: 'linkage', kind: 'cable', material: 'canvas', maxLength: 285, behavior: 'pulls only, sags when slack, snaps under strain', icon: 'rope' },
  { id: 'chain', label: 'Iron chain', short: 'CHAIN', key: 'w', category: 'linkage', kind: 'cable', material: 'steel', chain: true, maxLength: 255, behavior: 'rigid linkage with a high snap load', icon: 'chain' },
  { id: 'spring', label: 'Coil spring', short: 'SPRING', key: 'e', category: 'linkage', kind: 'cable', material: 'steel', spring: true, maxLength: 245, behavior: 'stores extension and pushes back', icon: 'spring' },
  { id: 'pin-joint', label: 'Pin hinge', short: 'PIN', key: 'r', category: 'linkage', kind: 'pin', material: 'steel', behavior: 'locks two anchor points while allowing rotation', icon: 'pin' },
  { id: 'piston', label: 'Brass piston', short: 'PISTON', key: 't', category: 'linkage', kind: 'cable', material: 'brass', piston: true, maxLength: 225, behavior: 'cycles its length like a pump rod', icon: 'piston' },
  { id: 'magnet', label: 'Loadstone magnet', short: 'MAGNET', key: 'y', category: 'linkage', kind: 'circle', material: 'copper', r: 20, magnet: true, behavior: 'pulls steel; opposite coils repel', icon: 'magnet' },

  { id: 'lift-balloon', label: 'Lift bladder', short: 'LIFT', key: 'a', category: 'agents', kind: 'circle', material: 'canvas', r: 28, balloon: true, behavior: 'steady buoyant lift for rigs and cargo', icon: 'balloon' },
  { id: 'rocket', label: 'Cinder rocket', short: 'ROCKET', key: 's', category: 'agents', kind: 'rect', material: 'powder', w: 52, h: 14, rocket: true, behavior: 'double-click to light a short violent burn', icon: 'rocket' },
  { id: 'powder-keg', label: 'Powder keg', short: 'BOMB', key: 'd', category: 'agents', kind: 'circle', material: 'powder', r: 17, bomb: true, behavior: 'shock and heat armed; chain reactions propagate', icon: 'bomb' },
  { id: 'water-nozzle', label: 'Sluice nozzle', short: 'WATER', key: 'f', category: 'agents', kind: 'rect', material: 'copper', w: 48, h: 18, emitter: 'water', behavior: 'continuous pressure-fed water jet', icon: 'water' },
  { id: 'fire-nozzle', label: 'Cinder nozzle', short: 'FIRE', key: 'g', category: 'agents', kind: 'rect', material: 'copper', w: 48, h: 18, emitter: 'fire', behavior: 'throws flame that climbs oak and oil', icon: 'fire' },
  { id: 'oil-drum', label: 'Oil drum', short: 'OIL', key: 'h', category: 'agents', kind: 'rect', material: 'copper', w: 34, h: 48, oil: true, behavior: 'leaks fuel when cracked or burned', icon: 'oil' },
  { id: 'sandbag', label: 'Grit sandbag', short: 'SAND', key: 'j', category: 'agents', kind: 'rect', material: 'canvas', w: 44, h: 22, sandbag: true, behavior: 'soft mass; bursts into granular piles', icon: 'sand' },

  { id: 'grab', label: 'Yard claw', short: 'GRAB', key: 'z', category: 'control', kind: 'edit', behavior: 'drag loose parts with a damped spring', icon: 'grab' },
  { id: 'erase', label: 'Cutting torch', short: 'CUT', key: 'x', category: 'control', kind: 'edit', erase: true, behavior: 'remove a body, cable or nozzle cleanly', icon: 'erase' },
];

export const CATEGORY_LABELS = {
  structure: 'Structure',
  linkage: 'Linkages',
  agents: 'Energy & agents',
  control: 'Control',
};

export const UI_COPY = {
  title: 'CINDERFALL SLUICE',
  subtitle: 'a wrecking-yard physics foundry',
  promise: '23 working parts · 6 proving grounds · 12 contracts',
  instructions: 'Drag parts into the yard. Cables attach near endpoints. Water cools and floats, fire climbs oak and oil, magnets pull steel, and overloaded joints snap loudly enough to read.',
};
