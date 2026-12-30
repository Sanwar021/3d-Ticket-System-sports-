import * as THREE from 'three';
import type { Sport, StadiumEvent } from '../types/stadium';

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

/**
 * Generates a high-resolution FIFA-proportioned football pitch canvas texture.
 * Covers world area 144m x 104m centered at (0,0), with the regulation 105m x 68m field
 * centered inside the lush mowed apron.
 */
export function createFootballPitchTexture(): THREE.CanvasTexture {
  const W = 2048;
  const H = 1480;
  const worldW = 144;
  const worldH = 104;

  const scale = window.matchMedia('(max-width: 639px)').matches ? 0.5 : 1;
  const [canvas, ctx] = makeCanvas(W * scale, H * scale);
  ctx.scale(scale, scale);

  const px = (metersX: number) => (metersX / worldW + 0.5) * W;
  const py = (metersZ: number) => (metersZ / worldH + 0.5) * H;
  const sx = (meters: number) => (meters / worldW) * W;
  const sy = (meters: number) => (meters / worldH) * H;

  // Base deep manicured stadium ryegrass apron
  ctx.fillStyle = '#1b4722';
  ctx.fillRect(0, 0, W, H);

  // Subtle mowed perimeter track surround (realistic dark turf fringe)
  const apronStripes = 28;
  const aStep = W / apronStripes;
  for (let i = 0; i < apronStripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(42, 102, 48, 0.34)' : 'rgba(20, 56, 26, 0.24)';
    ctx.fillRect(i * aStep, 0, aStep, H);
  }

  // Playing surface area (105m x 68m + lush green run-off border)
  const pLeft = px(-56.5);
  const pRight = px(56.5);
  const pTop = py(-37.5);
  const pBottom = py(37.5);
  ctx.fillStyle = '#245c2c';
  ctx.fillRect(pLeft, pTop, pRight - pLeft, pBottom - pTop);

  // Authentic natural professional stadium grass stripes (NOT neon, NOT flat!)
  const numStripes = 18;
  const fieldX0 = px(-52.5);
  const fieldX1 = px(52.5);
  const fieldY0 = py(-34);
  const fieldY1 = py(34);
  const stripeW = (fieldX1 - fieldX0) / numStripes;

  for (let i = 0; i < numStripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#327b3a' : '#26652f';
    ctx.fillRect(fieldX0 + i * stripeW, pTop, stripeW + 1, pBottom - pTop);
  }

  // Subtle cross-cut broadcast mower sheen for photorealistic depth
  for (let j = 0; j < 12; j++) {
    ctx.fillStyle = j % 2 === 0 ? 'rgba(255, 252, 232, 0.032)' : 'rgba(0, 12, 4, 0.038)';
    const y0 = fieldY0 + (j * (fieldY1 - fieldY0)) / 12;
    ctx.fillRect(fieldX0, y0, fieldX1 - fieldX0, (fieldY1 - fieldY0) / 12);
  }

  // Soft natural turf color variation patches (breaks up uniformity like real grass)
  for (let i = 0; i < 42; i++) {
    const cx = fieldX0 + Math.random() * (fieldX1 - fieldX0);
    const cy = fieldY0 + Math.random() * (fieldY1 - fieldY0);
    const r = 45 + Math.random() * 110;
    const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
    const warm = Math.random() > 0.5;
    g.addColorStop(0, warm ? 'rgba(110, 148, 56, 0.08)' : 'rgba(18, 58, 24, 0.09)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine organic grass blade micro-texture noise
  for (let i = 0; i < 24000; i++) {
    const rx = Math.random() * W;
    const ry = Math.random() * H;
    ctx.fillStyle = Math.random() > 0.48 ? 'rgba(220, 240, 185, 0.045)' : 'rgba(8, 24, 10, 0.058)';
    ctx.fillRect(rx, ry, 2, 2);
  }

  // Subtle goalmouth wear gradients
  for (const dir of [-1, 1]) {
    const gx = px(dir * 51.5);
    const gy = py(0);
    const grad = ctx.createRadialGradient(gx, gy, 8, gx, gy, 95);
    grad.addColorStop(0, 'rgba(116, 108, 66, 0.28)');
    grad.addColorStop(1, 'rgba(116, 108, 66, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(gx, gy, 95, 0, Math.PI * 2);
    ctx.fill();
  }

  // Track perimeter apron contrast band (refined dark teal-slate)
  ctx.strokeStyle = 'rgba(14, 116, 122, 0.35)';
  ctx.lineWidth = 36;
  ctx.strokeRect(pLeft - 24, pTop - 24, pRight - pLeft + 48, pBottom - pTop + 48);

  // Crisp regulation chalk white lines
  ctx.strokeStyle = 'rgba(244, 248, 250, 0.94)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'square';

  // Touchlines & goal lines
  ctx.strokeRect(fieldX0, fieldY0, fieldX1 - fieldX0, fieldY1 - fieldY0);

  // Halfway line
  ctx.beginPath();
  ctx.moveTo(px(0), fieldY0);
  ctx.lineTo(px(0), fieldY1);
  ctx.stroke();

  // Center circle (9.15m radius)
  ctx.beginPath();
  ctx.ellipse(px(0), py(0), sx(9.15), sy(9.15), 0, 0, Math.PI * 2);
  ctx.stroke();

  // Center spot
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(px(0), py(0), 7, 0, Math.PI * 2);
  ctx.fill();

  // Penalty areas, goal areas, penalty spots, penalty arcs
  for (const dir of [-1, 1]) {
    const goalLineX = dir * 52.5;
    // Penalty box: 16.5m deep x 40.32m wide
    const penDepth = 16.5;
    const penHalfW = 20.16;
    const penX = dir === -1 ? px(goalLineX) : px(goalLineX - penDepth);
    ctx.strokeRect(penX, py(-penHalfW), sx(penDepth), sy(penHalfW * 2));

    // Goal area (6-yard box): 5.5m deep x 18.32m wide
    const goalDepth = 5.5;
    const goalHalfW = 9.16;
    const gX = dir === -1 ? px(goalLineX) : px(goalLineX - goalDepth);
    ctx.strokeRect(gX, py(-goalHalfW), sx(goalDepth), sy(goalHalfW * 2));

    // Penalty spot (11m from goal line)
    const spotX = px(goalLineX - dir * 11);
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(spotX, py(0), 6, 0, Math.PI * 2);
    ctx.fill();

    // Penalty arc (9.15m radius clipped outside box)
    const arcHalfAngle = Math.acos(5.5 / 9.15);
    ctx.beginPath();
    if (dir === -1) {
      ctx.ellipse(spotX, py(0), sx(9.15), sy(9.15), 0, -arcHalfAngle, arcHalfAngle);
    } else {
      ctx.ellipse(spotX, py(0), sx(9.15), sy(9.15), 0, Math.PI - arcHalfAngle, Math.PI + arcHalfAngle);
    }
    ctx.stroke();
  }

  // Corner arcs (1m radius)
  const rCorner = sx(1.3);
  const corners: Array<[number, number, number, number]> = [
    [fieldX0, fieldY0, 0, Math.PI * 0.5],
    [fieldX1, fieldY0, Math.PI * 0.5, Math.PI],
    [fieldX1, fieldY1, Math.PI, Math.PI * 1.5],
    [fieldX0, fieldY1, Math.PI * 1.5, Math.PI * 2],
  ];
  for (const [cx, cy, a0, a1] of corners) {
    ctx.beginPath();
    ctx.arc(cx, cy, rCorner, a0, a1);
    ctx.stroke();
  }

  // Soft radial vignette under overhangs so edges integrate naturally with the bowl
  const vig = ctx.createRadialGradient(W / 2, H / 2, W * 0.34, W / 2, H / 2, W * 0.55);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(3, 12, 8, 0.42)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a high-resolution oval Cricket Ground texture.
 * Distinct concentric mowed outfield, radial pitch sheen, 30-yard dashed circle,
 * boundary line, and central 22-yard compacted clay pitch with full crease markings.
 */
export function createCricketGroundTexture(): THREE.CanvasTexture {
  const W = 2048;
  const H = 1480;
  const worldW = 144;
  const worldH = 104;

  const [canvas, ctx] = makeCanvas(W, H);

  const px = (metersX: number) => (metersX / worldW + 0.5) * W;
  const py = (metersZ: number) => (metersZ / worldH + 0.5) * H;
  const sx = (meters: number) => (meters / worldW) * W;
  const sy = (meters: number) => (meters / worldH) * H;

  // Deep surround outside oval rope
  ctx.fillStyle = '#0d3f25';
  ctx.fillRect(0, 0, W, H);

  // Outer lush emerald turf inside stadium wall
  const outerRx = sx(66);
  const outerRy = sy(46.5);
  ctx.fillStyle = '#146636';
  ctx.beginPath();
  ctx.ellipse(px(0), py(0), outerRx, outerRy, 0, 0, Math.PI * 2);
  ctx.fill();

  // Concentric oval mowing bands (unmistakable cricket ground look!)
  const ringCount = 9;
  for (let i = ringCount; i >= 1; i--) {
    const f = i / ringCount;
    ctx.fillStyle = i % 2 === 0 ? '#1d8c4b' : '#16743c';
    ctx.beginPath();
    ctx.ellipse(px(0), py(0), sx(63 * f), sy(44 * f), 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle sunburst radial mowing pattern
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(px(0), py(0), sx(63), sy(44), 0, 0, Math.PI * 2);
  ctx.clip();

  const spokes = 28;
  for (let i = 0; i < spokes; i++) {
    const a0 = (i / spokes) * Math.PI * 2;
    const a1 = ((i + 0.5) / spokes) * Math.PI * 2;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.032)';
    ctx.beginPath();
    ctx.moveTo(px(0), py(0));
    ctx.arc(px(0), py(0), W * 0.65, a0, a1);
    ctx.closePath();
    ctx.fill();
  }

  // Organic turf grain
  for (let i = 0; i < 12000; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.035)';
    ctx.fillRect(Math.random() * W, Math.random() * H, 2, 2);
  }
  ctx.restore();

  // Crisp 30-yard (27.4m) inner fielding restriction oval (dashed chalk white)
  ctx.save();
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.88)';
  ctx.lineWidth = 4.5;
  ctx.setLineDash([18, 16]);
  ctx.beginPath();
  ctx.ellipse(px(0), py(0), sx(30), sy(23.5), 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Boundary ring inside rope (clean glowing white chalk line)
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.9)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(px(0), py(0), sx(61.5), sy(43), 0, 0, Math.PI * 2);
  ctx.stroke();

  // Subtle mowed square table around the central pitch (multiple practice strips look)
  const sqW = sx(28);
  const sqH = sy(21);
  ctx.fillStyle = 'rgba(28, 130, 68, 0.45)';
  ctx.fillRect(px(0) - sqW / 2, py(0) - sqH / 2, sqW, sqH);
  // Subtle neighbor inactive strips
  for (const offsetZ of [-5.2, 5.2]) {
    ctx.fillStyle = 'rgba(182, 164, 118, 0.19)';
    ctx.fillRect(px(-11.2), py(offsetZ - 1.55), sx(22.4), sy(3.1));
  }

  // Active central 22-yard compacted clay cricket pitch (22.56m x 3.05m visually crisp)
  const pitchLen = 22.8;
  const pitchWid = 3.2;
  const pX0 = px(-pitchLen / 2);
  const pY0 = py(-pitchWid / 2);
  const pitchGrad = ctx.createLinearGradient(pX0, pY0, pX0, pY0 + sy(pitchWid));
  pitchGrad.addColorStop(0, '#c8b282');
  pitchGrad.addColorStop(0.5, '#dbc798');
  pitchGrad.addColorStop(1, '#bfa977');
  ctx.fillStyle = pitchGrad;
  ctx.fillRect(pX0, pY0, sx(pitchLen), sy(pitchWid));

  // Subtle worn footmarks at bowler's end
  for (const dir of [-1, 1]) {
    const wear = ctx.createRadialGradient(px(dir * 8.2), py(dir * 0.7), 2, px(dir * 8.2), py(dir * 0.7), 24);
    wear.addColorStop(0, 'rgba(128, 102, 62, 0.35)');
    wear.addColorStop(1, 'rgba(128, 102, 62, 0)');
    ctx.fillStyle = wear;
    ctx.beginPath();
    ctx.arc(px(dir * 8.2), py(dir * 0.7), 24, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crisp white bowling, popping & return creases at both ends
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.96)';
  ctx.lineWidth = 3.8;
  for (const dir of [-1, 1]) {
    const bowlingX = px(dir * 10.06);
    const poppingX = px(dir * (10.06 - 1.22));
    const returnHalfZ = sy(1.32);

    // Bowling crease (aligned with stumps)
    ctx.beginPath();
    ctx.moveTo(bowlingX, py(0) - returnHalfZ);
    ctx.lineTo(bowlingX, py(0) + returnHalfZ);
    ctx.stroke();

    // Popping crease (extends wider)
    ctx.beginPath();
    ctx.moveTo(poppingX, py(0) - sy(1.83));
    ctx.lineTo(poppingX, py(0) + sy(1.83));
    ctx.stroke();

    // Return creases
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(poppingX, py(0) + side * returnHalfZ);
      ctx.lineTo(px(dir * (10.06 + 1.22)), py(0) + side * returnHalfZ);
      ctx.stroke();
    }
  }

  // Vignette around dark concrete edges
  const vig = ctx.createRadialGradient(W / 2, H / 2, W * 0.35, W / 2, H / 2, W * 0.56);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(3, 12, 8, 0.48)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a crisp scrolling LED ribbon texture reflecting the active event.
 */
export function createLedRibbonTexture(event: StadiumEvent): THREE.CanvasTexture {
  const W = 2048;
  const H = 96;
  const [canvas, ctx] = makeCanvas(W, H);

  // Dark sleek LED cabinet base
  ctx.fillStyle = '#080708';
  ctx.fillRect(0, 0, W, H);

  // Crisp subtle warm amber hairline rails (exact match to reference LED ribbon!)
  ctx.fillStyle = '#e5aa52';
  ctx.fillRect(0, 0, W, 3);
  ctx.fillRect(0, H - 3, W, 3);

  // Render clean condensed uppercase warm-amber event messages
  const joined = event.ribbonMessages.join('   •   ') + '   •   ';
  ctx.font = '700 38px "Space Grotesk", "Arial", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';

  const metrics = ctx.measureText(joined);
  const scale = metrics.width > 0 ? W / metrics.width : 1;

  ctx.save();
  ctx.scale(scale, 1);
  ctx.shadowColor = '#f5b041';
  ctx.shadowBlur = 10;
  ctx.fillStyle = '#f5c473';
  ctx.fillText(joined, 10, H / 2 + 2);
  ctx.restore();

  // Subtle LED pixel scanline mask
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  for (let y = 0; y < H; y += 4) {
    ctx.fillRect(0, y, W, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(3, 1);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates perimeter pitch-side advertising boards tailored to Football or Cricket.
 */
export function createAdBoardTexture(sport: Sport): THREE.CanvasTexture {
  const W = 2048;
  const H = 96;
  const [canvas, ctx] = makeCanvas(W, H);

  ctx.fillStyle = '#070b12';
  ctx.fillRect(0, 0, W, H);

  const panels =
    sport === 'football'
      ? [
          { bg: '#0c2d33', fg: '#5eead4', text: 'NORTHLIGHT PARK' },
          { bg: '#1e1326', fg: '#f472b6', text: 'CONTINENTAL LEAGUE' },
          { bg: '#0f1c2e', fg: '#fbbf24', text: 'APEX SPORTS BANK' },
          { bg: '#0d2620', fg: '#6ee7b7', text: 'STRIDE PERFORMANCE' },
          { bg: '#211810', fg: '#fcd34d', text: 'HORIZON AIRWAYS' },
          { bg: '#0c2d33', fg: '#f8fafc', text: 'MATCH DAY LIVE' },
        ]
      : [
          { bg: '#0f2730', fg: '#5eead4', text: 'GLOBAL T20 SERIES' },
          { bg: '#291722', fg: '#f9a8d4', text: 'NORTHLIGHT OVAL' },
          { bg: '#261e0c', fg: '#fbbf24', text: 'BOUNDARY CLUB' },
          { bg: '#0f2922', fg: '#34d399', text: 'VELOCITY CRICKET' },
          { bg: '#111d33', fg: '#7dd3fc', text: 'MERIDIAN ENERGY' },
          { bg: '#1f1629', fg: '#f8fafc', text: 'OFFICIAL BROADCAST' },
        ];

  const panelW = W / panels.length;
  panels.forEach((p, idx) => {
    const x = idx * panelW;
    ctx.fillStyle = p.bg;
    ctx.fillRect(x, 0, panelW, H);

    ctx.fillStyle = p.fg;
    ctx.fillRect(x, 0, panelW, 6);
    ctx.fillRect(x, H - 6, panelW, 6);

    ctx.fillStyle = p.fg;
    ctx.font = '700 32px "Space Grotesk", "Arial", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(p.text, x + panelW / 2, H / 2 + 1);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(3, 1);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates an architectural concourse exterior facade texture with warm illuminated glass bays.
 */
export function createFacadeTexture(): THREE.CanvasTexture {
  const W = 1024;
  const H = 512;
  const [canvas, ctx] = makeCanvas(W, H);

  // Dark brushed steel/concrete cladding
  ctx.fillStyle = '#0e1520';
  ctx.fillRect(0, 0, W, H);

  // Horizontal louvered bands
  for (let y = 0; y < H; y += 8) {
    ctx.fillStyle = y % 16 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.18)';
    ctx.fillRect(0, y, W, 3);
  }

  // Warm glowing cream-champagne architectural facade strips (matches ref_0.5.png exterior bands!)
  const strips = [
    { y: 120, h: 46, glow: 'rgba(255, 224, 198, 0.9)' },
    { y: 232, h: 42, glow: 'rgba(246, 198, 184, 0.82)' },
    { y: 344, h: 46, glow: 'rgba(255, 220, 196, 0.78)' },
  ];

  for (const s of strips) {
    const grad = ctx.createLinearGradient(0, s.y, 0, s.y + s.h);
    grad.addColorStop(0, 'rgba(255, 224, 178, 0.85)');
    grad.addColorStop(0.6, s.glow);
    grad.addColorStop(1, 'rgba(130, 88, 52, 0.35)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, s.y, W, s.h);

    // Subtle interior silhouettes & vertical mullions
    for (let x = 0; x < W; x += 32) {
      ctx.fillStyle = '#0c131d';
      ctx.fillRect(x, s.y, 6, s.h);
      if ((x / 32) % 3 === 0) {
        ctx.fillStyle = 'rgba(236, 72, 153, 0.08)';
        ctx.fillRect(x + 6, s.y, 26, s.h);
      }
    }
  }

  // Subtle vertical structural ribs
  for (let x = 0; x < W; x += 64) {
    ctx.fillStyle = 'rgba(30, 41, 59, 0.9)';
    ctx.fillRect(x, 0, 12, H);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(x + 12, 0, 2, H);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(14, 1);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a tileable procedural grass blade micro-bump map so turf feels velvety
 * and tactile under both sunlight and night floodlights.
 */
export function createGrassBumpTexture(): THREE.CanvasTexture {
  const S = 512;
  const [canvas, ctx] = makeCanvas(S, S);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 28000; i++) {
    const x = Math.random() * S;
    const y = Math.random() * S;
    const v = 90 + Math.floor(Math.random() * 90);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, y, 2, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 12);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates subtle pink-lit paved plaza tile texture for the grand South Entrance.
 */
export function createPlazaTexture(): THREE.CanvasTexture {
  const W = 512;
  const H = 512;
  const [canvas, ctx] = makeCanvas(W, H);

  ctx.fillStyle = '#18141f';
  ctx.fillRect(0, 0, W, H);

  const step = 64;
  for (let y = 0; y < H; y += step) {
    for (let x = 0; x < W; x += step) {
      const shade = 22 + Math.floor(Math.random() * 14);
      ctx.fillStyle = `rgb(${shade + 6}, ${shade}, ${shade + 12})`;
      ctx.fillRect(x + 1, y + 1, step - 2, step - 2);
    }
  }

  ctx.strokeStyle = 'rgba(244, 114, 182, 0.14)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= W; i += step * 2) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, H);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(W, i);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 4);
  tex.needsUpdate = true;
  return tex;
}
