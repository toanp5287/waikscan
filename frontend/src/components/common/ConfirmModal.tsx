interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  isLoading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  isOpen,
  title,
  description,
  confirmLabel = 'Xác nhận',
  cancelLabel = 'Hủy',
  isLoading = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm px-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
    >
      <div className="glass-card w-full max-w-sm rounded-[24px] p-5 flex flex-col gap-4 bg-surface/95">
        <div className="flex flex-col gap-1.5">
          <h3
            id="confirm-modal-title"
            className="text-[17px] font-semibold text-on-surface"
          >
            {title}
          </h3>
          <p className="text-[13px] leading-[18px] text-on-surface-variant">
            {description}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            disabled={isLoading}
            onClick={onCancel}
            className="glass-pill h-11 rounded-full text-[14px] font-semibold text-on-surface-variant hover:text-on-surface transition-colors disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={isLoading}
            onClick={onConfirm}
            className="h-11 rounded-full bg-error text-white text-[14px] font-semibold transition-opacity hover:opacity-90 active:scale-[0.98] disabled:opacity-50"
          >
            {isLoading ? 'Đang xử lý...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
