import { ArrowSquareOut, X } from '@phosphor-icons/react';
import { Drawer } from 'vaul';
import { DriveImage } from './DriveImage';

interface ImageLightboxModalProps {
  imageUrl: string | null;
  driveFileId?: string | null;
  driveFileUrl?: string;
  caption?: string;
  onClose: () => void;
}

export function ImageLightboxModal({
  imageUrl,
  driveFileId,
  driveFileUrl,
  caption,
  onClose,
}: ImageLightboxModalProps) {
  return (
    <Drawer.Root
      open={Boolean(imageUrl)}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md will-change-transform transform-gpu" />
        <Drawer.Content className="fixed bottom-0 left-0 right-0 z-50 mx-auto w-full max-w-md outline-none will-change-transform transform-gpu">
          <div className="glass-card rounded-t-[28px] border-b-0 bg-[#0b0f19]/95 backdrop-blur-xl px-4 pt-3 pb-[calc(env(safe-area-inset-bottom)+20px)] flex flex-col gap-3">
            <Drawer.Handle className="mx-auto w-10 h-1.5 rounded-full bg-white/25" />

            <div className="w-full flex items-center justify-between gap-3">
              <Drawer.Title className="text-[14px] font-medium text-on-surface truncate">
                {caption || 'Ảnh màn hình máy chạy bộ'}
              </Drawer.Title>
              <Drawer.Description className="sr-only">
                Xem chi tiết ảnh quét máy chạy bộ. Kéo xuống để đóng.
              </Drawer.Description>
              <div className="flex items-center gap-2 shrink-0">
                {driveFileUrl && (
                  <a
                    href={driveFileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="glass-pill active:scale-90 transition-transform duration-150 ease-out w-9 h-9 rounded-full flex items-center justify-center text-on-surface hover:text-emerald-accent"
                    title="Mở ảnh gốc trên Google Drive"
                  >
                    <ArrowSquareOut className="w-4 h-4" weight="bold" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Đóng ảnh"
                  className="glass-pill active:scale-90 transition-transform duration-150 ease-out w-9 h-9 rounded-full flex items-center justify-center text-on-surface hover:text-error cursor-pointer"
                >
                  <X className="w-4 h-4" weight="bold" />
                </button>
              </div>
            </div>

            {imageUrl && (
              <div className="flex items-center justify-center">
                <DriveImage
                  src={imageUrl}
                  fileId={driveFileId}
                  alt={caption || 'Ảnh quét máy chạy bộ'}
                  fallbackSize="w1600"
                  loading="eager"
                  className="max-h-[75dvh] max-w-full rounded-2xl object-contain border border-white/15"
                  placeholderClassName="w-full aspect-[4/3] max-h-[60dvh] rounded-2xl border border-white/15"
                />
              </div>
            )}
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
