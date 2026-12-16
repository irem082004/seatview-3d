import { useRef } from 'react';
import { Box, Lightbulb, Palette, RotateCw, Ticket, X } from 'lucide-react';
import {
  BookingStage,
  LeatherTheme,
  SHOWTIME_INFO,
} from '../../data/cinemaLayout';

interface MinimalTopBarProps {
  stage: BookingStage;
  leatherTheme: LeatherTheme;
  manualLightsOn: boolean;
  purchasedCount: number;
  customModelName: string | null;
  isLoadingModel: boolean;
  onToggleTheme: () => void;
  onToggleLights: () => void;
  onOpenMyTicket: () => void;
  onUploadGLB: (file: File) => void;
  onRotateGLB: () => void;
  onClearGLB: () => void;
}

const STAGE_TITLES: Record<BookingStage, string> = {
  zone: 'Adım 1 • Bölüm Seçimi',
  seat: 'Adım 2 • Koltuk Seçimi',
  pov: 'Adım 3 • Koltuktan Bakış (POV)',
  checkout: 'Ödeme & Sipariş Özeti',
  ticket: 'Dijital Bilet',
};

export function MinimalTopBar({
  stage,
  leatherTheme,
  manualLightsOn,
  purchasedCount,
  customModelName,
  isLoadingModel,
  onToggleTheme,
  onToggleLights,
  onOpenMyTicket,
  onUploadGLB,
  onRotateGLB,
  onClearGLB,
}: MinimalTopBarProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-center justify-between px-4 py-4 sm:px-6 sm:py-5">
      <div className="pointer-events-auto flex items-center gap-3 rounded-full border border-white/12 bg-[#0A0C10]/70 px-4 py-2 backdrop-blur-md">
        <span className="h-2 w-2 rounded-full bg-[#F5E6C8]" />
        <div className="flex items-center gap-2.5 text-xs">
          <span className="font-semibold tracking-[0.12em] text-white uppercase">
            {SHOWTIME_INFO.venue}
          </span>
          <span className="hidden h-3 w-px bg-white/15 sm:inline-block" />
          <span className="hidden text-zinc-400 sm:inline">
            {STAGE_TITLES[stage]}
          </span>
        </div>
      </div>

      <div className="pointer-events-auto flex items-center gap-2">
        {purchasedCount > 0 && stage !== 'ticket' && (
          <button
            type="button"
            onClick={onOpenMyTicket}
            className="flex cursor-pointer items-center gap-1.5 rounded-full border border-[#D4A338]/50 bg-[#D4A338]/20 px-3 py-1.5 text-xs font-semibold text-[#F5E6C8] backdrop-blur-md transition-colors hover:bg-[#D4A338]/30"
          >
            <Ticket className="h-3.5 w-3.5" />
            <span>Biletim ({purchasedCount})</span>
          </button>
        )}

        <button
          type="button"
          onClick={onToggleTheme}
          title="Koltuk deri temasını değiştir (Siyah / Bordo VIP)"
          className="flex cursor-pointer items-center gap-1.5 rounded-full border border-white/12 bg-[#0A0C10]/70 px-3 py-1.5 text-xs font-medium text-zinc-200 backdrop-blur-md transition-colors hover:border-white/25 hover:bg-white/10"
        >
          <Palette className="h-3.5 w-3.5 text-[#F5E6C8]" />
          <span className="hidden sm:inline">
            {leatherTheme === 'black' ? 'Siyah Deri' : 'Bordo VIP'}
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleLights}
          title={manualLightsOn ? 'Salon ışıklarını kıs' : 'Salon ışıklarını aç'}
          className={`flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium backdrop-blur-md transition-colors ${
            manualLightsOn
              ? 'border-[#F5E6C8]/35 bg-[#F5E6C8]/15 text-[#F5E6C8]'
              : 'border-white/12 bg-[#0A0C10]/70 text-zinc-300 hover:border-white/25 hover:bg-white/10'
          }`}
        >
          <Lightbulb className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">
            {manualLightsOn ? 'Işık Açık' : 'Sinema Modu'}
          </span>
        </button>

        <div className="flex items-center gap-0.5 rounded-full border border-white/12 bg-[#0A0C10]/70 p-0.5 backdrop-blur-md">
          <input
            ref={fileInputRef}
            type="file"
            accept=".glb,.gltf"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onUploadGLB(file);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            disabled={isLoadingModel}
            onClick={() => fileInputRef.current?.click()}
            title="Özel .GLB koltuk modeli yükle"
            className="flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium text-zinc-300 transition-colors hover:bg-white/10 hover:text-white"
          >
            <Box className="h-3.5 w-3.5 text-zinc-400" />
            <span className="hidden max-w-[110px] truncate md:inline">
              {isLoadingModel ? 'Yükleniyor...' : customModelName ?? '.GLB'}
            </span>
          </button>
          {customModelName && (
            <>
              <button
                type="button"
                onClick={onRotateGLB}
                title="90° döndür"
                className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-zinc-300 hover:bg-white/10"
              >
                <RotateCw className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={onClearGLB}
                title="Varsayılana dön"
                className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-zinc-400 hover:bg-red-500/20 hover:text-red-300"
              >
                <X className="h-3 w-3" />
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
