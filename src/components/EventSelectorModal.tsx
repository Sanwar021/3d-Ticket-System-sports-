import { useState } from 'react';
import { Calendar, Clock, MapPin, Trophy, X } from 'lucide-react';
import { useBookingStore } from '../store/useBookingStore';
import type { Sport } from '../types/stadium';

export function EventSelectorModal() {
  const eventModalOpen = useBookingStore((s) => s.eventModalOpen);
  const events = useBookingStore((s) => s.events);
  const selectedEventId = useBookingStore((s) => s.selectedEventId);
  const selectedEvent = useBookingStore((s) => s.selectedEvent);
  const selectEvent = useBookingStore((s) => s.selectEvent);
  const setEventModalOpen = useBookingStore((s) => s.setEventModalOpen);

  const [filterSport, setFilterSport] = useState<'all' | Sport>('all');
  const [query, setQuery] = useState('');
  const [date, setDate] = useState('');

  if (!eventModalOpen) return null;

  const visibleEvents = events.filter((event) =>
    (filterSport === 'all' || event.sport === filterSport) &&
    (!date || event.date.toLowerCase().includes(date.trim().toLowerCase())) &&
    [event.homeTeam.name, event.awayTeam.name, event.competition, event.tagline]
      .join(' ').toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-md p-4 animate-fade-in"
      onClick={() => setEventModalOpen(false)}
    >
      <div
        role="dialog"
        aria-label="Browse matches"
        className="match-picker glass-panel relative w-full max-w-2xl rounded-2xl overflow-hidden max-h-[88dvh] flex flex-col animate-fade-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/8 px-5 sm:px-7 py-5">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-emerald-300/90">
              Northlight Park &amp; Lord’s Cricket Ground • 2027 Season
            </div>
            <h2 className="mt-1 font-display text-xl sm:text-2xl font-bold text-white tracking-tight">
              Select Sport &amp; Match
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Switching sports dynamically transforms the 3D pitch, markings, LED ribbon, and ticket pricing.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setEventModalOpen(false)}
            className="glass-button flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-300 hover:text-white cursor-pointer"
            aria-label="Close event selector"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Filter pills */}
        <div className="flex items-center gap-2 px-5 sm:px-7 pt-4 pb-1">
          {(['all', 'football', 'cricket'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilterSport(tab)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition-all cursor-pointer ${
                filterSport === tab
                  ? tab === 'cricket'
                    ? 'bg-amber-400/20 text-amber-200 border border-amber-400/45'
                    : 'bg-teal-400/20 text-teal-200 border border-teal-400/45'
                  : 'text-slate-400 bg-white/[0.03] border border-white/8 hover:text-white'
              }`}
            >
              {tab === 'all' ? 'All Matches' : tab}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2 px-5 pt-2 text-xs sm:px-7">
          <label className="grid gap-1">Search matches
            <input type="search" className="booking-input" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Team or competition" />
          </label>
          <label className="grid gap-1">Match date
            <input type="search" className="booking-input" value={date} onChange={(event) => setDate(event.target.value)} placeholder="Month or day" />
          </label>
        </div>
        {/* Match cards */}
        <div className="custom-scroll overflow-y-auto px-5 sm:px-7 py-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {!visibleEvents.length && <p role="status" className="text-sm text-white/75">No matches found. Try another team, sport or date.</p>}
          {visibleEvents.map((evt) => {
            const isSelected = evt.id === selectedEventId;
            const isFootball = evt.sport === 'football';
            return (
              <button
                key={evt.id}
                type="button"
                onClick={() => selectEvent(evt.id, true)}
                className={`group relative flex flex-col rounded-2xl border p-4 text-left transition-all duration-200 cursor-pointer ${
                  isSelected
                    ? isFootball
                      ? 'bg-teal-500/12 border-teal-400/50 shadow-[0_0_24px_rgba(45,212,191,0.14)]'
                      : 'bg-amber-500/12 border-amber-400/50 shadow-[0_0_24px_rgba(251,191,36,0.14)]'
                    : 'bg-white/[0.03] border-white/8 hover:bg-white/[0.06] hover:border-white/20'
                }`}
              >
                <div className="flex items-center justify-between gap-2 w-full">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider border ${
                      isFootball
                        ? 'bg-teal-400/15 text-teal-200 border-teal-400/30'
                        : 'bg-amber-400/15 text-amber-200 border-amber-400/30'
                    }`}
                  >
                    {evt.sport}
                  </span>
                  {isSelected && (
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                      Active
                    </span>
                  )}
                </div>

                <div className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-400">
                  <Trophy className="h-3 w-3 text-amber-400/80 shrink-0" />
                  <span className="truncate">{evt.competition}</span>
                </div>

                <div className="mt-2 font-display text-base font-bold text-white leading-snug">
                  <div>{evt.homeTeam.name}</div>
                  <div className="text-[11px] font-normal text-slate-500 my-0.5">vs</div>
                  <div>{evt.awayTeam.name}</div>
                </div>

                <p className="mt-2 text-[11px] text-slate-400 line-clamp-2">{evt.tagline}</p>

                <div className="mt-4 pt-3 border-t border-white/8 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-300 font-mono-num">
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3 w-3 text-slate-500" />
                    {evt.date}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3 text-slate-500" />
                    {evt.time}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Footer note */}
        <div className="flex items-center justify-between border-t border-white/8 px-5 sm:px-7 py-3.5 text-[11px] text-slate-400 bg-black/20">
          <span className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-emerald-400" />
            {selectedEvent.sport === 'cricket' ? 'Lord’s Cricket Ground · London' : 'Northlight Park • Harborview'}
          </span>
          <span className="font-mono-num text-slate-300">
            Active: {selectedEvent.homeTeam.code} vs {selectedEvent.awayTeam.code}
          </span>
        </div>
      </div>
    </div>
  );
}
