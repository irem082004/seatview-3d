import { ArrowLeft, CreditCard, Eye, Move } from 'lucide-react';
import {
  BookingStage,
  CINEMA_ZONES,
  SeatData,
  ZoneId,
} from '../../data/cinemaLayout';

interface BottomDockProps {
  stage: BookingStage;
  activeZoneId: ZoneId;
  hoveredZoneId: ZoneId | null;
  selectedSeats: SeatData[];
  povSeat: SeatData | null;
  onHoverZone: (zoneId: ZoneId | null) => void;
  onSelectZone: (zoneId: ZoneId) => void;
  onFocusPovSeat: (seat: SeatData) => void;
  onBackToZones: () => void;
  onBackToSeats: () => void;
  onEnterPOV: () => void;
  onOpenCheckout: () => void;
}

export function BottomDock({
  stage,
  activeZoneId,
  hoveredZoneId,
  selectedSeats,
  povSeat,
  onHoverZone,
  onSelectZone,
  onFocusPovSeat,
  onBackToZones,
  onBackToSeats,
  onEnterPOV,
  onOpenCheckout,
}: BottomDockProps) {
  if (stage === 'ticket' || stage === 'checkout') return null;

  const totalSeatPrice = selectedSeats.reduce((sum, s) => sum + s.price, 0);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-5 z-20 flex flex-col items-center gap-2 px-4">
      {stage === 'seat' && (
        <div className="flex items-center gap-1.5 rounded-full border border-white/10 bg-black/55 px-3 py-1 text-[11px] text-zinc-300 backdrop-blur-md">
          <Move className="h-3 w-3 text-[#F5E6C8]" />
          <span>
            Birden fazla koltuk seçmek için tıklayın • 360° döndürmek için sürükleyin
          </span>
        </div>
      )}

      {stage === 'pov' && (
        <div className="flex items-center gap-1.5 rounded-full border border-white/10 bg-black/55 px-3 py-1 text-[11px] text-zinc-300 backdrop-blur-md">
          <Move className="h-3 w-3 text-[#F5E6C8]" />
          <span>
            Etrafa bakmak için sürükleyin • Yön tuşlarıyla yan koltuklara geçin
          </span>
        </div>
      )}

      <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-white/15 bg-[#0A0C12]/82 px-3 py-2 shadow-2xl shadow-black/70 backdrop-blur-xl sm:rounded-full sm:px-3.5">
        {/* STAGE 1: TOP-DOWN ZONE PICKER */}
        {stage === 'zone' && (
          <>
            <span className="px-2 text-xs font-medium text-zinc-400">
              Bölüm seçin:
            </span>
            {CINEMA_ZONES.map((zone) => {
              const isLit =
                hoveredZoneId === zone.id ||
                (!hoveredZoneId && activeZoneId === zone.id);
              return (
                <button
                  key={zone.id}
                  type="button"
                  onMouseEnter={() => onHoverZone(zone.id)}
                  onMouseLeave={() => onHoverZone(null)}
                  onClick={() => onSelectZone(zone.id)}
                  className={`flex cursor-pointer items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                    isLit
                      ? 'bg-white text-[#090B0F] shadow-md'
                      : 'bg-white/8 text-zinc-200 hover:bg-white/15'
                  }`}
                >
                  <span>{zone.name}</span>
                  <span className={isLit ? 'text-zinc-600' : 'text-zinc-400'}>
                    {zone.price} ₺
                  </span>
                </button>
              );
            })}
          </>
        )}

        {/* STAGE 2: 3/4 MULTI-SEAT SELECTION */}
        {stage === 'seat' && (
          <>
            <button
              type="button"
              onClick={onBackToZones}
              className="flex cursor-pointer items-center gap-1 rounded-full bg-white/8 px-3 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:bg-white/15 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Bölümler</span>
            </button>

            <div className="h-4 w-px bg-white/12" />

            {selectedSeats.length > 0 ? (
              <div className="flex items-center gap-1.5 px-1 text-xs">
                <span className="h-2 w-2 rounded-full bg-[#F5E6C8]" />
                <span className="font-semibold text-white">
                  {selectedSeats
                    .map((s) => `${s.rowLabel}${s.seatNumber}`)
                    .join(', ')}
                </span>
                <span className="text-zinc-400">• {totalSeatPrice} ₺</span>
              </div>
            ) : (
              <span className="px-2 text-xs text-zinc-400">
                Koltuk seçmek için tıklayın
              </span>
            )}

            <div className="h-4 w-px bg-white/12" />

            <button
              type="button"
              disabled={selectedSeats.length === 0}
              onClick={onEnterPOV}
              className="flex cursor-pointer items-center gap-1.5 rounded-full bg-white/12 px-3.5 py-1.5 text-xs font-semibold text-white transition-all hover:bg-white/20 disabled:opacity-40"
            >
              <Eye className="h-3.5 w-3.5 text-[#F5E6C8]" />
              <span>Koltuktan Bak</span>
            </button>

            <button
              type="button"
              disabled={selectedSeats.length === 0}
              onClick={onOpenCheckout}
              className="flex cursor-pointer items-center gap-1.5 rounded-full bg-[#F5E6C8] px-4 py-1.5 text-xs font-bold text-[#090B0F] shadow-sm transition-all hover:bg-white disabled:opacity-40"
            >
              <CreditCard className="h-3.5 w-3.5" />
              <span>
                Satın Al ({selectedSeats.length})
              </span>
            </button>
          </>
        )}

        {/* STAGE 3: SEAT POV */}
        {stage === 'pov' && povSeat && (
          <>
            <button
              type="button"
              onClick={onBackToSeats}
              className="flex cursor-pointer items-center gap-1 rounded-full bg-white/8 px-3 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:bg-white/15 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Koltuklar</span>
            </button>

            <div className="h-4 w-px bg-white/12" />

            {/* If multiple seats are selected, allow 1-click POV hopping between them */}
            {selectedSeats.length > 1 ? (
              <div className="flex items-center gap-1">
                {selectedSeats.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => onFocusPovSeat(s)}
                    className={`cursor-pointer rounded-full px-2.5 py-1 text-xs font-bold transition-colors ${
                      povSeat.id === s.id
                        ? 'bg-white text-[#090B0F]'
                        : 'bg-white/10 text-zinc-300 hover:bg-white/20'
                    }`}
                  >
                    {s.rowLabel}
                    {s.seatNumber}
                  </button>
                ))}
              </div>
            ) : (
              <div className="px-1.5 text-left">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-semibold text-white">
                    Sıra {povSeat.rowLabel} • Koltuk {povSeat.seatNumber}
                  </span>
                  <span className="text-zinc-400">• {povSeat.price} ₺</span>
                </div>
                <p className="hidden text-[11px] text-zinc-400 sm:block">
                  {povSeat.viewNote}
                </p>
              </div>
            )}

            <div className="h-4 w-px bg-white/12" />

            <button
              type="button"
              disabled={selectedSeats.length === 0}
              onClick={onOpenCheckout}
              className="flex cursor-pointer items-center gap-1.5 rounded-full bg-[#F5E6C8] px-4 py-1.5 text-xs font-bold text-[#090B0F] shadow-sm transition-all hover:bg-white disabled:opacity-40"
            >
              <CreditCard className="h-3.5 w-3.5" />
              <span>
                Bilet Satın Al • {totalSeatPrice} ₺
              </span>
            </button>
          </>
        )}
      </div>
    </div>
  );
}
