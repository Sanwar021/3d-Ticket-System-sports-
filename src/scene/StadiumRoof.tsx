import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useBookingStore } from '../store/useBookingStore';
import { BOWL, sampleBowl } from '../utils/stadiumMath';

function buildRoofBand(
  segments: number,
  dInner: number,
  yInner: number,
  dOuter: number,
  yOuter: number,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const theta = t * Math.PI * 2;
    const pi = sampleBowl(theta, dInner);
    const po = sampleBowl(theta, dOuter);

    positions.push(pi.x, yInner, pi.z);
    positions.push(po.x, yOuter, po.z);
    uvs.push(t, 0, t, 1);

    if (i < segments) {
      const b = i * 2;
      indices.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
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
 * Architectural oval roof matching the Northlight Park reference image:
 * dark charcoal outer canopy, bright exposed double-chord steel lattice truss halo,
 * crisp cool-white inner floodlight ring, and four sculptural corner masts.
 */
export function StadiumRoof() {
  const sport = useBookingStore((s) => s.selectedEvent.sport);

  const geos = useMemo(() => {
    const segs = 112;
    const midD = BOWL.roofInnerD + 9.2;
    const midY = BOWL.roofHeightInner - 1.4;
    return {
      outerDeck: buildRoofBand(segs, midD, midY, BOWL.outerShellD + 1.8, BOWL.roofHeightOuter + 0.55),
      innerSkylight: buildRoofBand(segs, BOWL.roofInnerD, BOWL.roofHeightInner, midD, midY),
      innerRim: buildRoofBand(
        segs,
        BOWL.roofInnerD - 0.18,
        BOWL.roofHeightInner - 0.5,
        BOWL.roofInnerD - 0.18,
        BOWL.roofHeightInner + 0.35,
      ),
      outerRim: buildRoofBand(
        segs,
        BOWL.outerShellD + 1.8,
        BOWL.roofHeightOuter + 0.05,
        BOWL.outerShellD + 1.8,
        BOWL.roofHeightOuter + 1.65,
      ),
      chordInner: buildRoofBand(segs, BOWL.roofInnerD + 0.25, BOWL.roofHeightInner + 0.65, BOWL.roofInnerD + 0.6, BOWL.roofHeightInner + 0.65),
      chordMid: buildRoofBand(segs, midD - 0.3, midY + 0.85, midD + 0.15, midY + 0.85),
    };
  }, []);

  // Dense 44 radial steel lattice trusses for the iconic exposed-steel reference look
  const trusses = useMemo(() => {
    const count = 44;
    const list: Array<{ pos: [number, number, number]; rotX: number; rotY: number; len: number; diag: boolean }> = [];
    for (let i = 0; i < count; i++) {
      const theta = (i / count) * Math.PI * 2;
      const pIn = sampleBowl(theta, BOWL.roofInnerD + 0.1);
      const pOut = sampleBowl(theta, BOWL.outerShellD + 1.0);
      const dx = pOut.x - pIn.x;
      const dz = pOut.z - pIn.z;
      const dy = BOWL.roofHeightOuter - BOWL.roofHeightInner;
      const len = Math.hypot(dx, dy, dz);
      const pitch = Math.atan2(dy, Math.hypot(dx, dz));
      list.push({
        pos: [(pIn.x + pOut.x) / 2, (BOWL.roofHeightInner + BOWL.roofHeightOuter) / 2 + 0.4, (pIn.z + pOut.z) / 2],
        rotX: pitch,
        rotY: pIn.yaw,
        len,
        diag: i % 2 === 0,
      });
    }
    return list;
  }, []);

  // Illuminated cool-white truss LED floodlight strips around the inner oculus
  const floodlights = useMemo(() => {
    const count = 28;
    const list: Array<{ pos: [number, number, number]; yaw: number }> = [];
    for (let i = 0; i < count; i++) {
      const theta = (i / count) * Math.PI * 2;
      const p = sampleBowl(theta, BOWL.roofInnerD + 0.9);
      list.push({ pos: [p.x, BOWL.roofHeightInner - 1.1, p.z], yaw: p.yaw });
    }
    return list;
  }, []);

  // 4 sculpted corner accent pylons with subtle magenta architectural strips
  const masts = useMemo(() => {
    const angles = [0.62, 2.52, 3.76, 5.66];
    return angles.map((theta) => {
      const p = sampleBowl(theta, BOWL.outerShellD + 2.8);
      return { x: p.x, z: p.z, yaw: p.yaw };
    });
  }, []);

  useEffect(() => {
    return () => {
      Object.values(geos).forEach((g) => g.dispose());
    };
  }, [geos]);

  const accentHex = sport === 'football' ? '#f5e0c2' : '#fcd34d';

  return (
    <group name="stadium-roof">
      {/* Warm dark charcoal cantilevered outer roof canopy */}
      <mesh geometry={geos.outerDeck} castShadow receiveShadow>
        <meshStandardMaterial color="#231f20" roughness={0.44} metalness={0.58} side={THREE.DoubleSide} />
      </mesh>

      {/* Warm translucent skylight halo illuminated by interior tungsten bounce */}
      <mesh geometry={geos.innerSkylight}>
        <meshStandardMaterial
          color="#eadbc6"
          emissive="#6d5847"
          emissiveIntensity={0.28}
          roughness={0.28}
          metalness={0.28}
          transparent
          opacity={0.26}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* Bright glowing inner oculus fascia edge */}
      <mesh geometry={geos.innerRim}>
        <meshStandardMaterial color="#e0f2fe" emissive={accentHex} emissiveIntensity={1.45} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>

      {/* Steel tension ring chords */}
      <mesh geometry={geos.chordInner}>
        <meshStandardMaterial color="#475569" roughness={0.32} metalness={0.82} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={geos.chordMid}>
        <meshStandardMaterial color="#334155" roughness={0.34} metalness={0.8} side={THREE.DoubleSide} />
      </mesh>

      {/* Outer fascia crown */}
      <mesh geometry={geos.outerRim}>
        <meshStandardMaterial color="#182230" roughness={0.38} metalness={0.74} side={THREE.DoubleSide} />
      </mesh>

      {/* Radial exposed lattice steel trusses */}
      <group name="roof-trusses">
        {trusses.map((t, idx) => (
          <group key={idx} position={t.pos} rotation={[t.rotX, t.rotY, 0]}>
            <mesh>
              <boxGeometry args={[0.42, 0.92, t.len]} />
              <meshStandardMaterial color="#3b4c60" roughness={0.3} metalness={0.82} />
            </mesh>
            {t.diag && (
              <mesh position={[0, 0.42, -t.len * 0.14]} rotation={[0.28, 0, 0]}>
                <boxGeometry args={[0.22, 0.22, t.len * 0.56]} />
                <meshStandardMaterial color="#64748b" roughness={0.3} metalness={0.85} />
              </mesh>
            )}
          </group>
        ))}
      </group>

      {/* Integrated LED Floodlight Ring */}
      <group name="roof-floodlights">
        {floodlights.map((f, idx) => (
          <group key={idx} position={f.pos} rotation={[0, f.yaw, 0]}>
            <mesh>
              <boxGeometry args={[4.6, 0.72, 0.75]} />
              <meshStandardMaterial color="#182230" roughness={0.4} metalness={0.7} />
            </mesh>
            <mesh position={[0, -0.04, 0.42]} rotation={[0.42, 0, 0]}>
              <planeGeometry args={[4.2, 0.58]} />
              <meshBasicMaterial color="#f0fdff" toneMapped={false} />
            </mesh>
          </group>
        ))}
      </group>

      {/* 4 Sculpted Corner Pylons with subtle magenta accent */}
      <group name="corner-masts">
        {masts.map((m, idx) => (
          <group key={idx} position={[m.x, 0, m.z]} rotation={[0, m.yaw, 0]}>
            <mesh position={[0, 21.5, 0]} castShadow>
              <cylinderGeometry args={[0.72, 1.85, 43, 8]} />
              <meshStandardMaterial color="#1a2432" roughness={0.38} metalness={0.78} />
            </mesh>
            <mesh position={[0, 21.5, 1.12]}>
              <boxGeometry args={[0.26, 34, 0.12]} />
              <meshBasicMaterial color="#f472b6" toneMapped={false} />
            </mesh>
            <mesh position={[0, 43.2, 1.2]} rotation={[0.48, 0, 0]}>
              <boxGeometry args={[7.2, 2.8, 1.2]} />
              <meshStandardMaterial color="#0f172a" roughness={0.35} metalness={0.8} />
            </mesh>
            <mesh position={[0, 43.0, 1.92]} rotation={[0.48, 0, 0]}>
              <planeGeometry args={[6.5, 2.2]} />
              <meshBasicMaterial color="#f0f9ff" toneMapped={false} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}
