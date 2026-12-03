import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertTriangle, XCircle, Info, X } from 'lucide-react';

const STYLES = {
  success: {
    icon: CheckCircle2,
    border: 'border-emerald-200',
    iconColor: 'text-emerald-600',
    bg: 'bg-emerald-50/70',
  },
  warning: {
    icon: AlertTriangle,
    border: 'border-amber-200',
    iconColor: 'text-amber-600',
    bg: 'bg-amber-50/70',
  },
  error: {
    icon: XCircle,
    border: 'border-red-200',
    iconColor: 'text-red-600',
    bg: 'bg-red-50/70',
  },
  info: {
    icon: Info,
    border: 'border-[#5B67F1]/25',
    iconColor: 'text-[#5B67F1]',
    bg: 'bg-[#5B67F1]/5',
  },
};

export default function ToastNotification({ toasts = [], onDismiss }) {
  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      <AnimatePresence>
        {toasts.map((t) => {
          const style = STYLES[t.type] || STYLES.info;
          const Icon = style.icon;
          return (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 16, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.97 }}
              className={`pointer-events-auto rounded-2xl border ${style.border} bg-white/95 backdrop-blur-md p-3.5 shadow-lg flex items-start gap-3`}
            >
              <div className={`mt-0.5 rounded-lg p-1.5 ${style.bg}`}>
                <Icon className={`h-4 w-4 ${style.iconColor}`} />
              </div>
              <div className="flex-1 min-w-0">
                {t.title && <p className="text-xs font-semibold text-[#172033]">{t.title}</p>}
                {t.message && <p className="text-xs text-[#64748B] mt-0.5 leading-relaxed">{t.message}</p>}
              </div>
              <button
                onClick={() => onDismiss(t.id)}
                className="text-[#94A3B8] hover:text-[#172033] p-0.5"
                aria-label="Close notification"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
