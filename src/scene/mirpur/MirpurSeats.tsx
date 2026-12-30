import { useEffect, useMemo, useRef } from 'react';
import { type ThreeEvent, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useBookingStore } from '../../store/useBookingStore';
import { getMirpurSeatCoords } from '../../utils/mirpurMath';

function createBucketSeatGeo(): THREE.BufferGeometry {
  const parts: THREE.BoxGeometry[] = [];
  const pan = new THREE.BoxGeometry(0.58, 0.12, 0.46);
  pan.translate(0, 0.24, 0.06);
  parts.push(pan);

  const back = new THREE.BoxGeometry(0.58, 0.56, 0.1);
  back.rotateX(-0.14);
  back.translate(0, 0.54, -0.17);
  parts.push(back);

  const base = new THREE.BoxGeometry(0.24, 0.24, 0.24);
  base.translate(0, 0.08, 0.02);
  parts.push(base);

  let totalV = 0;
  let totalI = 0;
  for (const g of parts) {
    totalV += g.attributes.position.count;
    totalI += g.index ? g.index.count : 0;
  }

  const pos = new Float32Array(totalV * 3);
  const norm = new Float32Array(totalV * 3);
  const idx = new Uint32Array(totalI);
  let vOff = 0;
  let iOff = 0;
  for (const g of parts) {
    pos.set(g.attributes.position.array as Float32Array, vOff * 3);
    norm.set(g.attributes.normal.array as Float32Array, vOff * 3);
    if (g.index) {
      for (let i = 0; i < g.index.array.length; i++) idx[iOff + i] = g.index.array[i] + vOff;
      iOff += g.index.array.length;
    }
    vOff += g.attributes.position.count;
    g.dispose();
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
  merged.setIndex(new THREE.BufferAttribute(idx, 1));
  return merged;
}

const SCRATCH_COLOR = new THREE.Color();
const COLOR_DIM_FACTOR = 0.36;
const COLOR_HOVER_SECTION = new THREE.Color('#34f5c5');
const COLOR_AVAIL_MINT = new THREE.Color('#34d399');
const COLOR_AVAIL_HOVER = new THREE.Color('#86efac');
const COLOR_SOLD = new THREE.Color('#27323f');
const COLOR_RESERVED = new THREE.Color('#5a6b80');
const COLOR_AMBER = new THREE.Color('#f59e0b');
const COLOR_SELECTED = new THREE.Color('#fbbf24');

/**
 * Single-draw-call InstancedMesh plastic bucket seating for Sher-e-Bangla National
 * Cricket Stadium (Mirpur), preserving authentic Bangladesh green/red/blue stands
 * AND full hover/section/seat/basket booking interactivity!
 */
export function MirpurSeats() {
  const { list: mirpurSeats, byId } = useMemo(() => getMirpurSeatCoords(), []);
  const seatGeo = useMemo(() => createBucketSeatGeo(), []);
  const seatMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#ffffff',
        roughness: 0.42,
        metalness: 0.1,
      }),
    [],
  );

  const meshRef = useRef<THREE.InstancedMesh>(null);
  const beaconRef = useRef<THREE.Mesh>(null);

  const viewMode = useBookingStore((s) => s.viewMode);
  const hoveredSectionId = useBookingStore((s) => s.hoveredSectionId);
  const selectedSectionId = useBookingStore((s) => s.selectedSectionId);
  const selectedSeatId = useBookingStore((s) => s.selectedSeatId);
  const hoveredSeatId = useBookingStore((s) => s.hoveredSeatId);
  const pricingBySeatId = useBookingStore((s) => s.pricingBySeatId);
  const basket = useBookingStore((s) => s.basket);
  const selectedEventId = useBookingStore((s) => s.selectedEventId);

  const setHoveredSection = useBookingStore((s) => s.setHoveredSection);
  const setHoveredSeat = useBookingStore((s) => s.setHoveredSeat);
  const selectSection = useBookingStore((s) => s.selectSection);
  const selectSeat = useBookingStore((s) => s.selectSeat);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < mirpurSeats.length; i++) {
      const s = mirpurSeats[i];
      dummy.position.set(s.x, s.y, s.z);
      dummy.rotation.set(0, s.yaw, 0);
      dummy.scale.set(s.isVip ? 1.15 : 1, s.isVip ? 1.12 : 1, s.isVip ? 1.12 : 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();

    return () => {
      seatGeo.dispose();
      seatMat.dispose();
    };
  }, [mirpurSeats, seatGeo, seatMat]);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const basketIds = new Set(
      basket.filter((b) => b.eventId === selectedEventId).map((b) => b.seatId),
    );

    for (let i = 0; i < mirpurSeats.length; i++) {
      const seat = mirpurSeats[i];
      const info = pricingBySeatId.get(seat.id);
      const inBasket = basketIds.has(seat.id);
      const isSelected = selectedSeatId === seat.id;
      const isHoveredSeat = hoveredSeatId === seat.id;
      const isSold = info?.availability === 'sold';
      const isReserved = info?.availability === 'reserved';

      SCRATCH_COLOR.set(seat.colorHex);

      if (viewMode === 'overview') {
        if (inBasket) {
          SCRATCH_COLOR.copy(COLOR_AMBER);
        } else if (hoveredSectionId && seat.sectionId === hoveredSectionId) {
          SCRATCH_COLOR.copy(isSold ? COLOR_SOLD : COLOR_HOVER_SECTION);
        } else if (hoveredSectionId) {
          SCRATCH_COLOR.multiplyScalar(COLOR_DIM_FACTOR);
        } else if (isSold) {
          SCRATCH_COLOR.multiplyScalar(0.72);
        }
      } else {
        const inActiveSection = seat.sectionId === selectedSectionId;
        if (isSelected) {
          SCRATCH_COLOR.copy(COLOR_SELECTED);
        } else if (inBasket) {
          SCRATCH_COLOR.copy(COLOR_AMBER);
        } else if (inActiveSection) {
          if (isSold) SCRATCH_COLOR.copy(COLOR_SOLD);
          else if (isReserved) SCRATCH_COLOR.copy(COLOR_RESERVED);
          else if (isHoveredSeat) SCRATCH_COLOR.copy(COLOR_AVAIL_HOVER);
          else SCRATCH_COLOR.copy(COLOR_AVAIL_MINT);
        } else {
          SCRATCH_COLOR.multiplyScalar(COLOR_DIM_FACTOR);
        }
      }

      mesh.setColorAt(i, SCRATCH_COLOR);
    }

    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [
    mirpurSeats,
    viewMode,
    hoveredSectionId,
    selectedSectionId,
    selectedSeatId,
    hoveredSeatId,
    pricingBySeatId,
    basket,
    selectedEventId,
  ]);

  const activeSeat = selectedSeatId ? byId.get(selectedSeatId) : undefined;
  useFrame((state) => {
    if (beaconRef.current) {
      const s = 1 + Math.sin(state.clock.elapsedTime * 3.8) * 0.12;
      beaconRef.current.scale.set(s, 1, s);
    }
  });

  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    const idx = e.instanceId;
    if (idx === undefined) return;
    const seat = mirpurSeats[idx];
    if (!seat) return;
    if (viewMode === 'overview') {
      document.body.style.cursor = 'pointer';
      setHoveredSection(seat.sectionId, { x: e.clientX, y: e.clientY });
    } else if (seat.sectionId === selectedSectionId) {
      const info = pricingBySeatId.get(seat.id);
      document.body.style.cursor = info?.availability === 'available' ? 'pointer' : 'not-allowed';
      setHoveredSeat(seat.id);
    } else {
      document.body.style.cursor = 'pointer';
      setHoveredSeat(null);
    }
  };

  const handlePointerOut = () => {
    document.body.style.cursor = 'auto';
    if (viewMode === 'overview') setHoveredSection(null, null);
    else setHoveredSeat(null);
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.delta > 6) return;
    const idx = e.instanceId;
    if (idx === undefined) return;
    const seat = mirpurSeats[idx];
    if (!seat) return;
    if (viewMode === 'overview') selectSection(seat.sectionId);
    else if (seat.sectionId === selectedSectionId) selectSeat(seat.id);
    else selectSection(seat.sectionId);
  };

  return (
    <group name="mirpur-seats-group">
      <instancedMesh
        ref={meshRef}
        args={[seatGeo, seatMat, mirpurSeats.length]}
        frustumCulled={false}
        onPointerMove={handlePointerMove}
        onPointerOut={handlePointerOut}
        onClick={handleClick}
      />

      {activeSeat && viewMode === 'seat' && (
        <group position={[activeSeat.x, activeSeat.y + 0.08, activeSeat.z]}>
          <mesh ref={beaconRef} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.46, 0.62, 32]} />
            <meshBasicMaterial color="#fbbf24" transparent opacity={0.95} side={THREE.DoubleSide} />
          </mesh>
        </group>
      )}
    </group>
  );
}
