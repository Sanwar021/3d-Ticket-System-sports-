import { AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { useBookingStore } from '../store/useBookingStore';

export function Toast() {
  const toast = useBookingStore((s) => s.toast);
  if (!toast) return null;

  const icon =
    toast.tone === 'success' ? (
      <CheckCircle2 className="h-4 w-4 text-emerald-300 shrink-0" />
    ) : toast.tone === 'warning' ? (
      <AlertTriangle className="h-4 w-4 text-amber-300 shrink-0" />
    ) : (
      <Info className="h-4 w-4 text-teal-300 shrink-0" />
    );

  const ringClass =
    toast.tone === 'success'
      ? 'border-emerald-400/35'
      : toast.tone === 'warning'
        ? 'border-amber-400/40'
        : 'border-teal-400/30';

  return (
    <div className="pointer-events-none fixed top-24 sm:top-6 left-1/2 -translate-x-1/2 z-[60] max-w-[92vw]">
      <div
        className={`glass-pill flex items-center gap-2.5 rounded-full px-4 py-2.5 text-xs font-medium text-white ${ringClass} animate-fade-slide-up shadow-2xl`}
      >
        {icon}
        <span className="truncate">{toast.message}</span>
      </div>
    </div>
  );
}
