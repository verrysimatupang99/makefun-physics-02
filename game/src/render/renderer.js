import { PALETTE, STAGE } from '../config.js';
import { clamp, hash01, lerp, TAU } from '../math.js';
import { drawMaterialBody, roundedRect } from './materialPaint.js';

export class FoundryRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.width = 1;
    this.height = 1;
    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;
    this.dpr = 1;
    this.resize();
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.width = Math.max(1, rect.width);
    this.height = Math.max(1, rect.height);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.scale = Math.min(this.width / STAGE.width, this.height / STAGE.height);
    this.offsetX = (this.width - STAGE.width * this.scale) / 2;
    this.offsetY = (this.height - STAGE.height * this.scale) / 2;
  }

  screenToWorld(clientX, clientY, camera) {
    const rect = this.canvas.getBoundingClientRect();
    const sx = (clientX - rect.left - this.offsetX) / this.scale;
    const sy = (clientY - rect.top - this.offsetY) / this.scale;
    return {
      x: (sx - STAGE.width / 2) / camera.zoom + camera.x,
      y: (sy - STAGE.height / 2) / camera.zoom + camera.y,
      stageX: sx,
      stageY: sy,
    };
  }

  render(world, view) {
    const ctx = this.ctx;
    const camera = view.camera;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.fillStyle = PALETTE.deepInk;
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.save();
    ctx.translate(this.offsetX, this.offsetY);
    ctx.scale(this.scale, this.scale);
    ctx.beginPath();
    ctx.rect(0, 0, STAGE.width, STAGE.height);
    ctx.clip();
    this.drawBackdrop(ctx, camera, world.time);
    ctx.save();
    const shake = world.shake;
    const shakeX = shake ? (hash01(Math.floor(world.time * 91) + 3) - 0.5) * shake : 0;
    const shakeY = shake ? (hash01(Math.floor(world.time * 83) + 8) - 0.5) * shake : 0;
    ctx.translate(STAGE.width / 2, STAGE.height / 2);
    ctx.scale(camera.zoom, camera.zoom);
    ctx.translate(-camera.x + shakeX, -camera.y + shakeY);

    this.drawFluidZones(ctx, world);
    this.drawTargetZones(ctx, world);
    this.drawParticleLayer(ctx, world, ['sand', 'oil', 'water']);
    this.drawJoints(ctx, world);
    this.drawBodies(ctx, world, false);
    this.drawParticleLayer(ctx, world, ['debris', 'dust']);
    this.drawBodies(ctx, world, true);
    this.drawParticleLayer(ctx, world, ['steam', 'smoke']);
    this.drawFireAndSparks(ctx, world);
    this.drawEffects(ctx, world);
    if (view.placementGhost) this.drawPlacementGhost(ctx, view.placementGhost, world.time);
    if (view.grabTether) this.drawGrabTether(ctx, view.grabTether);
    ctx.restore();
    this.drawForegroundAtmosphere(ctx, world.time);
    ctx.restore();
  }

  drawBackdrop(ctx, camera, time) {
    const sky = ctx.createLinearGradient(0, 0, 0, STAGE.height);
    sky.addColorStop(0, '#192b2e');
    sky.addColorStop(0.46, '#102025');
    sky.addColorStop(1, '#061114');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, STAGE.width, STAGE.height);

    ctx.save();
    ctx.globalAlpha = 0.52;
    for (let i = 0; i < 46; i++) {
      const x = (hash01(i * 13) * 1420 - 70 + (i % 3) * time * 1.6) % 1420 - 70;
      const y = 42 + hash01(i * 19) * 238;
      const r = 1 + hash01(i * 7) * 2.2;
      ctx.fillStyle = i % 5 === 0 ? 'rgba(240,120,50,0.38)' : 'rgba(231,216,182,0.12)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.fill();
    }
    ctx.restore();

    ctx.save();
    ctx.translate((640 - camera.x) * 0.055, 0);
    ctx.fillStyle = '#081619';
    ctx.globalAlpha = 0.9;
    for (const sil of BACKDROP_SILHOUETTES) {
      if (sil.type === 'rect') ctx.fillRect(sil.x, sil.y, sil.w, sil.h);
      if (sil.type === 'chimney') {
        ctx.fillRect(sil.x, sil.y, sil.w, sil.h);
        ctx.beginPath();
        ctx.moveTo(sil.x - 5, sil.y);
        ctx.lineTo(sil.x + sil.w / 2, sil.y - 32);
        ctx.lineTo(sil.x + sil.w + 5, sil.y);
        ctx.closePath();
        ctx.fill();
      }
      if (sil.type === 'crane') {
        ctx.strokeStyle = '#081619';
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(sil.x, sil.y);
        ctx.lineTo(sil.x, sil.y - sil.h);
        ctx.lineTo(sil.x + sil.w, sil.y - sil.h + 22);
        ctx.moveTo(sil.x, sil.y - sil.h);
        ctx.lineTo(sil.x - sil.w * 0.28, sil.y - sil.h + 44);
        ctx.stroke();
      }
    }
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.strokeStyle = '#e7d8b6';
    ctx.lineWidth = 1;
    for (let x = 80; x < STAGE.width; x += 160) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x - 80, STAGE.height);
      ctx.stroke();
    }
    ctx.restore();

    const haze = ctx.createLinearGradient(0, 310, 0, 720);
    haze.addColorStop(0, 'rgba(20,116,124,0)');
    haze.addColorStop(1, 'rgba(20,116,124,0.2)');
    ctx.fillStyle = haze;
    ctx.fillRect(0, 310, STAGE.width, 410);
  }

  drawFluidZones(ctx, world) {
    for (const zone of world.fluidZones) {
      if (!zone.visual) continue;
      ctx.save();
      const gradient = ctx.createLinearGradient(0, zone.y, 0, zone.y + zone.h);
      gradient.addColorStop(0, 'rgba(57,201,189,0.35)');
      gradient.addColorStop(0.35, 'rgba(18,111,121,0.4)');
      gradient.addColorStop(1, 'rgba(6,39,48,0.62)');
      ctx.fillStyle = gradient;
      ctx.fillRect(zone.x, zone.y, zone.w, zone.h);
      ctx.strokeStyle = 'rgba(170,248,240,0.58)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let x = zone.x; x <= zone.x + zone.w; x += 12) {
        const y = zone.y + Math.sin(x * 0.045 + world.time * 2.8) * 3.2;
        if (x === zone.x) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.globalAlpha = 0.18;
      ctx.strokeStyle = '#9ff6ed';
      for (let y = zone.y + 28; y < zone.y + zone.h; y += 28) {
        ctx.beginPath();
        ctx.moveTo(zone.x, y + Math.sin(world.time + y) * 2);
        ctx.lineTo(zone.x + zone.w, y + Math.cos(world.time + y) * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  drawTargetZones(ctx, world) {
    for (const effect of world.effects) {
      if (effect.type !== 'zone') continue;
      const { zone, label } = effect;
      ctx.save();
      ctx.globalAlpha = 0.74 + Math.sin(world.time * 4) * 0.1;
      ctx.strokeStyle = PALETTE.brass;
      ctx.setLineDash([7, 6]);
      ctx.lineWidth = 2;
      ctx.strokeRect(zone.x, zone.y, zone.w, zone.h);
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(216,165,72,0.09)';
      ctx.fillRect(zone.x, zone.y, zone.w, zone.h);
      ctx.fillStyle = PALETTE.brass;
      ctx.font = '700 10px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(label, zone.x + zone.w / 2, zone.y - 7);
      ctx.restore();
    }
  }

  drawParticleLayer(ctx, world, types) {
    for (const p of world.particles.particles) {
      if (!types.includes(p.type)) continue;
      const alpha = clamp(p.life / p.maxLife, 0, 1);
      ctx.save();
      if (p.type === 'water') {
        ctx.globalAlpha = 0.36 + alpha * 0.5;
        ctx.fillStyle = '#65e5dc';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 0.82, 0, TAU);
        ctx.fill();
        ctx.fillStyle = 'rgba(230,255,255,0.5)';
        ctx.beginPath();
        ctx.arc(p.x - p.r * 0.22, p.y - p.r * 0.26, p.r * 0.22, 0, TAU);
        ctx.fill();
      } else if (p.type === 'oil') {
        ctx.globalAlpha = 0.45 + alpha * 0.35;
        ctx.fillStyle = '#261c12';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, TAU);
        ctx.fill();
        ctx.fillStyle = 'rgba(216,165,72,0.25)';
        ctx.beginPath();
        ctx.arc(p.x - 1, p.y - 1, p.r * 0.38, 0, TAU);
        ctx.fill();
      } else if (p.type === 'sand') {
        ctx.globalAlpha = 0.48 + alpha * 0.42;
        ctx.fillStyle = '#b98c50';
        ctx.fillRect(p.x - p.r * 0.55, p.y - p.r * 0.45, p.r * 1.1, p.r * 0.9);
      } else if (p.type === 'debris') {
        ctx.globalAlpha = 0.35 + alpha * 0.55;
        ctx.fillStyle = p.id % 3 ? '#6b513b' : '#9fb5bb';
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.seed + p.life * 4);
        ctx.fillRect(-p.r, -p.r * 0.45, p.r * 2, p.r * 0.9);
        ctx.restore();
      } else if (p.type === 'smoke' || p.type === 'steam' || p.type === 'dust') {
        const steam = p.type === 'steam';
        ctx.globalAlpha = (steam ? 0.22 : 0.17) * alpha;
        ctx.fillStyle = steam ? '#c9fbf2' : p.type === 'dust' ? '#a98d64' : '#839095';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * (1.4 + (1 - alpha) * 2.3), 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  drawJoints(ctx, world) {
    for (const joint of world.joints) {
      if (joint.broken) continue;
      const a = joint.anchorA();
      const b = joint.anchorB();
      if (joint.type === 'rope') this.drawRope(ctx, a, b, joint);
      else if (joint.type === 'chain') this.drawChain(ctx, a, b, joint);
      else if (joint.type === 'spring') this.drawSpring(ctx, a, b, joint);
      else if (joint.type === 'piston') this.drawPiston(ctx, a, b, joint);
      else this.drawPin(ctx, a, b, joint);
    }
  }

  drawRope(ctx, a, b, joint) {
    const slack = Math.max(0, joint.restLength - Math.hypot(b.x - a.x, b.y - a.y));
    const sag = clamp(slack * 0.28, 0, 42);
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2 + sag;
    ctx.save();
    ctx.strokeStyle = joint.strain > joint.breakStrain * 0.72 ? PALETTE.danger : '#7a5635';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.quadraticCurveTo(mx, my, b.x, b.y);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(234,220,184,0.24)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y - 1);
    ctx.quadraticCurveTo(mx, my - 1, b.x, b.y - 1);
    ctx.stroke();
    ctx.restore();
  }

  drawChain(ctx, a, b, joint) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const length = Math.hypot(dx, dy);
    const angle = Math.atan2(dy, dx);
    const links = Math.max(2, Math.floor(length / 13));
    ctx.save();
    ctx.strokeStyle = joint.strain > joint.breakStrain * 0.72 ? PALETTE.danger : '#a9bdc2';
    ctx.lineWidth = 1.8;
    for (let i = 0; i <= links; i++) {
      const t = i / links;
      const x = lerp(a.x, b.x, t);
      const y = lerp(a.y, b.y, t);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle + (i % 2 ? Math.PI / 2 : 0));
      ctx.beginPath();
      ctx.ellipse(0, 0, 5.6, 2.9, 0, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  drawSpring(ctx, a, b, joint) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const length = Math.hypot(dx, dy) || 1;
    const nx = dx / length;
    const ny = dy / length;
    const tx = -ny;
    const ty = nx;
    const coils = 10;
    ctx.save();
    ctx.strokeStyle = '#c5d4d7';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    for (let i = 1; i < coils; i++) {
      const t = i / coils;
      const width = (i % 2 ? 7 : -7) * clamp(length / 90, 0.5, 1.15);
      ctx.lineTo(a.x + dx * t + tx * width, a.y + dy * t + ty * width);
    }
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.restore();
  }

  drawPiston(ctx, a, b, joint) {
    const angle = Math.atan2(b.y - a.y, b.x - a.x);
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    ctx.save();
    ctx.translate(a.x, a.y);
    ctx.rotate(angle);
    ctx.fillStyle = '#6f5428';
    ctx.fillRect(0, -6, length * 0.55, 12);
    ctx.fillStyle = PALETTE.brass;
    ctx.fillRect(length * 0.42, -3.5, length * 0.58, 7);
    ctx.strokeStyle = '#2d2214';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(0, -6, length * 0.55, 12);
    ctx.restore();
  }

  drawPin(ctx, a, b, joint) {
    ctx.save();
    ctx.strokeStyle = '#c5d4d7';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    for (const p of [a, b]) {
      ctx.fillStyle = PALETTE.brass;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#231a10';
      ctx.stroke();
    }
    ctx.restore();
  }

  drawBodies(ctx, world, dynamicPass) {
    for (const body of world.bodies) {
      if (body.ghost || body.fixed === dynamicPass) continue;
      this.drawMotionStreak(ctx, body);
      ctx.save();
      ctx.translate(body.x, body.y);
      ctx.rotate(body.angle);
      drawMaterialBody(ctx, body, world.time);
      ctx.restore();
      if (body.magnet) this.drawMagnetField(ctx, body, world.time);
    }
  }

  drawMotionStreak(ctx, body) {
    const speed = Math.hypot(body.vx, body.vy);
    if (speed < 160 || body.fixed) return;
    const alpha = clamp((speed - 160) / 700, 0, 0.28);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = body.rocket ? PALETTE.ember : '#d8e5e3';
    ctx.lineWidth = body.shape === 'circle' ? body.r * 0.7 : Math.max(3, body.h * 0.45);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(body.x - body.vx * 0.08, body.y - body.vy * 0.08);
    ctx.lineTo(body.x - body.vx * 0.025, body.y - body.vy * 0.025);
    ctx.stroke();
    ctx.restore();
  }

  drawMagnetField(ctx, body, time) {
    ctx.save();
    ctx.globalAlpha = 0.12 + Math.sin(time * 5 + body.id) * 0.03;
    ctx.strokeStyle = body.polarity > 0 ? PALETTE.ember : PALETTE.sluice;
    ctx.setLineDash([3, 8]);
    for (const r of [52, 92, 132]) {
      ctx.beginPath();
      ctx.arc(body.x, body.y, r + Math.sin(time * 2 + r) * 2, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawFireAndSparks(ctx, world) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const p of world.particles.particles) {
      if (p.type !== 'fire' && p.type !== 'spark') continue;
      const alpha = clamp(p.life / p.maxLife, 0, 1);
      const radius = p.type === 'fire' ? p.r * (1.3 + (1 - alpha) * 1.8) : p.r;
      const gradient = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, radius * 2.4);
      if (p.type === 'fire') {
        gradient.addColorStop(0, `rgba(255,238,145,${0.88 * alpha})`);
        gradient.addColorStop(0.32, `rgba(255,127,45,${0.6 * alpha})`);
        gradient.addColorStop(1, 'rgba(255,70,20,0)');
      } else {
        gradient.addColorStop(0, `rgba(255,241,164,${0.95 * alpha})`);
        gradient.addColorStop(0.45, `rgba(255,154,54,${0.7 * alpha})`);
        gradient.addColorStop(1, 'rgba(255,90,25,0)');
      }
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius * 2.4, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  drawEffects(ctx, world) {
    for (const effect of world.effects) {
      if (effect.type === 'shockwave') {
        const t = 1 - effect.ttl / effect.maxTtl;
        ctx.save();
        ctx.globalAlpha = (1 - t) * 0.65;
        ctx.strokeStyle = '#ffdca0';
        ctx.lineWidth = 5 * (1 - t) + 1;
        ctx.beginPath();
        ctx.arc(effect.x, effect.y, effect.radius * (0.2 + t * 0.9), 0, TAU);
        ctx.stroke();
        ctx.restore();
      } else if (effect.type === 'flash') {
        const t = effect.ttl / effect.maxTtl;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = t * 0.8;
        const gradient = ctx.createRadialGradient(effect.x, effect.y, 0, effect.x, effect.y, effect.radius);
        gradient.addColorStop(0, '#fff2b0');
        gradient.addColorStop(0.35, 'rgba(255,119,48,0.65)');
        gradient.addColorStop(1, 'rgba(255,80,20,0)');
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(effect.x, effect.y, effect.radius, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  drawPlacementGhost(ctx, ghost, time) {
    ctx.save();
    ctx.globalAlpha = 0.62 + Math.sin(time * 8) * 0.08;
    ctx.strokeStyle = ghost.valid ? PALETTE.sluice : PALETTE.danger;
    ctx.fillStyle = ghost.valid ? 'rgba(57,201,189,0.12)' : 'rgba(226,84,62,0.13)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    if (ghost.kind === 'circle') {
      ctx.beginPath();
      ctx.arc(ghost.x, ghost.y, ghost.r, 0, TAU);
      ctx.fill();
      ctx.stroke();
    } else if (ghost.kind === 'rect') {
      ctx.save();
      ctx.translate(ghost.x, ghost.y);
      ctx.rotate(ghost.angle);
      ctx.fillRect(-ghost.w / 2, -ghost.h / 2, ghost.w, ghost.h);
      ctx.strokeRect(-ghost.w / 2, -ghost.h / 2, ghost.w, ghost.h);
      ctx.restore();
    } else {
      ctx.beginPath();
      ctx.moveTo(ghost.x1, ghost.y1);
      ctx.lineTo(ghost.x2, ghost.y2);
      ctx.stroke();
      for (const p of [{ x: ghost.x1, y: ghost.y1 }, { x: ghost.x2, y: ghost.y2 }]) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 5, 0, TAU);
        ctx.stroke();
      }
    }
    ctx.setLineDash([]);
    ctx.restore();
  }

  drawGrabTether(ctx, tether) {
    ctx.save();
    ctx.strokeStyle = PALETTE.sluice;
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.moveTo(tether.x1, tether.y1);
    ctx.lineTo(tether.x2, tether.y2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = PALETTE.sluice;
    ctx.beginPath();
    ctx.arc(tether.x1, tether.y1, 4, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  drawForegroundAtmosphere(ctx, time) {
    ctx.save();
    for (let i = 0; i < 30; i++) {
      const x = (hash01(i * 37) * STAGE.width + time * (12 + i % 5)) % (STAGE.width + 40) - 20;
      const y = (hash01(i * 31) * 760 + time * (8 + i % 3)) % 780 - 30;
      ctx.globalAlpha = 0.05 + hash01(i) * 0.08;
      ctx.fillStyle = i % 4 ? '#e7d8b6' : '#f07832';
      ctx.beginPath();
      ctx.arc(x, y, 0.8 + hash01(i * 7) * 1.8, 0, TAU);
      ctx.fill();
    }
    const vignette = ctx.createRadialGradient(640, 360, 240, 640, 360, 760);
    vignette.addColorStop(0, 'rgba(0,0,0,0)');
    vignette.addColorStop(1, 'rgba(0,0,0,0.46)');
    ctx.globalAlpha = 1;
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, STAGE.width, STAGE.height);
    ctx.restore();
  }
}

const BACKDROP_SILHOUETTES = [
  { type: 'chimney', x: 64, y: 316, w: 42, h: 190 },
  { type: 'rect', x: 0, y: 386, w: 180, h: 160 },
  { type: 'crane', x: 232, y: 430, w: 180, h: 260 },
  { type: 'rect', x: 442, y: 420, w: 160, h: 130 },
  { type: 'chimney', x: 1136, y: 306, w: 52, h: 230 },
  { type: 'rect', x: 1092, y: 408, w: 188, h: 150 },
  { type: 'crane', x: 952, y: 452, w: 150, h: 210 },
];
