import stadiumRaw from '../data/stadium.json';
import type { SectionDefinition, StadiumConfig } from '../types/stadium';

const STADIUM_CONFIG = stadiumRaw as StadiumConfig;

/**
 * Dedicated parametric geometry math for **Sher-e-Bangla National Cricket Stadium (Mirpur, Dhaka)**.
 *
 * Orientation matches real-world Mirpur:
 * - Pitch runs NORTH (-Z) <-> SOUTH (+Z)
 * - WEST (-X): Iconic multi-story Main Pavilion, Grand Stand, Presidential/ICC/Media Center
 * - EAST (+X): Sprawling multi-tiered Eastern Gallery with upper shade canopy
 * - NORTH (-Z): North Stand with curved white tensile membrane canopy
 * - SOUTH (+Z): Shaheed Abu Sayed Stand (South Stand) with curved white tensile canopy & elevated plaza
 */
export const MIRPUR_BOWL = {
  rx: 68, // East-West inner bowl radius (meters)
  rz: 74, // North-South inner bowl radius (meters) — spacious straight boundaries
  exponent: 2.35, // Slightly more oval-rectangular heritage silhouette (ex-athletics venue)
  lowerStartY: 1.4,
  lowerRowRise: 0.56,
  lowerRowRun: 0.92,
  lowerRows: 13,
  clubStartD: 12.6,
  clubStartY: 10.6,
  clubRows: 3,
  clubRowRise: 0.62,
  clubRowRun: 0.98,
  upperStartD: 15.8,
  upperStartY: 13.4,
  upperRows: 13,
  upperRowRise: 0.72,
  upperRowRun: 0.92,
  outerWallD: 30.8,
  boundaryRx: 58,
  boundaryRz: 64,
};

export interface MirpurBowlPoint {
  x: number;
  z: number;
  nx: number; // inward unit normal toward (0,0)
  nz: number;
  tx: number;
  tz: number;
  yaw: number; // local +Z faces inward toward pitch
}

export function sampleMirpurBowl(theta: number, offsetD = 0): MirpurBowlPoint {
  const { rx, rz, exponent } = MIRPUR_BOWL;
  const pow = 2 / exponent;

  const cos = Math.cos(theta);
  const sin = Math.sin(theta);
  const sgnCos = cos >= 0 ? 1 : -1;
  const sgnSin = sin >= 0 ? 1 : -1;

  const baseX = rx * sgnCos * Math.pow(Math.max(Math.abs(cos), 1e-6), pow);
  const baseZ = rz * sgnSin * Math.pow(Math.max(Math.abs(sin), 1e-6), pow);

  const eps = 0.0005;
  const c1 = Math.cos(theta + eps);
  const s1 = Math.sin(theta + eps);
  const x1 = rx * (c1 >= 0 ? 1 : -1) * Math.pow(Math.max(Math.abs(c1), 1e-6), pow);
  const z1 = rz * (s1 >= 0 ? 1 : -1) * Math.pow(Math.max(Math.abs(s1), 1e-6), pow);

  const c0 = Math.cos(theta - eps);
  const s0 = Math.sin(theta - eps);
  const x0 = rx * (c0 >= 0 ? 1 : -1) * Math.pow(Math.max(Math.abs(c0), 1e-6), pow);
  const z0 = rz * (s0 >= 0 ? 1 : -1) * Math.pow(Math.max(Math.abs(s0), 1e-6), pow);

  const dx = x1 - x0;
  const dz = z1 - z0;
  const len = Math.hypot(dx, dz) || 1;
  const tx = dx / len;
  const tz = dz / len;

  let outX = tz;
  let outZ = -tx;
  if (outX * baseX + outZ * baseZ < 0) {
    outX = -outX;
    outZ = -outZ;
  }

  const nx = -outX;
  const nz = -outZ;
  return {
    x: baseX + outX * offsetD,
    z: baseZ + outZ * offsetD,
    nx,
    nz,
    tx,
    tz,
    yaw: Math.atan2(nx, nz),
  };
}

export function getMirpurRowElevation(
  tier: 'Lower Tier' | 'Club VIP' | 'Upper Tier',
  rowIndex: number,
) {
  if (tier === 'Lower Tier') {
    return {
      d: 1.0 + rowIndex * MIRPUR_BOWL.lowerRowRun,
      y: MIRPUR_BOWL.lowerStartY + rowIndex * MIRPUR_BOWL.lowerRowRise,
    };
  }
  if (tier === 'Club VIP') {
    return {
      d: MIRPUR_BOWL.clubStartD + rowIndex * MIRPUR_BOWL.clubRowRun,
      y: MIRPUR_BOWL.clubStartY + rowIndex * MIRPUR_BOWL.clubRowRise,
    };
  }
  return {
    d: MIRPUR_BOWL.upperStartD + rowIndex * MIRPUR_BOWL.upperRowRun,
    y: MIRPUR_BOWL.upperStartY + rowIndex * MIRPUR_BOWL.upperRowRise,
  };
}

