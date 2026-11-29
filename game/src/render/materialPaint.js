import { PALETTE } from '../config.js';
import { clamp, hash01, TAU } from '../math.js';

export function drawMaterialBody(ctx, body, time) {
  if (body.shape === 'circle') drawCircleBody(ctx, body, time);
  else drawRectBody(ctx, body, time);
  drawHeatCracksAndWetness(ctx, body, time);
}

function drawRectBody(ctx, body, time) {
  const w = body.w;
  const h = body.h;
  const material = body.material;
  const radius = body.crate || body.sandbag || body.oil ? 4 : Math.min(2.5, h * 0.18);
  const gradient = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  gradient.addColorStop(0, mixColor(material.color, '#ffffff', body.materialKey === 'glass' ? 0.3 : 0.13));
  gradient.addColorStop(0.48, material.color);
  gradient.addColorStop(1, mixColor(material.color, '#000000', 0.28));
  ctx.globalAlpha = body.materialKey === 'glass' ? 0.66 : 1;
  roundedRect(ctx, -w / 2, -h / 2, w, h, radius);
  ctx.fillStyle = gradient;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = material.edge;
  ctx.lineWidth = body.materialKey === 'glass' ? 1.2 : 2;
  ctx.stroke();

  if (body.materialKey === 'oak') drawOakGrain(ctx, body, w, h);
  if (body.materialKey === 'steel') drawSteelRivets(ctx, w, h);
  if (body.materialKey === 'slag') drawSlagPits(ctx, body, w, h);
  if (body.materialKey === 'glass') drawGlassSheen(ctx, w, h);
  if (body.materialKey === 'copper') drawCopperRibs(ctx, w, h);
  if (body.materialKey === 'cork') drawCorkSpecks(ctx, body, w, h);
  if (body.materialKey === 'canvas') drawCanvasSeams(ctx, w, h);
  if (body.crate) drawCrateBraces(ctx, w, h);
  if (body.rocket) drawRocketNose(ctx, w, h);
  if (body.emitter) drawNozzle(ctx, body, w, h);
  if (body.oil) drawOilStencil(ctx, w, h);
  if (body.sandbag) drawSandbagSeams(ctx, w, h);
}

function drawCircleBody(ctx, body, time) {
  const r = body.r;
  const material = body.material;
  const gradient = ctx.createRadialGradient(-r * 0.35, -r * 0.42, r * 0.1, 0, 0, r);
  gradient.addColorStop(0, mixColor(material.color, '#ffffff', 0.28));
  gradient.addColorStop(0.58, material.color);
  gradient.addColorStop(1, mixColor(material.color, '#000000', 0.34));
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.fillStyle = gradient;
  ctx.fill();
  ctx.strokeStyle = material.edge;
  ctx.lineWidth = 2;
  ctx.stroke();
  if (body.wheel) drawWheelSpokes(ctx, r);
  if (body.magnet) drawMagnetCoils(ctx, body, r, time);
  if (body.bomb) drawBombFuse(ctx, body, r, time);
  if (body.balloon) drawBalloonPanels(ctx, r);
  if (body.materialKey === 'rubber') drawRubberStripes(ctx, r);
  if (body.materialKey === 'steel' && !body.wheel) drawBearingHighlight(ctx, r);
  if (body.bell || body.materialKey === 'brass') drawBellHighlight(ctx, r);
}

