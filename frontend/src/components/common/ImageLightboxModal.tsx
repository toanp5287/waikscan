import { ExternalLink, X } from 'lucide-react';

interface ImageLightboxModalProps {
  imageUrl: string | null;
  driveFileUrl?: string;
  caption?: string;
  onClose: () => void;
}

export function ImageLightboxModal({
  imageUrl,
  driveFileUrl,
  caption,
  onClose,
}: ImageLightboxModalProps) {
  if (!imageUrl) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/90 backdrop-blur-md p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md flex items-center justify-between gap-3 pb-3"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="text-[14px] font-medium text-on-surface truncate">
          {caption || 'Ảnh màn hình máy chạy bộ'}
        </p>
        <div className="flex items-center gap-2 shrink-0">
          {driveFileUrl && (
            <a
              href={driveFileUrl}
              target="_blank"
              rel="noreferrer"
              className="glass-pill w-9 h-9 rounded-full flex items-center justify-center text-on-surface hover:text-emerald-accent"
              title="Mở ảnh gốc trên Google Drive"
            >
              <ExternalLink className="w-4 h-4" />
            </a>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng ảnh"
            className="glass-pill w-9 h-9 rounded-full flex items-center justify-center text-on-surface hover:text-error cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <img
        src={imageUrl}
        alt={caption || 'Ảnh quét máy chạy bộ'}
        decoding="async"
        referrerPolicy="no-referrer"
        onClick={(e) => e.stopPropagation()}
        className="max-h-[80dvh] max-w-full rounded-2xl object-contain border border-white/15"
      />
    </div>
  );
}
