import { create } from 'zustand';
import type {
  BasketItem,
  BookingConfirmation,
  SeatPricingInfo,
  SeatRecord,
  SectionStats,
  Sport,
  StadiumEvent,
  TimeOfDay,
  ViewMode,
} from '../types/stadium';
import { EVENTS, TICKET_CONFIG, buildEventSeatMap, getStadiumCatalog } from '../utils/seatGenerator';

export interface ToastState {
  id: number;
  message: string;
  tone: 'success' | 'info' | 'warning';
}

interface BookingStoreState {
  // Active event, sport & lighting mood
  selectedEventId: string;
  selectedEvent: StadiumEvent;
  events: StadiumEvent[];
  timeOfDay: TimeOfDay;

  // View & camera navigation
  viewMode: ViewMode;
  hoveredSectionId: string | null;
  hoveredPointer: { x: number; y: number } | null;
  selectedSectionId: string | null;
  selectedSeatId: string | null;
  hoveredSeatId: string | null;

  // Dynamic seat inventory (regenerated when event or bookedSeatIds changes)
  bookedSeatIdsByEvent: Record<string, string[]>;
  pricingBySeatId: Map<string, SeatPricingInfo>;
  sectionStats: Map<string, SectionStats>;

  // Basket & checkout
  basket: BasketItem[];
  lastConfirmation: BookingConfirmation | null;

  // UI overlays
  eventModalOpen: boolean;
  basketOpen: boolean;
  confirmationOpen: boolean;
  toast: ToastState | null;
  isFullscreen: boolean;
  sceneReady: boolean;

  // Trigger counter to replay overview camera reset smoothly
  cameraResetNonce: number;

  // Actions
  setSceneReady: (ready: boolean) => void;
  setFullscreen: (fs: boolean) => void;
  setEventModalOpen: (open: boolean) => void;
  setBasketOpen: (open: boolean) => void;
  setConfirmationOpen: (open: boolean) => void;
  setTimeOfDay: (mode: TimeOfDay) => void;
  toggleTimeOfDay: () => void;

  selectSport: (sport: Sport) => void;
  selectEvent: (eventId: string, closeModal?: boolean) => void;

  setHoveredSection: (sectionId: string | null, pointer?: { x: number; y: number } | null) => void;
  setHoveredSeat: (seatId: string | null) => void;
  selectSection: (sectionId: string) => void;
  selectSeat: (seatId: string) => void;
  stepAdjacentSeat: (delta: number) => void;

  goToOverview: () => void;
  goBack: () => void;

  addSelectedSeatToBasket: () => boolean;
  removeFromBasket: (seatId: string, eventId: string) => void;
  clearBasket: () => void;
  completeCheckout: (customerName: string, customerEmail: string) => BookingConfirmation | null;

  showToast: (message: string, tone?: 'success' | 'info' | 'warning') => void;
  clearToast: () => void;

  // Helpers
  getSeatRecord: (seatId: string) => SeatRecord | undefined;
  isSeatInBasket: (seatId: string, eventId?: string) => boolean;
  getBasketTotals: () => { subtotal: number; serviceFee: number; facilityFee: number; total: number };
}

const initialEvent = EVENTS[0];
const initialSeatMap = buildEventSeatMap(initialEvent, new Set());
let toastCounter = 0;

function getBookedSet(map: Record<string, string[]>, eventId: string): Set<string> {
  return new Set(map[eventId] ?? []);
}

