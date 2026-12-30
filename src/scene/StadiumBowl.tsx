import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useBookingStore } from '../store/useBookingStore';
import { BOWL, STADIUM_CONFIG, getRowElevation, sampleBowl } from '../utils/stadiumMath';
import { createFacadeTexture } from '../utils/textures';

/**
 * Builds a closed swept quad-strip ring geometry between two bowl contours (d0,y0) -> (d1,y1).
 */
function buildSweptRingGeometry(
  segments: number,
  d0: number,
  y0: number,
  d1: number,
  y1: number,
  uvScaleX = 1,
  uvScaleY = 1,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const theta = t * Math.PI * 2;
    const p0 = sampleBowl(theta, d0);
    const p1 = sampleBowl(theta, d1);

    positions.push(p0.x, y0, p0.z);
    positions.push(p1.x, y1, p1.z);

    uvs.push(t * uvScaleX, 0);
    uvs.push(t * uvScaleX, uvScaleY);

    if (i < segments) {
      const base = i * 2;
      indices.push(base, base + 2, base + 1);
      indices.push(base + 1, base + 2, base + 3);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds stepped concrete riser geometry for an entire seating tier so rows sit solidly
 * on real architectural tiers with zero floating geometry.
 */
function buildTierRiserGeometry(
  segments: number,
  tier: 'Lower Tier' | 'Club VIP' | 'Upper Tier',
  rowCount: number,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];
  let vOffset = 0;

  for (let r = 0; r < rowCount; r++) {
    const cur = getRowElevation(tier, r);
    const next = getRowElevation(tier, r + 1);
    const yBottom = cur.y - 0.52;
    const yTop = cur.y - 0.04;
    const dFront = cur.d - 0.44;
    const dBack = next.d - 0.44;

    // Vertical riser face
    for (let i = 0; i <= segments; i++) {
      const theta = (i / segments) * Math.PI * 2;
      const p = sampleBowl(theta, dFront);
      positions.push(p.x, yBottom, p.z);
      positions.push(p.x, yTop, p.z);
      if (i < segments) {
        const b = vOffset + i * 2;
        indices.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
      }
    }
    vOffset += (segments + 1) * 2;

    // Horizontal tread deck
    for (let i = 0; i <= segments; i++) {
      const theta = (i / segments) * Math.PI * 2;
      const p0 = sampleBowl(theta, dFront);
      const p1 = sampleBowl(theta, dBack);
      positions.push(p0.x, yTop, p0.z);
      positions.push(p1.x, yTop, p1.z);
      if (i < segments) {
        const b = vOffset + i * 2;
        indices.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
      }
    }
    vOffset += (segments + 1) * 2;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a sleek glowing arc highlight floating just over a specific section when hovered or selected.
 */
function buildSectionHighlightGeometry(
  angleStart: number,
  angleEnd: number,
  tier: 'Lower Tier' | 'Club VIP' | 'Upper Tier',
  rowCount: number,
): THREE.BufferGeometry {
  const segs = 28;
  const startElev = getRowElevation(tier, 0);
  const endElev = getRowElevation(tier, Math.max(0, rowCount - 1));
  const d0 = startElev.d - 0.52;
  const y0 = startElev.y + 0.35;
  const d1 = endElev.d + 0.52;
  const y1 = endElev.y + 0.35;

  const positions: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segs; i++) {
    const theta = angleStart + ((angleEnd - angleStart) * i) / segs;
    const p0 = sampleBowl(theta, d0);
    const p1 = sampleBowl(theta, d1);
    positions.push(p0.x, y0, p0.z);
    positions.push(p1.x, y1, p1.z);
    if (i < segs) {
      const b = i * 2;
      indices.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function StadiumBowl() {
  const hoveredSectionId = useBookingStore((s) => s.hoveredSectionId);
  const viewMode = useBookingStore((s) => s.viewMode);
  const selectedEvent = useBookingStore((s) => s.selectedEvent);

  const facadeTex = useMemo(() => createFacadeTexture(), []);

  const geometries = useMemo(() => {
    const segs = 120;
    return {
      // Inner pitch retaining wall
      pitchWall: buildSweptRingGeometry(segs, 0.2, 0, 0.2, BOWL.lowerStartY - 0.1),
      // Teal architectural coping rim above pitch wall
      pitchWallRim: buildSweptRingGeometry(segs, 0.05, BOWL.lowerStartY - 0.05, 0.55, BOWL.lowerStartY - 0.05),
      // Stepped lower & upper seating bowl risers
      lowerRisers: buildTierRiserGeometry(108, 'Lower Tier', BOWL.lowerRows),
      clubRisers: buildTierRiserGeometry(96, 'Club VIP', BOWL.clubRows),
      upperRisers: buildTierRiserGeometry(108, 'Upper Tier', BOWL.upperRows),
      // Mid concourse back wall & VIP hospitality glowing glass facade
      vipGlassBand: buildSweptRingGeometry(segs, BOWL.clubStartD + 3.1, BOWL.ribbonBottomY + BOWL.ribbonHeight, BOWL.clubStartD + 3.1, BOWL.upperStartY - 0.12),
      vipOverhang: buildSweptRingGeometry(segs, BOWL.upperStartD - 0.5, BOWL.upperStartY - 0.16, BOWL.upperStartD + 3.8, BOWL.upperStartY - 0.16),
      // Upper concourse back wall closing the bowl cleanly
      upperBackWall: buildSweptRingGeometry(segs, BOWL.upperStartD + BOWL.upperRows * BOWL.upperRowRun + 0.4, BOWL.upperStartY + BOWL.upperRows * BOWL.upperRowRise - 1.2, BOWL.outerShellD, BOWL.roofHeightOuter),
      // Grand outer stadium facade shell
      outerShell: buildSweptRingGeometry(segs, BOWL.outerShellD, 0, BOWL.outerShellD, BOWL.roofHeightOuter, 1, 1),
      // Base plinth apron hugging the ground
      outerPlinth: buildSweptRingGeometry(segs, BOWL.outerShellD - 0.2, 0.06, BOWL.outerShellD + 6.5, 0.06),
      // Underside soffit closing lower tier overhang
      lowerBackWall: buildSweptRingGeometry(segs, BOWL.ribbonOffsetD + 0.2, 0, BOWL.ribbonOffsetD + 0.2, BOWL.ribbonBottomY),
      // Subtle top fascia cornice glow band
      outerCorniceGlow: buildSweptRingGeometry(segs, BOWL.outerShellD + 0.18, BOWL.roofHeightOuter - 1.1, BOWL.outerShellD + 0.18, BOWL.roofHeightOuter - 0.4),
    };
  }, []);

  // Precompute 36 structural exterior vertical steel fins & diagonal buttresses
  const exteriorRibs = useMemo(() => {
    const count = 36;
    const ribs: Array<{ x: number; z: number; yaw: number }> = [];
    for (let i = 0; i < count; i++) {
      const theta = (i / count) * Math.PI * 2;
      const p = sampleBowl(theta, BOWL.outerShellD + 0.85);
      ribs.push({ x: p.x, z: p.z, yaw: p.yaw });
    }
    return ribs;
  }, []);

  // Precompute illuminated radial section stairways & vomitory entrances
  const vomitories = useMemo(() => {
    const items: Array<{ x: number; y: number; z: number; yaw: number; isUpper: boolean }> = [];
    const midAngles = STADIUM_CONFIG.sections
      .filter((s) => s.tier === 'Lower Tier' || s.tier === 'Upper Tier')
      .map((s) => ({ theta: (s.angleStart + s.angleEnd) * 0.5, tier: s.tier }));

    for (const m of midAngles) {
      const isUpper = m.tier === 'Upper Tier';
      const rIdx = isUpper ? 5 : 6;
      const elev = getRowElevation(m.tier, rIdx);
      const p = sampleBowl(m.theta, elev.d);
      items.push({ x: p.x, y: elev.y + 0.85, z: p.z, yaw: p.yaw, isUpper });
    }
    return items;
  }, []);

  // Radial concrete stair aisle strips between lower/upper sections
  const aisleStrips = useMemo(() => {
    const strips: Array<{ pos: [number, number, number]; rotX: number; rotY: number; len: number }> = [];
    const lowerBoundaries = STADIUM_CONFIG.sections
      .filter((s) => s.tier === 'Lower Tier')
      .map((s) => s.angleStart);

    for (const theta of lowerBoundaries) {
      // Lower tier aisle
      const l0 = getRowElevation('Lower Tier', 0);
      const l1 = getRowElevation('Lower Tier', BOWL.lowerRows - 1);
      const lp0 = sampleBowl(theta - 0.015, l0.d - 0.2);
      const lp1 = sampleBowl(theta - 0.015, l1.d + 0.2);
      const lLen = Math.hypot(lp1.x - lp0.x, lp1.z - lp0.z, l1.y - l0.y);
      const lSlope = Math.atan2(l1.y - l0.y, Math.hypot(lp1.x - lp0.x, lp1.z - lp0.z));
      strips.push({
        pos: [(lp0.x + lp1.x) / 2, (l0.y + l1.y) / 2 - 0.06, (lp0.z + lp1.z) / 2],
        rotX: lSlope,
        rotY: lp0.yaw,
        len: lLen,
      });

      // Upper tier aisle
      const u0 = getRowElevation('Upper Tier', 0);
      const u1 = getRowElevation('Upper Tier', BOWL.upperRows - 1);
      const up0 = sampleBowl(theta - 0.015, u0.d - 0.2);
      const up1 = sampleBowl(theta - 0.015, u1.d + 0.2);
      const uLen = Math.hypot(up1.x - up0.x, up1.z - up0.z, u1.y - u0.y);
      const uSlope = Math.atan2(u1.y - u0.y, Math.hypot(up1.x - up0.x, up1.z - up0.z));
      strips.push({
        pos: [(up0.x + up1.x) / 2, (u0.y + u1.y) / 2 - 0.06, (up0.z + up1.z) / 2],
        rotX: uSlope,
        rotY: up0.yaw,
        len: uLen,
      });
    }
    return strips;
  }, []);

  // Hover highlight mesh geometry computed lazily for hovered section in overview
  const hoveredHighlightGeo = useMemo(() => {
    if (viewMode !== 'overview' || !hoveredSectionId) return null;
    const def = STADIUM_CONFIG.sections.find((s) => s.id === hoveredSectionId);
    if (!def) return null;
    return buildSectionHighlightGeometry(def.angleStart, def.angleEnd, def.tier, def.rows);
  }, [hoveredSectionId, viewMode]);

  useEffect(() => {
    return () => {
      hoveredHighlightGeo?.dispose();
    };
  }, [hoveredHighlightGeo]);

  useEffect(() => {
    return () => {
      facadeTex.dispose();
      Object.values(geometries).forEach((g) => g.dispose());
    };
  }, [facadeTex, geometries]);

  return (
    <group name="stadium-bowl">
      {/* Pitch Retaining Wall & Subtle Teal Coping */}
      <mesh geometry={geometries.pitchWall} receiveShadow>
        <meshStandardMaterial color="#0d1822" roughness={0.75} metalness={0.25} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={geometries.pitchWallRim}>
        <meshStandardMaterial
          color="#14b8a6"
          emissive="#0d9488"
          emissiveIntensity={0.42}
          roughness={0.35}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Stepped Concrete Bowl Tiers */}
      <mesh geometry={geometries.lowerRisers} receiveShadow>
        <meshStandardMaterial color="#15222c" roughness={0.82} metalness={0.12} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={geometries.clubRisers} receiveShadow>
        <meshStandardMaterial color="#241e18" roughness={0.65} metalness={0.25} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={geometries.upperRisers} receiveShadow>
        <meshStandardMaterial color="#131f2a" roughness={0.85} metalness={0.12} side={THREE.DoubleSide} />
      </mesh>

      {/* Illuminated VIP Hospitality Glass Suites Ring */}
      <mesh geometry={geometries.vipGlassBand}>
        <meshStandardMaterial
          color="#fbbf24"
          emissive="#f59e0b"
          emissiveIntensity={0.32}
          roughness={0.22}
          metalness={0.6}
          transparent
          opacity={0.72}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Upper Concourse Overhang & Closure Walls */}
      <mesh geometry={geometries.vipOverhang}>
        <meshStandardMaterial color="#0b121b" roughness={0.7} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={geometries.upperBackWall}>
        <meshStandardMaterial color="#0b121b" roughness={0.78} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={geometries.lowerBackWall}>
        <meshStandardMaterial color="#0c1520" roughness={0.8} side={THREE.DoubleSide} />
      </mesh>

      {/* Outer Architectural Shell with Warm Illuminated Concourses */}
      <mesh geometry={geometries.outerShell} castShadow receiveShadow>
        <meshStandardMaterial
          map={facadeTex}
          emissiveMap={facadeTex}
          emissive="#ffdca8"
          emissiveIntensity={0.48}
          roughness={0.48}
          metalness={0.42}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Exterior Upper Cornice Accent Light Strip */}
      <mesh geometry={geometries.outerCorniceGlow}>
        <meshStandardMaterial
          color={selectedEvent.sport === 'football' ? '#5eead4' : '#fbbf24'}
          emissive={selectedEvent.sport === 'football' ? '#14b8a6' : '#f59e0b'}
          emissiveIntensity={1.15}
          toneMapped={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Dark Ground Plinth Perimeter */}
      <mesh geometry={geometries.outerPlinth} receiveShadow>
        <meshStandardMaterial color="#111824" roughness={0.85} metalness={0.18} side={THREE.DoubleSide} />
      </mesh>

      {/* 36 Exterior Structural Vertical Steel Ribs */}
      <group name="exterior-ribs">
        {exteriorRibs.map((rib, idx) => (
          <mesh
            key={idx}
            position={[rib.x, BOWL.roofHeightOuter / 2, rib.z]}
            rotation={[0, rib.yaw, 0]}
            castShadow
          >
            <boxGeometry args={[1.15, BOWL.roofHeightOuter + 1.2, 2.2]} />
            <meshStandardMaterial color="#253244" roughness={0.42} metalness={0.68} />
          </mesh>
        ))}
      </group>

      {/* Radial Concrete Stairways Between Sections */}
      <group name="radial-aisles">
        {aisleStrips.map((st, idx) => (
          <mesh key={idx} position={st.pos} rotation={[st.rotX, st.rotY, 0]}>
            <boxGeometry args={[1.05, 0.24, st.len]} />
            <meshStandardMaterial color="#334155" roughness={0.85} />
          </mesh>
        ))}
      </group>

      {/* Warm Glowing Vomitory Section Entrance Portals */}
      <group name="vomitories">
        {vomitories.map((v, idx) => (
          <group key={idx} position={[v.x, v.y, v.z]} rotation={[0, v.yaw, 0]}>
            <mesh>
              <boxGeometry args={[2.7, 2.1, 1.4]} />
              <meshStandardMaterial color="#090f18" roughness={0.6} />
            </mesh>
            <mesh position={[0, 0.1, 0.72]}>
              <planeGeometry args={[2.2, 1.65]} />
              <meshBasicMaterial color="#fbbf24" transparent opacity={0.28} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Hovered Section Soft Luminous Overlay in Overview */}
      {hoveredHighlightGeo && (
        <mesh geometry={hoveredHighlightGeo} renderOrder={4}>
          <meshBasicMaterial
            color="#34d399"
            transparent
            opacity={0.18}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}
    </group>
  );
}
