import { useMemo } from 'react';
import { Check, Download, Eye, RotateCcw } from 'lucide-react';
import { PurchasedOrder, SHOWTIME_INFO } from '../../data/cinemaLayout';
import { downloadTicketPNG } from '../../utils/ticketDownloader';

interface TicketOverlayProps {
  order: PurchasedOrder;
  onWatchFromSeat: () => void;
  onStartOver: () => void;
}

function ProceduralQR({ seedText }: { seedText: string }) {
  const cells = useMemo(() => {
    let hash = 2166136261;
    for (let i = 0; i < seedText.length; i++) {
      hash ^= seedText.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    const grid = 11;
    const out: boolean[][] = [];
    for (let y = 0; y < grid; y++) {
      const row: boolean[] = [];
      for (let x = 0; x < grid; x++) {
        const inTL = x < 3 && y < 3;
        const inTR = x >= grid - 3 && y < 3;
        const inBL = x < 3 && y >= grid - 3;
        if (inTL || inTR || inBL) {
          const lx = x < 3 ? x : x - (grid - 3);
          const ly = y < 3 ? y : y - (grid - 3);
          row.push(
            lx === 0 || lx === 2 || ly === 0 || ly === 2 || (lx === 1 && ly === 1)
          );
        } else {
          hash = Math.imul(hash ^ (x * 31 + y * 17), 16777619);
          row.push((hash & 3) !== 0);
        }
      }
      out.push(row);
    }
    return out;
  }, [seedText]);

  return (
    <div className="shrink-0 rounded-xl bg-white p-2 shadow-md">
      <svg
        viewBox="0 0 11 11"
        className="h-18 w-18"
        shapeRendering="crispEdges"
        aria-label="Dijital Bilet QR Kodu"
      >
        {cells.map((row, y) =>
          row.map((filled, x) =>
            filled ? (
              <rect
                key={`${x}-${y}`}
                x={x}
                y={y}
                width={1}
                height={1}
                fill="#0A0C12"
              />
            ) : null
          )
        )}
      </svg>
    </div>
  );
}

export function TicketOverlay({
  order,
  onWatchFromSeat,
  onStartOver,
}: TicketOverlayProps) {
  const seatSummary = order.seats
    .map((s) => `${s.seat.rowLabel}${s.seat.seatNumber}`)
    .join(', ');

  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center p-4">
      <div className="pointer-events-auto w-full max-w-[460px] rounded-2xl border border-white/25 bg-[#0A0C12]/72 p-6 text-white shadow-2xl shadow-black/75 backdrop-blur-xl">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-[10.5px] font-semibold tracking-wider text-emerald-300 uppercase">
              <Check className="h-3 w-3 stroke-[2.5]" />
              <span>Ödeme Başarılı • Bilet Hazır</span>
            </div>

            <h2 className="mt-2.5 text-lg font-bold tracking-[0.05em] text-white uppercase">
              {SHOWTIME_INFO.movieTitle}
            </h2>
            <p className="mt-0.5 text-xs text-zinc-300">
              {SHOWTIME_INFO.venue} • {SHOWTIME_INFO.dateLabel}{' '}
              {order.showtime.time}
            </p>
            <p className="mt-1 text-[11px] text-zinc-400">
              Sayın <span className="font-semibold text-white">{order.buyerName}</span> •{' '}
              {order.buyerEmail}
            </p>
          </div>

          <ProceduralQR seedText={`${order.pnrCode}-${seatSummary}`} />
        </div>

        <div className="my-4 border-t border-dashed border-white/20" />

        <div className="grid grid-cols-3 gap-3 text-xs">
          <div>
            <span className="block text-[10px] tracking-wider text-zinc-400 uppercase">
              Koltuklar
            </span>
            <span className="mt-0.5 block font-bold text-white">
              {seatSummary}
            </span>
          </div>
          <div>
            <span className="block text-[10px] tracking-wider text-zinc-400 uppercase">
              Kod (PNR)
            </span>
            <span className="mt-0.5 block font-mono font-bold text-[#F5E6C8]">
              {order.pnrCode}
            </span>
          </div>
          <div className="text-right">
            <span className="block text-[10px] tracking-wider text-zinc-400 uppercase">
              Ödenen
            </span>
            <span className="mt-0.5 block font-bold text-white">
              {order.totalPaid} ₺
            </span>
          </div>
        </div>

        {order.concessions.length > 0 && (
          <div className="mt-3 rounded-xl bg-white/6 px-3 py-2 text-[11px] text-zinc-300">
            <span className="font-semibold text-[#F5E6C8]">Büfe: </span>
            {order.concessions
              .map((c) => `${c.qty}× ${c.item.name}`)
              .join(' • ')}
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => downloadTicketPNG(order)}
            className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#F5E6C8] px-3.5 py-2.5 text-xs font-bold text-[#090B0F] shadow-md transition-colors hover:bg-white"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Bileti İndir (PNG)</span>
          </button>

          <button
            type="button"
            onClick={onWatchFromSeat}
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-white/20"
          >
            <Eye className="h-3.5 w-3.5 text-[#F5E6C8]" />
            <span>Koltuktan İzle</span>
          </button>

          <button
            type="button"
            onClick={onStartOver}
            title="Yeni Bilet Al"
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-xs font-semibold text-zinc-300 transition-colors hover:bg-black/60 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Yeni Bilet</span>
          </button>
        </div>
      </div>
    </div>
  );
}
