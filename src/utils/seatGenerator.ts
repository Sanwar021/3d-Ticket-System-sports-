import eventsRaw from '../data/events.json';
import ticketsRaw from '../data/tickets.json';
import type {
  SeatAvailability,
  SeatPricingInfo,
  SeatRecord,
  SectionStats,
  StadiumEvent,
  TicketDataConfig,
} from '../types/stadium';
import { STADIUM_CONFIG, getRowElevation, getRowLabel, sampleArcUniform, sampleBowl } from './stadiumMath';

export const EVENTS = eventsRaw as StadiumEvent[];
export const TICKET_CONFIG = ticketsRaw as TicketDataConfig;

/**
 * Clean 5x7 pixel font for crisp white-seat "NORTHLIGHT" mosaic across North Upper Stand.
 */
const PIXEL_FONT: Record<string, string[]> = {
  N: [
    '10001',
    '11001',
    '10101',
    '10011',
    '10001',
    '10001',
    '10001',
  ],
  O: [
    '01110',
    '10001',
    '10001',
    '10001',
    '10001',
    '10001',
    '01110',
  ],
  R: [
    '11110',
    '10001',
    '10001',
    '11110',
    '10100',
    '10010',
    '10001',
  ],
  T: [
    '11111',
    '00100',
    '00100',
    '00100',
    '00100',
    '00100',
    '00100',
  ],
  H: [
    '10001',
    '10001',
    '10001',
    '11111',
    '10001',
    '10001',
    '10001',
  ],
  L: [
    '10000',
    '10000',
    '10000',
    '10000',
    '10000',
    '10000',
    '11111',
  ],
  I: [
    '01110',
    '00100',
    '00100',
    '00100',
    '00100',
    '00100',
    '01110',
  ],
  G: [
    '01111',
    '10000',
    '10000',
    '10111',
    '10001',
    '10001',
    '01110',
  ],
};

function buildWordBitmap(word: string, spacing = 2): string[] {
  const rows = Array.from({ length: 7 }, () => '');
  for (let i = 0; i < word.length; i++) {
    const ch = word[i];
    const glyph = PIXEL_FONT[ch];
    if (!glyph) continue;
    for (let r = 0; r < 7; r++) {
      rows[r] += glyph[r] + (i < word.length - 1 ? '0'.repeat(spacing) : '');
    }
  }
  return rows;
}

const NORTHLIGHT_BITMAP = buildWordBitmap('NORTHLIGHT', 2); // 10*5 + 9*2 = 68 cols x 7 rows
const NORTHLIGHT_WIDTH = NORTHLIGHT_BITMAP[0].length;

/**
 * Deterministic fast hash for repeatable event seating availability.
 */
function hashSeed(str: string, seed: number): number {
  let h = 2166136261 ^ seed;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10000) / 10000;
}

export interface StadiumCatalog {
  seats: SeatRecord[];
  seatById: Map<string, SeatRecord>;
  seatsBySection: Map<string, SeatRecord[]>;
}

let cachedCatalog: StadiumCatalog | null = null;

/**
 * Generates all ~10,000+ physical instanced seats once and caches them deterministically.
 * Every seat is mapped cleanly to its section, row, seat number, and world transform.
 */
