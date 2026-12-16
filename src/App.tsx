import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookingStage,
  DEFAULT_SEAT_ID,
  LeatherTheme,
  MAX_SEATS_PER_ORDER,
  PurchasedOrder,
  ROWS,
  SEAT_BY_ID,
  SeatData,
  SEATS_PER_ROW,
  SHOWTIME_OPTIONS,
  ShowtimeOption,
  ZONE_BY_ID,
  ZoneId,
} from './data/cinemaLayout';
import {
  disposeParsedGLBSeat,
  loadGLBSeatFromFile,
  loadGLBSeatFromUrl,
  ParsedGLBSeat,
} from './utils/glbSeatParser';
import { CinemaScene } from './components/scene/CinemaScene';
import { MinimalTopBar } from './components/ui/MinimalTopBar';
import { BottomDock } from './components/ui/BottomDock';
import { CheckoutModal } from './components/ui/CheckoutModal';
import { TicketOverlay } from './components/ui/TicketOverlay';
import { Toast } from './components/ui/Toast';

export default function App() {
  const [stage, setStage] = useState<BookingStage>('zone');
  const [activeZoneId, setActiveZoneId] = useState<ZoneId>('rear');
  const [hoveredZoneId, setHoveredZoneId] = useState<ZoneId | null>(null);
  const [selectedSeatIds, setSelectedSeatIds] = useState<string[]>([
    DEFAULT_SEAT_ID,
  ]);
  const [povSeatId, setPovSeatId] = useState<string>(DEFAULT_SEAT_ID);
  const [hoveredSeatId, setHoveredSeatId] = useState<string | null>(null);

  const [selectedShowtime, setSelectedShowtime] = useState<ShowtimeOption>(
    SHOWTIME_OPTIONS[1] // 20:30 default
  );
  const [purchasedSeatIds, setPurchasedSeatIds] = useState<string[]>([]);
  const [latestOrder, setLatestOrder] = useState<PurchasedOrder | null>(null);

  const [leatherTheme, setLeatherTheme] = useState<LeatherTheme>('black');
  const [manualLightsOn, setManualLightsOn] = useState<boolean>(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Optional custom .GLB seat model support
  const [customGLBSeat, setCustomGLBSeat] = useState<ParsedGLBSeat | null>(
    null
  );
  const [glbRotationSteps, setGlbRotationSteps] = useState(0);
  const [isLoadingModel, setIsLoadingModel] = useState(false);

  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3400);
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch('/models/seat.glb', { method: 'HEAD' })
      .then((res) => {
        if (!res.ok || cancelled) return;
        const ct = res.headers.get('content-type') || '';
        if (ct.includes('text/html')) return;
        setIsLoadingModel(true);
        return loadGLBSeatFromUrl('/models/seat.glb', 'seat.glb').then(
          (parsed) => {
            if (cancelled) {
              disposeParsedGLBSeat(parsed);
              return;
            }
            setCustomGLBSeat(parsed);
            setIsLoadingModel(false);
            showToast('3D koltuk yüklendi: seat.glb');
          }
        );
      })
      .catch(() => setIsLoadingModel(false));

    return () => {
      cancelled = true;
    };
  }, [showToast]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const selectedSeats: SeatData[] = useMemo(
    () =>
      selectedSeatIds
        .map((id) => SEAT_BY_ID[id])
        .filter((s): s is SeatData => Boolean(s)),
    [selectedSeatIds]
  );

  const povSeat: SeatData | null = useMemo(() => {
    if (povSeatId && SEAT_BY_ID[povSeatId]) return SEAT_BY_ID[povSeatId];
    return selectedSeats[0] ?? SEAT_BY_ID[DEFAULT_SEAT_ID] ?? null;
  }, [povSeatId, selectedSeats]);

  const handleSelectZone = useCallback(
    (zoneId: ZoneId) => {
      setActiveZoneId(zoneId);
      setHoveredZoneId(null);

      // If no seats currently selected in cart, pre-pick zone's recommended available seat
      if (selectedSeatIds.length === 0) {
        const def = SEAT_BY_ID[ZONE_BY_ID[zoneId].defaultSeatId];
        if (
          def &&
          def.status === 'available' &&
          !purchasedSeatIds.includes(def.id)
        ) {
          setSelectedSeatIds([def.id]);
          setPovSeatId(def.id);
        }
      }
      setStage('seat');
    },
    [selectedSeatIds.length, purchasedSeatIds]
  );

  // Stage 2: Clicking seats toggles them in the multi-seat cart; in POV mode clicking hops camera to that seat
  const handleSelectSeat = useCallback(
    (seat: SeatData) => {
      if (seat.status === 'occupied' || purchasedSeatIds.includes(seat.id)) {
        return;
      }

      if (stage === 'pov') {
        setPovSeatId(seat.id);
        setActiveZoneId(seat.zoneId);
        if (!selectedSeatIds.includes(seat.id) && selectedSeatIds.length <= 1) {
          setSelectedSeatIds([seat.id]);
        }
        return;
      }

      setActiveZoneId(seat.zoneId);
      setSelectedSeatIds((prev) => {
        if (prev.includes(seat.id)) {
          const next = prev.filter((id) => id !== seat.id);
          if (next.length > 0 && povSeatId === seat.id) {
            setPovSeatId(next[next.length - 1]);
          }
          return next;
        }
        if (prev.length >= MAX_SEATS_PER_ORDER) {
          showToast(`Tek seferde en fazla ${MAX_SEATS_PER_ORDER} koltuk seçebilirsiniz`);
          return prev;
        }
        setPovSeatId(seat.id);
        return [...prev, seat.id];
      });
    },
    [stage, purchasedSeatIds, selectedSeatIds, povSeatId, showToast]
  );

  const handleRemoveSeat = useCallback(
    (seatId: string) => {
      setSelectedSeatIds((prev) => {
        const next = prev.filter((id) => id !== seatId);
        if (next.length > 0 && povSeatId === seatId) {
          setPovSeatId(next[next.length - 1]);
        }
        if (next.length === 0 && stage === 'checkout') {
          setStage('seat');
        }
        return next;
      });
    },
    [povSeatId, stage]
  );

  const handleEnterPOV = useCallback(() => {
    if (selectedSeats.length === 0) return;
    if (!selectedSeatIds.includes(povSeatId)) {
      setPovSeatId(selectedSeats[selectedSeats.length - 1].id);
    }
    setManualLightsOn(false);
    setStage('pov');
  }, [selectedSeats, selectedSeatIds, povSeatId]);

  const handleInspectSeatFromCheckout = useCallback((seat: SeatData) => {
    setPovSeatId(seat.id);
    setActiveZoneId(seat.zoneId);
    setManualLightsOn(false);
    setStage('pov');
  }, []);

  const handleOpenCheckout = useCallback(() => {
    if (selectedSeats.length === 0) return;
    setManualLightsOn(false);
    setStage('checkout');
  }, [selectedSeats.length]);

  const handleCompleteOrder = useCallback(
    (order: PurchasedOrder) => {
      const newlyBoughtIds = order.seats.map((s) => s.seat.id);
      setPurchasedSeatIds((prev) =>
        Array.from(new Set([...prev, ...newlyBoughtIds]))
      );
      setLatestOrder(order);
      if (order.seats.length > 0) {
        setPovSeatId(order.seats[0].seat.id);
      }
      setSelectedSeatIds([]);
      setManualLightsOn(false);
      setStage('ticket');
      showToast(`Ödeme alındı • Rezervasyon Kodu: ${order.pnrCode}`);
    },
    [showToast]
  );

  const handleBackToZones = useCallback(() => {
    setManualLightsOn(true);
    setStage('zone');
  }, []);

  const handleBackToSeats = useCallback(() => {
    setManualLightsOn(true);
    setStage('seat');
  }, []);

  const handleStartNewOrder = useCallback(() => {
    setManualLightsOn(true);
    setStage('zone');
  }, []);

  const handleToggleTheme = useCallback(() => {
    setLeatherTheme((prev) => {
      const next = prev === 'black' ? 'burgundy' : 'black';
      if (next === 'burgundy' && (stage === 'zone' || stage === 'seat')) {
        setManualLightsOn(true);
      }
      return next;
    });
  }, [stage]);

  const handleUploadGLB = useCallback(
    async (file: File) => {
      setIsLoadingModel(true);
      try {
        const parsed = await loadGLBSeatFromFile(file);
        setCustomGLBSeat((prev) => {
          disposeParsedGLBSeat(prev);
          return parsed;
        });
        setGlbRotationSteps(0);
        showToast(`${file.name} yüklendi`);
      } catch {
        showToast('Geçerli bir .glb / .gltf dosyası seçin');
      } finally {
        setIsLoadingModel(false);
      }
    },
    [showToast]
  );

  const handleClearGLB = useCallback(() => {
    setCustomGLBSeat((prev) => {
      disposeParsedGLBSeat(prev);
      return null;
    });
    setGlbRotationSteps(0);
    showToast('Varsayılan VIP deri koltuklara dönüldü');
  }, [showToast]);

  // Arrow-key seat hopping in POV mode
  useEffect(() => {
    if (stage !== 'pov' || !povSeat) return;

    const onKeyDown = (e: KeyboardEvent) => {
      let dRow = 0;
      let dSeat = 0;
      if (e.key === 'ArrowLeft') dSeat = -1;
      else if (e.key === 'ArrowRight') dSeat = 1;
      else if (e.key === 'ArrowUp') dRow = -1;
      else if (e.key === 'ArrowDown') dRow = 1;
      else if (e.key === 'Escape') {
        handleBackToSeats();
        return;
      } else {
        return;
      }

      e.preventDefault();
      let r = povSeat.rowIndex + dRow;
      let s = povSeat.seatNumber + dSeat;

      while (r >= 0 && r < ROWS.length && s >= 1 && s <= SEATS_PER_ROW) {
        const candidate = SEAT_BY_ID[`${ROWS[r]}-${s}`];
        if (
          candidate &&
          candidate.status === 'available' &&
          !purchasedSeatIds.includes(candidate.id)
        ) {
          setPovSeatId(candidate.id);
          setActiveZoneId(candidate.zoneId);
          return;
        }
        r += dRow;
        s += dSeat;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stage, povSeat, purchasedSeatIds, handleBackToSeats]);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#050608]">
      <CinemaScene
        stage={stage}
        leatherTheme={leatherTheme}
        manualLightsOn={manualLightsOn}
        activeZoneId={activeZoneId}
        hoveredZoneId={hoveredZoneId}
        selectedSeatIds={selectedSeatIds}
        purchasedSeatIds={purchasedSeatIds}
        povSeat={povSeat}
        hoveredSeatId={hoveredSeatId}
        customGLBSeat={customGLBSeat}
        glbRotationSteps={glbRotationSteps}
        onHoverZone={setHoveredZoneId}
        onSelectZone={handleSelectZone}
        onHoverSeat={setHoveredSeatId}
        onSelectSeat={handleSelectSeat}
      />

      <MinimalTopBar
        stage={stage}
        leatherTheme={leatherTheme}
        manualLightsOn={manualLightsOn}
        purchasedCount={purchasedSeatIds.length}
        customModelName={customGLBSeat?.name ?? null}
        isLoadingModel={isLoadingModel}
        onToggleTheme={handleToggleTheme}
        onToggleLights={() => setManualLightsOn((v) => !v)}
        onOpenMyTicket={() => latestOrder && setStage('ticket')}
        onUploadGLB={handleUploadGLB}
        onRotateGLB={() => setGlbRotationSteps((s) => (s + 1) % 4)}
        onClearGLB={handleClearGLB}
      />

      <BottomDock
        stage={stage}
        activeZoneId={activeZoneId}
        hoveredZoneId={hoveredZoneId}
        selectedSeats={selectedSeats}
        povSeat={povSeat}
        onHoverZone={setHoveredZoneId}
        onSelectZone={handleSelectZone}
        onFocusPovSeat={(s) => setPovSeatId(s.id)}
        onBackToZones={handleBackToZones}
        onBackToSeats={handleBackToSeats}
        onEnterPOV={handleEnterPOV}
        onOpenCheckout={handleOpenCheckout}
      />

      {/* Full Realistic Turkish Ticket Purchase & Payment Panel */}
      {stage === 'checkout' && selectedSeats.length > 0 && (
        <CheckoutModal
          selectedSeats={selectedSeats}
          selectedShowtime={selectedShowtime}
          onChangeShowtime={setSelectedShowtime}
          onRemoveSeat={handleRemoveSeat}
          onInspectSeatPOV={handleInspectSeatFromCheckout}
          onClose={handleBackToSeats}
          onCompleteOrder={handleCompleteOrder}
        />
      )}

      {/* Stage 4: Personalized Frosted-Glass Digital E-Ticket Pass + PNG Download */}
      {stage === 'ticket' && latestOrder && (
        <TicketOverlay
          order={latestOrder}
          onWatchFromSeat={() => setStage('pov')}
          onStartOver={handleStartNewOrder}
        />
      )}

      <Toast message={toastMessage} />
    </main>
  );
}
