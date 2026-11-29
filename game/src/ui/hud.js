import { CATEGORY_LABELS, MATERIALS, TOOL_DEFS } from '../config.js';
import { PROVING_GROUNDS } from '../scenes/provingGrounds.js';

export class Hud {
  constructor(actions) {
    this.actions = actions;
    this.activeToolId = null;
    this.activeSceneId = null;
    this.contractSignature = '';
    this.buildToolPanel();
    this.buildSceneRail();
    this.bindControls();
  }

  el(id) {
    return document.getElementById(id);
  }

  buildToolPanel() {
    const host = this.el('tool-categories');
    host.innerHTML = '';
    const categories = [...new Set(TOOL_DEFS.map((tool) => tool.category))];
    for (const category of categories) {
      const section = document.createElement('section');
      section.className = 'tool-category';
      const title = document.createElement('h3');
      title.textContent = CATEGORY_LABELS[category] ?? category;
      const grid = document.createElement('div');
      grid.className = 'tool-grid';
      for (const tool of TOOL_DEFS.filter((entry) => entry.category === category)) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'tool-button';
        button.dataset.tool = tool.id;
        button.title = `${tool.label} — ${tool.behavior}`;
        button.innerHTML = `${iconSvg(tool.icon)}<span class="tool-label">${tool.short}</span><kbd>${tool.key}</kbd>`;
        button.addEventListener('click', () => this.actions.selectTool?.(tool.id));
        grid.appendChild(button);
      }
      section.append(title, grid);
      host.appendChild(section);
    }
  }

  buildSceneRail() {
    const host = this.el('scene-rail');
    host.innerHTML = '';
    for (const scene of PROVING_GROUNDS) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'scene-button';
      button.dataset.scene = scene.id;
      button.innerHTML = `<strong>${scene.name}</strong><small>${scene.epithet}</small>`;
      button.addEventListener('click', () => this.actions.loadScene?.(scene.id));
      host.appendChild(button);
    }
    const open = document.createElement('button');
    open.type = 'button';
    open.className = 'scene-button';
    open.dataset.scene = 'open';
    open.innerHTML = '<strong>Open Yard</strong><small>empty basin for free builds</small>';
    open.addEventListener('click', () => this.actions.loadScene?.('open'));
    host.appendChild(open);
  }

  bindControls() {
    this.el('pause-button').addEventListener('click', () => this.actions.togglePause?.());
    this.el('step-button').addEventListener('click', () => this.actions.stepFrame?.());
    this.el('speed-button').addEventListener('click', () => this.actions.cycleTimeScale?.());
    this.el('reset-button').addEventListener('click', () => this.actions.resetScene?.());
    this.el('mute-button').addEventListener('click', () => this.actions.toggleMute?.());
    this.el('intro-enter').addEventListener('click', () => this.actions.dismissIntro?.());
    this.el('ledger-button').addEventListener('click', () => this.el('contract-card').classList.toggle('expanded'));
  }

  update(world, selectedTool, scene, ledger, state) {
    this.updateToolSelection(selectedTool);
    this.updateSceneStatus(scene);
    this.updateInspector(selectedTool);
    this.updateStats(world, state);
    this.updateContracts(ledger);
  }

  updateToolSelection(tool) {
    if (!tool || tool.id === this.activeToolId) return;
    this.activeToolId = tool.id;
    for (const button of document.querySelectorAll('.tool-button')) button.classList.toggle('active', button.dataset.tool === tool.id);
  }

  updateSceneStatus(scene) {
    const id = scene?.id ?? 'open';
    if (id !== this.activeSceneId) {
      this.activeSceneId = id;
      for (const button of document.querySelectorAll('.scene-button')) button.classList.toggle('active', button.dataset.scene === id);
    }
    this.el('scene-title').textContent = scene?.name ?? 'Open Yard';
    this.el('scene-brief').textContent = scene?.brief ?? 'An empty basin, a water spout and no supervision: build anything.';
  }

  updateInspector(tool) {
    if (!tool) return;
    const material = MATERIALS[tool.material] ?? MATERIALS.oak;
    this.el('inspector-title').textContent = tool.label;
    this.el('inspector-behavior').textContent = tool.behavior;
    const stats = [
      ['material', material.label],
      ['density', `${material.density.toFixed(2)}× water`],
      ['strength', `${material.strength} kN`],
      ['friction', material.friction.toFixed(2)],
      ['fire risk', `${Math.round(material.flammability * 100)}%`],
      ['magnetic', material.magnetic ? 'yes' : 'no'],
    ];
    this.el('inspector-stats').innerHTML = stats.map(([name, value]) => `<li><span>${name}</span><strong>${value}</strong></li>`).join('');
  }

  updateStats(world, state) {
    const counts = world.summaryCounts();
    this.el('stat-bodies').textContent = counts.bodies;
    this.el('stat-joints').textContent = counts.joints;
    this.el('stat-particles').textContent = counts.particles;
    this.el('stat-fractures').textContent = counts.fractures;
    this.el('stat-snaps').textContent = counts.snaps;
    this.el('stat-steam').textContent = counts.steam;
    this.el('stat-time').textContent = `${world.time.toFixed(1)}s`;
    this.el('pause-button').textContent = state.paused ? 'RUN' : 'HOLD';
    this.el('pause-button').classList.toggle('warn', state.paused);
    this.el('speed-button').textContent = `${state.timeScale}×`;
    this.el('mute-button').textContent = state.muted ? 'MUTED' : 'SOUND ON';
    this.el('fps-readout').textContent = `${Math.round(state.fps)} fps`;
  }

  updateContracts(ledger) {
    const rows = ledger.rows();
    const signature = rows.map((row) => `${row.contract.id}:${row.progress.toFixed(1)}:${row.complete}`).join('|') + ledger.totalCompletedInGame();
    if (signature === this.contractSignature) return;
    this.contractSignature = signature;
    const complete = rows.filter((row) => row.complete).length;
    this.el('contract-scene-count').textContent = `${complete}/${rows.length}`;
    this.el('ledger-total').textContent = `${ledger.totalCompletedInGame()} seals`;
    const host = this.el('contract-rows');
    if (!rows.length) {
      host.innerHTML = '<div class="contract-row"><strong>Free Foundry</strong><p>No contract is watching the open yard. Make your own trouble.</p></div>';
      return;
    }
    host.innerHTML = rows.map((row) => {
      const progress = row.contract.type === 'sustain-tag' ? `${Math.min(row.progress, row.target).toFixed(1)}s` : `${Math.min(row.target, Math.floor(row.progress))}/${row.target}`;
      return `<article class="contract-row${row.complete ? ' complete' : ''}">
        <header><strong>${row.contract.name}</strong><em>${row.complete ? 'SEALED' : `+${row.contract.reward} brass`}</em></header>
        <p>${row.contract.text}</p>
        <div class="progress-track"><div class="progress-fill" style="width:${Math.round(row.ratio * 100)}%"></div></div>
        <div class="progress-label">${progress}</div>
      </article>`;
    }).join('');
  }

  toast(message, tone = 'sluice') {
    const host = this.el('toast-layer');
    const node = document.createElement('div');
    node.className = `toast ${tone}`;
    node.textContent = message;
    host.appendChild(node);
    while (host.children.length > 4) host.firstElementChild.remove();
    setTimeout(() => node.remove(), 3500);
  }

  showIntro() {
    this.el('intro-modal').classList.remove('hidden');
  }

  hideIntro() {
    this.el('intro-modal').classList.add('hidden');
  }
}