export function getStadiumCatalog(): StadiumCatalog {
  if (cachedCatalog) return cachedCatalog;

  const seats: SeatRecord[] = [];
  const seatById = new Map<string, SeatRecord>();
  const seatsBySection = new Map<string, SeatRecord[]>();

  // Precompute global column map for North Upper Stand (201 -> 202 -> 203) to paint "NORTHLIGHT"
  const northUpperOrder = ['sec-201', 'sec-202', 'sec-203'];
  const northUpperOffsets: Record<string, number> = {};
  let totalNorthCols = 0;
  for (const id of northUpperOrder) {
    const def = STADIUM_CONFIG.sections.find((s) => s.id === id);
    if (def) {
      northUpperOffsets[id] = totalNorthCols;
      totalNorthCols += def.seatsPerRow;
    }
  }
  const wordStartCol = Math.floor((totalNorthCols - NORTHLIGHT_WIDTH) / 2);

  let instanceIndex = 0;

  for (const section of STADIUM_CONFIG.sections) {
    const sectionList: SeatRecord[] = [];
    const isVip = section.tier === 'Club VIP';

    for (let r = 0; r < section.rows; r++) {
      const { d, y } = getRowElevation(section.tier, r);
      const pts = sampleArcUniform(section.angleStart, section.angleEnd, section.seatsPerRow, d);
      const rowLabel = getRowLabel(r);

      for (let s = 0; s < section.seatsPerRow; s++) {
        const pt = pts[s];
        const seatNumber = s + 1;
        const id = `${section.id}-r${r + 1}-s${seatNumber}`;

        let isWhiteAccent = false;

        // Paint crisp white "NORTHLIGHT" lettering across North Upper Stand (rows 3..9 from bottom)
        // Note: from South camera looking North, upper rows are at the top of the stand.
        // Bitmap row 0 is top of letters => maps to higher stadium row index (r = 9 -> bitmapRow = 0).
        if (section.id in northUpperOffsets) {
          const globalCol = northUpperOffsets[section.id] + s;
          const bCol = globalCol - wordStartCol;
          const bRow = 9 - r; // r = 9 is top of letter, r = 3 is bottom of letter
          if (bRow >= 0 && bRow < 7 && bCol >= 0 && bCol < NORTHLIGHT_WIDTH) {
            isWhiteAccent = NORTHLIGHT_BITMAP[bRow][bCol] === '1';
          }
        }

        // Subtle crisp white architectural chevron stripe on South Upper center stand for symmetry
        if (section.id === 'sec-208' && (r === 5 || r === 6) && s >= 6 && s <= section.seatsPerRow - 7) {
          isWhiteAccent = true;
        }
        if ((section.id === 'sec-207' || section.id === 'sec-209') && r === 5 && s >= 4 && s <= section.seatsPerRow - 5) {
          isWhiteAccent = true;
        }

        // Crisp white rim row along top-most row of East/West End upper stands
        if ((section.id === 'sec-205' || section.id === 'sec-211') && (r === 6 || r === 7) && s % 2 === 0 && s > 6 && s < section.seatsPerRow - 7) {
          isWhiteAccent = true;
        }

        const seat: SeatRecord = {
          id,
          instanceIndex,
          sectionId: section.id,
          sectionNumber: section.number,
          stand: section.stand,
          tier: section.tier,
          row: r + 1,
          rowLabel,
          seatNumber,
          isWhiteAccent,
          isVip,
          x: pt.x,
          y,
          z: pt.z,
          nx: pt.nx,
          nz: pt.nz,
          yaw: pt.yaw,
        };

        seats.push(seat);
        seatById.set(id, seat);
        sectionList.push(seat);
        instanceIndex++;
      }
    }

    seatsBySection.set(section.id, sectionList);
  }

  cachedCatalog = { seats, seatById, seatsBySection };
  return cachedCatalog;
}

/**
 * Generates deterministic pricing & availability map for a given event,
 * respecting spotlight tickets from tickets.json and any seats already booked in this session.
 */
