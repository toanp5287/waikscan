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
      className="flex-1 flex flex-col items-center justify-center"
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
        <div className="glass-card w-full rounded-2xl p-5 flex flex-col items-center gap-4">
          <div className="relative w-full aspect-[16/10] rounded-xl overflow-hidden border border-emerald-accent/45 bg-[#080c10]">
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
            <span className="pointer-events-none absolute top-3 left-3 w-5 h-5 border-t-2 border-l-2 border-emerald-soft rounded-tl-md" />
            <span className="pointer-events-none absolute top-3 right-3 w-5 h-5 border-t-2 border-r-2 border-emerald-soft rounded-tr-md" />
            <span className="pointer-events-none absolute bottom-3 left-3 w-5 h-5 border-b-2 border-l-2 border-emerald-soft rounded-bl-md" />
            <span className="pointer-events-none absolute bottom-3 right-3 w-5 h-5 border-b-2 border-r-2 border-emerald-soft rounded-br-md" />
          </div>

          <div className="text-center flex flex-col items-center gap-1.5">
            <p className="text-[15.5px] font-semibold text-on-surface inline-flex items-center gap-1.5">
              <Sparkle
                className="w-4 h-4 text-emerald-accent animate-pulse shrink-0"
                weight="fill"
                aria-hidden="true"
              />
              <span>Gemini AI đang trích xuất chỉ số...</span>
            </p>
            <p className="text-[12.5px] text-on-surface-variant">
              Đang đọc quãng đường, calo tiêu hao và thời gian tập
            </p>
          </div>
        </div>
      ) : (
        <div className="glass-card relative w-full rounded-2xl p-6 flex flex-col items-center gap-5 overflow-hidden">
          {/* 4 góc định vị Viewfinder HUD */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-3.5 left-3.5 w-6 h-6 border-t-2 border-l-2 border-emerald-accent/80 rounded-tl-lg"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-3.5 right-3.5 w-6 h-6 border-t-2 border-r-2 border-emerald-accent/80 rounded-tr-lg"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-3.5 left-3.5 w-6 h-6 border-b-2 border-l-2 border-emerald-accent/80 rounded-bl-lg"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-3.5 right-3.5 w-6 h-6 border-b-2 border-r-2 border-emerald-accent/80 rounded-br-lg"
          />

          <div className="relative flex items-center justify-center pt-1">
            <div className="scan-ring-outer animate-pulse-ring w-40 h-40 rounded-full flex items-center justify-center">
              <div className="scan-ring-inner w-32 h-32 rounded-full flex items-center justify-center">
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic(15);
                    onOpenCamera();
                  }}
                  aria-label="Chụp ảnh máy chạy bộ"
                  className="tap-scale scan-cta-glow w-24 h-24 rounded-full flex items-center justify-center text-on-background hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-soft cursor-pointer"
                >
                  <CameraScanSvgIcon className="w-11 h-11 text-on-background" />
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-center gap-1.5 text-center">
            <p className="text-[17px] font-semibold text-on-background">
              Chụp màn hình máy chạy bộ
            </p>
            <p className="text-[12.5px] text-on-surface-variant max-w-[260px]">
              Canh rõ bảng đồng hồ để AI đọc chuẩn km, calo và thời gian
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              triggerHaptic(15);
              onOpenGallery();
            }}
            className="tap-scale glass-pill min-h-[44px] w-full max-w-[240px] inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-on-surface hover:bg-white/10 cursor-pointer"
          >
            <Image
              className="w-4 h-4 text-emerald-soft shrink-0"
              weight="duotone"
              aria-hidden="true"
            />
            <span className="text-[13.5px] font-medium text-on-surface">
              Chọn ảnh từ thư viện
            </span>
          </button>
        </div>
      )}
    </section>
  );
}