function iconSvg(name) {
  const stroke = 'currentColor';
  const common = `fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"`;
  const fill = `fill="currentColor" stroke="none"`;
  const shapes = {
    beam: `<path ${common} d="M3 13h18v5H3zM6 13v5M12 13v5M18 13v5"/>`,
    girder: `<path ${common} d="M3 9h18M3 15h18M5 9v6M19 9v6M8 9v6M16 9v6"/>`,
    glass: `<path ${common} d="M6 3h12v18H6zM6 3l12 18M18 3L6 21"/>`,
    block: `<path ${common} d="M5 6h14v12H5zM5 10h14M10 6v4M15 10v8"/>`,
    crate: `<path ${common} d="M4 4h16v16H4zM4 4l16 16M20 4L4 20"/>`,
    float: `<path ${common} d="M4 13c3-3 13-3 16 0v5H4zM7 13v5M12 13v5M17 13v5"/>`,
    ball: `<circle ${common} cx="12" cy="12" r="8"/><path ${common} d="M5 10c4 3 10 3 14 0"/>`,
    bearing: `<circle ${common} cx="12" cy="12" r="7"/><circle ${fill} cx="12" cy="12" r="2"/>`,
    bell: `<path ${common} d="M7 17h10M9 17V9a3 3 0 016 0v8M10 20h4"/>`,
    wheel: `<circle ${common} cx="12" cy="12" r="8"/><path ${common} d="M12 4v16M4 12h16M6.5 6.5l11 11M17.5 6.5l-11 11"/>`,
    rope: `<path ${common} d="M4 6c4 8 12 8 16 0M4 18c4-8 12-8 16 0"/>`,
    chain: `<ellipse ${common} cx="8" cy="12" rx="4" ry="6"/><ellipse ${common} cx="16" cy="12" rx="4" ry="6"/>`,
    spring: `<path ${common} d="M3 12h3l2-5 4 10 4-10 2 5h3"/>`,
    pin: `<circle ${common} cx="12" cy="12" r="4"/><path ${common} d="M12 2v6M12 16v6M2 12h6M16 12h6"/>`,
    piston: `<path ${common} d="M3 9h8v6H3zM11 12h7M18 8v8"/>`,
    magnet: `<path ${common} d="M7 4v8a5 5 0 0010 0V4M7 4h4v5H7zM13 4h4v5h-4z"/>`,
    balloon: `<ellipse ${common} cx="12" cy="9" rx="7" ry="8"/><path ${common} d="M9 17l3 4 3-4"/>`,
    rocket: `<path ${common} d="M4 14l8-8 8 8-8 8zM12 6v16M7 17l-3 3M17 17l3 3"/>`,
    bomb: `<circle ${common} cx="11" cy="14" r="7"/><path ${common} d="M15 8c2-4 5-3 5-5"/>`,
    water: `<path ${common} d="M12 3c4 5 6 8 6 11a6 6 0 01-12 0c0-3 2-6 6-11z"/>`,
    fire: `<path ${common} d="M12 3c4 4-2 6 4 10a4 4 0 11-8 0c0-4 3-5 4-10z"/>`,
    oil: `<path ${common} d="M5 5h14v14H5zM5 10h14M9 14h6"/>`,
    sand: `<path ${common} d="M4 18c3-8 13-8 16 0M8 14h8M10 10h4"/>`,
    grab: `<path ${common} d="M7 4v8a5 5 0 0010 0V4M7 12L4 8M17 12l3-4M12 17v4"/>`,
    erase: `<path ${common} d="M5 19L19 5M15 5l4 4M4 14l6 6"/>`
  };
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${shapes[name] ?? shapes.beam}</svg>`;
}
