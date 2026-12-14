import { CheckCircle, Compass } from '@phosphor-icons/react';
import { Spinner } from '../common/Spinner';
import { useIos16SafariBridge } from '../../hooks/useIos16SafariBridge';
import { triggerHaptic } from '../../utils/haptic.util';

export function Ios16SafariBridgeCard() {
  const { isPolling, hasCopiedLink, statusMessage, openSafariBridge } =
    useIos16SafariBridge();

  return (
    <div className="glass-card w-full rounded-[24px] p-4 border border-emerald-accent/30 bg-[#0b1116]/90 flex flex-col gap-3.5 shadow-2xl shadow-black/40">
      <button
        type="button"
        onClick={() => {
          triggerHaptic(15);
          void openSafariBridge();
        }}
        className="active:scale-95 transition-transform duration-150 ease-out google-cta-shadow min-h-[52px] w-full inline-flex items-center justify-center gap-2.5 rounded-full bg-[#10b981] text-[#052e16] px-6 py-3.5 text-[15.5px] font-semibold hover:opacity-95 cursor-pointer"
      >
        <Compass className="w-5 h-5 shrink-0" weight="duotone" />
        <span>Đăng nhập Google qua Safari</span>
      </button>

      <ol className="flex flex-col gap-1.5 text-[12.5px] leading-relaxed text-white/80 px-1">
        <li className="flex items-start gap-2">
          <span className="w-5 h-5 rounded-full bg-emerald-accent/20 text-emerald-soft text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
            1
          </span>
          <span>
            Chạm nút trên rồi chọn{' '}
            <strong className="text-white">Mở trong Safari</strong> (hoặc dán
            link đã sao chép vào Safari).
          </span>
        </li>
        <li className="flex items-start gap-2">
          <span className="w-5 h-5 rounded-full bg-emerald-accent/20 text-emerald-soft text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
            2
          </span>
          <span>
            Đăng nhập Google xong, vuốt quay lại icon{' '}
            <strong className="text-emerald-soft">WalkScan</strong> — ứng dụng
            sẽ tự động vào trang chính.
          </span>
        </li>
      </ol>

      {(isPolling || statusMessage) && (
        <div className="w-full rounded-xl px-3 py-2 bg-emerald-accent/12 border border-emerald-accent/30 flex items-center gap-2.5 text-[12px] leading-snug text-emerald-soft">
          {isPolling ? (
            <Spinner size="sm" />
          ) : (
            <CheckCircle
              className="w-4 h-4 text-emerald-accent shrink-0"
              weight="fill"
              aria-hidden="true"
            />
          )}
          <span>
            {statusMessage ||
              (hasCopiedLink
                ? 'Đã sao chép link! Đang chờ xác thực từ Safari...'
                : 'Đang chờ bạn đăng nhập trên Safari...')}
          </span>
        </div>
      )}
    </div>
  );
}
