import type { ChangeEvent, RefObject } from 'react';
import { Image, Sparkle } from '@phosphor-icons/react';
import { triggerHaptic } from '../../utils/haptic.util';
import { CameraScanSvgIcon } from '../common/BrandIcons';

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
          <div className="relative w-full aspect-[16/10] rounded-2xl overflow-hidden border border-emerald-accent/45 bg-slate-900">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt="Ảnh đang phân tích"
                className="w-full h-full object-cover opacity-80"
              />
            ) : (
              <div className="w-full h-full skeleton-shimmer" />
            )}

            <div
              className="pointer-events-none absolute inset-0 bg-emerald-accent/10 animate-pulse"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute top-3 inset-x-3 h-0.5 rounded-full bg-emerald-soft shadow-[0_0_16px_4px_rgba(16,185,129,0.85)] animate-scan-beam transform-gpu"
              aria-hidden="true"
            />
            <span className="absolute top-3 left-3 w-5 h-5 border-t-2 border-l-2 border-emerald-soft rounded-tl-md" />
            <span className="absolute top-3 right-3 w-5 h-5 border-t-2 border-r-2 border-emerald-soft rounded-tr-md" />
            <span className="absolute bottom-3 left-3 w-5 h-5 border-b-2 border-l-2 border-emerald-soft rounded-bl-md" />
            <span className="absolute bottom-3 right-3 w-5 h-5 border-b-2 border-r-2 border-emerald-soft rounded-br-md" />
          </div>

          <div className="text-center flex flex-col items-center gap-1">
            <p className="text-[16px] font-semibold text-on-surface inline-flex items-center gap-1.5">
              <Sparkle
                className="w-4 h-4 text-emerald-accent animate-pulse"
                weight="fill"
                aria-hidden="true"
              />
              <span>Đang quét AI &amp; lưu Google Drive...</span>
            </p>
            <p className="text-[13px] text-on-surface-variant">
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
                  onClick={() => {
                    triggerHaptic(15);
                    onOpenCamera();
                  }}
                  aria-label="Chụp ảnh máy chạy bộ"
                  className="tap-scale scan-cta-glow w-28 h-28 rounded-full flex items-center justify-center text-on-background hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-soft cursor-pointer"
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
              onClick={() => {
                triggerHaptic(15);
                onOpenGallery();
              }}
              className="tap-scale glass-pill min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full px-6 py-2.5 text-on-surface hover:bg-white/10 cursor-pointer"
            >
              <Image
                className="w-4 h-4 text-on-surface-variant"
                weight="regular"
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