export const useBookingStore = create<BookingStoreState>((set, get) => ({
  selectedEventId: initialEvent.id,
  selectedEvent: initialEvent,
  events: EVENTS,
  timeOfDay: 'night',

  viewMode: 'overview',
  hoveredSectionId: null,
  hoveredPointer: null,
  selectedSectionId: null,
  selectedSeatId: null,
  hoveredSeatId: null,

  bookedSeatIdsByEvent: {},
  pricingBySeatId: initialSeatMap.pricingBySeatId,
  sectionStats: initialSeatMap.sectionStats,

  basket: [],
  lastConfirmation: null,

  eventModalOpen: false,
  basketOpen: false,
  confirmationOpen: false,
  toast: null,
  isFullscreen: false,
  sceneReady: false,

  cameraResetNonce: 0,

  setSceneReady: (ready) => set({ sceneReady: ready }),
  setFullscreen: (fs) => set({ isFullscreen: fs }),
  setEventModalOpen: (open) => set({ eventModalOpen: open }),
  setBasketOpen: (open) => set({ basketOpen: open }),
  setConfirmationOpen: (open) => set({ confirmationOpen: open }),
  setTimeOfDay: (mode) => set({ timeOfDay: mode }),
  toggleTimeOfDay: () =>
    set((state) => ({ timeOfDay: state.timeOfDay === 'day' ? 'night' : 'day' })),

  selectSport: (sport) => {
    const { selectedEvent, events, selectEvent } = get();
    if (selectedEvent.sport === sport) return;
    const match = events.find((e) => e.sport === sport);
    if (match) selectEvent(match.id, false);
  },

  selectEvent: (eventId, closeModal = true) => {
    const { events, bookedSeatIdsByEvent, showToast, cameraResetNonce } = get();
    const nextEvent = events.find((e) => e.id === eventId);
    if (!nextEvent) return;

    const { pricingBySeatId, sectionStats } = buildEventSeatMap(
      nextEvent,
      getBookedSet(bookedSeatIdsByEvent, eventId),
    );

    set({
      selectedEventId: nextEvent.id,
      selectedEvent: nextEvent,
      pricingBySeatId,
      sectionStats,
      viewMode: 'overview',
      selectedSectionId: null,
      selectedSeatId: null,
      hoveredSectionId: null,
      hoveredSeatId: null,
      eventModalOpen: closeModal ? false : get().eventModalOpen,
      cameraResetNonce: cameraResetNonce + 1,
    });

    showToast(
      `Loaded ${nextEvent.sport === 'football' ? 'Football' : 'Cricket'}: ${nextEvent.homeTeam.shortName} vs ${nextEvent.awayTeam.shortName}`,
      'info',
    );
  },

  setHoveredSection: (sectionId, pointer = null) =>
    set({
      hoveredSectionId: sectionId,
      hoveredPointer: sectionId ? pointer : null,
    }),

  setHoveredSeat: (seatId) => set({ hoveredSeatId: seatId }),

  selectSection: (sectionId) => {
    set({
      viewMode: 'section',
      selectedSectionId: sectionId,
      selectedSeatId: null,
      hoveredSectionId: null,
      hoveredPointer: null,
      hoveredSeatId: null,
    });
  },

  selectSeat: (seatId) => {
    const { pricingBySeatId, showToast, isSeatInBasket } = get();
    const catalog = getStadiumCatalog();
    const seat = catalog.seatById.get(seatId);
    const info = pricingBySeatId.get(seatId);
    if (!seat || !info) return;

    if (info.availability === 'sold') {
      showToast(`Row ${seat.rowLabel}, Seat ${seat.seatNumber} is sold.`, 'warning');
      return;
    }
    if (info.availability === 'reserved' && !isSeatInBasket(seatId)) {
      showToast(`Row ${seat.rowLabel}, Seat ${seat.seatNumber} is currently held.`, 'warning');
      return;
    }

    set({
      viewMode: 'seat',
      selectedSectionId: seat.sectionId,
      selectedSeatId: seatId,
      hoveredSectionId: null,
      hoveredPointer: null,
    });
  },

  stepAdjacentSeat: (delta) => {
    const { selectedSeatId, selectedSectionId, pricingBySeatId } = get();
    if (!selectedSectionId) return;
    const catalog = getStadiumCatalog();
    const list = catalog.seatsBySection.get(selectedSectionId) ?? [];
    const currentIdx = list.findIndex((s) => s.id === selectedSeatId);
    if (currentIdx === -1) return;

    for (let step = 1; step <= list.length; step++) {
      const nextIdx = (currentIdx + delta * step + list.length * 10) % list.length;
      const candidate = list[nextIdx];
      const info = pricingBySeatId.get(candidate.id);
      if (info && info.availability === 'available') {
        set({ selectedSeatId: candidate.id });
        return;
      }
    }
  },

  goToOverview: () =>
    set((state) => ({
      viewMode: 'overview',
      selectedSectionId: null,
      selectedSeatId: null,
      hoveredSectionId: null,
      hoveredPointer: null,
      hoveredSeatId: null,
      cameraResetNonce: state.cameraResetNonce + 1,
    })),

  goBack: () => {
    const { viewMode, goToOverview } = get();
    if (viewMode === 'seat') {
      set({
        viewMode: 'section',
        selectedSeatId: null,
        hoveredSeatId: null,
      });
    } else if (viewMode === 'section') {
      goToOverview();
    }
  },

  addSelectedSeatToBasket: () => {
    const { selectedSeatId, selectedEvent, pricingBySeatId, basket, bookedSeatIdsByEvent, showToast } = get();
    if (!selectedSeatId) return false;

    const catalog = getStadiumCatalog();
    const seat = catalog.seatById.get(selectedSeatId);
    const info = pricingBySeatId.get(selectedSeatId);
    if (!seat || !info) return false;

    // Recheck duplicate in basket
    if (basket.some((item) => item.eventId === selectedEvent.id && item.seatId === seat.id)) {
      showToast(`Section ${seat.sectionNumber} • Row ${seat.rowLabel}, Seat ${seat.seatNumber} is already in your basket.`, 'warning');
      return false;
    }

    // Recheck live availability
    const bookedSet = getBookedSet(bookedSeatIdsByEvent, selectedEvent.id);
    if (info.availability !== 'available' || bookedSet.has(seat.id)) {
      showToast('Sorry, this seat is no longer available.', 'warning');
      return false;
    }

    const item: BasketItem = {
      ticketId: `tkt-${selectedEvent.id}-${seat.id}`,
      eventId: selectedEvent.id,
      sport: selectedEvent.sport,
      matchTitle: `${selectedEvent.homeTeam.name} vs ${selectedEvent.awayTeam.name}`,
      competition: selectedEvent.competition,
      matchDate: selectedEvent.date,
      matchTime: selectedEvent.time,
      seatId: seat.id,
      sectionId: seat.sectionId,
      sectionNumber: seat.sectionNumber,
      stand: seat.stand,
      tier: seat.tier,
      row: seat.row,
      rowLabel: seat.rowLabel,
      seatNumber: seat.seatNumber,
      category: info.category,
      price: info.price,
    };

    set({ basket: [...basket, item] });
    showToast(`Added Sec ${seat.sectionNumber} • Row ${seat.rowLabel}, Seat ${seat.seatNumber} to basket`, 'success');
    return true;
  },

  removeFromBasket: (seatId, eventId) => {
    const { basket, showToast } = get();
    set({ basket: basket.filter((b) => !(b.seatId === seatId && b.eventId === eventId)) });
    showToast('Seat removed from basket.', 'info');
  },

  clearBasket: () => set({ basket: [] }),

  completeCheckout: (customerName, customerEmail) => {
    const { basket, bookedSeatIdsByEvent, selectedEvent, getBasketTotals } = get();
    if (basket.length === 0) return null;

    const totals = getBasketTotals();
    const updatedBooked: Record<string, string[]> = { ...bookedSeatIdsByEvent };

    for (const item of basket) {
      const existing = new Set(updatedBooked[item.eventId] ?? []);
      existing.add(item.seatId);
      updatedBooked[item.eventId] = Array.from(existing);
    }

    const { pricingBySeatId, sectionStats } = buildEventSeatMap(
      selectedEvent,
      getBookedSet(updatedBooked, selectedEvent.id),
    );

    const refSuffix = Math.floor(100000 + Math.random() * 899999);
    const confirmation: BookingConfirmation = {
      reference: `NLP-${selectedEvent.sport === 'football' ? 'FB' : 'CR'}-${refSuffix}`,
      bookedAt: new Date().toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      customerName: customerName.trim() || 'Guest Supporter',
      customerEmail: customerEmail.trim() || 'tickets@northlightpark.example',
      items: [...basket],
      ...totals,
    };

    set({
      bookedSeatIdsByEvent: updatedBooked,
      pricingBySeatId,
      sectionStats,
      basket: [],
      basketOpen: false,
      lastConfirmation: confirmation,
      confirmationOpen: true,
      selectedSeatId: null,
      viewMode: 'overview',
    });

    return confirmation;
  },

  showToast: (message, tone = 'info') => {
    toastCounter += 1;
    const id = toastCounter;
    set({ toast: { id, message, tone } });
    window.setTimeout(() => {
      if (get().toast?.id === id) {
        set({ toast: null });
      }
    }, 3400);
  },

  clearToast: () => set({ toast: null }),

  getSeatRecord: (seatId) => getStadiumCatalog().seatById.get(seatId),

  isSeatInBasket: (seatId, eventId) => {
    const targetEvent = eventId ?? get().selectedEventId;
    return get().basket.some((b) => b.seatId === seatId && b.eventId === targetEvent);
  },

  getBasketTotals: () => {
    const { basket } = get();
    const subtotal = basket.reduce((acc, item) => acc + item.price, 0);
    const serviceFee = Number((subtotal * TICKET_CONFIG.serviceFeeRate).toFixed(2));
    const facilityFee = Number((basket.length * TICKET_CONFIG.facilityFeePerTicket).toFixed(2));
    const total = Number((subtotal + serviceFee + facilityFee).toFixed(2));
    return { subtotal, serviceFee, facilityFee, total };
  },
}));
