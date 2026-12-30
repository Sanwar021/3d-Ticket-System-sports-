import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useBookingStore } from '../store/useBookingStore';
import { createAdBoardTexture, createCricketGroundTexture, createFootballPitchTexture, createGrassBumpTexture } from '../utils/textures';

function FootballGoals() {
  const netMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#e2e8f0',
        wireframe: true,
        transparent: true,
        opacity: 0.42,
      }),
    [],
  );

  const postMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#f8fafc',
        roughness: 0.28,
        metalness: 0.45,
      }),
    [],
  );

  useEffect(() => {
    return () => {
      netMat.dispose();
      postMat.dispose();
    };
  }, [netMat, postMat]);

  return (
    <group name="football-goals">
      {[-1, 1].map((dir) => {
        const goalX = dir * 52.5;
        const backX = dir * 54.9;
        const halfW = 3.66;
        const h = 2.44;
        return (
          <group key={dir}>
            {/* Two uprights */}
            <mesh position={[goalX, h / 2, -halfW]} material={postMat} castShadow>
              <cylinderGeometry args={[0.09, 0.09, h, 10]} />
            </mesh>
            <mesh position={[goalX, h / 2, halfW]} material={postMat} castShadow>
              <cylinderGeometry args={[0.09, 0.09, h, 10]} />
            </mesh>
            {/* Crossbar */}
            <mesh position={[goalX, h, 0]} rotation={[Math.PI / 2, 0, 0]} material={postMat} castShadow>
              <cylinderGeometry args={[0.09, 0.09, halfW * 2 + 0.14, 10]} />
            </mesh>
            {/* Back stanchions */}
            <mesh position={[backX, h / 2, -halfW]} material={postMat}>
              <cylinderGeometry args={[0.06, 0.06, h, 8]} />
            </mesh>
            <mesh position={[backX, h / 2, halfW]} material={postMat}>
              <cylinderGeometry args={[0.06, 0.06, h, 8]} />
            </mesh>
            {/* Net mesh enclosure (back, top, two sides) */}
            <mesh position={[backX, h / 2, 0]} rotation={[0, Math.PI / 2, 0]} material={netMat}>
              <planeGeometry args={[halfW * 2, h, 14, 6]} />
            </mesh>
            <mesh position={[(goalX + backX) / 2, h, 0]} rotation={[Math.PI / 2, 0, 0]} material={netMat}>
              <planeGeometry args={[2.4, halfW * 2, 6, 14]} />
            </mesh>
            <mesh position={[(goalX + backX) / 2, h / 2, -halfW]} material={netMat}>
              <planeGeometry args={[2.4, h, 6, 6]} />
            </mesh>
            <mesh position={[(goalX + backX) / 2, h / 2, halfW]} material={netMat}>
              <planeGeometry args={[2.4, h, 6, 6]} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function FootballDetails() {
  const adTex = useMemo(() => createAdBoardTexture('football'), []);
  useEffect(() => () => adTex.dispose(), [adTex]);

  const cornerFlags: Array<[number, number]> = [
    [-52.5, -34],
    [52.5, -34],
    [52.5, 34],
    [-52.5, 34],
  ];

  return (
    <group name="football-elements">
      <FootballGoals />

      {/* Corner flags */}
      {cornerFlags.map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, 0.78, 0]}>
            <cylinderGeometry args={[0.03, 0.03, 1.56, 6]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.4} />
          </mesh>
          <mesh position={[0.18, 1.4, 0]}>
            <boxGeometry args={[0.36, 0.24, 0.025]} />
            <meshStandardMaterial color="#f59e0b" emissive="#d97706" emissiveIntensity={0.45} />
          </mesh>
        </group>
      ))}

      {/* Team technical dugouts (South flank) */}
      {[-14, 14].map((x, idx) => (
        <group key={x} position={[x, 0, 38.2]}>
          <mesh position={[0, 1.1, 0]} castShadow>
            <boxGeometry args={[9.2, 2.2, 2.4]} />
            <meshStandardMaterial
              color="#0b1320"
              roughness={0.25}
              metalness={0.7}
              transparent
              opacity={0.86}
            />
          </mesh>
          <mesh position={[0, 0.25, -0.5]}>
            <boxGeometry args={[8.4, 0.45, 0.8]} />
            <meshStandardMaterial color={idx === 0 ? '#0d9488' : '#e11d48'} roughness={0.45} />
          </mesh>
        </group>
      ))}

      {/* Rectangular LED Advertising Perimeter Boards */}
      <mesh position={[0, 0.56, -40.5]}>
        <boxGeometry args={[118, 1.1, 0.35]} />
        <meshStandardMaterial map={adTex} emissiveMap={adTex} emissive="#ffffff" emissiveIntensity={0.7} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.56, 40.5]} rotation={[0, Math.PI, 0]}>
        <boxGeometry args={[118, 1.1, 0.35]} />
        <meshStandardMaterial map={adTex} emissiveMap={adTex} emissive="#ffffff" emissiveIntensity={0.7} roughness={0.35} />
      </mesh>
      <mesh position={[-59, 0.56, 0]} rotation={[0, Math.PI / 2, 0]}>
        <boxGeometry args={[81, 1.1, 0.35]} />
        <meshStandardMaterial map={adTex} emissiveMap={adTex} emissive="#ffffff" emissiveIntensity={0.65} roughness={0.35} />
      </mesh>
      <mesh position={[59, 0.56, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <boxGeometry args={[81, 1.1, 0.35]} />
        <meshStandardMaterial map={adTex} emissiveMap={adTex} emissive="#ffffff" emissiveIntensity={0.65} roughness={0.35} />
      </mesh>

      {/* Center circle match presentation ring subtle marker */}
      <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[9.05, 9.22, 64]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.18} />
      </mesh>

      {/* Subtle football resting on center spot */}
      <mesh position={[0, 0.14, 0]} castShadow>
        <sphereGeometry args={[0.14, 14, 12]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.35} metalness={0.05} />
      </mesh>
    </group>
  );
}

