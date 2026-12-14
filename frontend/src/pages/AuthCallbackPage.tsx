import { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle } from '@phosphor-icons/react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Spinner } from '../components/common/Spinner';
import { WalkMascot } from '../components/WalkMascot';
import { ROUTES } from '../constants/config';
import { useAuth } from '../hooks/useAuth';
import { isIosDevice, isStandaloneMode } from '../utils/pwa';

function extractTokenFromHash(): string | null {
  if (typeof window === 'undefined' || !window.location.hash) {
    return null;
  }
  const rawHash = window.location.hash.replace(/^#/, '');
  const hashParams = new URLSearchParams(rawHash);
  return hashParams.get('token');
}

export function AuthCallbackPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { completeLogin } = useAuth();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showReturnToPwaGuide, setShowReturnToPwaGuide] =
    useState<boolean>(false);

  useEffect(() => {
    const errorParam = searchParams.get('error');
    const tokenParam = extractTokenFromHash() || searchParams.get('token');

    if (errorParam) {
      setErrorMessage(errorParam);
      return;
    }

    if (!tokenParam) {
      setErrorMessage('Thiếu mã xác thực đăng nhập. Vui lòng thử lại.');
      return;
    }

    // Xóa token khỏi thanh địa chỉ URL ngay lập tức
    window.history.replaceState(null, '', ROUTES.AUTH_CALLBACK);

    let cancelled = false;
    void completeLogin(tokenParam)
      .then(() => {
        if (cancelled) return;
        const openedInIosBrowser = isIosDevice() && !isStandaloneMode();
        if (openedInIosBrowser) {
          setShowReturnToPwaGuide(true);
        } else {
          navigate(ROUTES.HOME, { replace: true });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setErrorMessage(
            'Không thể hoàn tất phiên đăng nhập. Vui lòng thử lại.'
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [searchParams, completeLogin, navigate]);

  return (
    <div className="fixed inset-0 w-full overflow-hidden flex flex-col items-center justify-center bg-[#0b1116] select-none">
      <div
        className="pointer-events-none fixed inset-0 ambient-emerald-glow-center"
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-md mx-auto px-6 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] flex flex-col items-center justify-center text-center gap-5">
        {errorMessage ? (
          <div className="glass-card w-full rounded-[24px] p-6 flex flex-col items-center gap-4">
            <p className="text-[15px] text-error font-medium">{errorMessage}</p>
            <button
              type="button"
              onClick={() => navigate(ROUTES.LOGIN, { replace: true })}
              className="active:scale-95 transition-transform duration-150 ease-out h-11 px-6 rounded-full bg-primary-button text-on-primary-button text-[14px] font-semibold cursor-pointer"
            >
              Quay lại đăng nhập
            </button>
          </div>
        ) : showReturnToPwaGuide ? (
          <div className="glass-card w-full rounded-[28px] p-6 flex flex-col items-center gap-5 border-emerald-accent/30">
            <WalkMascot
              mood="fire"
              size={112}
              speechBubble="Đăng nhập thành công rồi! Quay lại WalkScan nhé!"
            />

            <div className="flex flex-col items-center gap-2">
              <div className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 bg-emerald-accent/15 border border-emerald-accent/35 text-[12px] font-semibold text-emerald-soft">
                <CheckCircle className="w-4 h-4" weight="fill" />
                <span>Đã đồng bộ phiên 90 ngày</span>
              </div>

              <h1 className="text-[20px] font-bold text-white leading-snug">
                🎉 Đăng nhập thành công!
              </h1>

              <p className="text-[13.5px] leading-relaxed text-white/80">
                Hãy quay lại icon <strong className="text-emerald-soft">WalkScan</strong>{' '}
                trên Màn hình chính để bắt đầu nhé!
              </p>
            </div>

            <button
              type="button"
              onClick={() => navigate(ROUTES.HOME, { replace: true })}
              className="active:scale-95 transition-transform duration-150 ease-out glass-pill min-h-[46px] w-full inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-[14px] font-semibold text-on-surface hover:bg-white/10 cursor-pointer"
            >
              <span>Tiếp tục trên trình duyệt</span>
              <ArrowRight className="w-4 h-4" weight="bold" />
            </button>
          </div>
        ) : (
          <Spinner size="lg" label="Đang hoàn tất đăng nhập Google..." />
        )}
      </div>
    </div>
  );
}
