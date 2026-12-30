import { useEffect, useRef } from 'react';
import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import gsap from 'gsap';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { useBookingStore } from '../store/useBookingStore';
import { getMirpurSeatCoords, getMirpurSectionCenter } from '../utils/mirpurMath';
import { getStadiumCatalog } from '../utils/seatGenerator';

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const OVERVIEW_FOOTBALL_POS = new THREE.Vector3(24, 78, 126);
const OVERVIEW_CRICKET_POS = new THREE.Vector3(96, 74, 118); // Frames Mirpur West Pavilion, East Gallery, white tensile canopies & 4 lattice towers!
const OVERVIEW_TARGET = new THREE.Vector3(0, 5.5, -2);

// Reusable scratch math objects to prevent per-frame GC allocations/stuttering
const SCRATCH_OFFSET = new THREE.Vector3();
const SCRATCH_ROT = new THREE.Matrix4();
const SCRATCH_EULER = new THREE.Euler(0, 0, 0, 'YXZ');
const SCRATCH_QUAT = new THREE.Quaternion();

/**
 * Orchestrates smooth GSAP camera transitions across all 3 views:
 * - Overview: slow cinematic aerial orbit around Northlight Park
 * - Section View: smooth flight right in front of the selected stand
 * - Seat View: stationary spectator eye-level camera with clamped in-place drag-to-look
 */
