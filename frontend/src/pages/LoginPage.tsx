import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import {
  Camera,
  CircleNotch,
  Compass,
  Export,
  HardDrives,
  Sparkle,
  WarningCircle,
  type Icon as PhosphorIcon,
} from '@phosphor-icons/react';
import { useGoogleLogin, useGoogleOneTapLogin } from '@react-oauth/google';
import { Navigate } from 'react-router-dom';
import { authApi } from '../api/auth.api';
import { GoogleGIcon } from '../components/common/BrandIcons';
import { WalkMascot } from '../components/WalkMascot';
import { ROUTES } from '../constants/config';
import { useAuth } from '../hooks/useAuth';
import { extractErrorMessage } from '../utils/formatters';
import { triggerHaptic } from '../utils/haptic.util';
import { isIosStandalonePWA } from '../utils/pwa';

const LOCAL_BG_URL = '/images/treadmill-bg.jpg';
const FALLBACK_BG_URL =
  'https://images.unsplash.com/photo-1576678927484-cc907957088c?auto=format&fit=crop&w=1080&q=80';
const HAS_GOOGLE_CLIENT_ID = Boolean(
  ((import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined) || '').trim()
);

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

interface GooglePopupButtonProps {
  isRedirecting: boolean;
  onStartLoading: () => void;
  onStopLoading: () => void;
  onError: (message: string) => void;
  onFallbackRedirect: () => void;
}

function GooglePopupLoginButton({
  isRedirecting,
  onStartLoading,
  onStopLoading,
  onError,
  onFallbackRedirect,
}: GooglePopupButtonProps) {
  const { loginWithGoogleToken } = useAuth();

  useGoogleOneTapLogin({
    onSuccess: (credentialResponse) => {
      if (!credentialResponse.credential) return;
      onStartLoading();
      void loginWithGoogleToken({
        credential: credentialResponse.credential,
      }).catch((err: unknown) => {
        onStopLoading();
        onError(extractErrorMessage(err, 'Đăng nhập Google thất bại.'));
      });
    },
    onError: () => {
      // Bỏ qua lỗi One-Tap âm thầm, người dùng vẫn bấm nút Đăng nhập bình thường
    },
    use_fedcm_for_prompt: false,
  });

  const startPopupLogin = useGoogleLogin({
    onSuccess: (tokenResponse) => {
      if (!tokenResponse.access_token) {
        onStopLoading();
        onFallbackRedirect();
        return;
      }
      void loginWithGoogleToken({
        accessToken: tokenResponse.access_token,
      }).catch((err: unknown) => {
        onStopLoading();
        onError(extractErrorMessage(err, 'Đăng nhập Google thất bại.'));
      });
    },
    onError: () => {
      onStopLoading();
      onFallbackRedirect();
    },
    onNonOAuthError: () => {
      onStopLoading();
    },
  });

  const handleClick = () => {
    if (isRedirecting) return;
    triggerHaptic(15);
    onStartLoading();
    startPopupLogin();
  };

  return (
    <button
      type="button"
      disabled={isRedirecting}
      onClick={handleClick}
      className="active:scale-95 transition-transform duration-150 ease-out google-cta-shadow min-h-[52px] w-full inline-flex items-center justify-center gap-3 rounded-full bg-primary-button text-on-primary-button px-6 py-4 text-[16px] font-semibold hover:opacity-95 disabled:opacity-75 disabled:pointer-events-none cursor-pointer"
    >
      {isRedirecting ? (
        <>
          <CircleNotch
            className="w-5 h-5 shrink-0 animate-spin text-emerald-accent"
            weight="bold"
            aria-hidden="true"
          />
          <span>Đang đăng nhập Google...</span>
        </>
      ) : (
        <>
          <GoogleGIcon className="w-5 h-5 shrink-0" />
          <span>Đăng nhập bằng Google</span>
        </>
      )}
    </button>
  );
}

