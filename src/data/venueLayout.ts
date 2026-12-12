export type SeatStatus = 'available' | 'occupied';
export type ViewMode = 'overview' | 'pov';
export type VenueTier = 'orchestra' | 'balcony';

export interface SeatData {
  id: string; // e.g. "E-9" or "K-6"
  index: number; // 0..175 for InstancedMesh
  tier: VenueTier;
  tierLabel: string; // "Alt Salon" | "Balkon"
  rowLabel: string; // "A".."H" or "K".."N"
  rowIndex: number; // 0..7 for orchestra, 0..3 for balcony
  globalRowIndex: number; // 0..11 for keyboard navigation
  seatNumber: number; // 1..16 (orchestra) or 1..12 (balcony)
  seatsInRow: number;
  block: 'left' | 'center' | 'right';
  x: number;
  floorY: number;
  z: number;
  rotationY: number;
  eyePosition: [number, number, number];
  lookAtPosition: [number, number, number];
  status: SeatStatus;
  viewNote: string;
  sectionLabel: string;
}

export const ORCHESTRA_ROWS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'] as const;
export const BALCONY_ROWS = ['K', 'L', 'M', 'N'] as const;
export const ALL_ROWS = [...ORCHESTRA_ROWS, ...BALCONY_ROWS] as const;

export const ORCHESTRA_SEATS_PER_ROW = 16;
export const BALCONY_SEATS_PER_ROW = 12;

// Parametric Bright Concert & Performance Hall dimensions (1 unit ≈ 1 meter)
export const VENUE = {
  roomWidth: 20.4,
  roomFrontZ: -13.0,
  roomBackZ: 12.2,
  ceilingY: 12.2,

  // Main Stage
  stageWidth: 15.6,
  stageDepth: 6.2,
  stageHeight: 1.05,
  stageBackZ: -11.9,
  stageFrontZ: -5.7,
  stageThrustRadius: 7.8,
  stageFocalY: 2.35,
  stageFocalZ: -8.0,

  // Alt Salon (Main Tier: A-H)
  orchestraFirstRowZ: -2.35,
  orchestraRowDepth: 1.08,
  orchestraRowStepY: 0.22,

  // Balkon (Upper Tier: K-N)
  balconyEdgeZ: 5.1,
  balconyRailingZ: 5.2,
  balconyFirstRowZ: 5.95,
  balconyRowDepth: 1.12,
  balconyBaseY: 4.65,
  balconyRowStepY: 0.46,
  balconyWidth: 15.2,
  balconySoffitThickness: 0.42,
  balconyGlassHeight: 0.66,
  balconyCurbHeight: 0.1,

  // Seating horizontal spacing
  seatPitch: 0.68,
  aisleExtraGap: 1.12,
  leftAisleX: -3.28,
  rightAisleX: 3.28,
  aisleWidth: 1.12,

  // Eye level above tier floor
  eyeHeightAboveFloor: 1.16,
  eyeForwardOffset: -0.1,
} as const;

export const OVERVIEW_CAMERA = {
  position: [8.0, 9.3, 9.5] as [number, number, number],
  target: [-1.1, 2.4, -2.2] as [number, number, number],
};

// Realistic ~20% occupied seats (35 / 176), clustered naturally in pairs & trios
const OCCUPIED_SEAT_IDS = new Set<string>([
  // Alt Salon (26 occupied)
  'A-7', 'A-8',
  'B-5', 'B-6', 'B-11', 'B-12',
  'C-8', 'C-9', 'C-10',
  'D-3', 'D-4', 'D-7', 'D-8', 'D-13',
  'E-5', 'E-6', 'E-11', 'E-12',
  'F-7', 'F-8', 'F-9', 'F-14', 'F-15',
  'G-6', 'G-7',
  'H-10',
  // Balkon (9 occupied)
  'K-5', 'K-6', 'K-9',
  'L-4', 'L-7', 'L-8',
  'M-6', 'M-7',
  'N-5',
]);

export const DEFAULT_SEAT_ID = 'E-9';

