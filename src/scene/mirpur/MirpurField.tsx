import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useBookingStore } from '../../store/useBookingStore';
import { MIRPUR_BOWL } from '../../utils/mirpurMath';
import { createMirpurFieldTexture } from '../../utils/mirpurTextures';
import { createGrassBumpTexture } from '../../utils/textures';

const SPONSORS = [
  { name: 'GM', ink: '#eee8d6', background: '#233d32' },
  { name: 'adidas', ink: '#f5f3eb', background: '#171817' },
  { name: 'KOOKABURRA', ink: '#21352a', background: '#e7dfcb' },
];

function createSponsorTexture({ name, ink, background }: typeof SPONSORS[number]) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  ctx.strokeRect(9, 9, 494, 110);
  ctx.fillStyle = ink;
  ctx.font = 'bold 63px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name, 256, 67, 454);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Authentic Sher-e-Bangla National Cricket Stadium (Mirpur, Dhaka) Playing Surface.
 * Oriented strictly North (-Z) <-> South (+Z) matching the real venue:
 * - Spacious oval mowed outfield with central square table
 * - 22-yard compacted slow clay pitch & creases
 * - 3 wooden stumps + bails at both North & South bowling ends
 * - Continuous white boundary rope & alternating green/red/white sponsor cushions
 * - Dual white sightscreens behind North Stand and Shaheed Abu Sayed Stand
 */
export function MirpurField() {
  const timeOfDay = useBookingStore((s) => s.timeOfDay);
  const fieldTex = useMemo(() => createMirpurFieldTexture(), []);
  const grassBump = useMemo(() => createGrassBumpTexture(), []);
  const sponsorTextures = useMemo(() => SPONSORS.map(createSponsorTexture), []);
  const isNight = timeOfDay === 'night';

  const ropeGeo = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const segs = 128;
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      pts.push(
        new THREE.Vector3(
          Math.cos(a) * MIRPUR_BOWL.boundaryRx,
          0.16,
          Math.sin(a) * MIRPUR_BOWL.boundaryRz,
        ),
      );
    }
    const curve = new THREE.CatmullRomCurve3(pts, true);
    return new THREE.TubeGeometry(curve, 128, 0.16, 6, true);
  }, []);

  const cushions = useMemo(() => {
    const count = 48;
    const matrices = SPONSORS.map(() => [] as THREE.Matrix4[]);
    const board = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const x = Math.cos(a) * (MIRPUR_BOWL.boundaryRx + 1.2);
      const z = Math.sin(a) * (MIRPUR_BOWL.boundaryRz + 1.2);
      const nx = -Math.cos(a) / (MIRPUR_BOWL.boundaryRx + 1.2);
      const nz = -Math.sin(a) / (MIRPUR_BOWL.boundaryRz + 1.2);
      board.position.set(x, 0.46, z);
      board.rotation.set(0, Math.atan2(nx, nz), 0);
      board.updateMatrix();
      matrices[i % SPONSORS.length].push(board.matrix.clone());
    }
    return matrices;
  }, []);

  useEffect(() => {
    return () => {
      fieldTex.dispose();
      grassBump.dispose();
      ropeGeo.dispose();
      sponsorTextures.forEach((texture) => texture.dispose());
    };
  }, [fieldTex, grassBump, ropeGeo, sponsorTextures]);

  return (
    <group name="mirpur-playing-field">
      {/* Recessed soil foundation slab closing bowl interior */}
      <mesh position={[0, -0.1, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[176, 190]} />
        <meshStandardMaterial color="#122b18" roughness={0.98} metalness={0} />
      </mesh>

      {/* Main Mirpur high-res North-South playing field elevated cleanly at y = 0.08 */}
      <mesh position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[148, 160]} />
        <meshStandardMaterial
          map={fieldTex}
          bumpMap={grassBump}
          bumpScale={0.045}
          roughness={0.94}
          metalness={0}
        />
      </mesh>

      <group position={[0, 0.08, 0]}>

      {/* Continuous white boundary rope */}
      <mesh geometry={ropeGeo} castShadow>
        <meshStandardMaterial color="#f8fafc" roughness={0.45} />
      </mesh>

      <group name="mirpur-boundary-cushions">
        {cushions.map((matrices, i) => (
          <instancedMesh key={SPONSORS[i].name} args={[undefined, undefined, matrices.length]} ref={(mesh) => {
            if (!mesh) return;
            matrices.forEach((matrix, index) => mesh.setMatrixAt(index, matrix));
            mesh.instanceMatrix.needsUpdate = true;
            mesh.computeBoundingSphere();
          }}>
            <planeGeometry args={[5.4, 1.05]} />
            <meshStandardMaterial map={sponsorTextures[i]} side={THREE.DoubleSide} roughness={0.9}
              emissiveMap={sponsorTextures[i]} emissive="#ffffff" emissiveIntensity={isNight ? 0.16 : 0} />
          </instancedMesh>
        ))}
      </group>

      {/* Two sets of 3 wooden stumps + LED bails on the NORTH (-10.06m) & SOUTH (+10.06m) creases */}
      {[-1, 1].map((dir) => (
        <group key={dir} position={[0, 0, dir * 10.06]}>
          {[-0.13, 0, 0.13].map((xOff, idx) => (
            <mesh key={idx} position={[xOff, 0.42, 0]} castShadow>
              <cylinderGeometry args={[0.026, 0.026, 0.84, 8]} />
              <meshStandardMaterial color="#e8c886" roughness={0.45} />
            </mesh>
          ))}
          <mesh position={[0, 0.86, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.018, 0.018, 0.31, 6]} />
            <meshStandardMaterial
              color="#fef08a"
              emissive="#f59e0b"
              emissiveIntensity={isNight ? 1.5 : 0.2}
              toneMapped={!isNight}
            />
          </mesh>
        </group>
      ))}

      {/* Dual white sightscreens behind both bowling ends (North Stand & Shaheed Abu Sayed Stand) */}
      {[-1, 1].map((dir) => (
        <group key={dir} position={[0, 0, dir * 70.2]}>
          <mesh position={[0, 3.0, 0]} castShadow receiveShadow>
            <boxGeometry args={[12.5, 6.0, 0.65]} />
            <meshStandardMaterial color="#f1f5f9" roughness={0.55} />
          </mesh>
          <mesh position={[0, 0.35, 0]}>
            <boxGeometry args={[13.2, 0.7, 1.4]} />
            <meshStandardMaterial color="#334155" roughness={0.7} />
          </mesh>
          {/* Subtle top green trim */}
          <mesh position={[0, 6.1, 0]}>
            <boxGeometry args={[12.6, 0.28, 0.7]} />
            <meshStandardMaterial color="#006a4e" roughness={0.5} />
          </mesh>
        </group>
      ))}

      {/* Classic white match umpire/stump distance rings */}
      <mesh position={[0, 0.02, -4.5]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.0, 1.06, 24]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.14} />
      </mesh>
      </group>
    </group>
  );
}
