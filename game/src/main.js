import { STAGE } from './config.js';
import { PhysicsWorld } from './physics/world.js';
import { FoundryRenderer } from './render/renderer.js';
import { Toolbelt } from './tools/toolbox.js';
import { InputController } from './input.js';
import { Hud } from './ui/hud.js';
import { AudioDirector } from './audio.js';
import { ContractLedger } from './systems/contracts.js';
import { loadProvingGround, buildOpenYard } from './scenes/provingGrounds.js';
import { addInvisibleBounds } from './scenes/yardBuilders.js';
import { prepareScreenshotScenario } from './shotMode.js';

const canvas = document.getElementById('game-canvas');
const world = new PhysicsWorld();
const renderer = new FoundryRenderer(canvas);
const toolbelt = new Toolbelt();
const audio = new AudioDirector();
const ledger = new ContractLedger();
const camera = { x: 640, y: 360, zoom: 1 };
const params = new URLSearchParams(window.location.search);

let scene = null;
let paused = false;
let stepOnce = false;
let timeScale = 1;
let fps = 60;
let introVisible = true;

function loadScene(id, announce = true) {
  if (id === 'open') {
    world.clear(9917);
    addOpenYardWithBounds();
    scene = null;
    ledger.startScene({ contracts: [] });
  } else {
    scene = loadProvingGround(world, id);
    ledger.startScene(scene);
  }
  camera.x = 640;
  camera.y = 360;
  camera.zoom = 1;
  if (announce) hud.toast(scene ? `${scene.name} rigged` : 'Open yard cleared', 'sluice');
  return scene;
}

function addOpenYardWithBounds() {
  addInvisibleBounds(world);
  buildOpenYard(world);
}

const hud = new Hud({
  selectTool(id) {
    toolbelt.select(id);
    audio.unlock();
  },
  loadScene(id) {
    audio.unlock();
    loadScene(id);
  },
  togglePause,
  resetScene() {
    loadScene(scene?.id ?? 'open');
  },
  toggleMute() {
    audio.unlock();
    audio.setMuted(!audio.muted);
  },
  stepFrame() {
    if (paused) stepOnce = true;
  },
  cycleTimeScale() {
    const choices = [0.25, 0.5, 1, 2];
    timeScale = choices[(choices.indexOf(timeScale) + 1) % choices.length];
  },
  dismissIntro,
});

const input = new InputController(canvas, renderer, world, toolbelt, camera, {
  userGesture() {
    audio.unlock();
    if (introVisible) dismissIntro();
  },
  togglePause,
  resetScene() {
    loadScene(scene?.id ?? 'open');
  },
  dismissIntro,
  toggleMute() {
    audio.unlock();
    audio.setMuted(!audio.muted);
  },
  toolSelected() {
    audio.unlock();
  },
});

function togglePause() {
  paused = !paused;
}

function dismissIntro() {
  introVisible = false;
  hud.hideIntro();
}

const requestedScene = params.get('scene') ?? 'crane';
const requestedShot = params.get('shot');
if (requestedShot) {
  prepareScreenshotScenario(world, requestedShot, (sceneId) => loadScene(sceneId, false));
  ledger.update(world, 0);
  paused = true;
  introVisible = false;
  hud.hideIntro();
} else {
  loadScene(requestedScene, false);
  hud.showIntro();
}

let lastTime = performance.now();
let accumulator = 0;

function frame(now) {
  const realDt = Math.min(0.05, (now - lastTime) / 1000 || 0.016);
  lastTime = now;
  fps = fps * 0.92 + (1 / Math.max(realDt, 0.001)) * 0.08;
  input.update(realDt);
  const shouldStep = !paused || stepOnce;
  if (shouldStep) {
    accumulator += realDt * timeScale;
    const fixed = STAGE.fixedDt;
    let steps = 0;
    while (accumulator >= fixed && steps < 5) {
      world.step(fixed);
      ledger.update(world, fixed);
      audio.handleEvents(world.events);
      for (const contract of ledger.recentlyCompleted) hud.toast(`${contract.name} sealed · +${contract.reward} brass`, 'sluice');
      accumulator -= fixed;
      steps += 1;
    }
    if (steps === 5) accumulator = 0;
    stepOnce = false;
  }
  renderer.render(world, {
    camera,
    placementGhost: requestedShot ? null : toolbelt.ghost(input.mouse, world),
    grabTether: input.tether(),
  });
  hud.update(world, toolbelt.selected, scene, ledger, {
    paused,
    timeScale,
    muted: audio.muted,
    fps,
  });
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

window.CINDERFALL = {
  world,
  camera,
  toolbelt,
  loadScene,
  renderer,
  version: 'sluice-2',
};