function getOrchestraSeatX(seatNumber: number): {
  x: number;
  block: 'left' | 'center' | 'right';
} {
  const pitch = VENUE.seatPitch;
  const gap = VENUE.aisleExtraGap;

  // Center block: seats 5..12 (8 seats centered around X = 0)
  if (seatNumber >= 5 && seatNumber <= 12) {
    return { x: (seatNumber - 8.5) * pitch, block: 'center' };
  }

  // Left block: seats 1..4
  if (seatNumber <= 4) {
    const seat5X = -3.5 * pitch;
    const stepsLeft = 5 - seatNumber;
    return { x: seat5X - gap - stepsLeft * pitch, block: 'left' };
  }

  // Right block: seats 13..16
  const seat12X = 3.5 * pitch;
  const stepsRight = seatNumber - 12;
  return { x: seat12X + gap + stepsRight * pitch, block: 'right' };
}

function getBalconySeatX(seatNumber: number): {
  x: number;
  block: 'left' | 'center' | 'right';
} {
  const pitch = VENUE.seatPitch;
  const gap = VENUE.aisleExtraGap;

  // Center block: seats 3..10 (8 seats aligned vertically with Alt Salon 5..12)
  if (seatNumber >= 3 && seatNumber <= 10) {
    return { x: (seatNumber - 6.5) * pitch, block: 'center' };
  }

  // Left block: seats 1..2 (aligned with Alt Salon 3..4)
  if (seatNumber <= 2) {
    const seat3X = -3.5 * pitch;
    const stepsLeft = 3 - seatNumber;
    return { x: seat3X - gap - stepsLeft * pitch, block: 'left' };
  }

  // Right block: seats 11..12 (aligned with Alt Salon 13..14)
  const seat10X = 3.5 * pitch;
  const stepsRight = seatNumber - 10;
  return { x: seat10X + gap + stepsRight * pitch, block: 'right' };
}

function getSightlineInfo(
  tier: VenueTier,
  rowIndex: number,
  seatNumber: number,
  block: 'left' | 'center' | 'right'
): { viewNote: string; sectionLabel: string } {
  const isSide = block === 'left' || block === 'right';

  if (tier === 'balcony') {
    if (rowIndex === 0) {
      if (isSide) {
        return {
          viewNote: 'Balkon ön yan sıra, cam korkuluk arkası açılı görünüm',
          sectionLabel: 'Balkon Ön Yan',
        };
      }
      return {
        viewNote: 'Balkon ön sıra, geniş sahne açısı',
        sectionLabel: 'Balkon Ön',
      };
    }

    if (isSide) {
      return {
        viewNote: 'Üst teras yan açıdan geniş salon ve sahne görünümü',
        sectionLabel: 'Balkon Yan',
      };
    }

    return {
      viewNote: 'Yüksek konumdan tüm sahneye hakim panoramik görüş',
      sectionLabel: 'Üst Teras',
    };
  }

  // Alt Salon (Orchestra: rows 0..7 -> A..H)
  if (rowIndex <= 1) {
    if (isSide) {
      return {
        viewNote: 'Sahneye çok yakın, belirgin yan açı',
        sectionLabel: 'Ön Yan',
      };
    }
    return {
      viewNote: 'Sahneye çok yakın, ön sıra',
      sectionLabel: 'Ön Sıra',
    };
  }

  if (rowIndex <= 5) {
    // Rows C..F
    const isCoreCenter = seatNumber >= 6 && seatNumber <= 11;
    if (isCoreCenter) {
      return {
        viewNote: 'Sahneye hakim orta odak noktası',
        sectionLabel: 'İdeal Bölge',
      };
    }
    if (!isSide) {
      return {
        viewNote: 'Dengeli mesafe, koridora kolay erişim',
        sectionLabel: 'Orta Koridor',
      };
    }
    return {
      viewNote: 'Yan açıdan sahne görünümü',
      sectionLabel: 'Alt Salon Yan',
    };
  }

  // Rows G..H (rear orchestra)
  if (isSide) {
    return {
      viewNote: 'Yan açıdan dengeli sahne ve salon görüşü',
      sectionLabel: 'Arka Yan',
    };
  }
  return {
    viewNote: 'Geniş akustik alan, sahnenin tamamını gören orta konum',
    sectionLabel: 'Alt Salon Arka',
  };
}

