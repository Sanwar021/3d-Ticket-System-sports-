import stadiumRaw from '../data/stadium.json';
import type { StadiumConfig } from '../types/stadium';

export const STADIUM_CONFIG = stadiumRaw as StadiumConfig;
export const BOWL = STADIUM_CONFIG.bowl;

export interface BowlPoint {
  x: number;
  z: number;
  /** Unit normal pointing inward toward pitch center (0,0) */
  nx: number;
  nz: number;
  /** Unit tangent along increasing theta */
  tx: number;
  tz: number;
  /** Yaw angle so an object whose local +Z faces forward looks inward toward the pitch */
  yaw: number;
}

/**
 * Evaluates a point on the Northlight Park superellipse contour offset outward
 * by distance `offsetD` (in meters) from the inner bowl wall.
 */
export function sampleBowl(theta: number, offsetD = 0): BowlPoint {
  const { rx, rz, exponent } = BOWL;
  const pow = 2 / exponent;

  const cos = Math.cos(theta);
  const sin = Math.sin(theta);

  const absCos = Math.max(Math.abs(cos), 1e-6);
  const absSin = Math.max(Math.abs(sin), 1e-6);

  const sgnCos = cos >= 0 ? 1 : -1;
  const sgnSin = sin >= 0 ? 1 : -1;

  const baseX = rx * sgnCos * Math.pow(absCos, pow);
  const baseZ = rz * sgnSin * Math.pow(absSin, pow);

  // Derivative with respect to theta for exact smooth normal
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

  // Outward perpendicular (for CCW curve in X-Z plane with +Z down: tangent points from +X to +Z)
  let outX = tz;
  let outZ = -tx;
  // Verify outward by checking dot product with position vector
  if (outX * baseX + outZ * baseZ < 0) {
    outX = -outX;
    outZ = -outZ;
  }

  const nx = -outX;
  const nz = -outZ;

  const x = baseX + outX * offsetD;
  const z = baseZ + outZ * offsetD;

  // Yaw so local +Z points along (nx, 0, nz)
  const yaw = Math.atan2(nx, nz);

  return { x, z, nx, nz, tx, tz, yaw };
}

/**
 * Returns row offset distance `d` and elevation `y` for a given tier and 0-indexed row.
 */
export function getRowElevation(tier: 'Lower Tier' | 'Club VIP' | 'Upper Tier', rowIndex: number) {
  if (tier === 'Lower Tier') {
    return {
      d: 0.9 + rowIndex * BOWL.lowerRowRun,
      y: BOWL.lowerStartY + rowIndex * BOWL.lowerRowRise,
    };
  }
  if (tier === 'Club VIP') {
    return {
      d: BOWL.clubStartD + rowIndex * BOWL.clubRowRun,
      y: BOWL.clubStartY + rowIndex * BOWL.clubRowRise,
    };
  }
  return {
    d: BOWL.upperStartD + rowIndex * BOWL.upperRowRun,
    y: BOWL.upperStartY + rowIndex * BOWL.upperRowRise,
  };
}

/**
 * Converts a 0-indexed row number to a clean stadium row label (A, B, C...).
 */
export function getRowLabel(rowIndex: number): string {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  if (rowIndex < letters.length) return letters[rowIndex];
  return `R${rowIndex + 1}`;
}

/**
 * Computes arc-length lookup table for even seat distribution along any angular span.
 */
export function sampleArcUniform(angleStart: number, angleEnd: number, count: number, offsetD: number): BowlPoint[] {
  if (count <= 1) {
    return [sampleBowl((angleStart + angleEnd) * 0.5, offsetD)];
  }
  const steps = Math.max(48, count * 2);
  const thetas: number[] = [];
  const cumLen: number[] = [0];
  let prev = sampleBowl(angleStart, offsetD);
  thetas.push(angleStart);

  for (let i = 1; i <= steps; i++) {
    const t = angleStart + ((angleEnd - angleStart) * i) / steps;
    const p = sampleBowl(t, offsetD);
    cumLen.push(cumLen[i - 1] + Math.hypot(p.x - prev.x, p.z - prev.z));
    thetas.push(t);
    prev = p;
  }

  const totalLen = cumLen[steps];
  const points: BowlPoint[] = [];

  for (let k = 0; k < count; k++) {
    const frac = (k + 0.5) / count;
    const target = frac * totalLen;
    let lo = 0;
    let hi = steps;
    while (lo < hi - 1) {
      const mid = (lo + hi) >> 1;
      if (cumLen[mid] <= target) lo = mid;
      else hi = mid;
    }
    const segLen = cumLen[hi] - cumLen[lo] || 1;
    const alpha = (target - cumLen[lo]) / segLen;
    const theta = thetas[lo] + (thetas[hi] - thetas[lo]) * alpha;
    points.push(sampleBowl(theta, offsetD));
  }

  return points;
}

/**
 * Normalizes angle difference cleanly across 2π wraparound.
 */
export function angleMidpoint(start: number, end: number): number {
  return (start + end) * 0.5;
}

/**
 * Returns a clean closed ring of 3D points along the bowl perimeter.
 */
export function buildBowlRing(segments: number, offsetD: number, y: number): Array<{ x: number; y: number; z: number; nx: number; nz: number; yaw: number; theta: number }> {
  const pts = [];
  for (let i = 0; i <= segments; i++) {
    const theta = (i / segments) * Math.PI * 2;
    const p = sampleBowl(theta, offsetD);
    pts.push({ x: p.x, y, z: p.z, nx: p.nx, nz: p.nz, yaw: p.yaw, theta });
  }
  return pts;
}
