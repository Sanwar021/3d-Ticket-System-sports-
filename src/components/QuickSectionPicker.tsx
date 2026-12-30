import { useState } from 'react';
import { Compass, X } from 'lucide-react';
import { useBookingStore } from '../store/useBookingStore';
import { getDisplayStandName } from '../utils/stadiumLabels';
import { STADIUM_CONFIG } from '../utils/stadiumMath';
import { getStadiumCatalog } from '../utils/seatGenerator';
import type { TierName } from '../types/stadium';

const TIERS: TierName[] = ['Lower Tier', 'Club VIP', 'Upper Tier'];

/**
 * Clean collapsible section browser allowing keyboard, touch, or mobile visitors
 * to jump smoothly into any stand section in 3D without cluttering the viewport.
 */
export function QuickSectionPicker() {
  const [open, setOpen] = useState(false);
  const [activeTier, setActiveTier] = useState<TierName>('Lower Tier');

  const selectedEvent = useBookingStore((s) => s.selectedEvent);
  const sectionStats = useBookingStore((s) => s.sectionStats);
  const selectedSectionId = useBookingStore((s) => s.selectedSectionId);
  const selectSection = useBookingStore((s) => s.selectSection);
  const selectSeat = useBookingStore((s) => s.selectSeat);
  const pricing = useBookingStore((s) => s.pricingBySeatId);
  const seats = selectedSectionId ? getStadiumCatalog().seatsBySection.get(selectedSectionId) ?? [] : [];
  const availableSeats = seats.filter((seat) => pricing.get(seat.id)?.availability === 'available');

  const tierSections = STADIUM_CONFIG.sections.filter((s) => s.tier === activeTier);

  return (
    <div className="section-picker pointer-events-auto fixed right-4 sm:right-7 bottom-16 z-30">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex items-center gap-1.5 text-[11px] font-medium tracking-wide text-white/82 hover:text-amber-200 transition-colors cursor-pointer drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]"
          title="Browse all stadium sections"
        >
          <Compass className="h-3.5 w-3.5 text-white/75" />
          <span>{selectedSectionId ? 'Section & seat list' : 'Section list'}</span>
        </button>
      ) : (
        <div className="glass-panel w-[min(320px,calc(100vw-2rem))] rounded-2xl overflow-hidden animate-fade-slide-up">
          <div className="flex items-center justify-between border-b border-white/8 px-3.5 py-2.5">
            <span className="font-display text-xs font-semibold text-white tracking-wide">
              Jump to Section
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="flex h-6 w-6 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
              aria-label="Close section browser"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Tier tabs */}
          <div className="flex gap-1 p-2 border-b border-white/6">
            {TIERS.map((tier) => (
              <button
                key={tier}
                type="button"
                onClick={() => setActiveTier(tier)}
                className={`flex-1 rounded-lg py-1.5 text-[10px] font-semibold transition-all cursor-pointer ${
                  activeTier === tier
                    ? tier === 'Club VIP'
                      ? 'bg-amber-400/20 text-amber-200 border border-amber-400/35'
                      : 'bg-teal-400/20 text-teal-200 border border-teal-400/35'
                    : 'text-slate-400 hover:text-white border border-transparent'
                }`}
              >
                {tier.replace(' Tier', '')}
              </button>
            ))}
          </div>

          {/* Section list */}
          <div className="custom-scroll max-h-56 overflow-y-auto p-2 grid grid-cols-2 gap-1.5">
            {tierSections.map((sec) => {
              const stats = sectionStats.get(sec.id);
              const isSelected = selectedSectionId === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => {
                    selectSection(sec.id);
                  }}
                  className={`rounded-xl border px-2.5 py-2 text-left transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-emerald-500/15 border-emerald-400/45'
                      : 'bg-white/[0.03] border-white/8 hover:bg-white/[0.08] hover:border-white/20'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-display text-xs font-bold text-white">
                      Sec {sec.number}
                    </span>
                    <span className="font-mono-num text-[10px] font-semibold text-amber-300">
                      ${stats?.startingPrice ?? sec.basePriceFootball}
                    </span>
                  </div>
                  <div className="mt-0.5 truncate text-[10px] text-slate-400">
                    {getDisplayStandName(sec.stand, selectedEvent.sport).replace(' / Pavilion', '').replace(' Stand', '')} •{' '}
                    <span className="text-emerald-300">{stats?.availableSeats ?? 0}</span>
                  </div>
                </button>
              );
            })}
          </div>
          {selectedSectionId && <div className="border-t border-white/10 p-3">
            <label className="block text-sm" htmlFor="accessible-seat">Seats in the selected section</label>
            {availableSeats.length ? <select id="accessible-seat" value="" className="booking-input mt-1 w-full"
              onChange={(event) => {
                selectSeat(event.target.value);
                setOpen(false);
              }}>
              <option value="" disabled>Choose an available seat</option>
              {availableSeats.map((seat) => <option key={seat.id} value={seat.id}>
                Row {seat.rowLabel}, seat {seat.seatNumber}
              </option>)}
            </select> : <p role="status" className="mt-2 text-sm text-white/75">No seats available. Choose another section.</p>}
          </div>}
        </div>
      )}
    </div>
  );
}