export function buildEventSeatMap(
  event: StadiumEvent,
  bookedSeatIds: Set<string>,
): {
  pricingBySeatId: Map<string, SeatPricingInfo>;
  sectionStats: Map<string, SectionStats>;
} {
  const catalog = getStadiumCatalog();
  const pricingBySeatId = new Map<string, SeatPricingInfo>();
  const sectionStats = new Map<string, SectionStats>();

  const spotlightLookup = new Map(
    TICKET_CONFIG.spotlightTickets
      .filter((t) => t.eventId === event.id)
      .map((t) => [`${t.sectionId}-r${t.row}-s${t.seatNumber}`, t]),
  );

  for (const section of STADIUM_CONFIG.sections) {
    const seats = catalog.seatsBySection.get(section.id) ?? [];
    const basePrice = event.sport === 'football' ? section.basePriceFootball : section.basePriceCricket;

    let availableSeats = 0;
    let soldSeats = 0;
    let reservedSeats = 0;
    let minPrice = Infinity;
    let maxPrice = 0;

    for (const seat of seats) {
      const spotlight = spotlightLookup.get(seat.id);

      // Slight row-based premium (front rows slightly higher in lower/VIP, mid rows in upper)
      const rowNorm = (seat.row - 1) / Math.max(1, section.rows - 1);
      let rowFactor = 1.0;
      if (section.tier === 'Lower Tier') {
        rowFactor = 1.12 - rowNorm * 0.16;
      } else if (section.tier === 'Club VIP') {
        rowFactor = 1.06 - rowNorm * 0.08;
      } else {
        rowFactor = 1.06 - Math.abs(rowNorm - 0.35) * 0.14;
      }

      const rawPrice = spotlight
        ? spotlight.price
        : Math.round((basePrice * event.priceMultiplier * rowFactor) / 1) * 1;

      let availability: SeatAvailability = 'available';
      if (bookedSeatIds.has(seat.id)) {
        availability = 'sold';
      } else if (spotlight) {
        availability = spotlight.availability;
      } else {
        // Organic clustered availability so sections look authentic
        const cluster = hashSeed(`${section.id}-r${seat.row}-c${Math.floor(seat.seatNumber / 4)}`, event.availabilitySeed);
        const fine = hashSeed(seat.id, event.availabilitySeed + 17);
        const score = cluster * 0.65 + fine * 0.35;
        if (score < event.soldRatio) {
          availability = 'sold';
        } else if (score < event.soldRatio + 0.045) {
          availability = 'reserved';
        } else {
          availability = 'available';
        }
      }

      // Guarantee front-center showcase seats stay invitingly available unless user booked them
      if (!bookedSeatIds.has(seat.id) && (seat.sectionId === 'sec-108' || seat.sectionId === 'sec-102' || seat.sectionId === 'sec-c03') && seat.row >= 2 && seat.row <= 6 && seat.seatNumber >= 14 && seat.seatNumber <= 22) {
        if ((seat.seatNumber + seat.row) % 5 !== 0) {
          availability = 'available';
        }
      }

      pricingBySeatId.set(seat.id, {
        seatId: seat.id,
        eventId: event.id,
        sectionId: section.id,
        category: section.category,
        price: rawPrice,
        availability,
      });

      if (availability === 'available') {
        availableSeats++;
        if (rawPrice < minPrice) minPrice = rawPrice;
        if (rawPrice > maxPrice) maxPrice = rawPrice;
      } else if (availability === 'sold') {
        soldSeats++;
      } else {
        reservedSeats++;
      }
    }

    const midAngle = (section.angleStart + section.angleEnd) * 0.5;
    const midRow = getRowElevation(section.tier, Math.floor(section.rows * 0.5));
    const centerPt = sampleBowl(midAngle, midRow.d);

    sectionStats.set(section.id, {
      section,
      totalSeats: seats.length,
      availableSeats,
      soldSeats,
      reservedSeats,
      startingPrice: minPrice === Infinity ? Math.round(basePrice * event.priceMultiplier) : minPrice,
      maxPrice: maxPrice === 0 ? Math.round(basePrice * event.priceMultiplier) : maxPrice,
      centerX: centerPt.x,
      centerY: midRow.y,
      centerZ: centerPt.z,
      normalX: centerPt.nx,
      normalZ: centerPt.nz,
      angleMid: midAngle,
    });
  }

  return { pricingBySeatId, sectionStats };
}