function CricketDetails() {
  const adTex = useMemo(() => createAdBoardTexture('cricket'), []);

  // Build oval boundary rope + glowing perimeter advertising cushions
  const ropeGeometry = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const segs = 128;
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * 61.5, 0.18, Math.sin(a) * 43));
    }
    const curve = new THREE.CatmullRomCurve3(pts, true);
    return new THREE.TubeGeometry(curve, 140, 0.16, 8, true);
  }, []);

  const cushionTransforms = useMemo(() => {
    const items: Array<{ pos: [number, number, number]; rotY: number; isAlt: boolean }> = [];
    const count = 48;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const x = Math.cos(a) * 62.6;
      const z = Math.sin(a) * 44.1;
      const nx = -Math.cos(a) / 62.6;
      const nz = -Math.sin(a) / 44.1;
      items.push({
        pos: [x, 0.42, z],
        rotY: Math.atan2(nx, nz),
        isAlt: i % 2 === 0,
      });
    }
    return items;
  }, []);

  useEffect(() => {
    return () => {
      adTex.dispose();
      ropeGeometry.dispose();
    };
  }, [adTex, ropeGeometry]);

  return (
    <group name="cricket-elements">
      {/* Continuous White Boundary Rope */}
      <mesh geometry={ropeGeometry}>
        <meshStandardMaterial color="#f8fafc" roughness={0.45} emissive="#e2e8f0" emissiveIntensity={0.22} />
      </mesh>

      {/* Oval Cricket Boundary Advertising Toblerone Cushions */}
      {cushionTransforms.map((c, idx) => (
        <mesh key={idx} position={c.pos} rotation={[0, c.rotY, 0]}>
          <boxGeometry args={[4.4, 0.82, 0.6]} />
          <meshStandardMaterial
            color={c.isAlt ? '#0f766e' : '#1e1b2e'}
            emissive={c.isAlt ? '#14b8a6' : '#ec4899'}
            emissiveIntensity={0.42}
            roughness={0.35}
          />
        </mesh>
      ))}

      {/* Two sets of 3 wooden wickets + LED bails at bowling creases (±10.06m) */}
      {[-1, 1].map((dir) => (
        <group key={dir} position={[dir * 10.06, 0, 0]}>
          {[-0.125, 0, 0.125].map((zOff, sIdx) => (
            <mesh key={sIdx} position={[0, 0.42, zOff]} castShadow>
              <cylinderGeometry args={[0.025, 0.025, 0.84, 8]} />
              <meshStandardMaterial color="#e6c88a" emissive="#d97706" emissiveIntensity={0.18} roughness={0.4} />
            </mesh>
          ))}
          {/* Glowing Zinger-style bails */}
          <mesh position={[0, 0.86, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.018, 0.018, 0.3, 6]} />
            <meshStandardMaterial color="#fef08a" emissive="#f59e0b" emissiveIntensity={1.6} toneMapped={false} />
          </mesh>
        </group>
      ))}

      {/* Dual Sightscreens at both straight ends behind bowler's arms */}
      {[-1, 1].map((dir) => (
        <group key={dir} position={[dir * 65.8, 0, 0]}>
          <mesh position={[0, 2.75, 0]} castShadow>
            <boxGeometry args={[0.6, 5.5, 11.5]} />
            <meshStandardMaterial color="#f1f5f9" roughness={0.5} emissive="#e2e8f0" emissiveIntensity={0.12} />
          </mesh>
          <mesh position={[0, 0.3, 0]}>
            <boxGeometry args={[1.4, 0.6, 12.2]} />
            <meshStandardMaterial color="#1e293b" roughness={0.6} />
          </mesh>
        </group>
      ))}

      {/* Subtle Cricket Field Perimeter Ring Glow */}
      <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[63.2, 44.8, 1]}>
        <ringGeometry args={[0.992, 1.0, 96]} />
        <meshBasicMaterial color="#fbbf24" transparent opacity={0.42} />
      </mesh>
    </group>
  );
}

