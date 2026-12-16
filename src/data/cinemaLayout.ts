export type SeatStatus = 'available' | 'occupied';
export type BookingStage = 'zone' | 'seat' | 'pov' | 'checkout' | 'ticket';
export type ZoneId = 'front' | 'rear';
export type LeatherTheme = 'black' | 'burgundy';
export type TicketCategory = 'full' | 'student';

export interface CinemaZone {
  id: ZoneId;
  name: string;
  englishTag: string;
  rows: readonly string[];
  rowIndices: readonly number[];
  rowRangeLabel: string;
  price: number;
  tagline: string;
  recommended?: boolean;
  seatCameraPosition: [number, number, number];
  seatCameraTarget: [number, number, number];
  defaultSeatId: string;
}

export interface SeatData {
  id: string; // e.g. "G-7"
  index: number; // 0..119
  rowLabel: string; // "A".."J"
  rowIndex: number; // 0..9
  seatNumber: number; // 1..12
  zoneId: ZoneId;
  zoneName: string;
  price: number;
  x: number;
  floorY: number;
  z: number;
  rotationY: number;
  eyePosition: [number, number, number];
  lookAtPosition: [number, number, number];
  status: SeatStatus;
  viewNote: string;
}

export interface ShowtimeOption {
  id: string;
  time: string;
  format: string;
}

export interface ConcessionItem {
  id: string;
  name: string;
  description: string;
  price: number;
}

export interface PurchasedOrder {
  pnrCode: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  showtime: ShowtimeOption;
  seats: Array<{
    seat: SeatData;
    category: TicketCategory;
    finalPrice: number;
  }>;
  concessions: Array<{
    item: ConcessionItem;
    qty: number;
  }>;
  discountCode: string | null;
  discountAmount: number;
  serviceFee: number;
  totalPaid: number;
  purchasedAt: string;
}

export const ROWS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'] as const;
export const SEATS_PER_ROW = 12;
export const MAX_SEATS_PER_ORDER = 6;
export const STUDENT_DISCOUNT_RATE = 0.2;

export const SHOWTIME_INFO = {
  venue: 'SALON 1 — IMAX VIP',
  movieTitle: 'SINTEL — IMAX ÖZEL GÖSTERİM',
  dateLabel: 'Bugün',
  serviceFeePerTicket: 15,
} as const;

export const SHOWTIME_OPTIONS: readonly ShowtimeOption[] = [
  { id: 's1', time: '17:45', format: 'IMAX • Altyazılı' },
  { id: 's2', time: '20:30', format: 'IMAX • Dolby Atmos' },
  { id: 's3', time: '23:00', format: 'IMAX • Gece Seansı' },
] as const;

export const CONCESSIONS: readonly ConcessionItem[] = [
  {
    id: 'popcorn-combo',
    name: 'Büyük Boy Mısır + İçecek',
    description: 'Taze tereyağlı mısır ve 500ml soğuk içecek',
    price: 165,
  },
  {
    id: 'imax-duo',
    name: 'İkili IMAX Menü',
    description: 'Mega boy mısır, 2 adet içecek ve nachos soslu',
    price: 290,
  },
] as const;

export const PROMO_CODES: Record<string, { rate: number; label: string }> = {
  IMAX10: { rate: 0.1, label: '%10 IMAX İndirimi' },
  BILET20: { rate: 0.2, label: '%20 Hoş Geldin İndirimi' },
};

export const AUDITORIUM = {
  roomWidth: 15.6,
  roomFrontZ: -9.8,
  roomBackZ: 9.8,
  ceilingY: 11.8,

  screenWidth: 13.6,
  screenHeight: 6.4,
  screenBottomY: 1.45,
  screenCenterY: 1.45 + 6.4 / 2,
  screenApexZ: -8.8,
  screenCurveRadius: 32.0,

  firstRowZ: -3.2,
  rowDepth: 1.24,
  rowStepY: 0.36,
  seatPitch: 0.84,

  leftStairX: -5.95,
  rightStairX: 5.95,
  stairWidth: 1.35,

  eyeHeightAboveFloor: 1.18,
  eyeForwardOffset: -0.06,
} as const;

export const TOP_DOWN_CAMERA = {
  position: [0.0, 10.5, -6.9] as [number, number, number],
  target: [0.0, 1.75, 2.7] as [number, number, number],
};

