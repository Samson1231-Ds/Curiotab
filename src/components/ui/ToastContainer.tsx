import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useBookTabToasts } from '../../context/BookTabContext';

export function ToastContainer() {
  const { toasts, dismissToast } = useBookTabToasts();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full px-4 sm:px-0 pointer-events-none"
    >
      {toasts.map((toast) => {
        const Icon =
          toast.tone === 'success'
            ? CheckCircle2
            : toast.tone === 'error'
              ? AlertCircle
              : Info;
        const iconColor =
          toast.tone === 'success'
            ? 'text-[var(--bt-success)]'
            : toast.tone === 'error'
              ? 'text-[var(--bt-danger)]'
              : 'text-[var(--bt-accent)]';

        return (
          <div
            key={toast.id}
            role="status"
            className="pointer-events-auto paper-panel-strong rounded-[10px] px-3.5 py-2.5 flex items-center gap-2.5 text-sm"
          >
            <Icon className={`w-4 h-4 shrink-0 ${iconColor}`} strokeWidth={1.75} aria-hidden="true" />
            <span className="flex-1 text-[var(--bt-text)] font-medium">{toast.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="p-1 rounded-[6px] text-[var(--bt-text-muted)] hover:text-[var(--bt-text)] hover:bg-[var(--bt-surface-2)] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
