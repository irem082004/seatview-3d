import { Eye, LayoutGrid } from 'lucide-react';
import { ViewMode } from '../../data/venueLayout';

interface TopPillProps {
  viewMode: ViewMode;
  onChangeViewMode: (mode: ViewMode) => void;
}

export function TopPill({ viewMode, onChangeViewMode }: TopPillProps) {
  return (
    <header className="pointer-events-auto fixed top-4 left-4 z-20 flex flex-wrap items-center gap-2 sm:top-5 sm:left-5 sm:gap-3">
      <div className="flex flex-wrap items-center gap-2.5 rounded-full border border-zinc-200/90 bg-white/95 px-4 py-2 shadow-lg shadow-zinc-900/8 backdrop-blur-md sm:gap-3">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 shrink-0 rounded-full bg-[#D4A338]" />
          <span className="text-xs font-semibold tracking-tight text-[#18181B] sm:text-sm">
            Ana Sahne — Konser &amp; Gösteri Salonu
          </span>
        </div>

        <div className="hidden h-4 w-px bg-zinc-200 sm:block" />

        <div
          className="flex items-center rounded-full bg-[#F4F4F5] p-0.5"
          role="tablist"
          aria-label="Görünüm modu"
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'overview'}
            onClick={() => onChangeViewMode('overview')}
            className={`flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-all ${
              viewMode === 'overview'
                ? 'bg-white text-[#18181B] shadow-sm'
                : 'text-zinc-500 hover:text-[#18181B]'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            <span>Genel Bakış</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'pov'}
            onClick={() => onChangeViewMode('pov')}
            className={`flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-all ${
              viewMode === 'pov'
                ? 'bg-[#D4A338] text-[#18181B] shadow-sm'
                : 'text-zinc-500 hover:text-[#18181B]'
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            <span>Koltuktan Bak</span>
          </button>
        </div>
      </div>
    </header>
  );
}