export function CameraController() {
  const { camera, gl } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const tweenPosRef = useRef<gsap.core.Tween | null>(null);
  const tweenTargetRef = useRef<gsap.core.Tween | null>(null);
  const tweenRotRef = useRef<gsap.core.Tween | null>(null);
  const isUserInteractingRef = useRef(false);
  const isTransitioningRef = useRef(false);
  const hasPlayedIntroRef = useRef(false);

  // In-place head look state for Seat View
  const seatLookRef = useRef({
    baseYaw: 0,
    basePitch: 0,
    yawOffset: 0,
    pitchOffset: 0,
    dragging: false,
    lastX: 0,
    lastY: 0,
    active: false,
  });

  const viewMode = useBookingStore((s) => s.viewMode);
  const selectedSectionId = useBookingStore((s) => s.selectedSectionId);
  const selectedSeatId = useBookingStore((s) => s.selectedSeatId);
  const sectionStats = useBookingStore((s) => s.sectionStats);
  const cameraResetNonce = useBookingStore((s) => s.cameraResetNonce);
  const selectedEvent = useBookingStore((s) => s.selectedEvent);

  const killTweens = () => {
    tweenPosRef.current?.kill();
    tweenTargetRef.current?.kill();
    tweenRotRef.current?.kill();
    tweenPosRef.current = null;
    tweenTargetRef.current = null;
    tweenRotRef.current = null;
    isTransitioningRef.current = false;
  };

  const flyOrbit = (
    destPos: THREE.Vector3,
    destTarget: THREE.Vector3,
    duration = 0.78,
    ease = 'power3.out',
  ) => {
    const controls = controlsRef.current;
    if (!controls) return;
    killTweens();
    seatLookRef.current.active = false;
    isTransitioningRef.current = true;

    tweenPosRef.current = gsap.to(camera.position, {
      x: destPos.x,
      y: destPos.y,
      z: destPos.z,
      duration: reducedMotion() ? 0 : duration,
      ease,
      onComplete: () => {
        isTransitioningRef.current = false;
      },
    });

    tweenTargetRef.current = gsap.to(controls.target, {
      x: destTarget.x,
      y: destTarget.y,
      z: destTarget.z,
      duration: reducedMotion() ? 0 : duration,
      ease,
      onUpdate: () => {
        controls.update();
      },
    });
  };

  // Trigger camera transitions cleanly whenever mode, section, seat, or event changes
  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;

    if (viewMode === 'overview') {
      const mobileScale = window.innerWidth < 640 ? 1.24 : window.innerWidth < 1024 ? 1.1 : 1.0;
      const base =
        selectedEvent.sport === 'cricket'
          ? OVERVIEW_CRICKET_POS
          : OVERVIEW_FOOTBALL_POS;
      const destPos = base.clone().multiplyScalar(mobileScale);
      const isIntro = !hasPlayedIntroRef.current;
      hasPlayedIntroRef.current = true;
      flyOrbit(destPos, OVERVIEW_TARGET.clone(), isIntro ? 1.45 : 0.86, isIntro ? 'power2.out' : 'power3.out');
      return;
    }

    if (viewMode === 'section' && selectedSectionId) {
      const stats = sectionStats.get(selectedSectionId);
      if (!stats) return;

      const coords =
        selectedEvent.sport === 'cricket'
          ? getMirpurSectionCenter(stats.section)
          : {
              centerX: stats.centerX,
              centerY: stats.centerY,
              centerZ: stats.centerZ,
              normalX: stats.normalX,
              normalZ: stats.normalZ,
            };

      const pushIn =
        stats.section.tier === 'Upper Tier' ? 42 : stats.section.tier === 'Club VIP' ? 34 : 30;
      const camX = coords.centerX + coords.normalX * pushIn;
      const camZ = coords.centerZ + coords.normalZ * pushIn;
      const camY = coords.centerY + (stats.section.tier === 'Upper Tier' ? 4.4 : 5.4);

      flyOrbit(
        new THREE.Vector3(camX, camY, camZ),
        new THREE.Vector3(coords.centerX, coords.centerY, coords.centerZ),
        0.72,
      );
      return;
    }

    if (viewMode === 'seat' && selectedSeatId) {
      const seat =
        selectedEvent.sport === 'cricket'
          ? getMirpurSeatCoords().byId.get(selectedSeatId)
          : getStadiumCatalog().seatById.get(selectedSeatId);
      if (!seat) return;

      killTweens();
      isTransitioningRef.current = true;

      // Exact spectator eye height right above the selected seat
      const eyePos = new THREE.Vector3(
        seat.x + seat.nx * 0.28,
        seat.y + 1.52,
        seat.z + seat.nz * 0.28,
      );

      // Compute natural look target toward center of the pitch / action
      const lookTarget = new THREE.Vector3(0, 1.2, 0);
      const dummyCam = camera.clone();
      dummyCam.position.copy(eyePos);
      dummyCam.lookAt(lookTarget);
      const targetEuler = new THREE.Euler().setFromQuaternion(dummyCam.quaternion, 'YXZ');

      seatLookRef.current.baseYaw = targetEuler.y;
      seatLookRef.current.basePitch = THREE.MathUtils.clamp(targetEuler.x, -0.45, 0.2);
      seatLookRef.current.yawOffset = 0;
      seatLookRef.current.pitchOffset = 0;

      // Sync orbit target forward so returning to Section/Overview stays smooth
      controls.target.copy(lookTarget);

      // Animate position smoothly into the seat
      tweenPosRef.current = gsap.to(camera.position, {
        x: eyePos.x,
        y: eyePos.y,
        z: eyePos.z,
        duration: reducedMotion() ? 0 : 0.68,
        ease: 'power3.out',
      });

      // Animate orientation smoothly using quaternion slerp proxy
      const startQuat = camera.quaternion.clone();
      const endQuat = new THREE.Quaternion().setFromEuler(
        new THREE.Euler(seatLookRef.current.basePitch, seatLookRef.current.baseYaw, 0, 'YXZ'),
      );
      const proxy = { t: 0 };
      tweenRotRef.current = gsap.to(proxy, {
        t: 1,
        duration: reducedMotion() ? 0 : 0.68,
        ease: 'power3.out',
        onUpdate: () => {
          camera.quaternion.slerpQuaternions(startQuat, endQuat, proxy.t);
        },
        onComplete: () => {
          isTransitioningRef.current = false;
          seatLookRef.current.active = true;
        },
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewMode, selectedSectionId, selectedSeatId, cameraResetNonce, selectedEvent.id]);

  // Attach in-place pointer drag-to-look listeners strictly in Seat View
  useEffect(() => {
    if (viewMode !== 'seat') return;
    const dom = gl.domElement;
    const lookState = seatLookRef.current;

    const onDown = (e: PointerEvent) => {
      lookState.dragging = true;
      lookState.lastX = e.clientX;
      lookState.lastY = e.clientY;
    };

    const onMove = (e: PointerEvent) => {
      if (!lookState.dragging || !lookState.active) return;
      const dx = e.clientX - lookState.lastX;
      const dy = e.clientY - lookState.lastY;
      lookState.lastX = e.clientX;
      lookState.lastY = e.clientY;

      const sensitivity = 0.0042;
      lookState.yawOffset = THREE.MathUtils.clamp(
        lookState.yawOffset + dx * sensitivity,
        -1.22,
        1.22,
      );
      lookState.pitchOffset = THREE.MathUtils.clamp(
        lookState.pitchOffset + dy * sensitivity,
        -0.44,
        0.58,
      );
    };

    const onUp = () => {
      lookState.dragging = false;
    };

    dom.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);

    return () => {
      dom.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      lookState.dragging = false;
    };
  }, [viewMode, gl]);

  // Apply gentle overview orbit drift OR smooth damped head-look rotation in Seat View
  useFrame((_, delta) => {
    const controls = controlsRef.current;

    if (viewMode === 'overview' && controls && !isUserInteractingRef.current && !isTransitioningRef.current && !reducedMotion()) {
      SCRATCH_OFFSET.copy(camera.position).sub(controls.target);
      SCRATCH_ROT.makeRotationY(delta * 0.036);
      SCRATCH_OFFSET.applyMatrix4(SCRATCH_ROT);
      camera.position.copy(controls.target).add(SCRATCH_OFFSET);
      controls.update();
    } else if (viewMode === 'seat' && seatLookRef.current.active && !isTransitioningRef.current) {
      SCRATCH_EULER.set(
        THREE.MathUtils.clamp(seatLookRef.current.basePitch + seatLookRef.current.pitchOffset, -0.62, 0.56),
        seatLookRef.current.baseYaw + seatLookRef.current.yawOffset,
        0,
        'YXZ',
      );
      SCRATCH_QUAT.setFromEuler(SCRATCH_EULER);
      camera.quaternion.slerp(SCRATCH_QUAT, Math.min(1, delta * 14));
    }
  });

  // Kill active tweens on OrbitControls drag so user always has instant priority
  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    const onStart = () => {
      isUserInteractingRef.current = true;
      killTweens();
    };
    const onEnd = () => {
      isUserInteractingRef.current = false;
    };
    controls.addEventListener('start', onStart);
    controls.addEventListener('end', onEnd);
    return () => {
      controls.removeEventListener('start', onStart);
      controls.removeEventListener('end', onEnd);
      killTweens();
    };
  }, []);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enabled={viewMode !== 'seat'}
      enableDamping
      dampingFactor={0.07}
      enablePan={viewMode === 'section'}
      enableZoom={viewMode !== 'seat'}
      minDistance={viewMode === 'section' ? 8 : 42}
      maxDistance={viewMode === 'section' ? 128 : 215}
      minPolarAngle={0.14}
      maxPolarAngle={Math.PI * 0.482}
      rotateSpeed={0.62}
      zoomSpeed={0.85}
    />
  );
}
