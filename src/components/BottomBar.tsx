import { useEffect } from 'react';
import { ChevronLeft, Maximize2, Minimize2, ShoppingBag } from 'lucide-react';
import { useBookingStore } from '../store/useBookingStore';
import { getStadiumCatalog } from '../utils/seatGenerator';
import { getDisplayStandName } from '../utils/stadiumLabels';

/**
 * Ultra-minimal floating editorial BottomBar matching the reference video:
 * - Bottom Left: `< All sections` / `< Section 108` + giant bold section number + tier/price line + compact Fullscreen pill
 * - Bottom Right: subtle status dot (`Choose a free seat`) or Basket link in Overview
 */
export function BottomBar() {
  const viewMode = useBookingStore((s) => s.viewMode);
  const selectedEvent = useBookingStore((s) => s.selectedEvent);
  const selectedSectionId = useBookingStore((s) => s.selectedSectionId);
  const hoveredSectionId = useBookingStore((s) => s.hoveredSectionId);
  const selectedSeatId = useBookingStore((s) => s.selectedSeatId);
  const sectionStats = useBookingStore((s) => s.sectionStats);
  const basket = useBookingStore((s) => s.basket);
  const isFullscreen = useBookingStore((s) => s.isFullscreen);

  const setFullscreen = useBookingStore((s) => s.setFullscreen);
  const setBasketOpen = useBookingStore((s) => s.setBasketOpen);
  const goBack = useBookingStore((s) => s.goBack);
  const goToOverview = useBookingStore((s) => s.goToOverview);
  const getBasketTotals = useBookingStore((s) => s.getBasketTotals);

  const totals = getBasketTotals();
  const activeStats = selectedSectionId ? sectionStats.get(selectedSectionId) : undefined;
  const hoveredStats = viewMode === 'overview' && hoveredSectionId ? sectionStats.get(hoveredSectionId) : undefined;
  const activeSeat = selectedSeatId ? getStadiumCatalog().seatById.get(selectedSeatId) : undefined;

  useEffect(() => {
    const onFsChange = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, [setFullscreen]);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
      else await document.exitFullscreen();
    } catch {
      // Ignore sandbox restrictions
    }
  };

  return (
    <footer data-view={viewMode} className="stadium-footer pointer-events-none fixed bottom-0 left-0 right-0 z-30 flex items-end justify-between gap-3 px-4 py-3.5 sm:px-7 sm:py-5">
      {/* Bottom Left: Reference-style Editorial Readout + Fullscreen Pill */}
      <div className="pointer-events-auto flex flex-col items-start gap-2.5 drop-shadow-[0_2px_12px_rgba(0,0,0,0.92)]">
        {viewMode === 'overview' && hoveredStats && (
          <div className="flex items-baseline gap-2.5 animate-fade-in">
            <span className="font-display text-3xl sm:text-[42px] font-bold leading-none tracking-tight text-white">
              {hoveredStats.section.number}
            </span>
            <div className="leading-tight">
              <div className="text-[11px] sm:text-xs font-bold uppercase tracking-[0.06em] text-white">
                {getDisplayStandName(hoveredStats.section.stand, selectedEvent.sport)} · {hoveredStats.section.tier}
              </div>
              <div className="text-[10px] sm:text-[11px] text-white/72 font-mono-num">
                {hoveredStats.availableSeats} seats from ${hoveredStats.startingPrice}
              </div>
            </div>
          </div>
        )}
        {viewMode === 'section' && activeStats && (
          <div className="flex items-center gap-3 sm:gap-4">
            <button
              type="button"
              onClick={goToOverview}
              className="flex items-center gap-0.5 text-[11px] sm:text-xs font-medium text-white/80 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>All sections</span>
            </button>
            <div className="flex items-baseline gap-2.5">
              <span className="font-display text-3xl sm:text-[42px] font-bold leading-none tracking-tight text-white">
                {activeStats.section.number}
              </span>
              <div className="leading-tight">
                <div className="text-[11px] sm:text-xs font-bold uppercase tracking-[0.06em] text-white">
                  {getDisplayStandName(activeStats.section.stand, selectedEvent.sport)} · {activeStats.section.tier}
                </div>
                <div className="text-[10px] sm:text-[11px] text-white/72 font-mono-num">
                  {activeStats.availableSeats} seats from ${activeStats.startingPrice}
                </div>
              </div>
            </div>
          </div>
        )}

        {viewMode === 'seat' && activeSeat && (
          <div className="flex items-center gap-3 sm:gap-4">
            <button
              type="button"
              onClick={goBack}
              className="flex items-center gap-0.5 text-[11px] sm:text-xs font-medium text-white/80 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Section {activeSeat.sectionNumber}</span>
            </button>
            <div className="flex items-baseline gap-2.5">
              <span className="font-display text-3xl sm:text-[42px] font-bold leading-none tracking-tight text-white">
                {activeSeat.sectionNumber}
              </span>
              <div className="leading-tight">
                <div className="text-[11px] sm:text-xs font-bold uppercase tracking-[0.06em] text-white font-mono-num">
                  ROW {activeSeat.rowLabel} · SEAT {activeSeat.seatNumber}
                </div>
                <div className="text-[10px] sm:text-[11px] text-white/72">
                  {getDisplayStandName(activeSeat.stand, selectedEvent.sport)} · {activeSeat.tier}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Slim Fullscreen Control Pill */}
        <button
          type="button"
          onClick={toggleFullscreen}
          className="inline-flex h-7 items-center gap-1.5 rounded-full bg-black/45 border border-white/18 px-3 text-[10px] sm:text-[11px] font-medium text-white/85 hover:text-white hover:border-white/35 backdrop-blur-md transition-all cursor-pointer"
          aria-label={isFullscreen ? 'Exit full screen' : 'Full screen'}
        >
          {isFullscreen ? <Minimize2 className="h-3 w-3" /> : <Maximize2 className="h-3 w-3" />}
          <span>{isFullscreen ? 'Exit full screen' : 'Full screen'}</span>
        </button>
      </div>

      {/* Bottom Right: Basket Trigger (Overview) / Choose a free seat status (Section) */}
      <div className="pointer-events-auto flex items-center gap-3 drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
        {viewMode === 'section' && (
          <div className="hidden sm:flex items-center gap-2 text-[11px] font-medium text-white/85">
            <span className="h-2 w-2 rounded-full bg-emerald-300 shadow-[0_0_8px_rgba(110,231,183,0.8)]" />
            <span>Choose a free seat</span>
          </div>
        )}

        {viewMode !== 'seat' && (
          <button
            type="button"
            onClick={() => setBasketOpen(true)}
            className="inline-flex h-9 items-center gap-2 rounded-sm bg-black/55 border border-white/18 px-3.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-white hover:border-amber-300/60 backdrop-blur-md transition-all cursor-pointer"
          >
            <ShoppingBag className="h-3.5 w-3.5 text-amber-300" />
            <span>Basket</span>
            {basket.length > 0 && (
              <span className="font-mono-num text-amber-300 font-bold">
                ({basket.length}) · ${totals.total.toFixed(0)}
              </span>
            )}
          </button>
        )}
      </div>
    </footer>
  );
}
