import { ChevronLeft, ChevronRight, MoveHorizontal } from 'lucide-react';
import { useBookingStore } from '../store/useBookingStore';
import { getStadiumCatalog } from '../utils/seatGenerator';

/**
 * Reference-style solid warm amber bottom-right CTA during Individual Seat View:
 * - Subtle `View from row D, seat 19` caption
 * - Solid warm amber rectangular button (`#f2c94c`) with bold black text: `BUY THIS SEAT  $182`
 * - Compact prev/next seat arrow buttons
 * - Whisper-quiet centered `DRAG TO LOOK AROUND` hint
 */
export function SeatDetailCard() {
  const viewMode = useBookingStore((s) => s.viewMode);
  const selectedSeatId = useBookingStore((s) => s.selectedSeatId);
  const selectedEvent = useBookingStore((s) => s.selectedEvent);
  const pricingBySeatId = useBookingStore((s) => s.pricingBySeatId);
  const basket = useBookingStore((s) => s.basket);
  const addSelectedSeatToBasket = useBookingStore((s) => s.addSelectedSeatToBasket);
  const setBasketOpen = useBookingStore((s) => s.setBasketOpen);
  const stepAdjacentSeat = useBookingStore((s) => s.stepAdjacentSeat);

  if (viewMode !== 'seat' || !selectedSeatId) return null;

  const seat = getStadiumCatalog().seatById.get(selectedSeatId);
  const info = pricingBySeatId.get(selectedSeatId);
  if (!seat || !info) return null;

  const inBasket = basket.some((b) => b.eventId === selectedEvent.id && b.seatId === seat.id);
  const isAvailable = info.availability === 'available';

  return (
    <>
      {/* Subtle Centered Drag-to-Look Hint (exact reference match!) */}
      <div className="pointer-events-none fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 hidden sm:flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/60 drop-shadow-[0_1px_6px_rgba(0,0,0,0.85)]">
        <MoveHorizontal className="h-3.5 w-3.5" />
        <span>Drag to look around</span>
      </div>

      {/* Bottom Right Signature Solid Warm-Amber Action */}
      <div className="stadium-seat-actions pointer-events-auto fixed bottom-3.5 right-4 sm:bottom-5 sm:right-7 z-40 flex items-center gap-2 sm:gap-3 drop-shadow-[0_6px_22px_rgba(0,0,0,0.65)]">
        <span className="hidden md:inline text-[11px] font-medium text-white/80 font-mono-num">
          View from row {seat.rowLabel}, seat {seat.seatNumber}
        </span>

        <button
          type="button"
          onClick={() => stepAdjacentSeat(-1)}
          className="flex h-10 w-8 items-center justify-center rounded-sm bg-black/50 border border-white/15 text-white/80 hover:text-white hover:border-white/35 transition-colors cursor-pointer"
          title="Previous available seat"
          aria-label="Previous available seat"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        {inBasket ? (
          <button
            type="button"
            onClick={() => setBasketOpen(true)}
            className="flex h-10 sm:h-11 items-center gap-3 rounded-sm bg-emerald-400 px-4 sm:px-6 text-[11px] sm:text-xs font-bold uppercase tracking-[0.1em] text-slate-950 hover:bg-emerald-300 transition-colors cursor-pointer"
          >
            <span>In Basket</span>
            <span className="font-mono-num">View</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={addSelectedSeatToBasket}
            disabled={!isAvailable}
            className={`flex h-10 sm:h-11 items-center gap-3 sm:gap-4 rounded-sm px-4 sm:px-6 text-[11px] sm:text-xs font-bold uppercase tracking-[0.1em] transition-all cursor-pointer ${
              isAvailable
                ? 'bg-white text-black hover:bg-neutral-200'
                : 'bg-slate-700/80 text-slate-300 cursor-not-allowed'
            }`}
          >
            <span>{isAvailable ? 'Add seat' : 'Unavailable'}</span>
            {isAvailable && <span className="font-mono-num">${info.price}</span>}
          </button>
        )}

        <button
          type="button"
          onClick={() => stepAdjacentSeat(1)}
          className="flex h-10 w-8 items-center justify-center rounded-sm bg-black/50 border border-white/15 text-white/80 hover:text-white hover:border-white/35 transition-colors cursor-pointer"
          title="Next available seat"
          aria-label="Next available seat"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </>
  );
}
