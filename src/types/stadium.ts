export type Sport = 'football' | 'cricket';

export type TimeOfDay = 'day' | 'night';

export type StandName = 'North Stand' | 'East Stand' | 'South Stand' | 'West Stand';

export type TierName = 'Lower Tier' | 'Club VIP' | 'Upper Tier';

export type TicketCategory =
  | 'Standard Upper'
  | 'Corner Lower'
  | 'Behind Goal / End'
  | 'Sideline / Wing'
  | 'Centerline Premium'
  | 'VIP Club Hospitality';

export type SeatAvailability = 'available' | 'sold' | 'reserved';

export type ViewMode = 'overview' | 'section' | 'seat';

export interface TeamInfo {
  name: string;
  shortName: string;
  code: string;
  primaryColor: string;
  accentColor: string;
}

export interface StadiumEvent {
  id: string;
  sport: Sport;
  stadiumId: string;
  competition: string;
  round: string;
  date: string;
  time: string;
  gatesOpen: string;
  homeTeam: TeamInfo;
  awayTeam: TeamInfo;
  tagline: string;
  ribbonMessages: string[];
  availabilitySeed: number;
  soldRatio: number;
  priceMultiplier: number;
}

export interface SectionDefinition {
  id: string;
  number: string;
  name: string;
  stand: StandName;
  tier: TierName;
  category: TicketCategory;
  /** Angular range in radians [start, end] around the superellipse bowl */
  angleStart: number;
  angleEnd: number;
  /** Rows in this section */
  rows: number;
  /** Seats per row */
  seatsPerRow: number;
  /** Optional description for hover tooltip */
  viewNote: string;
  /** Base price in USD per sport */
  basePriceFootball: number;
  basePriceCricket: number;
}

export interface StadiumConfig {
  id: string;
  name: string;
  city: string;
  country: string;
  capacityDisplay: string;
  bowl: {
    rx: number;
    rz: number;
    exponent: number;
    lowerStartY: number;
    lowerRowRise: number;
    lowerRowRun: number;
    lowerRows: number;
    ribbonOffsetD: number;
    ribbonBottomY: number;
    ribbonHeight: number;
    clubStartD: number;
    clubStartY: number;
    clubRows: number;
    clubRowRise: number;
    clubRowRun: number;
    upperStartD: number;
    upperStartY: number;
    upperRows: number;
    upperRowRise: number;
    upperRowRun: number;
    outerShellD: number;
    roofHeightOuter: number;
    roofHeightInner: number;
    roofInnerD: number;
  };
  sections: SectionDefinition[];
}

export interface TicketPricingRule {
  category: TicketCategory;
  label: string;
  footballPrice: number;
  cricketPrice: number;
  perks: string[];
  accentColor: string;
}

export interface TicketDataConfig {
  currency: string;
  currencySymbol: string;
  serviceFeeRate: number;
  facilityFeePerTicket: number;
  categories: TicketPricingRule[];
  spotlightTickets: Array<{
    ticketId: string;
    eventId: string;
    sectionId: string;
    row: number;
    seatNumber: number;
    category: TicketCategory;
    price: number;
    availability: SeatAvailability;
  }>;
}

export interface SeatRecord {
  id: string;
  /** Index inside the InstancedMesh buffer */
  instanceIndex: number;
  sectionId: string;
  sectionNumber: string;
  stand: StandName;
  tier: TierName;
  row: number;
  rowLabel: string;
  seatNumber: number;
  /** Whether seat is physically rendered white to form NORTHLIGHT lettering or accents */
  isWhiteAccent: boolean;
  isVip: boolean;
  /** World coordinates of the seat center */
  x: number;
  y: number;
  z: number;
  /** Outward/inward unit normal toward pitch */
  nx: number;
  nz: number;
  /** Yaw rotation around Y axis so chair faces pitch */
  yaw: number;
}

export interface SeatPricingInfo {
  seatId: string;
  eventId: string;
  sectionId: string;
  category: TicketCategory;
  price: number;
  availability: SeatAvailability;
}

export interface BasketItem {
  ticketId: string;
  eventId: string;
  sport: Sport;
  matchTitle: string;
  competition: string;
  matchDate: string;
  matchTime: string;
  seatId: string;
  sectionId: string;
  sectionNumber: string;
  stand: StandName;
  tier: TierName;
  row: number;
  rowLabel: string;
  seatNumber: number;
  category: TicketCategory;
  price: number;
}

export interface SectionStats {
  section: SectionDefinition;
  totalSeats: number;
  availableSeats: number;
  soldSeats: number;
  reservedSeats: number;
  startingPrice: number;
  maxPrice: number;
  /** World position of section centroid for hover highlight / camera flight */
  centerX: number;
  centerY: number;
  centerZ: number;
  normalX: number;
  normalZ: number;
  angleMid: number;
}

export interface BookingConfirmation {
  reference: string;
  bookedAt: string;
  customerName: string;
  customerEmail: string;
  items: BasketItem[];
  subtotal: number;
  serviceFee: number;
  facilityFee: number;
  total: number;
}
