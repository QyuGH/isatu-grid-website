import { Warning, X } from '@phosphor-icons/react';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  open,
  title,
  message,
  confirmLabel,
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md bg-white border border-neutral-300 p-6 rounded-none">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Warning size={20} weight="bold" className="text-black shrink-0" />
            <h3 className="heading-4 text-black">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="p-1.5 border border-neutral-300 text-black rounded-none hover:border-black motion-fast"
          >
            <X size={14} />
          </button>
        </div>

        <p className="body-sm text-neutral-600 mt-3">{message}</p>

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="border border-neutral-300 px-4 py-2 label text-black rounded-none motion-fast hover:border-black"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="bg-black text-white px-4 py-2 label font-semibold rounded-none motion-fast hover:bg-neutral-800 disabled:opacity-50"
          >
            {loading ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