export function LoginPage() {
  const { isAuthenticated, loginWithGoogle } = useAuth();
  const [bgSrc, setBgSrc] = useState<string>(LOCAL_BG_URL);
  const [isRedirecting, setIsRedirecting] = useState<boolean>(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [safariNotice, setSafariNotice] = useState<string | null>(null);

  useEffect(() => {
    const handlePageShow = () => {
      setIsRedirecting(false);
    };
    window.addEventListener('pageshow', handlePageShow);
    return () => {
      window.removeEventListener('pageshow', handlePageShow);
    };
  }, []);

  if (isAuthenticated) {
    return <Navigate to={ROUTES.HOME} replace />;
  }

  const isNative = Capacitor.isNativePlatform();
  const isIosPwa = isIosStandalonePWA();

  const handleFallbackRedirect = () => {
    if (isRedirecting) return;
    triggerHaptic(15);
    setLoginError(null);
    setIsRedirecting(true);
    loginWithGoogle();
  };

  const handleOpenInSafari = async () => {
    triggerHaptic(15);
    const loginUrl = authApi.getGoogleLoginUrl();
    const opened = window.open(loginUrl, '_blank', 'noopener,noreferrer');
    if (opened) {
      return;
    }

    try {
      await navigator.clipboard.writeText(window.location.origin);
      setSafariNotice(
        'Đã sao chép link WalkScan! Hãy mở Safari, dán link để đăng nhập rồi quay lại app.'
      );
    } catch {
      window.location.assign(loginUrl);
    }
  };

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
                  <li key={title} className="flex items-start gap-3.5 px-4 py-3">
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
          {loginError && (
            <div className="w-full rounded-2xl px-3.5 py-2.5 bg-error/15 border border-error/35 flex items-center gap-2 text-[12.5px] text-error">
              <WarningCircle className="w-4 h-4 shrink-0" weight="fill" />
              <span>{loginError}</span>
            </div>
          )}

          {HAS_GOOGLE_CLIENT_ID && !isNative ? (
            <GooglePopupLoginButton
              isRedirecting={isRedirecting}
              onStartLoading={() => {
                setLoginError(null);
                setIsRedirecting(true);
              }}
              onStopLoading={() => setIsRedirecting(false)}
              onError={setLoginError}
              onFallbackRedirect={handleFallbackRedirect}
            />
          ) : (
            <button
              type="button"
              disabled={isRedirecting}
              onClick={handleFallbackRedirect}
              className="active:scale-95 transition-transform duration-150 ease-out google-cta-shadow min-h-[52px] w-full inline-flex items-center justify-center gap-3 rounded-full bg-primary-button text-on-primary-button px-6 py-4 text-[16px] font-semibold hover:opacity-95 disabled:opacity-75 disabled:pointer-events-none cursor-pointer"
            >
              {isRedirecting ? (
                <>
                  <CircleNotch
                    className="w-5 h-5 shrink-0 animate-spin text-emerald-accent"
                    weight="bold"
                    aria-hidden="true"
                  />
                  <span>Đang chuyển tới Google...</span>
                </>
              ) : (
                <>
                  <GoogleGIcon className="w-5 h-5 shrink-0" />
                  <span>Đăng nhập bằng Google</span>
                </>
              )}
            </button>
          )}

          {isIosPwa && (
            <div className="w-full flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => void handleOpenInSafari()}
                className="active:scale-95 transition-transform duration-150 ease-out glass-pill min-h-[44px] w-full inline-flex items-center justify-center gap-2 rounded-full px-4 py-2.5 text-[13px] font-semibold text-emerald-soft hover:bg-emerald-accent/10 cursor-pointer"
              >
                <Compass className="w-4 h-4 shrink-0" weight="duotone" />
                <span>Mở bằng Safari để đăng nhập nhanh</span>
              </button>

              <div className="rounded-2xl px-3.5 py-2.5 bg-[#0b1116]/90 border border-emerald-accent/30 backdrop-blur-xl text-[12px] leading-relaxed text-white/80">
                💡 <strong className="text-emerald-soft font-semibold">Mẹo trên iPhone:</strong>{' '}
                Nếu cửa sổ Google không hiện bàn phím để nhập email, hãy chạm biểu tượng{' '}
                <strong className="text-white font-semibold">La bàn (Safari)</strong> ở góc dưới
                cùng bên phải màn hình để chọn nhanh tài khoản.
              </div>

              {safariNotice && (
                <p className="text-center text-[12px] text-emerald-soft">
                  {safariNotice}
                </p>
              )}
            </div>
          )}

          {!isNative && !isIosPwa && (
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
