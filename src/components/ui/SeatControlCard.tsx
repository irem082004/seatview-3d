import { useState } from 'react';
import { Check, ChevronDown, ChevronUp, MapPin } from 'lucide-react';
import {
  BALCONY_ROWS,
  BALCONY_SEATS_PER_ROW,
  ORCHESTRA_ROWS,
  ORCHESTRA_SEATS_PER_ROW,
  SeatData,
  VENUE_SEATS,
} from '../../data/venueLayout';

interface SeatControlCardProps {
  selectedSeat: SeatData | null;
  hoveredSeatId: string | null;
  confirmedSeatId: string | null;
  onSelectSeat: (seat: SeatData) => void;
  onHoverSeat: (seatId: string | null) => void;
  onConfirmSeat: (seat: SeatData) => void;
}

const ORCHESTRA_SEATS_BY_ROW: SeatData[][] = ORCHESTRA_ROWS.map((_, rowIndex) =>
  VENUE_SEATS.slice(
    rowIndex * ORCHESTRA_SEATS_PER_ROW,
    (rowIndex + 1) * ORCHESTRA_SEATS_PER_ROW
  )
);

const BALCONY_OFFSET = ORCHESTRA_ROWS.length * ORCHESTRA_SEATS_PER_ROW;
const BALCONY_SEATS_BY_ROW: SeatData[][] = BALCONY_ROWS.map((_, rowIndex) =>
  VENUE_SEATS.slice(
    BALCONY_OFFSET + rowIndex * BALCONY_SEATS_PER_ROW,
    BALCONY_OFFSET + (rowIndex + 1) * BALCONY_SEATS_PER_ROW
  )
);

