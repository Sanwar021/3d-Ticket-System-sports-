import * as THREE from 'three';
import type { StadiumEvent } from '../types/stadium';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return [canvas, canvas.getContext('2d')!];
}

/**
 * Generates an authentic North–South oriented Sher-e-Bangla National Cricket Stadium
 * (Mirpur, Dhaka) playing field texture covering 148m x 160m.
 * - Concentric lush mowed outfield + radial sunburst cross-cut
 * - Multiple practice strips on central square table
 * - Authentic slow clay Mirpur 22-yard pitch running North (-Z) <-> South (+Z)
 * - Crisp popping, bowling, return creases & 30-yard dashed inner ring
 */
export function createMirpurFieldTexture(): THREE.CanvasTexture {
  const W = 2048;
  const H = 2048;
  const worldW = 148;
  const worldH = 160;
  const scale = window.matchMedia('(max-width: 639px)').matches ? 0.5 : 1;
  const [canvas, ctx] = makeCanvas(W * scale, H * scale);
  ctx.scale(scale, scale);

  const px = (mX: number) => (mX / worldW + 0.5) * W;
  const py = (mZ: number) => (mZ / worldH + 0.5) * H;
  const sx = (m: number) => (m / worldW) * W;
  const sy = (m: number) => (m / worldH) * H;

  // Outer bowl lush grass apron (deep natural Dhaka turf fringe)
  ctx.fillStyle = '#1b4721';
  ctx.fillRect(0, 0, W, H);

  // Full oval playing outfield base
  ctx.fillStyle = '#355735';
  ctx.beginPath();
  ctx.ellipse(px(0), py(0), sx(67), sy(73), 0, 0, Math.PI * 2);
  ctx.fill();

  // Concentric oval mowing bands (rich realistic green, zero neon!)
  const bands = 10;
  for (let i = bands; i >= 1; i--) {
    const f = i / bands;
    ctx.fillStyle = i % 2 === 0 ? '#41663c' : '#375b35';
    ctx.beginPath();
    ctx.ellipse(px(0), py(0), sx(62 * f), sy(68 * f), 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle North-South mow stripes clipped to playing oval
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(px(0), py(0), sx(62), sy(68), 0, 0, Math.PI * 2);
  ctx.clip();

  const stripeCount = 26;
  const stW = sx(126) / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(248, 245, 224, 0.04)' : 'rgba(6, 20, 8, 0.045)';
    ctx.fillRect(px(-63) + i * stW, py(-71), stW, sy(142));
  }

  // Subtle radial sunburst sheen characteristic of international cricket grounds
  const spokes = 24;
  for (let i = 0; i < spokes; i++) {
    ctx.fillStyle = 'rgba(255, 250, 225, 0.022)';
    ctx.beginPath();
    ctx.moveTo(px(0), py(0));
    ctx.arc(px(0), py(0), W * 0.65, (i / spokes) * Math.PI * 2, ((i + 0.5) / spokes) * Math.PI * 2);
    ctx.closePath();
    ctx.fill();
  }

  // Soft natural grass variation patches
  for (let i = 0; i < 40; i++) {
    const cx = px((Math.random() - 0.5) * 116);
    const cy = py((Math.random() - 0.5) * 128);
    const r = 45 + Math.random() * 110;
    const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
    const warm = Math.random() > 0.5;
    g.addColorStop(0, warm ? 'rgba(116, 152, 58, 0.085)' : 'rgba(16, 52, 22, 0.09)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine organic grass texture noise
  for (let i = 0; i < 24000; i++) {
    ctx.fillStyle = Math.random() > 0.48 ? 'rgba(225, 240, 190, 0.045)' : 'rgba(6, 22, 9, 0.056)';
    ctx.fillRect(Math.random() * W, Math.random() * H, 2, 2);
  }
  ctx.restore();

  // Soft boundary depth vignette integrating field neatly into bowl wall
  const bVig = ctx.createRadialGradient(px(0), py(0), sx(52), px(0), py(0), sx(76));
  bVig.addColorStop(0, 'rgba(0,0,0,0)');
  bVig.addColorStop(1, 'rgba(4, 16, 8, 0.42)');
  ctx.fillStyle = bVig;
  ctx.fillRect(0, 0, W, H);

  // Crisp 30-yard (27.4m) inner fielding circle dashed white ring
  ctx.save();
  ctx.strokeStyle = 'rgba(250, 252, 255, 0.9)';
  ctx.lineWidth = 4.5;
  ctx.setLineDash([18, 16]);
  ctx.beginPath();
  ctx.ellipse(px(0), py(0), sx(28.5), sy(31.5), 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Boundary rope line (rx = 58m, rz = 64m)
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  ctx.ellipse(px(0), py(0), sx(58), sy(64), 0, 0, Math.PI * 2);
  ctx.stroke();

  // Central square table hosting multiple Mirpur turf practice/match strips
  ctx.fillStyle = 'rgba(46, 108, 48, 0.56)';
  ctx.fillRect(px(-14.5), py(-14.8), sx(29), sy(29.6));
  for (const offsetX of [-8.8, -4.4, 4.4, 8.8]) {
    ctx.fillStyle = 'rgba(176, 152, 108, 0.3)';
    ctx.fillRect(px(offsetX - 1.5), py(-11.3), sx(3.0), sy(22.6));
  }

  // Feathered mowed grass fringe immediately framing the dry compacted central strip
  ctx.fillStyle = 'rgba(138, 126, 86, 0.42)';
  ctx.fillRect(px(-2.15), py(-12.0), sx(4.3), sy(24.0));

  // Active central 22-yard compacted dry tan/brown Mirpur clay pitch running NORTH <-> SOUTH
  const pW = 3.25;
  const pL = 22.8;
  const pGrad = ctx.createLinearGradient(px(-pW / 2), 0, px(pW / 2), 0);
  pGrad.addColorStop(0, '#ae905e');
  pGrad.addColorStop(0.28, '#c8ac7a');
  pGrad.addColorStop(0.5, '#d5bc8d');
  pGrad.addColorStop(0.74, '#c4a774');
  pGrad.addColorStop(1, '#a98a58');
  ctx.fillStyle = pGrad;
  ctx.fillRect(px(-pW / 2), py(-pL / 2), sx(pW), sy(pL));

  // Fine dry clay soil mottling & subtle crack speckling on pitch surface
  for (let i = 0; i < 1800; i++) {
    const sxPt = px((Math.random() - 0.5) * pW);
    const syPt = py((Math.random() - 0.5) * pL);
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(242, 224, 186, 0.16)' : 'rgba(96, 72, 42, 0.18)';
    ctx.fillRect(sxPt, syPt, 2, 2);
  }

  // Subtle dusty turn patches & bowler landing footmarks
  for (const dir of [-1, 1]) {
    const grad = ctx.createRadialGradient(px(dir * 0.55), py(dir * 7.8), 2, px(dir * 0.55), py(dir * 7.8), 32);
    grad.addColorStop(0, 'rgba(110, 82, 48, 0.42)');
    grad.addColorStop(1, 'rgba(110, 82, 48, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(px(dir * 0.55), py(dir * 7.8), 32, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crisp white bowling, popping & return creases at North (-10.06m) & South (+10.06m) ends
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.96)';
  ctx.lineWidth = 4;
  for (const dir of [-1, 1]) {
    const bowlZ = py(dir * 10.06);
    const popZ = py(dir * (10.06 - 1.22));
    const retHalfX = sx(1.32);

    // Bowling crease
    ctx.beginPath();
    ctx.moveTo(px(0) - retHalfX, bowlZ);
    ctx.lineTo(px(0) + retHalfX, bowlZ);
    ctx.stroke();

    // Popping crease
    ctx.beginPath();
    ctx.moveTo(px(0) - sx(1.83), popZ);
    ctx.lineTo(px(0) + sx(1.83), popZ);
    ctx.stroke();

    // Return creases
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(px(0) + side * retHalfX, popZ);
      ctx.lineTo(px(0) + side * retHalfX, py(dir * (10.06 + 1.22)));
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates an authentic giant LED stadium scoreboard screen for Mirpur.
 */
export function createMirpurScoreboardTexture(event: StadiumEvent): THREE.CanvasTexture {
  const W = 1024;
  const H = 512;
  const [canvas, ctx] = makeCanvas(W, H);

  // Dark broadcast panel backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#041b16');
  bg.addColorStop(1, '#070f17');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Iconic Bangladesh green-and-red top header bar
  ctx.fillStyle = '#006a4e';
  ctx.fillRect(0, 0, W, 88);
  ctx.fillStyle = '#e11d48';
  ctx.fillRect(0, 88, W, 10);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 34px "Space Grotesk", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('LORD’S CRICKET GROUND', W / 2, 46);

  // Live Match Scoreboard Rows
  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 26px "Space Grotesk", Arial, sans-serif';
  ctx.fillText(event.competition.toUpperCase(), W / 2, 140);

  // Home team score box
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fillRect(58, 178, 420, 185);
  ctx.fillStyle = '#2dd4bf';
  ctx.font = '700 48px "Space Grotesk", Arial, sans-serif';
  ctx.fillText(event.homeTeam.code, 268, 228);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 68px "JetBrains Mono", monospace';
  ctx.fillText('184/5', 268, 298);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '500 24px "Space Grotesk", Arial, sans-serif';
  ctx.fillText('18.4 OVERS', 268, 342);

  // Away team box
  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  ctx.fillRect(546, 178, 420, 185);
  ctx.fillStyle = '#f43f5e';
  ctx.font = '700 48px "Space Grotesk", Arial, sans-serif';
  ctx.fillText(event.awayTeam.code, 756, 228);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 34px "Space Grotesk", Arial, sans-serif';
  ctx.fillText('TO BAT', 756, 296);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '500 22px "Space Grotesk", Arial, sans-serif';
  ctx.fillText(`START ${event.time}`, 756, 342);

  // Bottom ticker strip
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(58, 404, W - 116, 62);
  ctx.fillStyle = '#090b10';
  ctx.font = '700 28px "Space Grotesk", Arial, sans-serif';
  ctx.fillText(`${event.homeTeam.shortName.toUpperCase()} vs ${event.awayTeam.shortName.toUpperCase()}`, W / 2, 437);

  // Subtle LED pixel scanline sheen
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  for (let y = 0; y < H; y += 6) ctx.fillRect(0, y, W, 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates crisp architectural Pavilion signage reading:
 * "SHER-E-BANGLA NATIONAL CRICKET STADIUM"
 */
export function createMirpurSignTexture(text = 'SHER-E-BANGLA NATIONAL CRICKET STADIUM', sub = 'MIRPUR • DHAKA • HOME OF CRICKET'): THREE.CanvasTexture {
  const W = 2048;
  const H = 192;
  const [canvas, ctx] = makeCanvas(W, H);

  ctx.fillStyle = '#084c3a';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#d92638';
  ctx.fillRect(0, 0, W, 14);
  ctx.fillRect(0, H - 14, W, 14);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 70px "Space Grotesk", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, W / 2, 82);

  ctx.fillStyle = '#a7f3d0';
  ctx.font = '600 32px "Space Grotesk", Arial, sans-serif';
  ctx.fillText(sub, W / 2, 142);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates numbered stadium gate signage (GATE 1, GATE 2, GATE 3, GATE 4).
 */
export function createGateSignTexture(label: string): THREE.CanvasTexture {
  const W = 512;
  const H = 128;
  const [canvas, ctx] = makeCanvas(W, H);

  ctx.fillStyle = '#064e3b';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#e11d48';
  ctx.fillRect(0, 0, W, 12);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 62px "Space Grotesk", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, W / 2, 70);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
