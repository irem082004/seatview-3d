import { useCallback, useEffect, useRef, useState } from 'react';
import { Move } from 'lucide-react';
import {
  ALL_ROWS,
  DEFAULT_SEAT_ID,
  SEAT_BY_ID,
  SeatData,
  VENUE_SEATS,
  ViewMode,
} from './data/venueLayout';
import { VenueScene } from './components/scene/VenueScene';
import { TopPill } from './components/ui/TopPill';
import { SeatControlCard } from './components/ui/SeatControlCard';
import { Toast } from './components/ui/Toast';

export default function App() {
  const [selectedSeatId, setSelectedSeatId] = useState<string>(DEFAULT_SEAT_ID);
  const [hoveredSeatId, setHoveredSeatId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('overview');
  const [confirmedSeatId, setConfirmedSeatId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const selectedSeat: SeatData | null = selectedSeatId
    ? SEAT_BY_ID[selectedSeatId] ?? null
    : null;

  const handleSelectSeat = useCallback((seat: SeatData) => {
    if (seat.status === 'occupied') return;
    setSelectedSeatId(seat.id);
    setViewMode('pov');
  }, []);

  const handleChangeViewMode = useCallback(
    (mode: ViewMode) => {
      if (mode === 'pov' && !selectedSeatId) {
        setSelectedSeatId(DEFAULT_SEAT_ID);
      }
      setViewMode(mode);
    },
    [selectedSeatId]
  );

  const handleConfirmSeat = useCallback((seat: SeatData) => {
    setConfirmedSeatId(seat.id);
    setToastMessage(
      `${seat.tierLabel} • Sıra ${seat.rowLabel} • Koltuk ${seat.seatNumber} seçildi`
    );

    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Keyboard seat hopping while in POV mode (arrows move horizontally or across rows/tiers)
  useEffect(() => {
    if (viewMode !== 'pov' || !selectedSeat) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setViewMode('overview');
        return;
      }

      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        const dir = e.key === 'ArrowLeft' ? -1 : 1;
        let s = selectedSeat.seatNumber + dir;
        while (s >= 1 && s <= selectedSeat.seatsInRow) {
          const candidate = SEAT_BY_ID[`${selectedSeat.rowLabel}-${s}`];
          if (candidate && candidate.status === 'available') {
            setSelectedSeatId(candidate.id);
            return;
          }
          s += dir;
        }
        return;
      }

      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        const dRow = e.key === 'ArrowUp' ? -1 : 1;
        let nextGlobalRow = selectedSeat.globalRowIndex + dRow;

        while (nextGlobalRow >= 0 && nextGlobalRow < ALL_ROWS.length) {
          const rowLetter = ALL_ROWS[nextGlobalRow];
          // Pick closest available seat in X coordinate on target row (works seamlessly across Alt Salon <-> Balkon!)
          const candidates = VENUE_SEATS.filter(
            (seat) => seat.rowLabel === rowLetter && seat.status === 'available'
          ).sort(
            (a, b) =>
              Math.abs(a.x - selectedSeat.x) - Math.abs(b.x - selectedSeat.x)
          );

          if (candidates.length > 0) {
            setSelectedSeatId(candidates[0].id);
            return;
          }
          nextGlobalRow += dRow;
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [viewMode, selectedSeat]);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#F5F7FA]">
      {/* Full-viewport Bright 3D Concert & Performance Hall */}
      <VenueScene
        selectedSeat={selectedSeat}
        hoveredSeatId={hoveredSeatId}
        viewMode={viewMode}
        onSelectSeat={handleSelectSeat}
        onHoverSeat={setHoveredSeatId}
      />

      {/* Minimalist Top-Left Floating Pill */}
      <TopPill viewMode={viewMode} onChangeViewMode={handleChangeViewMode} />

      {/* Quiet bottom-left interaction cue (bright light theme) */}
      <div className="pointer-events-none fixed bottom-5 left-5 z-10 hidden md:block">
        <div className="flex items-center gap-2 rounded-full border border-zinc-200/90 bg-white/90 px-3.5 py-1.5 text-xs text-zinc-600 shadow-md shadow-zinc-900/5 backdrop-blur-md">
          <Move className="h-3.5 w-3.5 text-[#C6922C]" />
          {viewMode === 'pov' ? (
            <span>
              Etrafa bakmak için sürükleyin • Başka koltuğa tıklayın
            </span>
          ) : (
            <span>Salonu döndürün • Koltuktan bakmak için tıklayın</span>
          )}
        </div>
      </div>

      {/* Compact Pure White & Mustard Control Card with 2-Tier Synced Mini-Map */}
      <SeatControlCard
        selectedSeat={selectedSeat}
        hoveredSeatId={hoveredSeatId}
        confirmedSeatId={confirmedSeatId}
        onSelectSeat={handleSelectSeat}
        onHoverSeat={setHoveredSeatId}
        onConfirmSeat={handleConfirmSeat}
      />

      {/* Seat Selection Confirmation Toast */}
      <Toast message={toastMessage} />
    </main>
  );
}