/**
 * Dynamic Playing Surface that swaps completely between a regulation Football Pitch
 * and an Oval Cricket Ground with wickets, creases, boundary rope, and sightscreens.
 */
export function Pitch() {
  const sport = useBookingStore((s) => s.selectedEvent.sport);

  const footballTex = useMemo(() => createFootballPitchTexture(), []);
  const cricketTex = useMemo(() => createCricketGroundTexture(), []);
  const grassBump = useMemo(() => createGrassBumpTexture(), []);

  useEffect(() => {
    return () => {
      footballTex.dispose();
      cricketTex.dispose();
      grassBump.dispose();
    };
  }, [footballTex, cricketTex, grassBump]);

  return (
    <group name="playing-surface">
      {/* Recessed sub-base soil & drainage foundation closing the bowl cleanly */}
      <mesh position={[0, -0.1, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[172, 130]} />
        <meshStandardMaterial color="#122b18" roughness={0.98} metalness={0} />
      </mesh>

      {/* Main physically elevated PBR playing turf (y = 0.08 — never covered by exterior apron!) */}
      <mesh position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[144, 104]} />
        <meshStandardMaterial
          map={sport === 'football' ? footballTex : cricketTex}
          bumpMap={grassBump}
          bumpScale={0.045}
          roughness={0.94}
          metalness={0}
        />
      </mesh>

      {/* Sport-specific 3D match props anchored cleanly on the turf plane */}
      <group position={[0, 0.08, 0]}>
        {sport === 'football' ? <FootballDetails /> : <CricketDetails />}
      </group>
    </group>
  );
}
