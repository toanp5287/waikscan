import { Drawer } from 'vaul';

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
  return (
    <Drawer.Root
      open={isOpen}
      onOpenChange={(open) => {
        if (!open && !isLoading) {
          onCancel();
        }
      }}
    >
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm will-change-transform transform-gpu" />
        <Drawer.Content className="fixed bottom-0 left-0 right-0 z-[100] mx-auto w-full max-w-md outline-none will-change-transform transform-gpu">
          <div className="glass-card rounded-t-[28px] border-b-0 bg-[#11181c]/95 backdrop-blur-xl px-5 pt-3 pb-[calc(env(safe-area-inset-bottom)+24px)] flex flex-col gap-4">
            <Drawer.Handle className="mx-auto w-10 h-1.5 rounded-full bg-white/25" />

            <div className="flex flex-col gap-1.5 pt-1">
              <Drawer.Title className="text-[18px] font-semibold text-on-surface">
                {title}
              </Drawer.Title>
              <Drawer.Description className="text-[13px] leading-[19px] text-on-surface-variant">
                {description}
              </Drawer.Description>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                disabled={isLoading}
                onClick={onCancel}
                className="glass-pill active:scale-90 transition-transform duration-150 ease-out h-12 rounded-full text-[14px] font-semibold text-on-surface-variant hover:text-on-surface disabled:opacity-50 cursor-pointer"
              >
                {cancelLabel}
              </button>
              <button
                type="button"
                disabled={isLoading}
                onClick={onConfirm}
                className="active:scale-90 transition-transform duration-150 ease-out h-12 rounded-full bg-error text-white text-[14px] font-semibold hover:opacity-90 disabled:opacity-50 cursor-pointer"
              >
                {isLoading ? 'Đang xử lý...' : confirmLabel}
              </button>
            </div>
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
