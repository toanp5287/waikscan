import type { ChangeEvent, RefObject } from 'react';
import { ImagePlus } from 'lucide-react';
import { CameraScanSvgIcon } from '../common/BrandIcons';
import { Spinner } from '../common/Spinner';

interface CameraBoxProps {
  cameraInputRef: RefObject<HTMLInputElement | null>;
  galleryInputRef: RefObject<HTMLInputElement | null>;
  previewUrl: string | null;
  isScanning: boolean;
  onOpenCamera: () => void;
  onOpenGallery: () => void;
  onFileChange: (event: ChangeEvent<HTMLInputElement>) => void;
}

export function CameraBox({
  cameraInputRef,
  galleryInputRef,
  previewUrl,
  isScanning,
  onOpenCamera,
  onOpenGallery,
  onFileChange,
}: CameraBoxProps) {
  return (
    <section
      className="flex-1 flex flex-col items-center justify-center gap-6 py-4"
      aria-label="Quét máy chạy bộ"
    >
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={onFileChange}
        className="hidden"
      />
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        onChange={onFileChange}
        className="hidden"
      />

      {isScanning ? (
        <div className="glass-card w-full rounded-[24px] p-5 flex flex-col items-center gap-4">
          {previewUrl && (
            <div className="relative w-full aspect-[16/10] rounded-2xl overflow-hidden border border-emerald-accent/30">
              <img
                src={previewUrl}
                alt="Ảnh đang phân tích"
                className="w-full h-full object-cover opacity-70"
              />
              <div className="absolute inset-0 bg-background/40 flex items-center justify-center">
                <Spinner size="lg" />
              </div>
            </div>
          )}
          {!previewUrl && <Spinner size="lg" />}
          <div className="text-center">
            <p className="text-[16px] font-semibold text-on-surface">
              Đang quét AI &amp; lưu Google Drive...
            </p>
            <p className="text-[13px] text-on-surface-variant mt-1">
              Hệ thống đang đọc calo, thời gian và quãng đường
            </p>
          </div>
        </div>
      ) : (
        <>
          <div className="relative flex items-center justify-center">
            <div className="scan-ring-outer animate-pulse-ring w-44 h-44 rounded-full flex items-center justify-center">
              <div className="scan-ring-inner w-36 h-36 rounded-full flex items-center justify-center">
                <button
                  type="button"
                  onClick={onOpenCamera}
                  aria-label="Chụp ảnh máy chạy bộ"
                  className="scan-cta-glow w-28 h-28 rounded-full flex items-center justify-center text-on-background transition-transform duration-150 hover:scale-[1.03] active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-soft cursor-pointer"
                >
                  <CameraScanSvgIcon className="w-12 h-12 text-on-background" />
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-center gap-3 text-center">
            <p className="text-[17px] font-semibold text-on-background">
              Chụp ảnh máy chạy bộ
            </p>
            <button
              type="button"
              onClick={onOpenGallery}
              className="glass-pill min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full px-6 py-2.5 text-on-surface transition-all hover:bg-white/10 active:scale-[0.98] cursor-pointer"
            >
              <ImagePlus
                className="w-4 h-4 text-on-surface-variant"
                aria-hidden="true"
              />
              <span className="text-[13px] font-medium text-on-surface">
                Chọn từ thư viện
              </span>
            </button>
          </div>
        </>
      )}
    </section>
  );
}
