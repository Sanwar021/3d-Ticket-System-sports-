import { useBookingStore } from '../store/useBookingStore';
import { getStadiumCatalog } from '../utils/seatGenerator';
import { getDisplayStandName } from '../utils/stadiumLabels';

/**
 * Pure floating editorial hover typography matching the reference video:
 * - Overview hover: bold white section number, uppercase stand/tier, seats & price
 * - Section hover: crisp `ROW · SEAT` and bold `$price` directly above the pointer
 */
export function SectionTooltip() {
  const viewMode = useBookingStore((s) => s.viewMode);
  const hoveredSectionId = useBookingStore((s) => s.hoveredSectionId);
  const hoveredSeatId = useBookingStore((s) => s.hoveredSeatId);
  const hoveredPointer = useBookingStore((s) => s.hoveredPointer);
  const sectionStats = useBookingStore((s) => s.sectionStats);
  const pricingBySeatId = useBookingStore((s) => s.pricingBySeatId);
  const selectedEvent = useBookingStore((s) => s.selectedEvent);

  if (viewMode === 'overview' && hoveredSectionId && hoveredPointer) {
    const stats = sectionStats.get(hoveredSectionId);
    if (!stats) return null;
    const left = Math.min(window.innerWidth - 210, Math.max(24, hoveredPointer.x));
    const top = Math.min(window.innerHeight - 130, Math.max(76, hoveredPointer.y - 78));

    return (
      <div
        className="pointer-events-none fixed z-40 -translate-x-1/2 text-center animate-fade-in drop-shadow-[0_3px_14px_rgba(0,0,0,0.95)]"
        style={{ left, top }}
      >
        <div className="font-display text-3xl sm:text-4xl font-bold leading-none tracking-tight text-white">
          {stats.section.number}
        </div>
        <div className="mt-1 text-[10px] font-bold uppercase tracking-[0.12em] text-white/95 whitespace-nowrap">
          {getDisplayStandName(stats.section.stand, selectedEvent.sport)} · {stats.section.tier}
        </div>
        <div className="mt-0.5 text-[10px] font-medium text-white/80 font-mono-num whitespace-nowrap">
          {stats.availableSeats} seats from ${stats.startingPrice}
        </div>
      </div>
    );
  }

  if (viewMode === 'section' && hoveredSeatId) {
    const seat = getStadiumCatalog().seatById.get(hoveredSeatId);
    const info = pricingBySeatId.get(hoveredSeatId);
    if (!seat || !info) return null;
    return (
      <div className="pointer-events-none fixed top-24 left-1/2 -translate-x-1/2 z-30 text-center drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)]">
        <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/90 font-mono-num">
          ROW {seat.rowLabel} · SEAT {seat.seatNumber}
        </div>
        <div className="font-display text-2xl font-bold text-white leading-tight font-mono-num">
          {info.availability === 'available' ? `$${info.price}` : info.availability.toUpperCase()}
        </div>
      </div>
    );
  }

  return null;
}
