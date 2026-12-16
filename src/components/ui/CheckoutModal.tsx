import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CreditCard,
  Eye,
  Lock,
  Minus,
  Plus,
  Popcorn,
  ShieldCheck,
  Smartphone,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import {
  CONCESSIONS,
  PROMO_CODES,
  PurchasedOrder,
  SeatData,
  SHOWTIME_INFO,
  SHOWTIME_OPTIONS,
  ShowtimeOption,
  STUDENT_DISCOUNT_RATE,
  TicketCategory,
} from '../../data/cinemaLayout';

interface CheckoutModalProps {
  selectedSeats: SeatData[];
  selectedShowtime: ShowtimeOption;
  onChangeShowtime: (showtime: ShowtimeOption) => void;
  onRemoveSeat: (seatId: string) => void;
  onInspectSeatPOV: (seat: SeatData) => void;
  onClose: () => void;
  onCompleteOrder: (order: PurchasedOrder) => void;
}

type PaymentMethod = 'card' | 'express';

function formatCardNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 16);
  return digits.replace(/(.{4})/g, '$1 ').trim();
}

function formatExpiry(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits.length >= 3) {
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  }
  return digits;
}

function formatPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 4) return digits;
  if (digits.length <= 7) return `${digits.slice(0, 4)} ${digits.slice(4)}`;
  if (digits.length <= 9)
    return `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`;
  return `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7, 9)} ${digits.slice(9)}`;
}

