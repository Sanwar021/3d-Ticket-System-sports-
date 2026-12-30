import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useBookingStore } from '../../store/useBookingStore';
import { STADIUM_CONFIG } from '../../utils/stadiumMath';
import { MIRPUR_BOWL, getMirpurRowElevation, sampleMirpurBowl } from '../../utils/mirpurMath';
import {
  createGateSignTexture,
  createMirpurScoreboardTexture,
  createMirpurSignTexture,
} from '../../utils/mirpurTextures';

function createPavilionBrick() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#9f8976';
  ctx.fillRect(0, 0, 1024, 512);
  const colors = ['#874a39', '#94513d', '#a05a43', '#784337', '#8d503e'];
  for (let row = 0; row < 32; row++) {
    for (let col = -1; col < 32; col++) {
      ctx.fillStyle = colors[((col + 1) * 7 + row * 11 + col * row + 5) % colors.length] ?? colors[0];
      ctx.fillRect(col * 32 + (row % 2) * 16, row * 16, 30, 14);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function buildMirpurRing(segments: number, d0: number, y0: number, d1: number, y1: number): THREE.BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i <= segments; i++) {
    const theta = (i / segments) * Math.PI * 2;
    const p0 = sampleMirpurBowl(theta, d0);
    const p1 = sampleMirpurBowl(theta, d1);
    positions.push(p0.x, y0, p0.z, p1.x, y1, p1.z);
    if (i < segments) {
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

/**
 * Builds an arc-limited swept canopy/riser band between thetaStart and thetaEnd.
 */
function buildArcCanopy(
  thetaStart: number,
  thetaEnd: number,
  dInner: number,
  yInner: number,
  dOuter: number,
  yOuter: number,
  segments = 32,
  scallopAmp = 0,
  scallopCount = 6,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const theta = thetaStart + (thetaEnd - thetaStart) * t;
    const wave = scallopAmp > 0 ? Math.abs(Math.sin(t * Math.PI * scallopCount)) * scallopAmp : 0;
    const pi = sampleMirpurBowl(theta, dInner);
    const po = sampleMirpurBowl(theta, dOuter);
    positions.push(pi.x, yInner + wave, pi.z);
    positions.push(po.x, yOuter + wave * 0.3, po.z);
    if (i < segments) {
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

function buildMirpurTierRisers(
  segments: number,
  tier: 'Lower Tier' | 'Club VIP' | 'Upper Tier',
  rowCount: number,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];
  let vOff = 0;

  for (let r = 0; r < rowCount; r++) {
    const cur = getMirpurRowElevation(tier, r);
    const next = getMirpurRowElevation(tier, r + 1);
    const yBot = cur.y - 0.54;
    const yTop = cur.y - 0.04;
    const dF = cur.d - 0.46;
    const dB = next.d - 0.46;

    for (let i = 0; i <= segments; i++) {
      const p = sampleMirpurBowl((i / segments) * Math.PI * 2, dF);
      positions.push(p.x, yBot, p.z, p.x, yTop, p.z);
      if (i < segments) {
        const b = vOff + i * 2;
        indices.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
      }
    }
    vOff += (segments + 1) * 2;

    for (let i = 0; i <= segments; i++) {
      const t = (i / segments) * Math.PI * 2;
      const p0 = sampleMirpurBowl(t, dF);
      const p1 = sampleMirpurBowl(t, dB);
      positions.push(p0.x, yTop, p0.z, p1.x, yTop, p1.z);
      if (i < segments) {
        const b = vOff + i * 2;
        indices.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
      }
    }
    vOff += (segments + 1) * 2;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Iconic tapered steel lattice floodlight tower matching Mirpur's 4 tall corner masts.
 */
function MirpurFloodlightTower({
  x,
  z,
  isNight,
}: {
  x: number;
  z: number;
  isNight: boolean;
}) {
  const yaw = Math.atan2(-x, -z);
  const tiers = [0, 9, 18, 27, 36, 45];

  return (
    <group position={[x, 0, z]} rotation={[0, yaw, 0]}>
      {/* Concrete pedestal base */}
      <mesh position={[0, 1.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[5.8, 3.0, 5.8]} />
        <meshStandardMaterial color="#8f9aa6" roughness={0.85} />
      </mesh>

      {/* 4 tapered vertical lattice corner legs */}
      {[
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ].map(([sx, sz], i) => (
        <mesh
          key={i}
          position={[sx * 1.45, 27.5, sz * 1.45]}
          rotation={[sz * 0.028, 0, -sx * 0.028]}
          castShadow
        >
          <boxGeometry args={[0.48, 52, 0.48]} />
          <meshStandardMaterial color="#64748b" roughness={0.42} metalness={0.72} />
        </mesh>
      ))}

      {/* Horizontal lattice truss collars & bracing rings */}
      {tiers.map((ty, idx) => {
        const w = 4.2 - idx * 0.44;
        return (
          <group key={ty} position={[0, ty + 3.2, 0]}>
            <mesh>
              <boxGeometry args={[w, 0.35, w]} />
              <meshStandardMaterial color="#94a3b8" roughness={0.45} metalness={0.7} wireframe />
            </mesh>
            {idx === 4 && (
              <mesh position={[0, 0.25, 0]}>
                <boxGeometry args={[w + 1.0, 0.25, w + 1.0]} />
                <meshStandardMaterial color="#475569" roughness={0.5} metalness={0.65} />
              </mesh>
            )}
          </group>
        );
      })}

      {/* Headframe Floodlight Bank (multi-row stadium array tilted sharply onto the pitch) */}
      <group position={[0, 53.5, 1.2]} rotation={[0.48, 0, 0]}>
        <mesh castShadow>
          <boxGeometry args={[12.4, 7.6, 1.1]} />
          <meshStandardMaterial color="#334155" roughness={0.4} metalness={0.75} />
        </mesh>
        {/* 4x3 glowing lamp reflector grid */}
        {[-4.2, -1.4, 1.4, 4.2].map((lx) =>
          [-2.1, 0, 2.1].map((ly) => (
            <mesh key={`${lx}-${ly}`} position={[lx, ly, 0.62]}>
              <planeGeometry args={[2.1, 1.55]} />
              <meshBasicMaterial
                color={isNight ? '#f8fcff' : '#cbd5e1'}
                toneMapped={!isNight}
              />
            </mesh>
          )),
        )}
      </group>

      {/* Subtle red aviation warning beacon */}
      <mesh position={[0, 58.6, 0]}>
        <sphereGeometry args={[0.42, 8, 8]} />
        <meshBasicMaterial color="#ef4444" toneMapped={!isNight} />
      </mesh>
    </group>
  );
}

/**
 * Authentic architectural recreation of **Sher-e-Bangla National Cricket Stadium, Mirpur, Dhaka**.
 */
export function MirpurArchitecture() {
  const selectedEvent = useBookingStore((s) => s.selectedEvent);
  const timeOfDay = useBookingStore((s) => s.timeOfDay);
  const hoveredSectionId = useBookingStore((s) => s.hoveredSectionId);
  const viewMode = useBookingStore((s) => s.viewMode);
  const isNight = timeOfDay === 'night';

  const carsRef = useRef<THREE.InstancedMesh>(null);
  const treeTrunkRef = useRef<THREE.InstancedMesh>(null);
  const treeTopRef = useRef<THREE.InstancedMesh>(null);

  const scoreboardTex = useMemo(() => createMirpurScoreboardTexture(selectedEvent), [selectedEvent]);
  const pavilionSignTex = useMemo(() => createMirpurSignTexture('THE PAVILION', 'LORD’S CRICKET GROUND'), []);
  const pavilionBrick = useMemo(() => createPavilionBrick(), []);
  const gate1Tex = useMemo(() => createGateSignTexture('GATE 1 • MEDIA'), []);
  const gate2Tex = useMemo(() => createGateSignTexture('GATE 2 • VIP'), []);
  const gate3Tex = useMemo(() => createGateSignTexture('GATE 3 • EAST'), []);
  const gate4Tex = useMemo(() => createGateSignTexture('GATE 4 • SOUTH'), []);

  const geos = useMemo(() => {
    const segs = 96;
    return {
      pitchWall: buildMirpurRing(segs, 0.2, 0, 0.2, MIRPUR_BOWL.lowerStartY),
      wallCoping: buildMirpurRing(segs, 0.08, MIRPUR_BOWL.lowerStartY, 0.65, MIRPUR_BOWL.lowerStartY),
      lowerRisers: buildMirpurTierRisers(84, 'Lower Tier', MIRPUR_BOWL.lowerRows),
      clubRisers: buildMirpurTierRisers(72, 'Club VIP', MIRPUR_BOWL.clubRows),
      upperRisers: buildMirpurTierRisers(84, 'Upper Tier', MIRPUR_BOWL.upperRows),
      // Exterior Concrete Facade Shell
      outerWall: buildMirpurRing(segs, MIRPUR_BOWL.outerWallD, 0, MIRPUR_BOWL.outerWallD, 23.6),
      greenBand: buildMirpurRing(segs, MIRPUR_BOWL.outerWallD + 0.16, 17.5, MIRPUR_BOWL.outerWallD + 0.16, 19.6),
      redBand: buildMirpurRing(segs, MIRPUR_BOWL.outerWallD + 0.2, 16.7, MIRPUR_BOWL.outerWallD + 0.2, 17.5),
      midWall: buildMirpurRing(segs, MIRPUR_BOWL.clubStartD + 2.8, 8.8, MIRPUR_BOWL.clubStartD + 2.8, MIRPUR_BOWL.upperStartY - 0.1),
      upperBackRim: buildMirpurRing(segs, MIRPUR_BOWL.upperStartD + MIRPUR_BOWL.upperRows * MIRPUR_BOWL.upperRowRun + 0.5, 22.8, MIRPUR_BOWL.outerWallD, 23.6),

      // Iconic curved white scalloped PTFE tensile membrane canopy roofs over NORTH & SOUTH stands!
      northTensile: buildArcCanopy(Math.PI * 1.24, Math.PI * 1.76, 13.8, 25.4, 31.8, 22.2, 32, 2.1, 5),
      southTensile: buildArcCanopy(Math.PI * 0.24, Math.PI * 0.76, 13.8, 25.4, 31.8, 22.2, 32, 2.1, 5),

      // Eastern Gallery subtle upper shade canopy (keeping lower/mid sky open like real Mirpur!)
      eastCanopy: buildArcCanopy(-0.56, 0.56, 18.6, 25.8, 31.2, 23.4, 28, 0.9, 6),

      // West Pavilion / Grand Stand broad cantilevered roof
      westCanopy: buildArcCanopy(Math.PI * 0.76, Math.PI * 1.24, 11.2, 29.8, 34.5, 26.2, 28, 0, 1),
    };
  }, []);

  // Hover highlight geometry for Mirpur overview
  const hoveredHighlightGeo = useMemo(() => {
    if (viewMode !== 'overview' || !hoveredSectionId) return null;
    const def = STADIUM_CONFIG.sections.find((s) => s.id === hoveredSectionId);
    if (!def) return null;
    const startE = getMirpurRowElevation(def.tier, 0);
    const endE = getMirpurRowElevation(def.tier, Math.max(0, def.rows - 1));
    return buildArcCanopy(def.angleStart, def.angleEnd, startE.d - 0.5, startE.y + 0.4, endE.d + 0.5, endE.y + 0.4, 24);
  }, [hoveredSectionId, viewMode]);

  // White structural masts holding the North & South tensile membrane sails
  const tensileMasts = useMemo(() => {
    const arr: Array<{ x: number; z: number; yaw: number }> = [];
    for (const [start, end] of [
      [Math.PI * 1.26, Math.PI * 1.74],
      [Math.PI * 0.26, Math.PI * 0.74],
    ]) {
      for (let i = 0; i <= 5; i++) {
        const theta = start + ((end - start) * i) / 5;
        const p = sampleMirpurBowl(theta, 28.8);
        arr.push({ x: p.x, z: p.z, yaw: p.yaw });
      }
    }
    return arr;
  }, []);

  // Surrounding Dhaka rain trees & palms + parked vehicles
  const cars = useMemo(() => {
    const items: Array<{ x: number; z: number; rotY: number; color: string }> = [];
    const palette = ['#e2e8f0', '#334155', '#64748b', '#991b1b', '#065f46', '#1e3a5f', '#475569'];
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 12; c++) {
        if ((r + c) % 4 === 0) continue;
        items.push({
          x: 122 + r * 7.2,
          z: -48 + c * 8.4,
          rotY: Math.PI / 2,
          color: palette[(r * 7 + c * 3) % palette.length],
        });
      }
    }
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 14; c++) {
        if ((r * 3 + c) % 5 === 0) continue;
        items.push({
          x: -56 + c * 8.4,
          z: 126 + r * 8.0,
          rotY: 0,
          color: palette[(r * 11 + c * 5) % palette.length],
        });
      }
    }
    return items;
  }, []);

  const trees = useMemo(() => {
    const list: Array<{ x: number; z: number; s: number }> = [];
    for (let i = 0; i < 42; i++) {
      const a = (i / 42) * Math.PI * 2;
      if (Math.sin(a) > 0.78 && Math.abs(Math.cos(a)) < 0.35) continue;
      list.push({
        x: Math.cos(a) * 118,
        z: Math.sin(a) * 124,
        s: 0.9 + ((i * 19) % 8) * 0.08,
      });
    }
    return list;
  }, []);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    if (carsRef.current) {
      cars.forEach((c, i) => {
        dummy.position.set(c.x, 0.75, c.z);
        dummy.rotation.set(0, c.rotY, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        carsRef.current!.setMatrixAt(i, dummy.matrix);
        color.set(c.color);
        carsRef.current!.setColorAt(i, color);
      });
      carsRef.current.instanceMatrix.needsUpdate = true;
      if (carsRef.current.instanceColor) carsRef.current.instanceColor.needsUpdate = true;
    }
    if (treeTrunkRef.current && treeTopRef.current) {
      trees.forEach((t, i) => {
        dummy.position.set(t.x, 2.2 * t.s, t.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(t.s, t.s, t.s);
        dummy.updateMatrix();
        treeTrunkRef.current!.setMatrixAt(i, dummy.matrix);

        dummy.position.set(t.x, 5.8 * t.s, t.z);
        dummy.scale.set(t.s * 1.15, t.s * 0.95, t.s * 1.15);
        dummy.updateMatrix();
        treeTopRef.current!.setMatrixAt(i, dummy.matrix);
      });
      treeTrunkRef.current.instanceMatrix.needsUpdate = true;
      treeTopRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [cars, trees]);

  useEffect(() => {
    return () => {
      hoveredHighlightGeo?.dispose();
    };
  }, [hoveredHighlightGeo]);

  useEffect(() => {
    return () => {
      scoreboardTex.dispose();
    };
  }, [scoreboardTex]);

  useEffect(() => {
    return () => {
      pavilionSignTex.dispose();
      pavilionBrick.dispose();
      gate1Tex.dispose();
      gate2Tex.dispose();
      gate3Tex.dispose();
      gate4Tex.dispose();
      Object.values(geos).forEach((g) => g.dispose());
    };
  }, [pavilionSignTex, pavilionBrick, gate1Tex, gate2Tex, gate3Tex, gate4Tex, geos]);

  const concreteColor = isNight ? '#596370' : '#d2d4d2';
  const facadeColor = isNight ? '#6e7782' : '#ecebe6';
  const roofMembraneColor = isNight ? '#bcc6d4' : '#f4f6f8';
  const groundColor = isNight ? '#222737' : '#ad8e6c';

  return (
    <group name="lords-ground-architecture">
      {/* Ground plane sunk cleanly BELOW playing field */}
      <mesh position={[0, -0.35, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[860, 860]} />
        <meshStandardMaterial color={groundColor} roughness={0.96} />
      </mesh>

      {/* Hollow elevated concrete perimeter apron ring (strictly OUTSIDE Mirpur bowl — never covers the cricket ground!) */}
      <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[120, 126, 1]} receiveShadow>
        <ringGeometry args={[0.76, 1.0, 96]} />
        <meshStandardMaterial
          color={isNight ? '#584145' : '#b7b9b5'}
          emissive={isNight ? '#c98e96' : '#000000'}
          emissiveIntensity={isNight ? 0.2 : 0}
          roughness={0.86}
        />
      </mesh>


      {/* Inner Pitch Retaining Wall & Bangladesh Green Coping */}
      <mesh geometry={geos.pitchWall} receiveShadow>
        <meshStandardMaterial color={isNight ? '#243038' : '#b8c0c4'} roughness={0.8} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={geos.wallCoping}>
        <meshStandardMaterial color="#006a4e" roughness={0.5} side={THREE.DoubleSide} />
      </mesh>

      {/* Stepped Concrete Bowl Tiers */}
      <mesh geometry={geos.lowerRisers} receiveShadow>
        <meshStandardMaterial color={concreteColor} roughness={0.86} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={geos.clubRisers} receiveShadow>
        <meshStandardMaterial color={isNight ? '#3f4b52' : '#c8c6be'} roughness={0.78} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={geos.upperRisers} receiveShadow>
        <meshStandardMaterial color={concreteColor} roughness={0.86} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={geos.midWall}>
        <meshStandardMaterial color={isNight ? '#2f3b45' : '#dcdcd6'} roughness={0.65} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={geos.upperBackRim}>
        <meshStandardMaterial color={concreteColor} roughness={0.82} side={THREE.DoubleSide} />
      </mesh>

      {/* Exterior Concrete Facade Shell */}
      <mesh geometry={geos.outerWall} castShadow receiveShadow>
        <meshStandardMaterial color={facadeColor} roughness={0.75} side={THREE.DoubleSide} />
      </mesh>

      {/* Green-Red National Motif Architectural Band around exterior facade */}
      <mesh geometry={geos.greenBand}>
        <meshStandardMaterial color="#006a4e" roughness={0.55} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={geos.redBand}>
        <meshStandardMaterial color="#d62839" roughness={0.55} side={THREE.DoubleSide} />
      </mesh>

      {/* ===================================================================== */}
      {/* ICONIC WEST MAIN PAVILION, GRAND STAND, PRESIDENTIAL BOX & MEDIA BOX */}
      {/* ===================================================================== */}
      <group name="lords-pavilion-end" position={[0, 0, 108]} rotation={[0, Math.PI / 2, 0]}>
        {/* Heritage red-brick pavilion with limestone pilasters. */}
        <mesh position={[0, 14.5, 0]} castShadow receiveShadow>
          <boxGeometry args={[18, 29, 76]} />
          <meshStandardMaterial map={pavilionBrick} roughness={0.94} />
        </mesh>

        {[-32, -16, 0, 16, 32].map((zOff) => (
          <mesh key={zOff} position={[9.2, 14.5, zOff]} castShadow>
            <boxGeometry args={[1.4, 29, 1.4]} />
            <meshStandardMaterial color="#d9c6a4" roughness={0.87} />
          </mesh>
        ))}

        {/* Warm sash windows and projecting members' balconies. */}
        {[12.5, 18.2, 23.4].map((wy, idx) => (
          <group key={wy}>
            <mesh position={[9.15, wy, 0]}>
              <boxGeometry args={[0.5, 3.6, idx === 1 ? 66 : 70]} />
              <meshStandardMaterial
                color={isNight ? '#a67d4e' : '#303837'}
                emissive={isNight ? '#dba96a' : '#000000'}
                emissiveIntensity={isNight ? 0.28 : 0}
                roughness={0.54}
              />
            </mesh>
            {[-30, -24, -18, -12, -6, 0, 6, 12, 18, 24, 30].map((bay) => (
              <mesh key={bay} position={[9.44, wy, bay]}>
                <boxGeometry args={[0.12, 3.65, 0.24]} />
                <meshStandardMaterial color="#e2d1ae" roughness={0.85} />
              </mesh>
            ))}
            {/* Balcony concrete fascia overhang */}
            <mesh position={[10.4, wy - 2.0, 0]} castShadow>
              <boxGeometry args={[2.6, 0.55, 74]} />
              <meshStandardMaterial color="#dac5a1" roughness={0.85} />
            </mesh>
          </group>
        ))}

        {/* Red accent fascia stripe beneath Pavilion roof */}
        <mesh position={[9.3, 27.6, 0]}>
          <boxGeometry args={[0.6, 1.2, 76]} />
          <meshStandardMaterial color="#d0b58a" roughness={0.87} />
        </mesh>

        {[-31, 31].map((end) => (
          <group key={end} position={[0, 0, end]}>
            <mesh position={[0, 28.8, 0]}>
              <boxGeometry args={[19, 6, 14]} />
              <meshStandardMaterial map={pavilionBrick} roughness={0.94} />
            </mesh>
            <mesh position={[0, 33.4, 0]} rotation={[0, Math.PI / 4, 0]}>
              <coneGeometry args={[11, 5, 4]} />
              <meshStandardMaterial color="#3e4544" roughness={0.91} />
            </mesh>
          </group>
        ))}

        {/* Official Pavilion Signage Banner facing the pitch (+X) */}
        <mesh position={[11.6, 26.8, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[58, 4.6]} />
          <meshStandardMaterial
            map={pavilionSignTex}
            emissiveMap={pavilionSignTex}
            emissive="#ffffff"
            emissiveIntensity={isNight ? 0.65 : 0.08}
            roughness={0.4}
          />
        </mesh>

        {/* Exterior West signage facing Mirpur city road (-X) */}
        <mesh position={[-9.2, 24.5, 0]} rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[54, 4.6]} />
          <meshStandardMaterial
            map={pavilionSignTex}
            emissiveMap={pavilionSignTex}
            emissive="#ffffff"
            emissiveIntensity={isNight ? 0.5 : 0.06}
            roughness={0.4}
          />
        </mesh>
      </group>

      {/* The raised oval Media Centre faces the Pavilion from the Nursery End. */}
      <group name="lords-nursery-end-media-centre" position={[0, 31, -105]}>
        {[-10.5, 10.5].map((x) => (
          <mesh key={x} position={[x, -10.5, -1]} castShadow>
            <boxGeometry args={[5, 21, 7]} />
            <meshStandardMaterial color="#b9bab4" roughness={0.82} />
          </mesh>
        ))}
        <mesh scale={[25, 7.4, 7.2]} castShadow>
          <sphereGeometry args={[1, 40, 20]} />
          <meshStandardMaterial color="#e9e9df" metalness={0.23} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.25, 4.65]} scale={[22.4, 5.1, 3.35]}>
          <sphereGeometry args={[1, 40, 20]} />
          <meshStandardMaterial color={isNight ? '#405b61' : '#41646a'} metalness={0.42}
            emissive="#526e66" emissiveIntensity={isNight ? 0.32 : 0} roughness={0.26} />
        </mesh>
        {[-16, -12, -8, -4, 0, 4, 8, 12, 16].map((x) => {
          const profile = Math.sqrt(1 - (x / 22.4) ** 2);
          return (
            <mesh key={x} position={[x, 0.25, 4.65 + profile * 3.1]}>
              <boxGeometry args={[0.1, profile * 8.5, 0.1]} />
              <meshStandardMaterial color="#b2bfbb" roughness={0.45} />
            </mesh>
          );
        })}
      </group>

      {/* West Grand Stand cantilevered white roof */}
      <mesh geometry={geos.westCanopy} castShadow receiveShadow>
        <meshStandardMaterial color={roofMembraneColor} roughness={0.48} side={THREE.DoubleSide} />
      </mesh>

      {/* ===================================================================== */}
      {/* SIGNATURE SCALLOPED WHITE TENSILE CANOPIES (NORTH & SOUTH STANDS)     */}
      {/* ===================================================================== */}
      <mesh geometry={geos.northTensile} castShadow receiveShadow>
        <meshStandardMaterial
          color={roofMembraneColor}
          roughness={0.46}
          metalness={0.05}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh geometry={geos.southTensile} castShadow receiveShadow>
        <meshStandardMaterial
          color={roofMembraneColor}
          roughness={0.46}
          metalness={0.05}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Eastern Gallery crisp upper shade canopy */}
      <mesh geometry={geos.eastCanopy} castShadow receiveShadow>
        <meshStandardMaterial
          color={isNight ? '#a3aebc' : '#e5e7eb'}
          roughness={0.5}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* White steel support masts along North & South tensile sails */}
      {tensileMasts.map((m, i) => (
        <mesh key={i} position={[m.x, 16, m.z]} rotation={[0, m.yaw, 0]} castShadow>
          <cylinderGeometry args={[0.38, 0.56, 30, 8]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.38} metalness={0.55} />
        </mesh>
      ))}

      {/* ===================================================================== */}
      {/* TWIN GIANT ELECTRONIC LED SCOREBOARD VIDEO SCREENS                     */}
      {/* ===================================================================== */}
      {[
        { pos: [62, 24.5, -72] as [number, number, number], rotY: -0.68 },
        { pos: [-56, 24.5, 76] as [number, number, number], rotY: 2.48 },
      ].map((sb, i) => (
        <group key={i} position={sb.pos} rotation={[0, sb.rotY, 0]}>
          {/* Steel support legs */}
          <mesh position={[-7, -9, -0.5]}>
            <boxGeometry args={[1.1, 20, 1.1]} />
            <meshStandardMaterial color="#334155" metalness={0.75} roughness={0.4} />
          </mesh>
          <mesh position={[7, -9, -0.5]}>
            <boxGeometry args={[1.1, 20, 1.1]} />
            <meshStandardMaterial color="#334155" metalness={0.75} roughness={0.4} />
          </mesh>
          {/* Cabinet frame */}
          <mesh castShadow>
            <boxGeometry args={[24.5, 12.6, 1.6]} />
            <meshStandardMaterial color="#0f172a" roughness={0.45} metalness={0.65} />
          </mesh>
          {/* High-res LED Scoreboard Display Face */}
          <mesh position={[0, 0, 0.86]}>
            <planeGeometry args={[23, 11.4]} />
            <meshStandardMaterial
              map={scoreboardTex}
              emissiveMap={scoreboardTex}
              emissive="#ffffff"
              emissiveIntensity={isNight ? 1.1 : 0.45}
              roughness={0.25}
              toneMapped={!isNight}
            />
          </mesh>
        </group>
      ))}

      {/* ===================================================================== */}
      {/* 4 ICONIC TALL CORNER STEEL LATTICE FLOODLIGHT TOWERS (~56m)           */}
      {/* ===================================================================== */}
      <MirpurFloodlightTower x={86} z={-88} isNight={isNight} />
      <MirpurFloodlightTower x={86} z={88} isNight={isNight} />
      <MirpurFloodlightTower x={-86} z={88} isNight={isNight} />
      <MirpurFloodlightTower x={-86} z={-88} isNight={isNight} />

      {/* ===================================================================== */}
      {/* NUMBERED STADIUM GATES (GATE 1–4) & BCB ACADEMY PRACTICE ANNEX        */}
      {/* ===================================================================== */}
      {[
        { pos: [-110, 0, -48] as [number, number, number], rotY: -Math.PI / 2, tex: gate1Tex },
        { pos: [-110, 0, 48] as [number, number, number], rotY: -Math.PI / 2, tex: gate2Tex },
        { pos: [104, 0, 0] as [number, number, number], rotY: Math.PI / 2, tex: gate3Tex },
        { pos: [0, 0, 112] as [number, number, number], rotY: 0, tex: gate4Tex },
      ].map((g, i) => (
        <group key={i} position={g.pos} rotation={[0, g.rotY, 0]}>
          <mesh position={[-8, 4, 0]} castShadow>
            <boxGeometry args={[1.6, 8, 2.2]} />
            <meshStandardMaterial color={facadeColor} roughness={0.7} />
          </mesh>
          <mesh position={[8, 4, 0]} castShadow>
            <boxGeometry args={[1.6, 8, 2.2]} />
            <meshStandardMaterial color={facadeColor} roughness={0.7} />
          </mesh>
          <mesh position={[0, 8.2, 0]} castShadow>
            <boxGeometry args={[19, 3.2, 2.8]} />
            <meshStandardMaterial color="#006a4e" roughness={0.5} />
          </mesh>
          <mesh position={[0, 8.2, 1.46]}>
            <planeGeometry args={[15.5, 2.8]} />
            <meshStandardMaterial
              map={g.tex}
              emissiveMap={g.tex}
              emissive="#ffffff"
              emissiveIntensity={isNight ? 0.55 : 0.08}
            />
          </mesh>
        </group>
      ))}

      {/* BCB Academy green practice annex nets (North-West flank) */}
      <group position={[-136, 0, -78]}>
        <mesh position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[32, 46]} />
          <meshStandardMaterial color="#1d6f3d" roughness={0.92} />
        </mesh>
        <mesh position={[0, 2.2, 0]}>
          <boxGeometry args={[28, 4.4, 38]} />
          <meshBasicMaterial color="#0f5132" wireframe transparent opacity={0.38} />
        </mesh>
      </group>

      {/* Instanced Parked Vehicles */}
      <instancedMesh ref={carsRef} args={[undefined, undefined, cars.length]} castShadow>
        <boxGeometry args={[2.1, 1.35, 4.4]} />
        <meshStandardMaterial roughness={0.38} metalness={0.55} />
      </instancedMesh>

      {/* Instanced Tropical Rain Trees */}
      <instancedMesh ref={treeTrunkRef} args={[undefined, undefined, trees.length]}>
        <cylinderGeometry args={[0.28, 0.45, 4.4, 6]} />
        <meshStandardMaterial color="#4a3b30" roughness={0.95} />
      </instancedMesh>
      <instancedMesh ref={treeTopRef} args={[undefined, undefined, trees.length]}>
        <dodecahedronGeometry args={[3.4, 0]} />
        <meshStandardMaterial color={isNight ? '#113022' : '#2a6234'} roughness={0.86} />
      </instancedMesh>

      {/* Hovered Section Soft Highlight Overlay */}
      {hoveredHighlightGeo && (
        <mesh geometry={hoveredHighlightGeo} renderOrder={4}>
          <meshBasicMaterial
            color="#34d399"
            transparent
            opacity={0.22}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}
    </group>
  );
}
