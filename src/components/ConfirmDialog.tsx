import React from 'react';
import { X } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  destructive?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel,
  destructive = true,
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div className="w-full max-w-sm rounded-2xl border border-[#DFE3EE] dark:border-[#222B4A] bg-white dark:bg-[#12182D] p-6">
        <div className="flex items-start justify-between gap-4">
          <h2
            id="confirm-dialog-title"
            className="font-display text-lg font-bold text-[#11182E] dark:text-[#EEF0F7]"
          >
            {title}
          </h2>
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            aria-label={cancelLabel}
            className="min-w-[36px] min-h-[36px] -mt-1 -mr-1 rounded-lg flex items-center justify-center text-[#5C6782] hover:bg-[#EEF0F7] dark:hover:bg-[#18203B] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="mt-2 text-sm text-[#475372] dark:text-[#93A0C2] leading-relaxed">{message}</p>
        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="min-h-[44px] px-4 rounded-xl border border-[#DFE3EE] dark:border-[#222B4A] text-sm font-medium text-[#11182E] dark:text-[#EEF0F7] hover:bg-[#F5F6FA] dark:hover:bg-[#18203B] transition-colors cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className={`min-h-[44px] px-4 rounded-xl text-sm font-semibold text-white transition-colors cursor-pointer disabled:opacity-60 ${
              destructive
                ? 'bg-[#C0264B] hover:bg-[#9F1239]'
                : 'bg-[#1B2A59] hover:bg-[#142147]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
