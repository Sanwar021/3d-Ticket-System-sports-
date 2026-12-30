import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { createPlazaTexture } from '../utils/textures';
import { useBookingStore } from '../store/useBookingStore';

/**
 * Exterior surroundings for Northlight Park:
 * - Signature pink/magenta-lit South Entrance Plaza & monumental gates
 * - Continuous outer ring road & pedestrian walkways
 * - Dark parking aprons filled with instanced vehicles
 * - Street lamps & landscaped night-lit trees
 */
export function Surroundings() {
  const timeOfDay = useBookingStore((s) => s.timeOfDay);
  const isDay = timeOfDay === 'day';
  const plazaTex = useMemo(() => createPlazaTexture(), []);
  const carsRef = useRef<THREE.InstancedMesh>(null);
  const trunksRef = useRef<THREE.InstancedMesh>(null);
  const foliageRef = useRef<THREE.InstancedMesh>(null);
  const lampPolesRef = useRef<THREE.InstancedMesh>(null);
  const lampHeadsRef = useRef<THREE.InstancedMesh>(null);

  // Car layout across East, West, and South outer parking aprons
  const carData = useMemo(() => {
    const items: Array<{ x: number; z: number; rotY: number; color: string }> = [];
    const palette = ['#1e293b', '#334155', '#475569', '#0f172a', '#64748b', '#4b2138', '#143c44', '#52525b'];

    // West parking lot
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 10; col++) {
        if ((row + col * 3) % 5 === 0) continue;
        items.push({
          x: -124 - row * 7.2,
          z: -36 + col * 8.0,
          rotY: Math.PI / 2,
          color: palette[(row * 11 + col * 7) % palette.length],
        });
      }
    }

    // East parking lot
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 10; col++) {
        if ((row * 2 + col) % 4 === 0) continue;
        items.push({
          x: 124 + row * 7.2,
          z: -36 + col * 8.0,
          rotY: Math.PI / 2,
          color: palette[(row * 5 + col * 3) % palette.length],
        });
      }
    }

    // North parking bays
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 16; col++) {
        if ((row + col) % 4 === 1) continue;
        items.push({
          x: -56 + col * 7.5,
          z: -112 - row * 8.2,
          rotY: 0,
          color: palette[(row * 13 + col * 9) % palette.length],
        });
      }
    }

    return items;
  }, []);

  // Landscape tree positions surrounding the promenade
  const treePositions = useMemo(() => {
    const pts: Array<{ x: number; z: number; scale: number }> = [];
    const ringCount = 34;
    for (let i = 0; i < ringCount; i++) {
      const a = (i / ringCount) * Math.PI * 2;
      // Leave wide ceremonial opening at the South entrance plaza
      const sin = Math.sin(a);
      const cos = Math.cos(a);
      if (sin > 0.72 && Math.abs(cos) < 0.45) continue;
      pts.push({
        x: cos * 113,
        z: sin * 94,
        scale: 0.85 + ((i * 37) % 10) * 0.05,
      });
    }
    // Formal boulevard trees flanking the pink South Entrance Plaza
    for (const side of [-1, 1]) {
      for (let k = 0; k < 4; k++) {
        pts.push({
          x: side * 34,
          z: 88 + k * 11,
          scale: 0.95 + (k % 2) * 0.14,
        });
      }
    }
    return pts;
  }, []);

  // Street lamp positions lining walkways & plaza
  const lampPositions = useMemo(() => {
    const pts: Array<{ x: number; z: number; pink: boolean }> = [];
    const count = 24;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      pts.push({
        x: Math.cos(a) * 106,
        z: Math.sin(a) * 86,
        pink: Math.sin(a) > 0.5,
      });
    }
    // Ceremonial South Plaza lamp rows
    for (const side of [-1, 1]) {
      for (let k = 0; k < 4; k++) {
        pts.push({
          x: side * 22,
          z: 86 + k * 10.5,
          pink: true,
        });
      }
    }
    return pts;
  }, []);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    if (carsRef.current) {
      carData.forEach((c, i) => {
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

    if (trunksRef.current && foliageRef.current) {
      treePositions.forEach((t, i) => {
        dummy.position.set(t.x, 1.8 * t.scale, t.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(t.scale, t.scale, t.scale);
        dummy.updateMatrix();
        trunksRef.current!.setMatrixAt(i, dummy.matrix);

        dummy.position.set(t.x, 4.6 * t.scale, t.z);
        dummy.scale.set(t.scale, t.scale * 1.15, t.scale);
        dummy.updateMatrix();
        foliageRef.current!.setMatrixAt(i, dummy.matrix);
      });
      trunksRef.current.instanceMatrix.needsUpdate = true;
      foliageRef.current.instanceMatrix.needsUpdate = true;
    }

    if (lampPolesRef.current && lampHeadsRef.current) {
      lampPositions.forEach((l, i) => {
        dummy.position.set(l.x, 3.6, l.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        lampPolesRef.current!.setMatrixAt(i, dummy.matrix);

        dummy.position.set(l.x, 7.25, l.z);
        dummy.updateMatrix();
        lampHeadsRef.current!.setMatrixAt(i, dummy.matrix);
        color.set(l.pink ? '#f2c4ba' : '#f5d9a8');
        lampHeadsRef.current!.setColorAt(i, color);
      });
      lampPolesRef.current.instanceMatrix.needsUpdate = true;
      lampHeadsRef.current.instanceMatrix.needsUpdate = true;
      if (lampHeadsRef.current.instanceColor) lampHeadsRef.current.instanceColor.needsUpdate = true;
    }

    return () => {
      plazaTex.dispose();
    };
  }, [carData, treePositions, lampPositions, plazaTex]);

  return (
    <group name="stadium-surroundings">
      {/* Sandy basin below the stadium and promenade. */}
      <mesh position={[0, -0.35, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[860, 860]} />
        <meshStandardMaterial color={isDay ? '#ad8e6c' : '#222737'} roughness={0.96} />
      </mesh>

      {/* Hollow warm champagne-rose illuminated promenade ring (strictly OUTSIDE stadium bowl — never covers the pitch!) */}
      <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[120, 100, 1]} receiveShadow>
        <ringGeometry args={[0.74, 1.0, 96]} />
        <meshStandardMaterial
          color={isDay ? '#b8b2aa' : '#63484c'}
          emissive={isDay ? '#000000' : '#c98e96'}
          emissiveIntensity={isDay ? 0 : 0.24}
          roughness={0.68}
        />
      </mesh>


      {/* Dark East, West & North Parking Aprons */}
      <mesh position={[-135, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[38, 96]} />
        <meshStandardMaterial color="#10151f" roughness={0.92} />
      </mesh>
      <mesh position={[135, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[38, 96]} />
        <meshStandardMaterial color="#10151f" roughness={0.92} />
      </mesh>
      <mesh position={[0, 0.01, -116]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[136, 26]} />
        <meshStandardMaterial color="#10151f" roughness={0.92} />
      </mesh>

      {/* Signature Glowing Rose-Champagne South Entrance Plaza */}
      <group name="south-entrance-plaza">
        <mesh position={[0, 0.04, 102]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[86, 54]} />
          <meshStandardMaterial
            map={plazaTex}
            emissive={isDay ? '#000000' : '#d89da6'}
            emissiveIntensity={isDay ? 0 : 0.22}
            roughness={0.5}
            metalness={0.22}
          />
        </mesh>

        {/* Illuminated warm-rose walkway borders */}
        {[-20, 20].map((x) => (
          <mesh key={x} position={[x, 0.09, 102]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.55, 50]} />
            <meshBasicMaterial color="#f2c4ba" transparent opacity={isDay ? 0.35 : 0.8} toneMapped={!isDay} />
          </mesh>
        ))}

        {/* Monumental Grand Entrance Canopy Gates */}
        <group position={[0, 0, 89]}>
          {/* Main sweeping canopy roof */}
          <mesh position={[0, 9.2, 0]} castShadow>
            <boxGeometry args={[46, 0.9, 11]} />
            <meshStandardMaterial color="#161b2a" roughness={0.35} metalness={0.7} />
          </mesh>
          {/* Glowing magenta canopy trim */}
          <mesh position={[0, 8.72, 5.45]}>
            <boxGeometry args={[45.6, 0.36, 0.25]} />
            <meshBasicMaterial color="#f472b6" toneMapped={false} />
          </mesh>
          {/* 5 Sculpted Entry Columns / Ticket Gate Portals */}
          {[-18, -9, 0, 9, 18].map((x) => (
            <group key={x} position={[x, 0, 0]}>
              <mesh position={[0, 4.5, 0]} castShadow>
                <boxGeometry args={[1.1, 9, 1.8]} />
                <meshStandardMaterial color="#273244" roughness={0.4} metalness={0.65} />
              </mesh>
              <mesh position={[0, 4.4, 0.96]}>
                <boxGeometry args={[0.24, 7.6, 0.1]} />
                <meshBasicMaterial color="#f9a8d4" toneMapped={false} />
              </mesh>
            </group>
          ))}
        </group>

        {/* Secondary Glowing Gate Arches at East / West / North */}
        {[
          { pos: [106, 0, 0] as [number, number, number], rotY: Math.PI / 2 },
          { pos: [-106, 0, 0] as [number, number, number], rotY: Math.PI / 2 },
          { pos: [0, 0, -87] as [number, number, number], rotY: 0 },
        ].map((g, i) => (
          <group key={i} position={g.pos} rotation={[0, g.rotY, 0]}>
            <mesh position={[0, 7.4, 0]}>
              <boxGeometry args={[24, 0.7, 5]} />
              <meshStandardMaterial color="#172030" roughness={0.4} metalness={0.68} />
            </mesh>
            <mesh position={[0, 7.0, 2.52]}>
              <boxGeometry args={[23.6, 0.26, 0.18]} />
              <meshBasicMaterial color="#2dd4bf" toneMapped={false} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Instanced Parked Vehicles */}
      <instancedMesh ref={carsRef} args={[undefined, undefined, carData.length]} castShadow>
        <boxGeometry args={[2.1, 1.35, 4.4]} />
        <meshStandardMaterial roughness={0.35} metalness={0.65} />
      </instancedMesh>

      {/* Instanced Landscaped Trees */}
      <instancedMesh ref={trunksRef} args={[undefined, undefined, treePositions.length]}>
        <cylinderGeometry args={[0.26, 0.42, 3.6, 6]} />
        <meshStandardMaterial color="#2c2420" roughness={0.95} />
      </instancedMesh>
      <instancedMesh ref={foliageRef} args={[undefined, undefined, treePositions.length]}>
        <dodecahedronGeometry args={[2.6, 0]} />
        <meshStandardMaterial color="#133328" roughness={0.88} />
      </instancedMesh>

      {/* Instanced Street Lamps */}
      <instancedMesh ref={lampPolesRef} args={[undefined, undefined, lampPositions.length]}>
        <cylinderGeometry args={[0.1, 0.16, 7.2, 6]} />
        <meshStandardMaterial color="#334155" roughness={0.5} metalness={0.75} />
      </instancedMesh>
      <instancedMesh ref={lampHeadsRef} args={[undefined, undefined, lampPositions.length]}>
        <sphereGeometry args={[0.42, 8, 8]} />
        <meshBasicMaterial color="#ffffff" toneMapped={false} />
      </instancedMesh>
    </group>
  );
}
