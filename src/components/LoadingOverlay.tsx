import { useEffect, useState } from 'react';
import { useBookingStore } from '../store/useBookingStore';
import { getVenueShortName } from '../utils/stadiumLabels';

/**
 * Luxury cinema-grade opening veil that reveals the live 3D stadium seamlessly
 * once WebGL paints its first frame — zero harsh cut, crisp editorial wordmark,
 * and smooth champagne hairline progress sweep.
 */
export function LoadingOverlay() {
  const sceneReady = useBookingStore((s) => s.sceneReady);
  const sport = useBookingStore((s) => s.selectedEvent.sport);
  const [unmounted, setUnmounted] = useState(false);

  useEffect(() => {
    if (!sceneReady) return;
    const t = window.setTimeout(() => setUnmounted(true), 950);
    return () => window.clearTimeout(t);
  }, [sceneReady]);

  if (unmounted) return null;

  return (
    <div
      role="status"
      className={`sport-loader pointer-events-none fixed inset-0 z-[5] flex flex-col items-center justify-center bg-[#101010] transition-opacity duration-500 ${
        sceneReady ? 'opacity-0 scale-[1.03] pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      <div className="relative w-full max-w-3xl px-7">
        <div className="sport-eyebrow">Northlight Ticketing</div>
        <h1 className="sport-loading-title">
          {getVenueShortName(sport)}
        </h1>
        <div className="sport-loading-track mt-5" aria-hidden="true"><span /></div>
        <div className="sport-eyebrow mt-3 text-neutral-300">
          {sceneReady ? 'Stadium ready' : 'Loading the 3D stadium'}
        </div>
      </div>
    </div>
  );
}