export function SeatControlCard({
  selectedSeat,
  hoveredSeatId,
  confirmedSeatId,
  onSelectSeat,
  onHoverSeat,
  onConfirmSeat,
}: SeatControlCardProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);

  const isConfirmed =
    selectedSeat !== null && confirmedSeatId === selectedSeat.id;

  const renderSeatDot = (seat: SeatData) => {
    const isSelected = selectedSeat?.id === seat.id;
    const isHovered = hoveredSeatId === seat.id;
    const isOccupied = seat.status === 'occupied';

    let seatClass = 'bg-[#64748B] hover:bg-[#D4A338] cursor-pointer';
    if (isOccupied) {
      seatClass = 'bg-[#CBD5E1] cursor-not-allowed';
    } else if (isSelected) {
      seatClass =
        'bg-[#EAB308] ring-2 ring-[#D4A338]/45 ring-offset-1 ring-offset-white scale-110 cursor-pointer';
    } else if (isHovered) {
      seatClass = 'bg-[#D4A338] scale-105 cursor-pointer';
    }

    return (
      <button
        key={seat.id}
        type="button"
        disabled={isOccupied}
        title={
          isOccupied
            ? `${seat.tierLabel} • Sıra ${seat.rowLabel} • Koltuk ${seat.seatNumber} (Dolu)`
            : `${seat.tierLabel} • Sıra ${seat.rowLabel} • Koltuk ${seat.seatNumber}`
        }
        aria-label={`${seat.tierLabel} Sıra ${seat.rowLabel} Koltuk ${seat.seatNumber}${
          isOccupied ? ' Dolu' : ''
        }`}
        onMouseEnter={() => {
          if (!isOccupied) onHoverSeat(seat.id);
        }}
        onMouseLeave={() => onHoverSeat(null)}
        onClick={() => {
          if (!isOccupied) onSelectSeat(seat);
        }}
        className={`h-3 w-3 rounded-[3.5px] transition-all duration-150 ${seatClass}`}
      />
    );
  };

  return (
    <aside className="pointer-events-auto fixed right-4 bottom-4 z-20 w-[calc(100vw-2rem)] max-w-[356px] sm:right-5 sm:bottom-5">
      <div className="overflow-hidden rounded-2xl border border-zinc-200/90 bg-white/95 shadow-2xl shadow-zinc-900/10 backdrop-blur-md">
        {/* Compact Header */}
        <div className="flex items-center justify-between border-b border-zinc-100 px-4 py-2.5">
          <span className="text-xs font-semibold tracking-wide text-[#18181B] uppercase">
            Salon Planı
          </span>

          <button
            type="button"
            onClick={() => setIsCollapsed((prev) => !prev)}
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-[#F4F4F5] hover:text-[#18181B]"
            aria-label={isCollapsed ? 'Planı genişlet' : 'Planı küçült'}
          >
            {isCollapsed ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </button>
        </div>

        {/* Synced 2D Mini-Map: Alt Salon + Balkon */}
        {!isCollapsed && (
          <div className="px-4 pt-3 pb-2.5">
            {/* Curved Stage Arc Indicator */}
            <div className="mb-2.5 flex flex-col items-center">
              <div className="h-2 w-4/5 rounded-b-full bg-gradient-to-r from-[#E2D3BC] via-[#D4A338]/75 to-[#E2D3BC]" />
              <span className="mt-1 text-[10px] font-semibold tracking-[0.22em] text-zinc-400">
                SAHNE
              </span>
            </div>

            {/* Section 1: Alt Salon (A–H, 16 seats/row: 1-4 | 5-12 | 13-16) */}
            <div className="mb-1 flex items-center justify-between">
              <span className="text-[10px] font-semibold tracking-wider text-zinc-400 uppercase">
                Alt Salon
              </span>
              <span className="text-[10px] text-zinc-400">A–H</span>
            </div>

            <div className="flex flex-col gap-[5px]">
              {ORCHESTRA_SEATS_BY_ROW.map((rowSeats, rowIndex) => {
                const rowLetter = ORCHESTRA_ROWS[rowIndex];
                const leftBlock = rowSeats.slice(0, 4);
                const centerBlock = rowSeats.slice(4, 12);
                const rightBlock = rowSeats.slice(12, 16);

                return (
                  <div
                    key={rowLetter}
                    className="flex items-center justify-between gap-1"
                  >
                    <span className="w-3 text-center text-[9.5px] font-semibold text-zinc-400">
                      {rowLetter}
                    </span>

                    <div className="flex flex-1 items-center justify-center gap-2">
                      <div className="flex items-center gap-[3px]">
                        {leftBlock.map(renderSeatDot)}
                      </div>
                      <div className="flex items-center gap-[3px]">
                        {centerBlock.map(renderSeatDot)}
                      </div>
                      <div className="flex items-center gap-[3px]">
                        {rightBlock.map(renderSeatDot)}
                      </div>
                    </div>

                    <span className="w-3 text-center text-[9.5px] font-semibold text-zinc-400">
                      {rowLetter}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Subtle Glass Railing / Balcony Divider */}
            <div className="my-2.5 flex items-center gap-2">
              <div className="h-px flex-1 bg-zinc-200" />
              <span className="text-[10px] font-semibold tracking-wider text-zinc-400 uppercase">
                Balkon • K–N
              </span>
              <div className="h-px flex-1 bg-zinc-200" />
            </div>

            {/* Section 2: Balkon (K–N, 12 seats/row: 1-2 | 3-10 | 11-12) */}
            <div className="flex flex-col gap-[5px]">
              {BALCONY_SEATS_BY_ROW.map((rowSeats, rowIndex) => {
                const rowLetter = BALCONY_ROWS[rowIndex];
                const leftBlock = rowSeats.slice(0, 2);
                const centerBlock = rowSeats.slice(2, 10);
                const rightBlock = rowSeats.slice(10, 12);

                return (
                  <div
                    key={rowLetter}
                    className="flex items-center justify-between gap-1"
                  >
                    <span className="w-3 text-center text-[9.5px] font-semibold text-zinc-400">
                      {rowLetter}
                    </span>

                    <div className="flex flex-1 items-center justify-center gap-2">
                      <div className="flex w-[57px] items-center justify-end gap-[3px]">
                        {leftBlock.map(renderSeatDot)}
                      </div>
                      <div className="flex items-center gap-[3px]">
                        {centerBlock.map(renderSeatDot)}
                      </div>
                      <div className="flex w-[57px] items-center justify-start gap-[3px]">
                        {rightBlock.map(renderSeatDot)}
                      </div>
                    </div>

                    <span className="w-3 text-center text-[9.5px] font-semibold text-zinc-400">
                      {rowLetter}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Minimal Legend */}
            <div className="mt-3 flex items-center justify-center gap-4 border-t border-zinc-100 pt-2 text-[11px] text-zinc-500">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-[3px] bg-[#64748B]" />
                Boş
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-[3px] bg-[#EAB308]" />
                Seçili
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-[3px] bg-[#CBD5E1]" />
                Dolu
              </span>
            </div>
          </div>
        )}

        {/* Selected Seat Details & Primary CTA */}
        <div className="border-t border-zinc-100 bg-[#F4F4F5]/75 px-4 py-3.5">
          {selectedSeat ? (
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-[#C6922C]" />
                    <span className="text-sm font-semibold text-[#18181B]">
                      {selectedSeat.tierLabel} • Sıra {selectedSeat.rowLabel} •
                      Koltuk {selectedSeat.seatNumber}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-600">
                    {selectedSeat.viewNote}
                  </p>
                </div>

                <span className="shrink-0 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-zinc-600 ring-1 ring-zinc-200/80">
                  {selectedSeat.sectionLabel}
                </span>
              </div>

              <button
                type="button"
                onClick={() => onConfirmSeat(selectedSeat)}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#D4A338] px-4 py-2.5 text-sm font-semibold text-[#18181B] shadow-sm transition-all hover:bg-[#C6922C] active:scale-[0.99]"
              >
                {isConfirmed ? (
                  <>
                    <Check className="h-4 w-4 stroke-[2.5]" />
                    <span>Koltuk Seçildi</span>
                  </>
                ) : (
                  <span>Bu Koltuğu Seç</span>
                )}
              </button>
            </div>
          ) : (
            <p className="py-1 text-center text-xs text-zinc-500">
              Görüş açısını incelemek için bir koltuk seçin
            </p>
          )}
        </div>
      </div>
    </aside>
  );
}
