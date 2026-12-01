import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';

export type ToastVariant = 'success' | 'error' | 'info' | 'warning';

export interface ToastOptions {
  title?: string;
  duration?: number;
}

interface ToastItem {
  id: string;
  variant: ToastVariant;
  message: string;
  title?: string;
  duration: number;
}

interface ToastApi {
  success: (message: string, options?: ToastOptions) => void;
  error: (message: string, options?: ToastOptions) => void;
  info: (message: string, options?: ToastOptions) => void;
  warning: (message: string, options?: ToastOptions) => void;
}

interface ToastContextValue {
  toast: ToastApi;
  dismiss: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

const VARIANT_STYLES: Record<
  ToastVariant,
  {
    icon: typeof CheckCircle2;
    accent: string;
    iconColor: string;
    defaultTitle: string;
  }
> = {
  success: {
    icon: CheckCircle2,
    accent: 'border-l-emerald-500',
    iconColor: 'text-emerald-500 dark:text-emerald-400',
    defaultTitle: 'Success',
  },
  error: {
    icon: XCircle,
    accent: 'border-l-rose-500',
    iconColor: 'text-rose-500 dark:text-rose-400',
    defaultTitle: 'Error',
  },
  info: {
    icon: Info,
    accent: 'border-l-[#3B82F6]',
    iconColor: 'text-[#3B82F6] dark:text-[#60A5FA]',
    defaultTitle: 'Notice',
  },
  warning: {
    icon: AlertTriangle,
    accent: 'border-l-amber-500',
    iconColor: 'text-amber-500 dark:text-amber-400',
    defaultTitle: 'Attention',
  },
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback(
    (variant: ToastVariant, message: string, options?: ToastOptions) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const duration = options?.duration ?? 4200;

      setToasts((prev) => [
        ...prev.slice(-4),
        {
          id,
          variant,
          message,
          title: options?.title,
          duration,
        },
      ]);

      if (duration > 0) {
        window.setTimeout(() => {
          dismiss(id);
        }, duration);
      }
    },
    [dismiss]
  );

  const toast = useMemo<ToastApi>(
    () => ({
      success: (message, options) => pushToast('success', message, options),
      error: (message, options) => pushToast('error', message, options),
      info: (message, options) => pushToast('info', message, options),
      warning: (message, options) => pushToast('warning', message, options),
    }),
    [pushToast]
  );

  return (
    <ToastContext.Provider value={{ toast, dismiss }}>
      {children}
      <div
        aria-live="polite"
        aria-label="Notifications"
        className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-full max-w-sm flex-col gap-2.5 sm:right-6 sm:bottom-6"
      >
        <AnimatePresence mode="popLayout">
          {toasts.map((item) => {
            const meta = VARIANT_STYLES[item.variant];
            const Icon = meta.icon;
            return (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, y: 20, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, x: 24, scale: 0.95 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                role="status"
                className={`pointer-events-auto flex items-start gap-3 rounded-xl border border-slate-200/90 border-l-4 bg-white/95 p-4 shadow-lg backdrop-blur-md dark:border-[#1E3A5F] dark:bg-[#112240]/95 ${meta.accent}`}
              >
                <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${meta.iconColor}`} />
                <div className="min-w-0 flex-1">
                  <p className="font-display text-sm font-semibold text-[#0A192F] dark:text-white">
                    {item.title ?? meta.defaultTitle}
                  </p>
                  <p className="mt-0.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {item.message}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => dismiss(item.id)}
                  aria-label="Dismiss notification"
                  className="rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-[#1E3A5F] dark:hover:text-slate-200"
                >
                  <X className="h-4 w-4" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
}
