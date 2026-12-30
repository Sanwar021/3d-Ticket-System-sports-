import { Component, type ReactNode, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { useBookingStore } from '../store/useBookingStore';
import { CameraController } from './CameraController';
import { DesertLandscape } from './DesertLandscape';
import { LedRibbon } from './LedRibbon';
import { Lighting } from './Lighting';
import { Pitch } from './Pitch';
import { StadiumBowl } from './StadiumBowl';
import { StadiumRoof } from './StadiumRoof';
import { StadiumSeats } from './StadiumSeats';
import { Surroundings } from './Surroundings';
import { MirpurArchitecture } from './mirpur/MirpurArchitecture';
import { MirpurField } from './mirpur/MirpurField';
import { MirpurSeats } from './mirpur/MirpurSeats';

interface ErrorBoundaryState {
  hasError: boolean;
}

class SceneErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="w-full h-full flex items-center justify-center bg-[#060a12] text-slate-200 p-6">
          <div role="status" className="relative z-10 glass-panel rounded-2xl p-8 max-w-md text-center">
            <h2 className="font-display text-xl font-semibold text-white mb-2">3D Stadium View Unavailable</h2>
            <p className="text-sm text-slate-400">
              Open the section list to choose seats, or retry the stadium view.
            </p>
            <button className="glass-button mt-4 rounded-lg px-4 py-2" onClick={() => window.location.reload()}>Retry</button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function SceneContent() {
  const setSceneReady = useBookingStore((s) => s.setSceneReady);
  const sport = useBookingStore((s) => s.selectedEvent.sport);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setSceneReady(true));
    return () => cancelAnimationFrame(raf);
  }, [setSceneReady]);

  return (
    <>
      <Lighting />
      <DesertLandscape />
      <CameraController />

      {sport === 'cricket' ? (
        <group name="lords-cricket-ground">
          <MirpurField />
          <MirpurArchitecture />
          <MirpurSeats />
        </group>
      ) : (
        /* Preserved Northlight Park Football Stadium */
        <group name="northlight-football-venue">
          <Pitch />
          <StadiumBowl />
          <StadiumSeats />
          <LedRibbon />
          <StadiumRoof />
          <Surroundings />
        </group>
      )}

    </>
  );
}

export function StadiumCanvas() {
  return (
    <SceneErrorBoundary>
      <div className="w-full h-full absolute inset-0">
        <Canvas
          shadows="percentage"
          dpr={[1, 1.25]}
          camera={{ position: [42, 138, 178], fov: 43, near: 0.4, far: 960 }}
          gl={{
            antialias: true,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 0.94,
          }}
          onPointerMissed={() => {
            const state = useBookingStore.getState();
            if (state.viewMode === 'overview') {
              state.setHoveredSection(null, null);
            }
          }}
        >
          <SceneContent />
        </Canvas>
      </div>
    </SceneErrorBoundary>
  );
}
