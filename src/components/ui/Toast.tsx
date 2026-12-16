import { CheckCircle2 } from 'lucide-react';

interface ToastProps {
  message: string | null;
}

export function Toast({ message }: ToastProps) {
  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed top-20 left-1/2 z-30 -translate-x-1/2 sm:top-5 sm:right-5 sm:left-auto sm:translate-x-0"
    >
      <div className="flex items-center gap-2 rounded-full border border-zinc-200/90 bg-white/95 px-4 py-2 text-sm font-medium text-[#18181B] shadow-xl shadow-black/20 backdrop-blur-md">
        <CheckCircle2 className="h-4 w-4 text-[#C6922C]" />
        <span>{message}</span>
      </div>
    </div>
  );
}
