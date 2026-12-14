import { Camera, Fire, Path, Timer } from '@phosphor-icons/react';
import type { OriginalDriveUploadStatus } from '../../hooks/useScanUpload';
import type { ScanRecord } from '../../types';
import {
  formatCalories,
  formatConfidenceLabel,
  formatDistance,
  formatDuration,
  formatVietnamDateTime,
} from '../../utils/formatters';
import { ScanPreviewFrame } from './ScanPreviewFrame';

interface ScanResultCardProps {
  scan: ScanRecord;
  previewUrl: string | null;
  driveUploadStatus?: OriginalDriveUploadStatus;
  onScanAnother: () => void;
}

export function ScanResultCard({
  scan,
  previewUrl,
  driveUploadStatus = 'saved',
  onScanAnother,
}: ScanResultCardProps) {
  const confidenceInfo = formatConfidenceLabel(scan.confidence);

  return (
    <div className="flex flex-col gap-4">
      <ScanPreviewFrame
        imageSrc={previewUrl || scan.thumbnailUrl}
        driveUploadStatus={driveUploadStatus}
      />

      <article className="glass-card w-full rounded-[24px] p-4 flex flex-col gap-4">
        <div className="flex flex-col items-center text-center gap-1 pt-1">
          <div className="flex items-center justify-center gap-2">
            <Fire className="w-7 h-7 text-calorie-orange flame-glow" weight="fill" />
            <span className="text-[30px] leading-9 font-bold text-on-background tabular-nums tracking-tight">
              {formatCalories(scan.calories)}
            </span>
          </div>
          <p className="text-[13px] text-on-surface-variant">
            Lượng calo tiêu thụ
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="glass-tile rounded-[16px] px-3 py-2.5 flex items-center gap-2.5">
            <Timer className="w-5 h-5 text-emerald-accent shrink-0" weight="regular" />
            <div className="flex flex-col min-w-0">
              <span className="text-[16px] font-semibold text-on-surface tabular-nums truncate">
                {formatDuration(scan.durationMinutes)}
              </span>
              <span className="text-[12px] text-on-surface-variant">
                Thời gian
              </span>
            </div>
          </div>

          <div className="glass-tile rounded-[16px] px-3 py-2.5 flex items-center gap-2.5">
            <Path className="w-5 h-5 text-emerald-accent shrink-0" weight="regular" />
            <div className="flex flex-col min-w-0">
              <span className="text-[16px] font-semibold text-on-surface tabular-nums truncate">
                {formatDistance(scan.distanceKm)}
              </span>
              <span className="text-[12px] text-on-surface-variant">
                Quãng đường
              </span>
            </div>
          </div>
        </div>

        <div className="border-t glass-divider pt-3 flex flex-col gap-1.5 text-[13px]">
          <div className="flex items-center justify-between">
            <span className="text-on-surface-variant">Độ tin cậy AI</span>
            <span
              className={
                confidenceInfo.tone === 'high'
                  ? 'text-emerald-soft font-medium'
                  : confidenceInfo.tone === 'medium'
                    ? 'text-amber-300 font-medium'
                    : 'text-error font-medium'
              }
            >
              {confidenceInfo.label}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-on-surface-variant">Thời gian quét</span>
            <span className="text-on-surface tabular-nums">
              {formatVietnamDateTime(scan.scannedAt)}
            </span>
          </div>
          {scan.note && (
            <div className="flex items-center justify-between gap-4">
              <span className="text-on-surface-variant shrink-0">Ghi chú</span>
              <span className="text-on-surface truncate">{scan.note}</span>
            </div>
          )}
        </div>
      </article>

      <button
        type="button"
        onClick={onScanAnother}
        className="emerald-cta-glow active:scale-90 transition-transform duration-150 ease-out min-h-[48px] w-full inline-flex items-center justify-center gap-2 rounded-full bg-emerald-accent text-on-emerald-accent px-6 py-3.5 text-[16px] font-semibold hover:opacity-95 cursor-pointer"
      >
        <Camera className="w-5 h-5" weight="bold" />
        <span>Quét thêm ảnh mới</span>
      </button>
    </div>
  );
}