function drawOakGrain(ctx, body, w, h) {
  ctx.save();
  ctx.globalAlpha = 0.32;
  ctx.strokeStyle = '#4c2c17';
  ctx.lineWidth = 1;
  const lines = Math.max(2, Math.floor(h / 4));
  for (let i = 0; i < lines; i++) {
    const y = -h / 2 + (i + 0.7) * h / (lines + 0.4);
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 4, y);
    for (let x = -w / 2 + 8; x < w / 2 - 4; x += 18) {
      ctx.lineTo(x, y + Math.sin(x * 0.07 + body.id + i) * 1.3);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawSteelRivets(ctx, w, h) {
  const gradient = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
  gradient.addColorStop(0, 'rgba(255,255,255,0.18)');
  gradient.addColorStop(0.5, 'rgba(255,255,255,0)');
  gradient.addColorStop(1, 'rgba(0,0,0,0.2)');
  ctx.fillStyle = gradient;
  ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.fillStyle = '#26363a';
  const count = Math.max(2, Math.floor(w / 26));
  for (let i = 0; i < count; i++) {
    const x = -w / 2 + (i + 0.5) * w / count;
    ctx.beginPath();
    ctx.arc(x, 0, Math.min(2.2, h * 0.16), 0, TAU);
    ctx.fill();
  }
}

function drawSlagPits(ctx, body, w, h) {
  ctx.save();
  ctx.globalAlpha = 0.25;
  for (let i = 0; i < 9; i++) {
    const x = (hash01(body.id * 17 + i) - 0.5) * w * 0.84;
    const y = (hash01(body.id * 29 + i) - 0.5) * h * 0.74;
    ctx.fillStyle = i % 2 ? '#a29f93' : '#3d3d39';
    ctx.beginPath();
    ctx.arc(x, y, 1.3 + hash01(i * 9 + body.id) * 2.5, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

function drawGlassSheen(ctx, w, h) {
  ctx.save();
  ctx.globalAlpha = 0.32;
  const sheen = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
  sheen.addColorStop(0, '#ffffff');
  sheen.addColorStop(0.34, 'rgba(255,255,255,0)');
  sheen.addColorStop(0.7, '#ffffff');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.globalAlpha = 0.65;
  ctx.strokeStyle = '#efffff';
  ctx.lineWidth = 0.8;
  for (const offset of [-0.22, 0.22]) {
    ctx.beginPath();
    ctx.moveTo(-w / 2 + w * (0.45 + offset), -h / 2);
    ctx.lineTo(-w / 2 + w * (0.58 + offset), h / 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCopperRibs(ctx, w, h) {
  ctx.save();
  ctx.globalAlpha = 0.32;
  ctx.fillStyle = '#153d36';
  for (let x = -w / 2 + 7; x < w / 2; x += 12) ctx.fillRect(x, -h / 2, 3, h);
  ctx.restore();
}

function drawCorkSpecks(ctx, body, w, h) {
  ctx.save();
  ctx.globalAlpha = 0.3;
  ctx.fillStyle = '#684622';
  for (let i = 0; i < 14; i++) {
    const x = (hash01(body.id * 13 + i) - 0.5) * w * 0.9;
    const y = (hash01(body.id * 19 + i) - 0.5) * h * 0.8;
    ctx.fillRect(x, y, 2, 1.5);
  }
  ctx.restore();
}

function drawCanvasSeams(ctx, w, h) {
  ctx.save();
  ctx.strokeStyle = 'rgba(41,36,27,0.78)';
  ctx.lineWidth = 1;
  for (const x of [-w * 0.22, w * 0.22]) {
    ctx.beginPath();
    ctx.moveTo(x, -h / 2 + 2);
    ctx.quadraticCurveTo(x + 3, 0, x, h / 2 - 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCrateBraces(ctx, w, h) {
  ctx.strokeStyle = 'rgba(65,37,19,0.82)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-w / 2 + 4, -h / 2 + 4);
  ctx.lineTo(w / 2 - 4, h / 2 - 4);
  ctx.moveTo(w / 2 - 4, -h / 2 + 4);
  ctx.lineTo(-w / 2 + 4, h / 2 - 4);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(230,180,105,0.26)';
  ctx.lineWidth = 1;
  ctx.strokeRect(-w / 2 + 3, -h / 2 + 3, w - 6, h - 6);
}

function drawRocketNose(ctx, w, h) {
  ctx.fillStyle = PALETTE.ember;
  ctx.beginPath();
  ctx.moveTo(w / 2, -h / 2);
  ctx.lineTo(w / 2 + 12, 0);
  ctx.lineTo(w / 2, h / 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.bone;
  ctx.fillRect(-w * 0.16, -h / 2, 5, h);
}

function drawNozzle(ctx, body, w, h) {
  ctx.fillStyle = body.emitter === 'water' ? PALETTE.sluice : PALETTE.ember;
  ctx.fillRect(w / 2 - 4, -h * 0.28, 10, h * 0.56);
  ctx.strokeStyle = '#122025';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(w / 2 - 4, -h * 0.28, 10, h * 0.56);
}

function drawOilStencil(ctx, w, h) {
  ctx.fillStyle = 'rgba(10,12,10,0.62)';
  ctx.fillRect(-w / 2, -5, w, 10);
  ctx.fillStyle = PALETTE.brass;
  ctx.font = '700 8px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('OIL', 0, 0);
}

function drawSandbagSeams(ctx, w, h) {
  ctx.strokeStyle = 'rgba(40,35,26,0.8)';
  ctx.lineWidth = 1;
  for (const x of [-w * 0.22, w * 0.22]) {
    ctx.beginPath();
    ctx.moveTo(x, -h / 2 + 2);
    ctx.quadraticCurveTo(x + 3, 0, x, h / 2 - 2);
    ctx.stroke();
  }
}

function drawWheelSpokes(ctx, r) {
  ctx.strokeStyle = '#4d2f19';
  ctx.lineWidth = 3;
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * TAU;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9);
    ctx.stroke();
  }
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.22, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#26170d';
  ctx.stroke();
  ctx.fillStyle = 'rgba(216,165,72,0.65)';
  for (let i = 0; i < 6; i++) {
    ctx.save();
    ctx.rotate(i / 6 * TAU + 0.18);
    ctx.fillRect(r * 0.66, -3, r * 0.26, 6);
    ctx.restore();
  }
}

function drawMagnetCoils(ctx, body, r, time) {
  ctx.strokeStyle = body.polarity > 0 ? PALETTE.ember : PALETTE.sluice;
  ctx.lineWidth = 3;
  for (let rr = r * 0.34; rr < r * 0.86; rr += 5) {
    ctx.beginPath();
    ctx.arc(0, 0, rr, 0, TAU);
    ctx.stroke();
  }
  ctx.fillStyle = PALETTE.deepInk;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.2, 0, TAU);
  ctx.fill();
}

function drawBombFuse(ctx, body, r, time) {
  ctx.fillStyle = 'rgba(240,120,50,0.32)';
  ctx.beginPath();
  ctx.arc(0, 0, r * (body.fuse >= 0 ? 0.92 + Math.sin(time * 30) * 0.06 : 0.72), 0, TAU);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(r * 0.28, -r * 0.72);
  ctx.quadraticCurveTo(r * 0.8, -r * 1.2, r * 1.1, -r * 0.8);
  ctx.stroke();
}

function drawBalloonPanels(ctx, r) {
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.strokeStyle = '#d9c795';
  ctx.lineWidth = 1.4;
  for (const offset of [-0.5, 0, 0.5]) {
    ctx.beginPath();
    ctx.ellipse(0, 0, r * Math.sqrt(Math.max(0.1, 1 - offset * offset)), r, 0, offset * 0.8, Math.PI - offset * 0.8);
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = PALETTE.brass;
  ctx.fillRect(-4, r * 0.78, 8, 5);
}

function drawRubberStripes(ctx, r) {
  ctx.strokeStyle = 'rgba(216,165,72,0.75)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.55, 0.3, Math.PI - 0.3);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.55, Math.PI + 0.3, TAU - 0.3);
  ctx.stroke();
}

function drawBearingHighlight(ctx, r) {
  ctx.fillStyle = 'rgba(255,255,255,0.62)';
  ctx.beginPath();
  ctx.arc(-r * 0.34, -r * 0.4, r * 0.22, 0, TAU);
  ctx.fill();
}

function drawBellHighlight(ctx, r) {
  ctx.strokeStyle = 'rgba(255,236,168,0.78)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.62, -2.3, -0.5);
  ctx.stroke();
}

function drawHeatCracksAndWetness(ctx, body, time) {
  if (body.char > 0.05) {
    ctx.save();
    ctx.globalAlpha = clamp(body.char * 0.45, 0, 0.58);
    ctx.fillStyle = '#100c09';
    paintBodySilhouette(ctx, body);
    ctx.restore();
  }
  if (body.heat > 0.15) {
    ctx.save();
    ctx.globalAlpha = clamp(body.heat / 3.8, 0, 0.32);
    ctx.fillStyle = body.burning ? '#ff7a2f' : '#e2543e';
    paintBodySilhouette(ctx, body);
    ctx.restore();
  }
  if (body.crack > 0.25) {
    ctx.strokeStyle = body.materialKey === 'glass' ? 'rgba(238,255,255,0.92)' : 'rgba(18,16,13,0.72)';
    ctx.lineWidth = 1 + body.crack * 0.55;
    const branches = Math.ceil(body.crack * 2);
    for (let i = 0; i < branches; i++) {
      const seed = body.id * 31 + i * 7;
      const x0 = (hash01(seed) - 0.5) * (body.shape === 'circle' ? body.r : body.w) * 0.8;
      const y0 = (hash01(seed + 1) - 0.5) * (body.shape === 'circle' ? body.r : body.h) * 0.8;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      for (let k = 1; k < 4; k++) ctx.lineTo(x0 + (hash01(seed + k * 3) - 0.5) * 28 * k, y0 + (hash01(seed + k * 5) - 0.5) * 18 * k);
      ctx.stroke();
    }
  }
  if (body.wetness > 0.12) {
    ctx.save();
    ctx.globalAlpha = clamp(body.wetness / 2, 0, 0.34);
    ctx.fillStyle = PALETTE.sluice;
    paintBodySilhouette(ctx, body);
    ctx.restore();
  }
}

function paintBodySilhouette(ctx, body) {
  if (body.shape === 'circle') {
    ctx.beginPath();
    ctx.arc(0, 0, body.r, 0, TAU);
    ctx.fill();
  } else {
    ctx.fillRect(-body.w / 2, -body.h / 2, body.w, body.h);
  }
}

export function roundedRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
}

export function mixColor(hexA, hexB, t) {
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const ar = a >> 16 & 255;
  const ag = a >> 8 & 255;
  const ab = a & 255;
  const br = b >> 16 & 255;
  const bg = b >> 8 & 255;
  const bb = b & 255;
  return `rgb(${Math.round(ar + (br - ar) * t)},${Math.round(ag + (bg - ag) * t)},${Math.round(ab + (bb - ab) * t)})`;
}
