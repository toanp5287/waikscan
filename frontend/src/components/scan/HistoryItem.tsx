import { CloudCheck, MagnifyingGlassPlus, Trash } from '@phosphor-icons/react';
import type { ScanRecord } from '../../types';
import {
  formatCalories,
  formatDistance,
  formatDuration,
  formatVietnamTime,
  getOptimizedDriveImageUrl,
} from '../../utils/formatters';

interface HistoryItemProps {
  scan: ScanRecord;
  isDeleting: boolean;
  onPreviewImage: (scan: ScanRecord) => void;
  onRequestDelete: (scan: ScanRecord) => void;
}

export function HistoryItem({
  scan,
  isDeleting,
  onPreviewImage,
  onRequestDelete,
}: HistoryItemProps) {
  return (
    <article className="w-full rounded-[20px] bg-white/5 border border-white/10 p-2.5 flex items-center gap-3 transition-colors hover:bg-white/[0.08]">
      <button
        type="button"
        onClick={() => onPreviewImage(scan)}
        className="tap-scale relative w-14 h-14 rounded-xl overflow-hidden shrink-0 border border-white/10 bg-surface group cursor-pointer"
        title="Phóng to ảnh quét"
      >
        {scan.driveFileId || scan.thumbnailUrl ? (
          <img
            src={getOptimizedDriveImageUrl(
              scan.driveFileId,
              'w600',
              scan.thumbnailUrl
            )}
            alt={`Ảnh quét ${formatCalories(scan.calories)}`}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full skeleton-shimmer" />
        )}
        <span className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
          <MagnifyingGlassPlus className="w-4 h-4 text-white" weight="bold" />
        </span>
      </button>

      <div className="flex-1 min-w-0 flex flex-col gap-0.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[15px] font-semibold text-on-surface tabular-nums truncate">
            {formatCalories(scan.calories)}
            {scan.durationMinutes !== null
              ? ` • ${formatDuration(scan.durationMinutes)}`
              : ''}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 bg-emerald-accent/15 border border-emerald-accent/30 shrink-0">
            <CloudCheck className="w-3 h-3 text-emerald-accent" weight="fill" />
            <span className="text-[11px] font-medium text-emerald-soft">
              Drive
            </span>
          </span>
        </div>

        <span className="text-[12px] text-on-surface-variant tabular-nums truncate">
          {formatVietnamTime(scan.scannedAt)}
          {scan.distanceKm !== null
            ? ` • ${formatDistance(scan.distanceKm)}`
            : ''}
          {scan.note ? ` • ${scan.note}` : ''}
        </span>
      </div>

      <button
        type="button"
        disabled={isDeleting}
        onClick={() => onRequestDelete(scan)}
        aria-label="Xóa bản ghi"
        className="active:scale-90 transition-transform duration-150 ease-out w-9 h-9 rounded-full flex items-center justify-center text-on-surface-variant hover:text-error hover:bg-error/10 shrink-0 disabled:opacity-40 cursor-pointer"
      >
        <Trash className="w-4 h-4" weight="regular" />
      </button>
    </article>
  );
}
