import { CircleAlert, CircleCheck, X } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { ToastContext } from './toastContext.js';

const TOAST_DURATION_MS = 4500;
// How long a dismissed toast takes to fade out before it is removed.
const LEAVE_MS = 200;

export default function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismissToast = useCallback((id) => {
    setToasts((current) => current.map((toast) => (toast.id === id ? { ...toast, leaving: true } : toast)));
    setTimeout(() => setToasts((current) => current.filter((toast) => toast.id !== id)), LEAVE_MS);
  }, []);

  const showToast = useCallback(
    ({ title, description, tone = 'success' }) => {
      const id = crypto.randomUUID();
      setToasts((current) => [...current, { id, title, description, tone }]);
      setTimeout(() => dismissToast(id), TOAST_DURATION_MS);
    },
    [dismissToast],
  );

  const value = useMemo(() => ({ showToast }), [showToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      {/* Top of the screen on phones, so toasts never cover the fixed booking bar; bottom right from sm up. */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 top-3 z-50 flex flex-col items-center gap-2 px-4 sm:inset-x-auto sm:top-auto sm:right-6 sm:bottom-6 sm:items-end"
      >
        {toasts.map((toast) => {
          const Icon = toast.tone === 'error' ? CircleAlert : CircleCheck;
          return (
            <div
              key={toast.id}
              role="status"
              className={`pointer-events-auto flex w-full max-w-sm animate-toast-in items-start gap-3 rounded-xl border border-line bg-white p-4 shadow-raised transition duration-200 ${
                toast.leaving ? 'opacity-0 motion-safe:translate-y-1 motion-safe:scale-[0.98]' : ''
              }`}
            >
              <Icon
                aria-hidden="true"
                className={`mt-0.5 size-5 shrink-0 ${toast.tone === 'error' ? 'text-accent' : 'text-emerald-600'}`}
              />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{toast.title}</p>
                {toast.description && <p className="mt-0.5 text-sm text-muted">{toast.description}</p>}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="-m-1.5 rounded-lg p-1.5 text-muted hover:bg-subtle hover:text-ink focus-visible:outline-2 focus-visible:outline-ink"
                aria-label="Dismiss notification"
              >
                <X aria-hidden="true" className="size-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