export function buildVenueSeats(): SeatData[] {
  const seats: SeatData[] = [];
  let index = 0;

  // 1. Alt Salon (Main Tier: 8 rows x 16 seats = 128)
  for (let rowIndex = 0; rowIndex < ORCHESTRA_ROWS.length; rowIndex++) {
    const rowLabel = ORCHESTRA_ROWS[rowIndex];
    const floorY = rowIndex * VENUE.orchestraRowStepY;
    const z = VENUE.orchestraFirstRowZ + rowIndex * VENUE.orchestraRowDepth;

    for (let seatNumber = 1; seatNumber <= ORCHESTRA_SEATS_PER_ROW; seatNumber++) {
      const id = `${rowLabel}-${seatNumber}`;
      const { x, block } = getOrchestraSeatX(seatNumber);

      let rotationY = 0;
      if (block === 'left') rotationY = -0.12;
      else if (block === 'right') rotationY = 0.12;

      const eyePosition: [number, number, number] = [
        x,
        floorY + VENUE.eyeHeightAboveFloor,
        z + VENUE.eyeForwardOffset,
      ];

      const lookAtPosition: [number, number, number] = [
        x * 0.12,
        VENUE.stageFocalY,
        VENUE.stageFocalZ,
      ];

      const status: SeatStatus = OCCUPIED_SEAT_IDS.has(id)
        ? 'occupied'
        : 'available';
      const { viewNote, sectionLabel } = getSightlineInfo(
        'orchestra',
        rowIndex,
        seatNumber,
        block
      );

      seats.push({
        id,
        index,
        tier: 'orchestra',
        tierLabel: 'Alt Salon',
        rowLabel,
        rowIndex,
        globalRowIndex: rowIndex,
        seatNumber,
        seatsInRow: ORCHESTRA_SEATS_PER_ROW,
        block,
        x,
        floorY,
        z,
        rotationY,
        eyePosition,
        lookAtPosition,
        status,
        viewNote,
        sectionLabel,
      });

      index++;
    }
  }

  // 2. Balkon / Üst Teras (Upper Tier: 4 rows x 12 seats = 48)
  for (let rowIndex = 0; rowIndex < BALCONY_ROWS.length; rowIndex++) {
    const rowLabel = BALCONY_ROWS[rowIndex];
    const floorY = VENUE.balconyBaseY + rowIndex * VENUE.balconyRowStepY;
    const z = VENUE.balconyFirstRowZ + rowIndex * VENUE.balconyRowDepth;

    for (let seatNumber = 1; seatNumber <= BALCONY_SEATS_PER_ROW; seatNumber++) {
      const id = `${rowLabel}-${seatNumber}`;
      const { x, block } = getBalconySeatX(seatNumber);

      let rotationY = 0;
      if (block === 'left') rotationY = -0.1;
      else if (block === 'right') rotationY = 0.1;

      const eyePosition: [number, number, number] = [
        x,
        floorY + VENUE.eyeHeightAboveFloor,
        z + VENUE.eyeForwardOffset,
      ];

      const lookAtPosition: [number, number, number] = [
        x * 0.1,
        VENUE.stageFocalY - 0.15,
        VENUE.stageFocalZ + 0.4,
      ];

      const status: SeatStatus = OCCUPIED_SEAT_IDS.has(id)
        ? 'occupied'
        : 'available';
      const { viewNote, sectionLabel } = getSightlineInfo(
        'balcony',
        rowIndex,
        seatNumber,
        block
      );

      seats.push({
        id,
        index,
        tier: 'balcony',
        tierLabel: 'Balkon',
        rowLabel,
        rowIndex,
        globalRowIndex: ORCHESTRA_ROWS.length + rowIndex,
        seatNumber,
        seatsInRow: BALCONY_SEATS_PER_ROW,
        block,
        x,
        floorY,
        z,
        rotationY,
        eyePosition,
        lookAtPosition,
        status,
        viewNote,
        sectionLabel,
      });

      index++;
    }
  }

  return seats;
}

export const VENUE_SEATS: SeatData[] = buildVenueSeats(); // 176 seats total
export const SEAT_BY_ID: Record<string, SeatData> = Object.fromEntries(
  VENUE_SEATS.map((s) => [s.id, s])
);
