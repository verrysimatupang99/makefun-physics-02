import { TOOL_DEFS } from '../config.js';
import { clamp, distanceToSegment, snap } from '../math.js';
import { connectBodies } from '../physics/joints.js';
import {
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
} from '../scenes/yardBuilders.js';

export class Toolbelt {
  constructor() {
    this.tools = TOOL_DEFS;
    this.selected = this.tools[0];
    this.drag = null;
    this.angle = 0;
  }

  select(id) {
    const tool = this.tools.find((entry) => entry.id === id);
    if (tool) this.selected = tool;
    return tool;
  }

  selectByKey(key) {
    const tool = this.tools.find((entry) => entry.key === key.toLowerCase());
    if (tool) this.selected = tool;
    return tool;
  }

  rotate(amount) {
    this.angle += amount;
  }

  pointerDown(pos, world) {
    const tool = this.selected;
    if (tool.kind === 'edit') return;
    this.drag = {
      tool,
      startX: pos.x,
      startY: pos.y,
      x: pos.x,
      y: pos.y,
      angle: this.angle,
      snap: pos.snap,
    };
  }

  pointerMove(pos) {
    if (!this.drag) return;
    this.drag.x = pos.x;
    this.drag.y = pos.y;
  }

  pointerUp(pos, world) {
    const drag = this.drag;
    if (!drag) return null;
    this.drag = null;
    drag.x = pos.x;
    drag.y = pos.y;
    return this.commitDrag(world, drag);
  }

  commitDrag(world, drag) {
    const tool = drag.tool;
    if (tool.kind === 'cable' || tool.kind === 'pin') return this.commitLinkage(world, drag);
    const dx = drag.x - drag.startX;
    const dy = drag.y - drag.startY;
    const distance = Math.hypot(dx, dy);
    const dragAngle = distance > 16 ? Math.atan2(dy, dx) : drag.angle;
    const centerX = drag.x;
    const centerY = drag.y;
    const options = { angle: dragAngle, tags: ['player-built'] };
    let body = null;
    if (tool.kind === 'circle') {
      const common = { ...options, tags: ['player-built'] };
      if (tool.wheel) body = addWheel(world, centerX, centerY, tool.r, { ...common, motor: tool.motor });
      else if (tool.magnet) body = addMagnet(world, centerX, centerY, common);
      else if (tool.balloon) body = addBalloon(world, centerX, centerY, common);
      else if (tool.bomb) body = addBomb(world, centerX, centerY, common);
      else body = addBall(world, tool.material, centerX, centerY, tool.r, { ...common, bell: tool.bell });
    } else if (tool.emitter) {
      body = addEmitter(world, tool.emitter, centerX, centerY, dragAngle, { tags: ['player-built'] });
    } else if (tool.rocket) {
      body = addRocket(world, centerX, centerY, dragAngle, { tags: ['player-built'] });
    } else if (tool.crate) {
      body = addCrate(world, centerX, centerY, tool.w, { tags: ['player-built'] });
    } else {
      let w = tool.w;
      let h = tool.h;
      let x = centerX;
      let y = centerY;
      const beamLike = tool.w > tool.h * 2.1;
      if (beamLike && distance > 34) {
        w = clamp(distance, 36, Math.max(tool.w * 1.5, 150));
        x = (drag.startX + drag.x) / 2;
        y = (drag.startY + drag.y) / 2;
      }
      body = addBlock(world, tool.material, x, y, w, h, {
        ...options,
        angle: beamLike ? dragAngle : drag.angle,
        oil: tool.oil,
        sandbag: tool.sandbag,
      });
    }
    if (body && distance > 30 && !body.fixed && !tool.emitter && !tool.rocket) {
      body.vx += dx * 0.8;
      body.vy += dy * 0.8;
    }
    return body;
  }

  commitLinkage(world, drag) {
    const ax = drag.startX;
    const ay = drag.startY;
    const bx = drag.x;
    const by = drag.y;
    const pick = (x, y, exclude) => world.nearestBody(x, y, 24, (body) => body !== exclude);
    const bodyA = pick(ax, ay, null) ?? world.findBodyAt(ax, ay, 8);
    const bodyB = pick(bx, by, bodyA) ?? world.findBodyAt(bx, by, 8);
    if (bodyA && bodyA === bodyB) return null;
    const la = bodyA ? bodyA.worldToLocal(ax, ay) : { x: ax, y: ay };
    const lb = bodyB ? bodyB.worldToLocal(bx, by) : { x: bx, y: by };
    const tool = drag.tool;
    const type = tool.kind === 'pin' ? 'pin' : tool.piston ? 'piston' : tool.spring ? 'spring' : tool.chain ? 'chain' : 'rope';
    const restLength = type === 'pin' ? 0 : clamp(Math.hypot(bx - ax, by - ay), 12, tool.maxLength ?? 280);
    return connectBodies(world, type, bodyA, bodyB, la.x, la.y, lb.x, lb.y, {
      restLength,
      tags: ['player-built'],
      amplitude: 24,
      speed: 2,
    });
  }

  eraseAt(pos, world) {
    const body = world.findBodyAt(pos.x, pos.y, 5);
    if (body && !body.fixed) {
      world.removeBody(body);
      return true;
    }
    let best = null;
    let bestDistance = 9;
    for (const joint of world.joints) {
      if (joint.broken) continue;
      const a = joint.anchorA();
      const b = joint.anchorB();
      const distance = distanceToSegment(pos.x, pos.y, a.x, a.y, b.x, b.y);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = joint;
      }
    }
    if (best) {
      best.cut(world, 'torch');
      return true;
    }
    return false;
  }

  ghost(mouse, world) {
    const tool = this.selected;
    if (tool.kind === 'edit') return null;
    if (this.drag) {
      const drag = this.drag;
      if (tool.kind === 'cable' || tool.kind === 'pin') return { kind: 'line', x1: drag.startX, y1: drag.startY, x2: drag.x, y2: drag.y, valid: true };
      if (tool.kind === 'circle') return { kind: 'circle', x: drag.x, y: drag.y, r: tool.r, valid: true };
      const dx = drag.x - drag.startX;
      const dy = drag.y - drag.startY;
      const distance = Math.hypot(dx, dy);
      const beamLike = tool.w > tool.h * 2.1;
      const angle = beamLike && distance > 16 ? Math.atan2(dy, dx) : drag.angle;
      const x = beamLike && distance > 34 ? (drag.startX + drag.x) / 2 : drag.x;
      const y = beamLike && distance > 34 ? (drag.startY + drag.y) / 2 : drag.y;
      return { kind: 'rect', x, y, w: beamLike && distance > 34 ? clamp(distance, 36, 190) : tool.w, h: tool.h, angle, valid: true };
    }
    const x = mouse.snap ? snap(mouse.x, 8) : mouse.x;
    const y = mouse.snap ? snap(mouse.y, 8) : mouse.y;
    if (tool.kind === 'circle') return { kind: 'circle', x, y, r: tool.r, valid: true };
    if (tool.kind === 'rect') return { kind: 'rect', x, y, w: tool.w, h: tool.h, angle: this.angle, valid: true };
    return null;
  }
}
