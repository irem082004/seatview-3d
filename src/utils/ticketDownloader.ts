import { PurchasedOrder, SHOWTIME_INFO } from '../data/cinemaLayout';

/**
 * Generates and downloads a crisp 1200x520 PNG digital IMAX cinema ticket.
 */
export function downloadTicketPNG(order: PurchasedOrder) {
  const w = 1200;
  const h = 520;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Deep obsidian luxury background
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#0A0C12');
  bg.addColorStop(0.65, '#131620');
  bg.addColorStop(1, '#1A1610');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle gold outer border
  ctx.strokeStyle = 'rgba(245, 230, 200, 0.35)';
  ctx.lineWidth = 3;
  ctx.strokeRect(20, 20, w - 40, h - 40);

  // Dashed ticket stub perforation line
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.setLineDash([10, 10]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(840, 24);
  ctx.lineTo(840, h - 24);
  ctx.stroke();
  ctx.restore();

  // Left side: Movie & Buyer details
  ctx.fillStyle = '#D4A338';
  ctx.font = '700 18px Inter, system-ui, sans-serif';
  ctx.fillText(SHOWTIME_INFO.venue, 64, 82);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 38px Inter, system-ui, sans-serif';
  ctx.fillText(SHOWTIME_INFO.movieTitle, 64, 140);

  ctx.fillStyle = '#A1A1AA';
  ctx.font = '500 20px Inter, system-ui, sans-serif';
  ctx.fillText(
    `${SHOWTIME_INFO.dateLabel} • ${order.showtime.time} • ${order.showtime.format}`,
    64,
    180
  );

  // Seat chips summary
  const seatSummary = order.seats
    .map(
      (s) =>
        `${s.seat.rowLabel}${s.seat.seatNumber} (${
          s.category === 'student' ? 'Öğrenci' : 'Tam'
        })`
    )
    .join('   •   ');

  ctx.fillStyle = '#9CA3AF';
  ctx.font = '600 15px Inter, system-ui, sans-serif';
  ctx.fillText('KOLTUKLAR', 64, 246);

  ctx.fillStyle = '#F5E6C8';
  ctx.font = '700 26px Inter, system-ui, sans-serif';
  ctx.fillText(seatSummary, 64, 284);

  // Buyer info & total
  ctx.fillStyle = '#9CA3AF';
  ctx.font = '600 15px Inter, system-ui, sans-serif';
  ctx.fillText('İZLEYİCİ', 64, 355);
  ctx.fillText('TOPLAM ÖDENEN', 460, 355);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '600 22px Inter, system-ui, sans-serif';
  ctx.fillText(order.buyerName, 64, 390);
  ctx.fillText(`${order.totalPaid} ₺`, 460, 390);

  if (order.concessions.length > 0) {
    const foodText = order.concessions
      .map((c) => `${c.qty}× ${c.item.name}`)
      .join(', ');
    ctx.fillStyle = '#A1A1AA';
    ctx.font = '500 17px Inter, system-ui, sans-serif';
    ctx.fillText(`Büfe: ${foodText}`, 64, 448);
  }

  // Right stub: PNR + crisp procedural QR code
  ctx.fillStyle = '#9CA3AF';
  ctx.font = '600 15px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('REZERVASYON KODU', 1020, 92);

  ctx.fillStyle = '#F5E6C8';
  ctx.font = '800 32px monospace';
  ctx.fillText(order.pnrCode, 1020, 134);

  // White QR container
  const qrBoxSize = 230;
  const qrX = 1020 - qrBoxSize / 2;
  const qrY = 172;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(qrX, qrY, qrBoxSize, qrBoxSize, 16);
  ctx.fill();

  const grid = 13;
  const pad = 18;
  const cell = (qrBoxSize - pad * 2) / grid;
  let hash = 2166136261;
  const seed = `${order.pnrCode}-${order.buyerEmail}`;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  ctx.fillStyle = '#090B0F';
  for (let y = 0; y < grid; y++) {
    for (let x = 0; x < grid; x++) {
      const inTL = x < 3 && y < 3;
      const inTR = x >= grid - 3 && y < 3;
      const inBL = x < 3 && y >= grid - 3;
      let filled = false;
      if (inTL || inTR || inBL) {
        const lx = x < 3 ? x : x - (grid - 3);
        const ly = y < 3 ? y : y - (grid - 3);
        filled =
          lx === 0 || lx === 2 || ly === 0 || ly === 2 || (lx === 1 && ly === 1);
      } else {
        hash = Math.imul(hash ^ (x * 37 + y * 19), 16777619);
        filled = (hash & 3) !== 0;
      }
      if (filled) {
        ctx.fillRect(qrX + pad + x * cell, qrY + pad + y * cell, cell + 0.4, cell + 0.4);
      }
    }
  }

  ctx.fillStyle = '#A1A1AA';
  ctx.font = '500 15px Inter, system-ui, sans-serif';
  ctx.fillText('Girişte QR kodu okutunuz', 1020, 444);

  const link = document.createElement('a');
  link.download = `${order.pnrCode}-bilet.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
