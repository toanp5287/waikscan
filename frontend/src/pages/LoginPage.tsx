import { useCallback, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import {
  GoogleLogin,
  useGoogleOneTapLogin,
  type CredentialResponse,
} from '@react-oauth/google';
import {
  Camera,
  CircleNotch,
  Export,
  HardDrives,
  Sparkle,
  WarningCircle,
  type Icon as PhosphorIcon,
} from '@phosphor-icons/react';
import { Navigate } from 'react-router-dom';
import { WalkMascot } from '../components/WalkMascot';
import { ROUTES } from '../constants/config';
import { useAuth } from '../hooks/useAuth';
import { extractErrorMessage } from '../utils/formatters';
import { triggerHaptic } from '../utils/haptic.util';

const LOCAL_BG_URL = '/images/treadmill-bg.jpg';
const FALLBACK_BG_URL =
  'https://images.unsplash.com/photo-1576678927484-cc907957088c?auto=format&fit=crop&w=1080&q=80';

interface LoginFeatureItem {
  icon: PhosphorIcon;
  title: string;
  description: string;
  badgeClass: string;
  iconClass: string;
}

const LOGIN_FEATURES: ReadonlyArray<LoginFeatureItem> = [
  {
    icon: Camera,
    title: '1. Chụp ảnh màn hình máy chạy bộ',
    description:
      'Hỗ trợ chụp trực tiếp hoặc chọn ảnh từ thư viện sau mỗi buổi chạy.',
    badgeClass: 'bg-emerald-accent/15 border-emerald-accent/30',
    iconClass: 'text-emerald-soft',
  },
  {
    icon: Sparkle,
    title: '2. AI tự động đọc chỉ số & tính Calo',
    description:
      'Trích xuất chính xác Calo tiêu hao, thời gian và vận tốc trong vài giây.',
    badgeClass: 'bg-emerald-accent/20 border-emerald-accent/40',
    iconClass: 'text-emerald-accent',
  },
  {
    icon: HardDrives,
    title: '3. Lưu ảnh & ngày giờ lên Google Drive',
    description:
      'Tự động sao lưu ảnh chụp kèm nhật ký luyện tập theo tài khoản của bạn.',
    badgeClass: 'bg-white/10 border-white/15',
    iconClass: 'text-emerald-soft',
  },
];

export function LoginPage() {
  const { isAuthenticated, loginWithGoogleCredential } = useAuth();
  const [bgSrc, setBgSrc] = useState<string>(LOCAL_BG_URL);
  const [isVerifying, setIsVerifying] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const handleCredentialSuccess = useCallback(
    async (response: CredentialResponse) => {
      const credential = response.credential;
      if (!credential) {
        setAuthError('Không nhận được mã xác thực từ Google. Vui lòng thử lại.');
        return;
      }

      triggerHaptic(15);
      setAuthError(null);
      setIsVerifying(true);
      try {
        await loginWithGoogleCredential(credential);
      } catch (error: unknown) {
        setAuthError(
          extractErrorMessage(
            error,
            'Đăng nhập Google thất bại. Vui lòng thử lại.'
          )
        );
      } finally {
        setIsVerifying(false);
      }
    },
    [loginWithGoogleCredential]
  );

  // Tự động bật hộp thoại One-Tap chọn tài khoản Google có sẵn khi mở màn Login
  useGoogleOneTapLogin({
    disabled: isAuthenticated || isVerifying,
    onSuccess: (response) => {
      void handleCredentialSuccess(response);
    },
    onError: () => {
      // Bỏ qua lỗi im lặng khi One-Tap bị đóng hoặc không khả dụng
    },
  });

  if (isAuthenticated) {
    return <Navigate to={ROUTES.HOME} replace />;
  }

  const isNative = Capacitor.isNativePlatform();

  return (
    <div className="fixed inset-0 flex flex-col justify-between h-[100dvh] w-full overflow-hidden bg-[#0b1116] select-none overscroll-none">
      <img
        src={bgSrc}
        alt=""
        aria-hidden="true"
        onError={() => {
          if (bgSrc !== FALLBACK_BG_URL) {
            setBgSrc(FALLBACK_BG_URL);
          }
        }}
        className="pointer-events-none absolute inset-0 w-full h-full object-cover"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0b1116]/75 via-[#0b1116]/85 to-[#0b1116]"
        aria-hidden="true"
      />

      <main className="relative z-10 flex-1 w-full max-w-md mx-auto overflow-y-auto overscroll-none flex flex-col justify-between px-6 pt-[calc(env(safe-area-inset-top,0px)+16px)] pb-[calc(env(safe-area-inset-bottom,0px)*0.55+16px)] gap-5">
        <div className="flex flex-col gap-5 my-auto">
          <section className="flex flex-col items-center text-center gap-2.5">
            <div className="animate-mascot-pop">
              <WalkMascot
                mood="welcome"
                size={96}
                speechBubble="Chào bạn! Cùng Walky giữ lửa chạy bộ mỗi ngày nhé!"
              />
            </div>

            <span className="inline-flex items-center px-3 py-1 rounded-full bg-emerald-accent/15 border border-emerald-accent/35 text-[11px] font-semibold tracking-wide text-emerald-soft">
              AI Treadmill &amp; Calorie Tracker
            </span>

            <div className="flex flex-col items-center gap-1">
              <h1 className="text-[30px] leading-9 font-bold tracking-tight text-white">
                WalkScan
              </h1>
              <p className="text-[13px] leading-relaxed text-white/75 max-w-[320px]">
                Chụp ảnh màn hình máy chạy bộ sau buổi tập — AI tự động trích
                xuất Calo, quãng đường, thời gian và lưu lịch sử lên Google
                Drive.
              </p>
            </div>
          </section>

          <section aria-label="Tính năng chính">
            <ul className="glass-card w-full rounded-[24px] overflow-hidden divide-y divide-white/10 shadow-2xl shadow-black/40">
              {LOGIN_FEATURES.map(
                ({ icon: Icon, title, description, badgeClass, iconClass }) => (
                  <li key={title} className="flex items-start gap-3.5 px-4 py-3.5">
                    <div
                      className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 ${badgeClass}`}
                    >
                      <Icon
                        className={`w-5 h-5 ${iconClass}`}
                        weight="duotone"
                        aria-hidden="true"
                      />
                    </div>
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <h2 className="text-[14px] font-semibold text-white leading-snug">
                        {title}
                      </h2>
                      <p className="text-[12px] leading-snug text-white/70">
                        {description}
                      </p>
                    </div>
                  </li>
                )
              )}
            </ul>
          </section>
        </div>

        <div className="flex flex-col items-center gap-3 shrink-0">
          {authError && (
            <div className="w-full rounded-2xl px-4 py-2.5 bg-error/15 border border-error/35 flex items-center gap-2 text-[13px] text-error">
              <WarningCircle className="w-4 h-4 shrink-0" weight="fill" />
              <span>{authError}</span>
            </div>
          )}

          {isVerifying ? (
            <div className="min-h-[48px] w-full inline-flex items-center justify-center gap-2.5 rounded-full bg-white/10 border border-white/15 backdrop-blur-xl px-6 py-3 text-[15px] font-semibold text-white">
              <CircleNotch
                className="w-5 h-5 animate-spin text-emerald-accent shrink-0"
                weight="bold"
                aria-hidden="true"
              />
              <span>Đang xác thực tài khoản Google...</span>
            </div>
          ) : (
            <div className="active:scale-95 transition-transform duration-150 ease-out w-full flex items-center justify-center">
              <GoogleLogin
                ux_mode="popup"
                theme="filled_black"
                shape="pill"
                size="large"
                text="signin_with"
                width="320"
                onSuccess={(response) => {
                  void handleCredentialSuccess(response);
                }}
                onError={() => {
                  setAuthError(
                    'Không thể mở cửa sổ chọn tài khoản Google. Vui lòng thử lại.'
                  );
                }}
              />
            </div>
          )}

          {!isNative && (
            <footer className="flex justify-center">
              <div className="glass-pill inline-flex items-center justify-center gap-2 rounded-full px-4 py-2">
                <Export
                  className="w-3.5 h-3.5 text-emerald-soft"
                  weight="duotone"
                  aria-hidden="true"
                />
                <span className="text-[12px] font-medium text-white/75">
                  Mở Safari → Thêm vào Màn hình chính
                </span>
              </div>
            </footer>
          )}
        </div>
      </main>
    </div>
  );
}