export const CINEMA_ZONES: readonly CinemaZone[] = [
  {
    id: 'front',
    name: 'Ön Bölüm',
    englishTag: 'ÖN BÖLÜM',
    rows: ['A', 'B', 'C', 'D', 'E'],
    rowIndices: [0, 1, 2, 3, 4],
    rowRangeLabel: 'Sıra A – E',
    price: 280,
    tagline: 'Perdeye yakın, tüm görüş alanını saran sinematik deneyim',
    seatCameraPosition: [-5.8, 3.4, -5.8],
    seatCameraTarget: [0.3, 1.0, -0.4],
    defaultSeatId: 'D-6',
  },
  {
    id: 'rear',
    name: 'Arka & VIP Bölüm',
    englishTag: 'ARKA VIP BÖLÜM',
    rows: ['F', 'G', 'H', 'I', 'J'],
    rowIndices: [5, 6, 7, 8, 9],
    rowRangeLabel: 'Sıra F – J',
    price: 360,
    tagline: 'İdeal odak noktası, yüksek panoramik perde hakimiyeti',
    recommended: true,
    seatCameraPosition: [-5.9, 5.2, -0.8],
    seatCameraTarget: [0.3, 2.6, 5.2],
    defaultSeatId: 'G-7',
  },
] as const;

export const ZONE_BY_ID: Record<ZoneId, CinemaZone> = {
  front: CINEMA_ZONES[0],
  rear: CINEMA_ZONES[1],
};

// Initial pre-populated occupied seats (20 / 120)
export const INITIAL_OCCUPIED_SEAT_IDS = new Set<string>([
  'B-5', 'B-6',
  'C-8', 'C-9',
  'D-3', 'D-4', 'D-9',
  'E-5', 'E-6', 'E-7',
  'F-4', 'F-5', 'F-10', 'F-11',
  'G-5', 'G-6',
  'H-7', 'H-8',
  'I-6', 'I-7',
]);

export const DEFAULT_SEAT_ID = 'G-7';

function getViewNote(rowIndex: number, seatNumber: number): string {
  const isEdge = seatNumber <= 2 || seatNumber >= SEATS_PER_ROW - 1;
  if (rowIndex <= 1) {
    return isEdge
      ? 'Perdeye çok yakın, keskin yan açı'
      : 'Perdeye çok yakın, devasa geniş açı';
  }
  if (rowIndex <= 4) {
    return isEdge
      ? 'Ön-orta yan açıdan izleme'
      : 'Ön-orta konum, perdeyi yakından sarar';
  }
  if (rowIndex <= 7) {
    return isEdge
      ? 'Yüksek yan açı, rahat perde mesafesi'
      : 'İdeal odak noktası, kusursuz ses ve görüntü dengesi';
  }
  return isEdge
    ? 'Üst arka yan konum, panoramik salon açısı'
    : 'Üst sıra, göz hizasına yakın tam perde hakimiyeti';
}

export function buildCinemaSeats(): SeatData[] {
  const seats: SeatData[] = [];
  let index = 0;

  for (let rowIndex = 0; rowIndex < ROWS.length; rowIndex++) {
    const rowLabel = ROWS[rowIndex];
    const floorY = rowIndex * AUDITORIUM.rowStepY;
    const z = AUDITORIUM.firstRowZ + rowIndex * AUDITORIUM.rowDepth;
    const zone = rowIndex <= 4 ? ZONE_BY_ID.front : ZONE_BY_ID.rear;

    for (let seatNumber = 1; seatNumber <= SEATS_PER_ROW; seatNumber++) {
      const id = `${rowLabel}-${seatNumber}`;
      const x = (seatNumber - (SEATS_PER_ROW + 1) / 2) * AUDITORIUM.seatPitch;

      let rotationY = 0;
      if (seatNumber <= 2) rotationY = -0.06;
      else if (seatNumber >= SEATS_PER_ROW - 1) rotationY = 0.06;

      const eyePosition: [number, number, number] = [
        x,
        floorY + AUDITORIUM.eyeHeightAboveFloor,
        z + AUDITORIUM.eyeForwardOffset,
      ];

      const lookAtPosition: [number, number, number] = [
        x * 0.06,
        AUDITORIUM.screenCenterY - 0.15,
        AUDITORIUM.screenApexZ,
      ];

      const status: SeatStatus = INITIAL_OCCUPIED_SEAT_IDS.has(id)
        ? 'occupied'
        : 'available';

      seats.push({
        id,
        index,
        rowLabel,
        rowIndex,
        seatNumber,
        zoneId: zone.id,
        zoneName: zone.name,
        price: zone.price,
        x,
        floorY,
        z,
        rotationY,
        eyePosition,
        lookAtPosition,
        status,
        viewNote: getViewNote(rowIndex, seatNumber),
      });

      index++;
    }
  }

  return seats;
}

export const CINEMA_SEATS: SeatData[] = buildCinemaSeats();
export const SEAT_BY_ID: Record<string, SeatData> = Object.fromEntries(
  CINEMA_SEATS.map((s) => [s.id, s])
);