export function sampleMirpurArcUniform(
  angleStart: number,
  angleEnd: number,
  count: number,
  offsetD: number,
): MirpurBowlPoint[] {
  if (count <= 1) return [sampleMirpurBowl((angleStart + angleEnd) * 0.5, offsetD)];
  const steps = Math.max(40, count * 2);
  const thetas: number[] = [angleStart];
  const cumLen: number[] = [0];
  let prev = sampleMirpurBowl(angleStart, offsetD);

  for (let i = 1; i <= steps; i++) {
    const t = angleStart + ((angleEnd - angleStart) * i) / steps;
    const p = sampleMirpurBowl(t, offsetD);
    cumLen.push(cumLen[i - 1] + Math.hypot(p.x - prev.x, p.z - prev.z));
    thetas.push(t);
    prev = p;
  }

  const totalLen = cumLen[steps];
  const out: MirpurBowlPoint[] = [];
  for (let k = 0; k < count; k++) {
    const target = ((k + 0.5) / count) * totalLen;
    let lo = 0;
    let hi = steps;
    while (lo < hi - 1) {
      const mid = (lo + hi) >> 1;
      if (cumLen[mid] <= target) lo = mid;
      else hi = mid;
    }
    const seg = cumLen[hi] - cumLen[lo] || 1;
    const theta = thetas[lo] + (thetas[hi] - thetas[lo]) * ((target - cumLen[lo]) / seg);
    out.push(sampleMirpurBowl(theta, offsetD));
  }
  return out;
}

/**
 * Returns the authentic Mirpur seat-color block (Bangladesh-inspired green, red & royal blue
 * plastic bucket seats matching Sher-e-Bangla National Cricket Stadium's vibrant stands!).
 */
export function getMirpurSeatColorHex(section: SectionDefinition, row: number, seatNum: number): string {
  // VIP / Presidential / Media boxes: rich deep emerald & warm cream/gold accents
  if (section.tier === 'Club VIP') {
    return row === 1 ? '#294438' : '#ad956c';
  }
  // West Grand Stand / Pavilion: signature deep Bangladesh emerald green with subtle crimson top stripe
  if (section.stand === 'West Stand') {
    if (row >= 11) return '#763e38';
    return seatNum % 2 === 0 ? '#365247' : '#405e50';
  }
  // East Gallery: iconic colorful Bangladesh red / green / royal blue seat blocks!
  if (section.stand === 'East Stand') {
    if (section.number === '105' || section.number === '205') {
      // Vibrant red-centered block flanked by green
      if (seatNum > 7 && seatNum < 27 && row >= 3 && row <= 10) return '#763e38';
      return '#365247';
    }
    // Flanking Eastern Gallery wings: classic stadium blue/green blocks
    return row <= 5 ? '#555e60' : '#405e50';
  }
  // North Stand & Shaheed Abu Sayed Stand (South): deep green base + royal blue upper band + red accents
  if (section.tier === 'Upper Tier') {
    if (row >= 9) return '#555e60';
    if (row >= 6) return '#365247';
    return '#763e38';
  }
  return row % 2 === 0 ? '#405e50' : '#365247';
}

export interface MirpurSectionBounds {
  centerX: number;
  centerY: number;
  centerZ: number;
  normalX: number;
  normalZ: number;
}

export function getMirpurSectionCenter(section: SectionDefinition): MirpurSectionBounds {
  const midAngle = (section.angleStart + section.angleEnd) * 0.5;
  const midRow = getMirpurRowElevation(section.tier, Math.floor(section.rows * 0.5));
  const pt = sampleMirpurBowl(midAngle, midRow.d);
  return {
    centerX: pt.x,
    centerY: midRow.y,
    centerZ: pt.z,
    normalX: pt.nx,
    normalZ: pt.nz,
  };
}

/**
 * Generates Mirpur-aligned seat positions mapped 1:1 to existing booking `seatId`s
 * so selecting ANY seat in Cricket mode flies accurately to that exact Mirpur chair!
 */
export interface MirpurSeatCoord {
  id: string;
  sectionId: string;
  x: number;
  y: number;
  z: number;
  nx: number;
  nz: number;
  yaw: number;
  colorHex: string;
  isVip: boolean;
}

let cachedMirpurCoords: Map<string, MirpurSeatCoord> | null = null;
let cachedMirpurList: MirpurSeatCoord[] | null = null;

export function getMirpurSeatCoords(): {
  list: MirpurSeatCoord[];
  byId: Map<string, MirpurSeatCoord>;
} {
  if (cachedMirpurList && cachedMirpurCoords) {
    return { list: cachedMirpurList, byId: cachedMirpurCoords };
  }

  const list: MirpurSeatCoord[] = [];
  const byId = new Map<string, MirpurSeatCoord>();

  for (const section of STADIUM_CONFIG.sections) {
    const isVip = section.tier === 'Club VIP';
    for (let r = 0; r < section.rows; r++) {
      const { d, y } = getMirpurRowElevation(section.tier, r);
      const pts = sampleMirpurArcUniform(section.angleStart, section.angleEnd, section.seatsPerRow, d);
      for (let s = 0; s < section.seatsPerRow; s++) {
        const pt = pts[s];
        const seatNumber = s + 1;
        const id = `${section.id}-r${r + 1}-s${seatNumber}`;
        const coord: MirpurSeatCoord = {
          id,
          sectionId: section.id,
          x: pt.x,
          y,
          z: pt.z,
          nx: pt.nx,
          nz: pt.nz,
          yaw: pt.yaw,
          colorHex: getMirpurSeatColorHex(section, r + 1, seatNumber),
          isVip,
        };
        list.push(coord);
        byId.set(id, coord);
      }
    }
  }

  cachedMirpurList = list;
  cachedMirpurCoords = byId;
  return { list, byId };
}
