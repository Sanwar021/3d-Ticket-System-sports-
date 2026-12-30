import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useBookingStore } from '../store/useBookingStore';
import { BOWL, sampleBowl } from '../utils/stadiumMath';
import { createLedRibbonTexture } from '../utils/textures';

/**
 * Continuous 360° animated LED fascia ribbon mounted between the lower and upper seating tiers.
 * Displays scrolling match-day announcements synchronized to the active event.
 */
export function LedRibbon() {
  const selectedEvent = useBookingStore((s) => s.selectedEvent);
  const texture = useMemo(() => createLedRibbonTexture(selectedEvent), [selectedEvent]);
  const matRef = useRef<THREE.MeshStandardMaterial>(null);

  const geometry = useMemo(() => {
    const segs = 128;
    const d = BOWL.ribbonOffsetD;
    const y0 = BOWL.ribbonBottomY;
    const y1 = BOWL.ribbonBottomY + BOWL.ribbonHeight;

    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const theta = t * Math.PI * 2;
      const p = sampleBowl(theta, d);

      // Push top slightly inward so ribbon reads crisp from both aerial & pitch angles
      positions.push(p.x, y0, p.z);
      positions.push(p.x + p.nx * 0.14, y1, p.z + p.nz * 0.14);

      uvs.push(t, 0);
      uvs.push(t, 1);

      if (i < segs) {
        const b = i * 2;
        indices.push(b, b + 1, b + 2);
        indices.push(b + 1, b + 3, b + 2);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }, []);

  useEffect(() => {
    return () => {
      texture.dispose();
    };
  }, [texture]);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  useFrame((_, delta) => {
    const map = matRef.current?.map;
    if (map) {
      map.offset.x = (map.offset.x + delta * 0.028) % 1;
    }
  });

  return (
    <mesh name="led-ribbon" geometry={geometry}>
      <meshStandardMaterial
        ref={matRef}
        map={texture}
        emissiveMap={texture}
        emissive="#ffffff"
        emissiveIntensity={1.25}
        roughness={0.2}
        metalness={0.1}
        side={THREE.DoubleSide}
        toneMapped={false}
      />
    </mesh>
  );
}
