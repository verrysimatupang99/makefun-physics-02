import { clamp } from './math.js';

export class InputController {
  constructor(canvas, renderer, world, toolbelt, camera, actions) {
    this.canvas = canvas;
    this.renderer = renderer;
    this.world = world;
    this.toolbelt = toolbelt;
    this.camera = camera;
    this.actions = actions;
    this.mouse = { x: 640, y: 360, stageX: 640, stageY: 360, down: false, button: 0, snap: false };
    this.grabbed = null;
    this.keys = new Set();
    this.install();
  }

  install() {
    window.addEventListener('resize', () => this.renderer.resize());
    this.canvas.addEventListener('contextmenu', (event) => event.preventDefault());
    this.canvas.addEventListener('pointerdown', (event) => this.onPointerDown(event));
    window.addEventListener('pointermove', (event) => this.onPointerMove(event));
    window.addEventListener('pointerup', (event) => this.onPointerUp(event));
    this.canvas.addEventListener('dblclick', (event) => this.onDoubleClick(event));
    window.addEventListener('wheel', (event) => this.onWheel(event), { passive: false });
    window.addEventListener('keydown', (event) => this.onKeyDown(event));
    window.addEventListener('keyup', (event) => this.keys.delete(event.code));
  }

  updateMouse(event) {
    const position = this.renderer.screenToWorld(event.clientX, event.clientY, this.camera);
    this.mouse = { ...this.mouse, ...position, snap: this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') };
  }

  onPointerDown(event) {
    if (event.target !== this.canvas) return;
    this.canvas.setPointerCapture?.(event.pointerId);
    this.updateMouse(event);
    this.mouse.down = true;
    this.mouse.button = event.button;
    this.actions.userGesture?.();
    if (event.button === 2) {
      this.toolbelt.eraseAt(this.mouse, this.world);
      return;
    }
    if (event.button !== 0) return;
    if (this.toolbelt.selected.erase) {
      this.toolbelt.eraseAt(this.mouse, this.world);
      return;
    }
    if (this.toolbelt.selected.id === 'grab') {
      this.startGrab();
      return;
    }
    this.toolbelt.pointerDown(this.mouse, this.world);
  }

  onPointerMove(event) {
    this.updateMouse(event);
    if (this.toolbelt.drag) this.toolbelt.pointerMove(this.mouse);
  }

  onPointerUp(event) {
    this.updateMouse(event);
    this.mouse.down = false;
    if (this.grabbed) {
      this.grabbed = null;
      return;
    }
    if (event.button === 0 && this.toolbelt.drag) this.toolbelt.pointerUp(this.mouse, this.world);
  }

  onDoubleClick(event) {
    this.updateMouse(event);
    const body = this.world.findBodyAt(this.mouse.x, this.mouse.y, 8);
    if (!body) return;
    if (body.bomb) body.fuse = Math.min(body.fuse < 0 ? 99 : body.fuse, 0.12);
    if (body.rocket) body.ignited = true;
    if (body.magnet) body.polarity *= -1;
    if (body.emitter) {
      body.fixed = !body.fixed;
      body.computeMass();
    }
  }

  onWheel(event) {
    if (event.target.closest?.('#hud')) return;
    event.preventDefault();
    if (event.altKey || event.ctrlKey || event.metaKey) {
      const before = this.renderer.screenToWorld(event.clientX, event.clientY, this.camera);
      this.camera.zoom = clamp(this.camera.zoom * (event.deltaY > 0 ? 0.9 : 1.11), 0.58, 1.9);
      const after = this.renderer.screenToWorld(event.clientX, event.clientY, this.camera);
      this.camera.x += before.x - after.x;
      this.camera.y += before.y - after.y;
    } else {
      this.toolbelt.rotate((event.deltaY > 0 ? 1 : -1) * (Math.PI / 24));
    }
  }

  onKeyDown(event) {
    if (event.repeat && event.code === 'Space') return;
    this.keys.add(event.code);
    this.actions.userGesture?.();
    const key = event.key.toLowerCase();
    if (key === ' ') {
      event.preventDefault();
      this.actions.togglePause?.();
      return;
    }
    if (key === 'r') {
      this.toolbelt.rotate(Math.PI / 12);
      return;
    }
    if (key === 'backspace' || key === 'delete') {
      this.actions.resetScene?.();
      return;
    }
    if (key === 'enter') {
      this.actions.dismissIntro?.();
      return;
    }
    if (key === 'm') {
      this.actions.toggleMute?.();
      return;
    }
    if (key === '+' || key === '=') this.camera.zoom = clamp(this.camera.zoom * 1.1, 0.58, 1.9);
    if (key === '-' || key === '_') this.camera.zoom = clamp(this.camera.zoom * 0.9, 0.58, 1.9);
    const tool = this.toolbelt.selectByKey(key);
    if (tool) this.actions.toolSelected?.(tool);
  }

  startGrab() {
    const body = this.world.findBodyAt(this.mouse.x, this.mouse.y, 8);
    if (!body || body.fixed) return;
    const local = body.worldToLocal(this.mouse.x, this.mouse.y);
    this.grabbed = { body, lx: local.x, ly: local.y, x: this.mouse.x, y: this.mouse.y };
  }

  update(dt) {
    const panSpeed = 520 * dt / this.camera.zoom;
    if (this.keys.has('ArrowLeft')) this.camera.x -= panSpeed;
    if (this.keys.has('ArrowRight')) this.camera.x += panSpeed;
    if (this.keys.has('ArrowUp')) this.camera.y -= panSpeed;
    if (this.keys.has('ArrowDown')) this.camera.y += panSpeed;
    this.camera.x = clamp(this.camera.x, 380, 900);
    this.camera.y = clamp(this.camera.y, 230, 520);
    if (!this.grabbed) return;
    const { body, lx, ly } = this.grabbed;
    if (!this.world.bodies.includes(body)) {
      this.grabbed = null;
      return;
    }
    const anchor = body.localToWorld(lx, ly);
    this.grabbed.x = anchor.x;
    this.grabbed.y = anchor.y;
    const dx = this.mouse.x - anchor.x;
    const dy = this.mouse.y - anchor.y;
    const stiffness = 28 * body.mass;
    const damping = 5.5 * body.mass;
    body.applyForce(dx * stiffness - body.vx * damping, dy * stiffness - body.vy * damping, anchor.x - body.x, anchor.y - body.y);
  }

  tether() {
    if (!this.grabbed) return null;
    return { x1: this.grabbed.x, y1: this.grabbed.y, x2: this.mouse.x, y2: this.mouse.y };
  }
}
