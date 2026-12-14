import { CloudArrowUp, CloudCheck, WarningCircle } from '@phosphor-icons/react';
import type { OriginalDriveUploadStatus } from '../../hooks/useScanUpload';
import { DriveImage } from '../common/DriveImage';

interface ScanPreviewFrameProps {
  imageSrc: string;
  driveFileId?: string | null;
  driveUploadStatus?: OriginalDriveUploadStatus;
}

export function ScanPreviewFrame({
  imageSrc,
  driveFileId,
  driveUploadStatus = 'saved',
}: ScanPreviewFrameProps) {
  const isUploading = driveUploadStatus === 'uploading';
  const isError = driveUploadStatus === 'error';

  return (
    <div className="relative w-full aspect-[16/10] rounded-[24px] overflow-hidden border border-white/15 bg-surface">
      <DriveImage
        src={imageSrc}
        fileId={driveFileId}
        alt="Ảnh màn hình máy chạy bộ đã quét"
        loading="eager"
        className="w-full h-full object-cover"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-black/20" />
      <div
        className={[
          'absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 border backdrop-blur-md',
          isError
            ? 'bg-error/20 border-error/40'
            : 'bg-emerald-accent/20 border-emerald-accent/40',
        ].join(' ')}
      >
        {isUploading ? (
          <>
            <CloudArrowUp
              className="w-3.5 h-3.5 text-emerald-accent animate-pulse"
              weight="fill"
            />
            <span className="text-[11px] font-medium text-emerald-soft">
              Đang lưu ảnh gốc...
            </span>
          </>
        ) : isError ? (
          <>
            <WarningCircle className="w-3.5 h-3.5 text-error" weight="fill" />
            <span className="text-[11px] font-medium text-error">
              Chưa lưu được Drive
            </span>
          </>
        ) : (
          <>
            <CloudCheck
              className="w-3.5 h-3.5 text-emerald-accent"
              weight="fill"
            />
            <span className="text-[11px] font-medium text-emerald-soft">
              Đã lưu ảnh gốc Drive
            </span>
          </>
        )}
      </div>
      <svg
        className="pointer-events-none absolute inset-0 w-full h-full text-emerald-accent scan-bracket-glow"
        viewBox="0 0 320 200"
        fill="none"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path d="M26 12H16C13.791 12 12 13.791 12 16V26" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M294 12H304C306.209 12 308 13.791 308 16V26" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M26 188H16C13.791 188 12 186.209 12 184V174" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M294 188H304C306.209 188 308 186.209 308 184V174" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    </div>
  );
}
