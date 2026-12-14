import { useState } from 'react';
import { CheckCircle, WarningCircle } from '@phosphor-icons/react';
import { GOOGLE_CLIENT_ID } from '../../constants/config';
import { GoogleGIcon } from '../common/BrandIcons';
import { GooglePopupLoginButton } from './GooglePopupLoginButton';

interface SafariBridgeAuthCardProps {
  bridgeSessionId: string;
}

export function SafariBridgeAuthCard({
  bridgeSessionId,
}: SafariBridgeAuthCardProps) {
  const [isCompleted, setIsCompleted] = useState(false);

  if (isCompleted) {
    return (
      <div className="glass-card w-full rounded-[26px] p-5 border border-emerald-accent/40 bg-[#0b1116]/95 flex flex-col items-center text-center gap-3 shadow-2xl shadow-black/50">
        <div className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 bg-emerald-accent/15 border border-emerald-accent/35 text-[12px] font-semibold text-emerald-soft">
          <CheckCircle className="w-4 h-4" weight="fill" aria-hidden="true" />
          <span>Đã đồng bộ phiên đăng nhập</span>
        </div>

        <h2 className="text-[20px] font-bold text-white leading-snug">
          🎉 Đăng nhập thành công!
        </h2>

        <p className="text-[14px] leading-relaxed text-white/85">
          Hãy vuốt quay lại icon{' '}
          <strong className="text-emerald-soft">WalkScan</strong> trên màn hình
          chính.
        </p>
      </div>
    );
  }

  return (
    <div className="glass-card w-full rounded-[24px] p-4 border border-emerald-accent/30 bg-[#0b1116]/90 flex flex-col items-center text-center gap-3.5 shadow-2xl shadow-black/40">
      <div className="flex flex-col gap-1">
        <h2 className="text-[17px] font-bold text-white">Đăng nhập WalkScan</h2>
        <p className="text-[12.5px] leading-relaxed text-white/75">
          Xác thực bằng Google trên Safari để tự động đăng nhập ứng dụng
          WalkScan trên màn hình chính.
        </p>
      </div>

      {GOOGLE_CLIENT_ID ? (
        <GooglePopupLoginButton
          bridgeSessionId={bridgeSessionId}
          onBridgeSuccess={() => setIsCompleted(true)}
        />
      ) : (
        <div className="w-full flex flex-col items-center gap-2.5">
          <div
            role="alert"
            className="w-full rounded-2xl px-3.5 py-2.5 bg-amber-500/15 border border-amber-400/35 flex items-start gap-2 text-[12px] text-amber-200 text-left"
          >
            <WarningCircle
              className="w-4 h-4 text-amber-300 shrink-0 mt-0.5"
              weight="fill"
              aria-hidden="true"
            />
            <span>
              Thiếu cấu hình{' '}
              <code className="font-mono text-amber-100">
                VITE_GOOGLE_CLIENT_ID
              </code>
              .
            </span>
          </div>
          <button
            type="button"
            disabled
            className="min-h-[52px] w-full inline-flex items-center justify-center gap-3 rounded-full bg-primary-button/50 text-on-primary-button/70 px-6 py-4 text-[16px] font-semibold cursor-not-allowed"
          >
            <GoogleGIcon className="w-5 h-5 shrink-0 opacity-70" />
            <span>Đăng nhập bằng Google</span>
          </button>
        </div>
      )}
    </div>
  );
}
