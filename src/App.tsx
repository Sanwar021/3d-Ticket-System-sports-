import { lazy, Suspense, useEffect } from 'react';
import { BookingGuide } from './components/BookingGuide';
import { BasketDrawer } from './components/BasketDrawer';
import { BookingConfirmation } from './components/BookingConfirmation';
import { BottomBar } from './components/BottomBar';
import { EventSelectorModal } from './components/EventSelectorModal';
import { LoadingOverlay } from './components/LoadingOverlay';
import { QuickSectionPicker } from './components/QuickSectionPicker';
import { SeatDetailCard } from './components/SeatDetailCard';
import { SectionLegend } from './components/SectionLegend';
import { SectionTooltip } from './components/SectionTooltip';
import { Toast } from './components/Toast';
import { TopBar } from './components/TopBar';
import { useBookingStore } from './store/useBookingStore';

const StadiumCanvas = lazy(() => import('./scene/StadiumCanvas').then(({ StadiumCanvas }) => ({ default: StadiumCanvas })));

export function App() {
  const viewMode = useBookingStore((s) => s.viewMode);

  // Keyboard navigation shortcut (Escape steps back smoothly or closes open modal)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      const state = useBookingStore.getState();
      if (state.confirmationOpen) {
        state.setConfirmationOpen(false);
      } else if (state.basketOpen) {
        state.setBasketOpen(false);
      } else if (state.eventModalOpen) {
        state.setEventModalOpen(false);
      } else if (state.viewMode !== 'overview') {
        state.goBack();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-[#141513]">
      {/* Primary Full-Viewport 3D Stadium Scene */}
      <Suspense fallback={null}><StadiumCanvas /></Suspense>

      {/* Subtle warm editorial top & bottom gradient scrims for crisp floating typography */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-10 h-24 bg-gradient-to-b from-[#0a080b]/70 via-[#0a080b]/22 to-transparent" />
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-10 h-24 bg-gradient-to-t from-[#0a080b]/78 via-[#0a080b]/25 to-transparent" />

      {/* Refined Minimal Ticketing Interface */}
      <TopBar />
      <SectionTooltip />
      <SectionLegend />
      {viewMode !== 'seat' && <QuickSectionPicker />}
      <BookingGuide />
      <SeatDetailCard />
      <BottomBar />

      {/* Drawers, Modals & Feedback */}
      <EventSelectorModal />
      <BasketDrawer />
      <BookingConfirmation />
      <Toast />
      <LoadingOverlay />
    </main>
  );
}

export default App;
