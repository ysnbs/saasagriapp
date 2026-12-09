import { createContext, use, useCallback, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from './Icon.jsx';

const ToastContext = createContext(null);
const DURATION = 4000;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(1);
  const { t } = useTranslation();

  // Mark as leaving first so the exit transition plays, then remove.
  const dismiss = useCallback((id) => {
    setToasts((list) => list.map((x) => (x.id === id ? { ...x, leaving: true } : x)));
    setTimeout(() => setToasts((list) => list.filter((x) => x.id !== id)), 200);
  }, []);

  const push = useCallback(
    (tone, message) => {
      const id = nextId.current++;
      setToasts((list) => [...list.slice(-2), { id, tone, message }]);
      setTimeout(() => dismiss(id), tone === 'error' ? DURATION * 1.5 : DURATION);
    },
    [dismiss],
  );

  const api = useMemo(
    () => ({ success: (m) => push('success', m), error: (m) => push('error', m) }),
    [push],
  );

  return (
    <ToastContext value={api}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-16 z-50 xl:bottom-0 flex flex-col items-center gap-2 px-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
        aria-live="polite"
        role="status"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            data-leaving={toast.leaving || undefined}
            className={`toast pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-card px-4 py-3 shadow-[var(--shadow-float)] ${
              toast.tone === 'error' ? 'bg-rust text-white' : 'bg-soil text-pasture'
            }`}
          >
            <Icon name={toast.tone === 'error' ? 'alert' : 'check'} className="size-5 shrink-0" />
            <p className="flex-1 text-sm font-medium">{toast.message}</p>
            <button
              type="button"
              onClick={() => dismiss(toast.id)}
              className="-me-2 inline-flex size-11 items-center justify-center rounded-control opacity-80 hover:opacity-100 cursor-pointer"
              aria-label={t('common.close')}
            >
              <Icon name="close" className="size-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext>
  );
}

export function useToast() {
  const ctx = use(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>');
  return ctx;
}
