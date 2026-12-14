import { useState } from 'react';
import { Capacitor } from '@capacitor/core';
import {
  Camera,
  Export,
  HardDrives,
  Sparkle,
  type Icon as PhosphorIcon,
} from '@phosphor-icons/react';
import { Navigate } from 'react-router-dom';
import {
  GoogleGIcon,
  WalkScanLogoIcon,
} from '../components/common/BrandIcons';
import { ROUTES } from '../constants/config';
import { useAuth } from '../hooks/useAuth';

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
    badgeClass: 'bg-white/10 border-white/15',
    iconClass: 'text-white',
  },
  {
    icon: Sparkle,
    title: '2. AI tự động đọc chỉ số & tính Calo',
    description:
      'Trích xuất chính xác Calo tiêu hao, thời gian và vận tốc trong vài giây.',
    badgeClass: 'bg-[#5DB07E]/20 border-[#5DB07E]/40',
    iconClass: 'text-[#7cd9a2]',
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
  const { isAuthenticated, loginWithGoogle } = useAuth();
  const [bgSrc, setBgSrc] = useState<string>(LOCAL_BG_URL);

  if (isAuthenticated) {
    return <Navigate to={ROUTES.HOME} replace />;
  }

  const isNative = Capacitor.isNativePlatform();

  return (
    <div className="fixed inset-0 flex flex-col h-[100dvh] w-full overflow-hidden bg-[#090E0D]">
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
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#091512]/80 via-[#090E0D]/85 to-[#090E0D]"
        aria-hidden="true"
      />

      <main className="relative z-10 flex-1 w-full max-w-md mx-auto overflow-y-auto overscroll-contain flex flex-col justify-between px-6 pt-[calc(env(safe-area-inset-top)+24px)] pb-[calc(env(safe-area-inset-bottom)+24px)] gap-6">
        <div className="flex flex-col gap-6 my-auto">
          <section className="flex flex-col items-center text-center gap-3">
            <div className="w-20 h-20 rounded-[24px] bg-[#5DB07E] border border-white/25 shadow-[0_18px_42px_-8px_rgba(93,176,126,0.5)] flex items-center justify-center">
              <WalkScanLogoIcon className="w-12 h-12 text-white" />
            </div>

            <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#5DB07E]/15 border border-[#5DB07E]/35 text-[11px] font-semibold tracking-wide text-[#8ce5b0]">
              AI Treadmill &amp; Calorie Tracker
            </span>

            <div className="flex flex-col items-center gap-1.5">
              <h1 className="text-[32px] leading-9 font-bold tracking-tight text-white">
                WalkScan
              </h1>
              <p className="text-[13.5px] leading-relaxed text-white/75 max-w-[320px]">
                Chụp ảnh màn hình máy chạy bộ sau buổi tập — AI tự động trích
                xuất Calo, quãng đường, thời gian và lưu lịch sử lên Google
                Drive.
              </p>
            </div>
          </section>

          <section aria-label="Tính năng chính">
            <ul className="w-full rounded-[24px] bg-white/[0.06] border border-white/15 backdrop-blur-xl overflow-hidden divide-y divide-white/10 shadow-2xl shadow-black/40">
              {LOGIN_FEATURES.map(
                ({ icon: Icon, title, description, badgeClass, iconClass }) => (
                  <li key={title} className="flex items-start gap-3.5 px-4 py-3.5">
                    <div
                      className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 ${badgeClass}`}
                    >
                      <Icon className={`w-5 h-5 ${iconClass}`} aria-hidden="true" />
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

        <div className="flex flex-col items-center gap-4">
          <button
            type="button"
            onClick={loginWithGoogle}
            className="tap-scale google-cta-shadow min-h-[52px] w-full inline-flex items-center justify-center gap-3 rounded-full bg-primary-button text-on-primary-button px-6 py-4 text-[16px] font-semibold hover:opacity-95 cursor-pointer"
          >
            <GoogleGIcon className="w-5 h-5 shrink-0" />
            <span>Đăng nhập bằng Google</span>
          </button>

          {!isNative && (
            <footer className="flex justify-center">
              <div className="glass-pill inline-flex items-center justify-center gap-2 rounded-full px-4 py-2">
                <Export className="w-3.5 h-3.5 text-white/70" aria-hidden="true" />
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
