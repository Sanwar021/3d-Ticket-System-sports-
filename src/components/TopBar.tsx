import { Moon, Sun } from 'lucide-react';
import { useBookingStore } from '../store/useBookingStore';
import { getVenueShortName } from '../utils/stadiumLabels';

/**
 * Ultra-minimal floating editorial TopBar matching the reference video:
 * - Zero heavy pill boxes blocking the 3D stadium
 * - Top Left: bold tight uppercase venue wordmark | light subtitle
 * - Top Right: crisp team color bars + matchup + single-line date/time/competition metadata
 * - Subtle inline text links for Football/Cricket and Day/Night mode
 */
export function TopBar() {
  const selectedEvent = useBookingStore((s) => s.selectedEvent);
  const timeOfDay = useBookingStore((s) => s.timeOfDay);
  const selectSport = useBookingStore((s) => s.selectSport);
  const toggleTimeOfDay = useBookingStore((s) => s.toggleTimeOfDay);
  const setEventModalOpen = useBookingStore((s) => s.setEventModalOpen);
  const goToOverview = useBookingStore((s) => s.goToOverview);

  const isFootball = selectedEvent.sport === 'football';
  const isDay = timeOfDay === 'day';

  return (
    <header className="stadium-header pointer-events-none fixed top-0 left-0 right-0 z-30 flex items-start justify-between gap-4 px-4 py-3.5 sm:px-7 sm:py-5">
      {/* Top Left: Crisp Floating Wordmark */}
      <button
        type="button"
        onClick={goToOverview}
        className="pointer-events-auto flex items-baseline gap-2.5 text-left cursor-pointer group drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]"
        title="Return to stadium overview"
      >
        <span className="font-display text-sm sm:text-[17px] font-bold uppercase tracking-[0.06em] text-white group-hover:text-amber-200 transition-colors whitespace-nowrap">
          {getVenueShortName(selectedEvent.sport)}
        </span>
        <span className="h-3 w-px bg-white/30 self-center hidden sm:inline-block" />
        <span className="text-[11px] sm:text-xs font-normal tracking-wide text-white/75 hidden sm:inline">
          {isFootball ? 'Tickets' : 'St John’s Wood, London'}
        </span>
      </button>

      {/* Top Right: Crisp Floating Match Metadata + Subtle Sport & Day/Night Controls */}
      <div className="pointer-events-auto flex flex-col items-end gap-1 text-right drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]">
        <button
          type="button"
          onClick={() => setEventModalOpen(true)}
          className="group cursor-pointer text-right"
          title="Click to switch match or sport"
        >
          {/* Line 1: Team color bars + matchup */}
          <div className="flex items-center justify-end gap-2 font-display text-xs sm:text-[15px] font-bold tracking-tight text-white">
            <span
              className="h-3 w-[3px] rounded-full shrink-0"
              style={{ backgroundColor: selectedEvent.homeTeam.primaryColor }}
            />
            <span className="hidden md:inline group-hover:text-amber-200 transition-colors">
              {selectedEvent.homeTeam.name}
            </span>
            <span className="md:hidden">{selectedEvent.homeTeam.code}</span>
            <span className="text-[11px] font-normal text-white/55 px-0.5">v</span>
            <span
              className="h-3 w-[3px] rounded-full shrink-0"
              style={{ backgroundColor: selectedEvent.awayTeam.primaryColor }}
            />
            <span className="hidden md:inline group-hover:text-amber-200 transition-colors">
              {selectedEvent.awayTeam.name}
            </span>
            <span className="md:hidden">{selectedEvent.awayTeam.code}</span>
          </div>

          {/* Line 2: Date · Time · Competition */}
          <div className="mt-0.5 text-[10px] sm:text-[11px] font-normal tracking-wide text-white/78 font-mono-num whitespace-nowrap">
            <span>{selectedEvent.date}</span>
            <span className="mx-1.5 text-white/40">·</span>
            <span>{selectedEvent.time}</span>
            <span className="hidden sm:inline">
              <span className="mx-1.5 text-white/40">·</span>
              <span className="font-sans">{selectedEvent.competition}</span>
            </span>
          </div>
        </button>

        {/* Whisper-subtle inline Football/Cricket + Day/Night links */}
        <div className="mt-0.5 flex items-center gap-2 text-[10px] sm:text-[11px] font-medium tracking-wider uppercase">
          <button
            type="button"
            onClick={() => selectSport('football')}
            className={`cursor-pointer transition-colors ${
              isFootball ? 'text-amber-300 font-bold' : 'text-white/55 hover:text-white'
            }`}
          >
            Football
          </button>
          <span className="text-white/25">/</span>
          <button
            type="button"
            onClick={() => selectSport('cricket')}
            className={`cursor-pointer transition-colors ${
              !isFootball ? 'text-amber-300 font-bold' : 'text-white/55 hover:text-white'
            }`}
          >
            Cricket
          </button>
          <span className="h-2.5 w-px bg-white/25 mx-0.5" />
          <button
            type="button"
            onClick={toggleTimeOfDay}
            className="inline-flex items-center gap-1 text-white/75 hover:text-amber-200 transition-colors cursor-pointer"
            title={isDay ? 'Switch to Night Mode' : 'Switch to Day Mode'}
            aria-label={isDay ? 'Switch to Night Mode' : 'Switch to Day Mode'}
          >
            {isDay ? (
              <>
                <Sun className="h-3 w-3 text-amber-300" />
                <span>Day</span>
              </>
            ) : (
              <>
                <Moon className="h-3 w-3 text-white/75" />
                <span>Night</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
