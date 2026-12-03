import React from 'react';
import { X, ShieldAlert } from 'lucide-react';

export default function ConfirmationModal({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'primary',
  loading = false,
  onConfirm,
  onCancel,
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#172033]/35 backdrop-blur-xs p-4">
      <div className="w-full max-w-md rounded-2xl border border-[#E8EDF4] bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-[#5B67F1]/10 text-[#5B67F1] flex items-center justify-center">
              <ShieldAlert className="h-4.5 w-4.5" />
            </div>
            <h3 className="text-base font-semibold text-[#172033]">{title}</h3>
          </div>
          <button onClick={onCancel} className="text-[#94A3B8] hover:text-[#172033]">
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-3 text-sm text-[#64748B] leading-relaxed">{description}</p>
        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button onClick={onCancel} disabled={loading} className="os-btn-secondary">
            {cancelLabel}
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className={
              variant === 'danger'
                ? 'inline-flex items-center justify-center rounded-full bg-red-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50'
                : 'os-btn-primary'
            }
          >
            {loading ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
