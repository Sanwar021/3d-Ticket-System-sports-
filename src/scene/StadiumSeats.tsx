import { useEffect, useMemo, useRef } from 'react';
import { type ThreeEvent, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useBookingStore } from '../store/useBookingStore';
import { getStadiumCatalog } from '../utils/seatGenerator';

/**
 * Merges a clean low-poly molded stadium chair (seat pan + reclined backrest + pedestal)
 * into a single BufferGeometry so all ~10,000+ seats render in just ONE InstancedMesh draw call!
 */
function createMergedSeatGeometry(): THREE.BufferGeometry {
  const parts: THREE.BoxGeometry[] = [];

  // Seat pan
  const pan = new THREE.BoxGeometry(0.58, 0.12, 0.48);
  pan.translate(0, 0.24, 0.06);
  parts.push(pan);

  // Slightly reclined backrest
  const back = new THREE.BoxGeometry(0.58, 0.54, 0.11);
  back.rotateX(-0.14);
  back.translate(0, 0.54, -0.17);
  parts.push(back);

  // Compact central mounting pedestal
  const base = new THREE.BoxGeometry(0.24, 0.24, 0.26);
  base.translate(0, 0.08, 0.02);
  parts.push(base);

  let totalVerts = 0;
  let totalIdx = 0;
  for (const g of parts) {
    totalVerts += g.attributes.position.count;
    totalIdx += g.index ? g.index.count : 0;
  }

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const indices = new Uint32Array(totalIdx);

  let vOffset = 0;
  let iOffset = 0;
  for (const g of parts) {
    const pos = g.attributes.position.array as Float32Array;
    const nor = g.attributes.normal.array as Float32Array;
    positions.set(pos, vOffset * 3);
    normals.set(nor, vOffset * 3);

    if (g.index) {
      const idx = g.index.array;
      for (let i = 0; i < idx.length; i++) {
        indices[iOffset + i] = idx[i] + vOffset;
      }
      iOffset += idx.length;
    }

    vOffset += g.attributes.position.count;
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setIndex(new THREE.BufferAttribute(indices, 1));
  return merged;
}

// Reference-matched warm editorial petrol-teal, cream-white & warm-gold seating palette
const COLOR_TEAL = new THREE.Color('#276c6a');
const COLOR_TEAL_ALT = new THREE.Color('#2d7875');
const COLOR_TEAL_DIM = new THREE.Color('#19383a');
const COLOR_WHITE = new THREE.Color('#eae1d5');
const COLOR_WHITE_DIM = new THREE.Color('#696058');
const COLOR_VIP = new THREE.Color('#c2984e');
const COLOR_VIP_DIM = new THREE.Color('#4f3f26');
const COLOR_HOVER_SECTION = new THREE.Color('#7de8cf');
const COLOR_AVAILABLE_MINT = new THREE.Color('#5ad6a8');
const COLOR_AVAILABLE_MINT_HOVER = new THREE.Color('#a4f5cf');
const COLOR_SOLD = new THREE.Color('#343235');
const COLOR_RESERVED = new THREE.Color('#5e5a5c');
const COLOR_BASKET_AMBER = new THREE.Color('#f2c249');
const COLOR_SELECTED_AMBER = new THREE.Color('#f6cb5a');

/**
 * High-performance InstancedMesh seating system for Northlight Park.
 * Handles thousands of individual seats, white "NORTHLIGHT" seat lettering,
 * VIP gold seating, section hover illumination, mint/sold/reserved states,
 * and O(1) hover/click selection synced with Zustand.
 */
export function StadiumSeats() {
  const catalog = useMemo(() => getStadiumCatalog(), []);
  const seatGeo = useMemo(() => createMergedSeatGeometry(), []);
  const seatMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#ffffff',
        roughness: 0.44,
        metalness: 0.14,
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

  // Set static instance matrices once on mount
  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;

    const dummy = new THREE.Object3D();
    for (let i = 0; i < catalog.seats.length; i++) {
      const seat = catalog.seats[i];
      dummy.position.set(seat.x, seat.y, seat.z);
      dummy.rotation.set(0, seat.yaw, 0);
      // Slightly wider plush leather silhouette for Club VIP seats
      if (seat.isVip) {
        dummy.scale.set(1.16, 1.12, 1.14);
      } else {
        dummy.scale.set(1.0, 1.0, 1.0);
      }
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();

    return () => {
      seatGeo.dispose();
      seatMat.dispose();
    };
  }, [catalog, seatGeo, seatMat]);

  // Update dynamic instance colors whenever view state, hover, selection, or inventory changes
  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;

    const basketIds = new Set(
      basket.filter((b) => b.eventId === selectedEventId).map((b) => b.seatId),
    );

    for (let i = 0; i < catalog.seats.length; i++) {
      const seat = catalog.seats[i];
      const info = pricingBySeatId.get(seat.id);
      const inBasket = basketIds.has(seat.id);
      const isSelected = selectedSeatId === seat.id;
      const isHoveredSeat = hoveredSeatId === seat.id;
      const isSold = info?.availability === 'sold';
      const isReserved = info?.availability === 'reserved';

      let targetColor = seat.isWhiteAccent
        ? COLOR_WHITE
        : seat.isVip
          ? COLOR_VIP
          : seat.row % 2 === 0
            ? COLOR_TEAL
            : COLOR_TEAL_ALT;

      if (viewMode === 'overview') {
        if (inBasket) {
          targetColor = COLOR_BASKET_AMBER;
        } else if (hoveredSectionId && seat.sectionId === hoveredSectionId) {
          targetColor = isSold ? COLOR_SOLD : COLOR_HOVER_SECTION;
        } else if (hoveredSectionId) {
          targetColor = seat.isWhiteAccent ? COLOR_WHITE_DIM : seat.isVip ? COLOR_VIP_DIM : COLOR_TEAL_DIM;
        } else if (isSold && !seat.isWhiteAccent) {
          // Very subtle tonal variation so NORTHLIGHT white lettering stays razor crisp in overview
          targetColor = seat.isVip ? COLOR_VIP_DIM : COLOR_TEAL_DIM;
        }
      } else {
        // Section View or Seat View
        const inActiveSection = seat.sectionId === selectedSectionId;
        if (isSelected) {
          targetColor = COLOR_SELECTED_AMBER;
        } else if (inBasket) {
          targetColor = COLOR_BASKET_AMBER;
        } else if (inActiveSection) {
          if (isSold) {
            targetColor = COLOR_SOLD;
          } else if (isReserved) {
            targetColor = COLOR_RESERVED;
          } else if (isHoveredSeat) {
            targetColor = COLOR_AVAILABLE_MINT_HOVER;
          } else {
            targetColor = COLOR_AVAILABLE_MINT;
          }
        } else {
          // Gently mute surrounding bowl so selected section pops like a jewel
          targetColor = seat.isWhiteAccent
            ? COLOR_WHITE_DIM
            : seat.isVip
              ? COLOR_VIP_DIM
              : COLOR_TEAL_DIM;
        }
      }

      mesh.setColorAt(i, targetColor);
    }

    if (mesh.instanceColor) {
      mesh.instanceColor.needsUpdate = true;
    }
  }, [
    catalog,
    viewMode,
    hoveredSectionId,
    selectedSectionId,
    selectedSeatId,
    hoveredSeatId,
    pricingBySeatId,
    basket,
    selectedEventId,
  ]);

  // Subtle breathing pulse on selected seat beacon ring
  const selectedSeat = selectedSeatId ? catalog.seatById.get(selectedSeatId) : undefined;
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
    const seat = catalog.seats[idx];
    if (!seat) return;

    if (viewMode === 'overview') {
      document.body.style.cursor = 'pointer';
      setHoveredSection(seat.sectionId, { x: e.clientX, y: e.clientY });
    } else if (viewMode === 'section' || viewMode === 'seat') {
      const info = pricingBySeatId.get(seat.id);
      if (seat.sectionId === selectedSectionId) {
        document.body.style.cursor = info?.availability === 'available' ? 'pointer' : 'not-allowed';
        setHoveredSeat(seat.id);
      } else {
        document.body.style.cursor = 'pointer';
        setHoveredSeat(null);
      }
    }
  };

  const handlePointerOut = () => {
    document.body.style.cursor = 'auto';
    if (viewMode === 'overview') {
      setHoveredSection(null, null);
    } else {
      setHoveredSeat(null);
    }
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    // Ignore drag-release clicks
    if (e.delta > 6) return;
    const idx = e.instanceId;
    if (idx === undefined) return;
    const seat = catalog.seats[idx];
    if (!seat) return;

    if (viewMode === 'overview') {
      selectSection(seat.sectionId);
    } else if (seat.sectionId === selectedSectionId) {
      selectSeat(seat.id);
    } else {
      // Allow hopping cleanly to another section
      selectSection(seat.sectionId);
    }
  };

  return (
    <group name="stadium-seats-group">
      <instancedMesh
        ref={meshRef}
        args={[seatGeo, seatMat, catalog.seats.length]}
        frustumCulled={false}
        onPointerMove={handlePointerMove}
        onPointerOut={handlePointerOut}
        onClick={handleClick}
      />

      {/* Glowing Amber Locator Ring around the actively inspected seat */}
      {selectedSeat && viewMode === 'seat' && (
        <group position={[selectedSeat.x, selectedSeat.y + 0.08, selectedSeat.z]}>
          <mesh ref={beaconRef} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.46, 0.62, 32]} />
            <meshBasicMaterial color="#fbbf24" transparent opacity={0.92} side={THREE.DoubleSide} />
          </mesh>
          <pointLight position={[0, 1.1, 0]} intensity={8} distance={7} decay={2} color="#fbbf24" />
        </group>
      )}
    </group>
  );
}