export function CheckoutModal({
  selectedSeats,
  selectedShowtime,
  onChangeShowtime,
  onRemoveSeat,
  onInspectSeatPOV,
  onClose,
  onCompleteOrder,
}: CheckoutModalProps) {
  // Per-seat ticket type (Tam vs Öğrenci)
  const [seatCategories, setSeatCategories] = useState<
    Record<string, TicketCategory>
  >({});

  // Optional cinema concessions quantities
  const [concessionQty, setConcessionQty] = useState<Record<string, number>>({});

  // Promo code state
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<string | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);

  // Payment & customer fields
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('card');
  const [buyerName, setBuyerName] = useState('');
  const [buyerEmail, setBuyerEmail] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('05');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [acceptTerms, setAcceptTerms] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  // Pricing calculation
  const pricing = useMemo(() => {
    let rawTicketSum = 0;
    let studentDiscount = 0;

    const seatBreakdown = selectedSeats.map((seat) => {
      const cat = seatCategories[seat.id] ?? 'full';
      rawTicketSum += seat.price;
      const disc =
        cat === 'student' ? Math.round(seat.price * STUDENT_DISCOUNT_RATE) : 0;
      studentDiscount += disc;
      return {
        seat,
        category: cat,
        finalPrice: seat.price - disc,
      };
    });

    const concessionsList = CONCESSIONS.map((item) => ({
      item,
      qty: concessionQty[item.id] ?? 0,
    })).filter((entry) => entry.qty > 0);

    const concessionsSum = concessionsList.reduce(
      (sum, entry) => sum + entry.item.price * entry.qty,
      0
    );

    const afterStudentTickets = rawTicketSum - studentDiscount;
    const promoRate = appliedPromo ? PROMO_CODES[appliedPromo]?.rate ?? 0 : 0;
    const promoDiscount = Math.round(afterStudentTickets * promoRate);

    const serviceFee = selectedSeats.length * SHOWTIME_INFO.serviceFeePerTicket;
    const grandTotal =
      afterStudentTickets - promoDiscount + concessionsSum + serviceFee;

    return {
      seatBreakdown,
      concessionsList,
      rawTicketSum,
      studentDiscount,
      concessionsSum,
      promoDiscount,
      serviceFee,
      grandTotal,
    };
  }, [selectedSeats, seatCategories, concessionQty, appliedPromo]);

  const handleApplyPromo = () => {
    const code = promoInput.trim().toUpperCase();
    if (!code) return;
    if (PROMO_CODES[code]) {
      setAppliedPromo(code);
      setPromoError(null);
    } else {
      setAppliedPromo(null);
      setPromoError('Geçersiz kod. Deneyin: IMAX10 veya BILET20');
    }
  };

  const adjustConcession = (id: string, delta: number) => {
    setConcessionQty((prev) => {
      const next = Math.max(0, Math.min(6, (prev[id] ?? 0) + delta));
      return { ...prev, [id]: next };
    });
  };

  const detectedCardBrand = useMemo(() => {
    const clean = cardNumber.replace(/\s/g, '');
    if (clean.startsWith('4')) return 'VISA';
    if (clean.startsWith('5') || clean.startsWith('2')) return 'MASTERCARD';
    if (clean.startsWith('9')) return 'TROY';
    return 'IMAX PAY';
  }, [cardNumber]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (selectedSeats.length === 0) {
      setFormError('Lütfen en az bir koltuk seçin.');
      return;
    }

    const trimmedName = buyerName.trim();
    const trimmedEmail = buyerEmail.trim();
    if (trimmedName.length < 3) {
      setFormError('Lütfen geçerli bir Ad Soyad girin.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setFormError('Dijital bilet için geçerli bir e-posta adresi girin.');
      return;
    }

    if (paymentMethod === 'card') {
      const cardDigits = cardNumber.replace(/\D/g, '');
      if (cardDigits.length < 16) {
        setFormError('Lütfen 16 haneli kart numaranızı girin.');
        return;
      }
      if (!/^\d{2}\/\d{2}$/.test(cardExpiry)) {
        setFormError('Son kullanma tarihini AA/YY formatında girin.');
        return;
      }
      if (cardCvv.replace(/\D/g, '').length < 3) {
        setFormError('3 haneli CVV güvenlik kodunu girin.');
        return;
      }
    }

    if (!acceptTerms) {
      setFormError('Devam etmek için mesafeli satış koşullarını onaylayın.');
      return;
    }

    setIsProcessing(true);

    // Realistic brief payment authorization transition
    window.setTimeout(() => {
      const pnrCode = `IMAX-${Math.floor(1000 + Math.random() * 9000)}`;
      const now = new Date();
      const order: PurchasedOrder = {
        pnrCode,
        buyerName: trimmedName,
        buyerEmail: trimmedEmail,
        buyerPhone: buyerPhone.trim(),
        showtime: selectedShowtime,
        seats: pricing.seatBreakdown,
        concessions: pricing.concessionsList,
        discountCode: appliedPromo,
        discountAmount: pricing.studentDiscount + pricing.promoDiscount,
        serviceFee: pricing.serviceFee,
        totalPaid: pricing.grandTotal,
        purchasedAt: now.toLocaleTimeString('tr-TR', {
          hour: '2-digit',
          minute: '2-digit',
        }),
      };

      setIsProcessing(false);
      onCompleteOrder(order);
    }, 950);
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/55 p-3 backdrop-blur-md sm:p-6">
      <div className="relative flex max-h-[92vh] w-full max-w-[940px] flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#0C0E14]/95 text-white shadow-2xl shadow-black/80">
        {/* Top Modal Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/8 text-zinc-300 transition-colors hover:bg-white/15 hover:text-white"
              aria-label="Koltuk seçimine dön"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div>
              <h2 className="text-sm font-bold tracking-wide text-white uppercase sm:text-base">
                Bilet Satın Alma &amp; Ödeme
              </h2>
              <p className="text-xs text-zinc-400">
                {SHOWTIME_INFO.movieTitle} • {SHOWTIME_INFO.venue}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-zinc-400 transition-colors hover:bg-white/10 hover:text-white"
            aria-label="Kapat"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Two-Column Scrollable Checkout Body */}
        <form
          onSubmit={handleSubmit}
          className="grid flex-1 grid-cols-1 gap-6 overflow-y-auto p-5 lg:grid-cols-12 sm:p-6"
        >
          {/* ================= LEFT COLUMN: SEATS, SHOWTIME, CONCESSIONS, SUMMARY ================= */}
          <div className="space-y-5 lg:col-span-6">
            {/* Showtime Selector */}
            <div>
              <span className="mb-2 block text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
                Seans Saati ({SHOWTIME_INFO.dateLabel})
              </span>
              <div className="grid grid-cols-3 gap-2">
                {SHOWTIME_OPTIONS.map((opt) => {
                  const active = selectedShowtime.id === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onChangeShowtime(opt)}
                      className={`cursor-pointer rounded-xl border px-3 py-2 text-left transition-all ${
                        active
                          ? 'border-[#F5E6C8] bg-[#F5E6C8]/14 text-white'
                          : 'border-white/10 bg-white/5 text-zinc-300 hover:border-white/25'
                      }`}
                    >
                      <div className="text-sm font-bold">{opt.time}</div>
                      <div className="truncate text-[10.5px] text-zinc-400">
                        {opt.format}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Selected Seats + Per-Seat Ticket Type (Tam / Öğrenci) */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
                  Seçili Koltuklar ({selectedSeats.length})
                </span>
                <span className="text-[11px] text-zinc-400">
                  Öğrenci biletinde %20 indirim
                </span>
              </div>

              <div className="space-y-2">
                {pricing.seatBreakdown.map(({ seat, category, finalPrice }) => (
                  <div
                    key={seat.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex h-6 min-w-[32px] items-center justify-center rounded-md bg-[#F5E6C8] px-1.5 text-xs font-bold text-[#090B0F]">
                          {seat.rowLabel}
                          {seat.seatNumber}
                        </span>
                        <div>
                          <div className="text-xs font-semibold text-white">
                            Sıra {seat.rowLabel} • Koltuk {seat.seatNumber}
                          </div>
                          <div className="text-[10.5px] text-zinc-400">
                            {seat.zoneName}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {/* Tam / Öğrenci Segmented Toggle */}
                      <div className="flex rounded-lg bg-black/40 p-0.5 text-[11px]">
                        <button
                          type="button"
                          onClick={() =>
                            setSeatCategories((p) => ({
                              ...p,
                              [seat.id]: 'full',
                            }))
                          }
                          className={`cursor-pointer rounded-md px-2 py-0.5 font-medium transition-colors ${
                            category === 'full'
                              ? 'bg-white text-[#0A0C12]'
                              : 'text-zinc-400 hover:text-white'
                          }`}
                        >
                          Tam
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setSeatCategories((p) => ({
                              ...p,
                              [seat.id]: 'student',
                            }))
                          }
                          className={`cursor-pointer rounded-md px-2 py-0.5 font-medium transition-colors ${
                            category === 'student'
                              ? 'bg-[#D4A338] text-[#0A0C12]'
                              : 'text-zinc-400 hover:text-white'
                          }`}
                        >
                          Öğrenci
                        </button>
                      </div>

                      <span className="min-w-[52px] text-right text-xs font-bold text-[#F5E6C8]">
                        {finalPrice} ₺
                      </span>

                      <button
                        type="button"
                        onClick={() => onInspectSeatPOV(seat)}
                        title="Bu koltuğun 3D görüşüne bak"
                        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg bg-white/8 text-zinc-300 hover:bg-white/15 hover:text-white"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </button>

                      {selectedSeats.length > 1 && (
                        <button
                          type="button"
                          onClick={() => onRemoveSeat(seat.id)}
                          title="Koltuğu çıkar"
                          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-zinc-400 hover:bg-red-500/20 hover:text-red-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Concessions / Büfe */}
            <div>
              <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
                <Popcorn className="h-3.5 w-3.5 text-[#D4A338]" />
                <span>Büfe &amp; İkramlar (İsteğe Bağlı)</span>
              </div>
              <div className="space-y-2">
                {CONCESSIONS.map((item) => {
                  const qty = concessionQty[item.id] ?? 0;
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-white">
                          {item.name}
                        </div>
                        <div className="text-[11px] text-zinc-400">
                          {item.description}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2.5">
                        <span className="text-xs font-semibold text-zinc-200">
                          {item.price} ₺
                        </span>
                        <div className="flex items-center gap-1 rounded-lg bg-black/45 p-0.5">
                          <button
                            type="button"
                            onClick={() => adjustConcession(item.id, -1)}
                            disabled={qty === 0}
                            className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-zinc-300 hover:bg-white/10 disabled:opacity-30"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="w-5 text-center text-xs font-bold text-white">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => adjustConcession(item.id, 1)}
                            className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-zinc-300 hover:bg-white/10"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Promo Code */}
            <div>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                    placeholder="İndirim kodu (IMAX10 / BILET20)"
                    className="w-full rounded-xl border border-white/12 bg-white/5 py-2 pr-3 pl-9 text-xs text-white placeholder:text-zinc-500 focus:border-[#F5E6C8]/60 focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleApplyPromo}
                  className="cursor-pointer rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/20"
                >
                  Uygula
                </button>
              </div>
              {appliedPromo && (
                <p className="mt-1.5 flex items-center gap-1 text-[11px] font-medium text-emerald-400">
                  <Check className="h-3 w-3" />
                  <span>
                    {appliedPromo} uygulandı ({PROMO_CODES[appliedPromo].label})
                  </span>
                </p>
              )}
              {promoError && (
                <p className="mt-1.5 text-[11px] text-amber-300">{promoError}</p>
              )}
            </div>

            {/* Order Total Breakdown */}
            <div className="space-y-1.5 rounded-2xl border border-white/10 bg-black/40 p-4 text-xs">
              <div className="flex justify-between text-zinc-400">
                <span>Biletler ({selectedSeats.length} adet)</span>
                <span className="text-zinc-200">{pricing.rawTicketSum} ₺</span>
              </div>
              {pricing.studentDiscount > 0 && (
                <div className="flex justify-between text-emerald-400">
                  <span>Öğrenci İndirimi</span>
                  <span>-{pricing.studentDiscount} ₺</span>
                </div>
              )}
              {pricing.promoDiscount > 0 && (
                <div className="flex justify-between text-emerald-400">
                  <span>Kampanya ({appliedPromo})</span>
                  <span>-{pricing.promoDiscount} ₺</span>
                </div>
              )}
              {pricing.concessionsSum > 0 && (
                <div className="flex justify-between text-zinc-400">
                  <span>Büfe Ürünleri</span>
                  <span className="text-zinc-200">
                    {pricing.concessionsSum} ₺
                  </span>
                </div>
              )}
              <div className="flex justify-between text-zinc-400">
                <span>Hizmet Bedeli</span>
                <span className="text-zinc-200">{pricing.serviceFee} ₺</span>
              </div>
              <div className="flex items-center justify-between border-t border-white/10 pt-2.5 text-base font-bold text-white">
                <span>Toplam Tutar</span>
                <span className="text-[#F5E6C8]">{pricing.grandTotal} ₺</span>
              </div>
            </div>
          </div>

          {/* ================= RIGHT COLUMN: BUYER DETAILS & PAYMENT ================= */}
          <div className="flex flex-col justify-between space-y-4 lg:col-span-6">
            <div className="space-y-4">
              {/* Contact Information */}
              <div className="space-y-2.5">
                <span className="block text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
                  İzleyici Bilgileri
                </span>
                <input
                  type="text"
                  required
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  placeholder="Ad Soyad"
                  className="w-full rounded-xl border border-white/12 bg-white/5 px-3.5 py-2.5 text-xs text-white placeholder:text-zinc-500 focus:border-[#F5E6C8]/60 focus:outline-none"
                />
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <input
                    type="email"
                    required
                    value={buyerEmail}
                    onChange={(e) => setBuyerEmail(e.target.value)}
                    placeholder="E-posta (dijital bilet)"
                    className="w-full rounded-xl border border-white/12 bg-white/5 px-3.5 py-2.5 text-xs text-white placeholder:text-zinc-500 focus:border-[#F5E6C8]/60 focus:outline-none"
                  />
                  <input
                    type="tel"
                    value={buyerPhone}
                    onChange={(e) => setBuyerPhone(formatPhone(e.target.value))}
                    placeholder="05XX XXX XX XX"
                    className="w-full rounded-xl border border-white/12 bg-white/5 px-3.5 py-2.5 text-xs text-white placeholder:text-zinc-500 focus:border-[#F5E6C8]/60 focus:outline-none"
                  />
                </div>
              </div>

              {/* Payment Method Tabs */}
              <div>
                <span className="mb-2 block text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
                  Ödeme Yöntemi
                </span>
                <div className="grid grid-cols-2 gap-2 rounded-xl bg-black/45 p-1">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('card')}
                    className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-all ${
                      paymentMethod === 'card'
                        ? 'bg-white text-[#0A0C12] shadow-sm'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    <CreditCard className="h-3.5 w-3.5" />
                    <span>Kredi / Banka Kartı</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('express')}
                    className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-all ${
                      paymentMethod === 'express'
                        ? 'bg-white text-[#0A0C12] shadow-sm'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    <Smartphone className="h-3.5 w-3.5" />
                    <span>Hızlı Ödeme</span>
                  </button>
                </div>
              </div>

              {paymentMethod === 'card' ? (
                <div className="space-y-3">
                  {/* Live Luxury Virtual Credit Card Preview */}
                  <div className="relative overflow-hidden rounded-2xl border border-[#F5E6C8]/25 bg-gradient-to-br from-[#1C202B] via-[#12151E] to-[#231C12] p-4 shadow-xl">
                    <div className="flex items-center justify-between">
                      <div className="h-7 w-10 rounded-md bg-gradient-to-br from-[#F5E6C8] to-[#B58932] opacity-85" />
                      <span className="text-xs font-bold tracking-[0.16em] text-[#F5E6C8]">
                        {detectedCardBrand}
                      </span>
                    </div>

                    <div className="mt-5 font-mono text-base tracking-[0.2em] text-white sm:text-lg">
                      {cardNumber || '•••• •••• •••• ••••'}
                    </div>

                    <div className="mt-4 flex items-end justify-between text-[11px]">
                      <div>
                        <span className="block text-[9px] tracking-wider text-zinc-400 uppercase">
                          Kart Sahibi
                        </span>
                        <span className="font-semibold tracking-wide text-zinc-100 uppercase">
                          {buyerName.trim() || 'AD SOYAD'}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="block text-[9px] tracking-wider text-zinc-400 uppercase">
                          SKT
                        </span>
                        <span className="font-mono font-semibold text-zinc-100">
                          {cardExpiry || 'AA/YY'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Card Form Inputs */}
                  <input
                    type="text"
                    inputMode="numeric"
                    value={cardNumber}
                    onChange={(e) =>
                      setCardNumber(formatCardNumber(e.target.value))
                    }
                    placeholder="Kart Numarası (4532 0000 0000 0000)"
                    className="w-full rounded-xl border border-white/12 bg-white/5 px-3.5 py-2.5 font-mono text-xs text-white placeholder:font-sans placeholder:text-zinc-500 focus:border-[#F5E6C8]/60 focus:outline-none"
                  />
                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      inputMode="numeric"
                      value={cardExpiry}
                      onChange={(e) =>
                        setCardExpiry(formatExpiry(e.target.value))
                      }
                      placeholder="Son Kullanma (AA/YY)"
                      className="w-full rounded-xl border border-white/12 bg-white/5 px-3.5 py-2.5 font-mono text-xs text-white placeholder:font-sans placeholder:text-zinc-500 focus:border-[#F5E6C8]/60 focus:outline-none"
                    />
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      value={cardCvv}
                      onChange={(e) =>
                        setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4))
                      }
                      placeholder="CVV"
                      className="w-full rounded-xl border border-white/12 bg-white/5 px-3.5 py-2.5 font-mono text-xs text-white placeholder:font-sans placeholder:text-zinc-500 focus:border-[#F5E6C8]/60 focus:outline-none"
                    />
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-white/12 bg-white/5 p-5 text-center">
                  <Smartphone className="mx-auto h-8 w-8 text-[#F5E6C8]" />
                  <p className="mt-2.5 text-sm font-semibold text-white">
                    Tek Tıkla Dijital Cüzdan Ödemesi
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                    Kart bilgisi girmeden kayıtlı dijital cüzdanınızla anında
                    onaylayıp QR biletinizi oluşturabilirsiniz.
                  </p>
                </div>
              )}

              {/* Terms Checkbox */}
              <label className="flex cursor-pointer items-start gap-2.5 text-[11px] leading-relaxed text-zinc-400">
                <input
                  type="checkbox"
                  checked={acceptTerms}
                  onChange={(e) => setAcceptTerms(e.target.checked)}
                  className="mt-0.5 h-3.5 w-3.5 accent-[#D4A338]"
                />
                <span>
                  Ön bilgilendirme formunu ve mesafeli bilet satış sözleşmesini
                  onaylıyorum.
                </span>
              </label>

              {formError && (
                <div className="rounded-xl border border-red-400/30 bg-red-500/15 px-3.5 py-2 text-xs text-red-200">
                  {formError}
                </div>
              )}
            </div>

            {/* Submit CTA */}
            <div className="space-y-2 pt-2">
              <button
                type="submit"
                disabled={isProcessing}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#F5E6C8] px-5 py-3.5 text-sm font-bold text-[#090B0F] shadow-lg shadow-[#F5E6C8]/15 transition-all hover:bg-white active:scale-[0.99] disabled:cursor-wait disabled:opacity-70"
              >
                {isProcessing ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#090B0F]/30 border-t-[#090B0F]" />
                    <span>Ödeme Doğrulanıyor...</span>
                  </>
                ) : (
                  <>
                    <Lock className="h-4 w-4" />
                    <span>
                      Güvenli Ödemeyi Tamamla • {pricing.grandTotal} ₺
                    </span>
                  </>
                )}
              </button>

              <div className="flex items-center justify-center gap-1.5 text-[11px] text-zinc-500">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                <span>256-bit SSL &amp; 3D Secure korumalı demo ödeme</span>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
