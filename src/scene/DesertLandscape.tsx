import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useBookingStore } from '../store/useBookingStore';

const SEGMENTS = 160;
const basin = new THREE.Color('#a58665');
const crest = new THREE.Color('#e9c696');

function createDunes(inner: number, outer: number, elevation: number, phase: number) {
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const color = new THREE.Color();
  const bands = 12;

  for (let band = 0; band <= bands; band++) {
    const slope = band / bands;
    for (let segment = 0; segment <= SEGMENTS; segment++) {
      const angle = segment / SEGMENTS * Math.PI * 2;
      const drift = Math.sin(angle * 3 + phase) * 19 + Math.sin(angle * 7 - phase) * 7;
      const radius = THREE.MathUtils.lerp(inner, outer, slope) + drift;
      const ridge = 0.64 + 0.27 * Math.cos(angle * 4 + phase) + 0.09 * Math.cos(angle * 9);
      const height = elevation * ridge * Math.sin(slope ** 1.55 * Math.PI) ** 1.4 - 1;
      positions.push(Math.cos(angle) * radius, height, Math.sin(angle) * radius);

      const sweep = Math.sin(angle * 3 + slope * 3 + phase);
      const exposure = THREE.MathUtils.smoothstep(height / elevation + sweep * 0.17, 0.05, 0.85);
      color.copy(basin).lerp(crest, exposure);
      colors.push(color.r, color.g, color.b);

      if (band < bands && segment < SEGMENTS) {
        const a = band * (SEGMENTS + 1) + segment;
        const b = a + SEGMENTS + 1;
        indices.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  return geometry;
}

export function DesertLandscape() {
  const night = useBookingStore((state) => state.timeOfDay === 'night');
  const cricket = useBookingStore((state) => state.selectedEvent.sport === 'cricket');
  const ranges = useMemo(() => [
    createDunes(170, 315, 28, 2.2),
    createDunes(240, 430, 55, 0.7),
    createDunes(330, 520, 82, 1.7),
  ], []);

  useEffect(() => () => ranges.forEach((range) => range.dispose()), [ranges]);

  return (
    <group name="desert-horizon">
      <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}
        scale={[120, cricket ? 126 : 100, 1]} receiveShadow>
        <ringGeometry args={[0.96, 1.02, 96]} />
        <meshStandardMaterial color={night ? '#25282b' : '#51565a'} roughness={0.95} />
      </mesh>
      {ranges.map((geometry) => (
        <mesh key={geometry.uuid} geometry={geometry} raycast={() => null}>
          <meshBasicMaterial vertexColors side={THREE.DoubleSide} color={night ? '#556991' : '#ffffff'} />
        </mesh>
      ))}
    </group>
  );
}
