import { Camera, Flame, Share, Sparkles } from 'lucide-react';
import { Navigate } from 'react-router-dom';
import {
  GoogleDriveIcon,
  GoogleGIcon,
  WalkScanLogoIcon,
} from '../components/common/BrandIcons';
import { ROUTES } from '../constants/config';
import { useAuth } from '../hooks/useAuth';

export function LoginPage() {
  const { isAuthenticated, loginWithGoogle } = useAuth();

  if (isAuthenticated) {
    return <Navigate to={ROUTES.HOME} replace />;
  }

  return (
    <div className="relative min-h-dvh w-full max-w-md mx-auto flex flex-col justify-between overflow-hidden bg-background pt-safe">
      <div
        className="pointer-events-none absolute inset-0 ambient-emerald-glow"
        aria-hidden="true"
      />

      <main className="relative z-10 flex-1 flex flex-col justify-center px-6 py-8 gap-8">
        <section className="flex flex-col items-center text-center gap-4">
          <div className="app-icon-glow w-20 h-20 rounded-[24px] flex items-center justify-center relative">
            <WalkScanLogoIcon className="w-12 h-12 text-on-background" />
          </div>

          <div className="flex flex-col items-center gap-1">
            <h1 className="text-[30px] leading-9 font-bold tracking-tight text-on-background">
              WalkScan
            </h1>
            <p className="text-[15px] text-on-surface-variant">
              Quét calo máy chạy bộ bằng AI
            </p>
          </div>
        </section>

        <section aria-label="Tính năng chính">
          <article className="glass-card w-full rounded-[24px] overflow-hidden">
            <ul className="divide-y glass-divider">
              <li className="flex items-center gap-4 px-4 py-4">
                <div className="glass-icon-badge w-10 h-10 rounded-xl flex items-center justify-center shrink-0">
                  <Camera className="w-5 h-5 text-on-surface" />
                </div>
                <span className="text-[15px] text-on-surface">
                  Chụp ảnh màn hình máy chạy bộ
                </span>
              </li>

              <li className="flex items-center gap-4 px-4 py-4">
                <div className="relative w-10 h-10 rounded-xl flex items-center justify-center shrink-0 bg-emerald-accent/15 border border-emerald-accent/30">
                  <Sparkles className="w-5 h-5 text-emerald-accent" />
                  <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-surface border border-white/15 flex items-center justify-center">
                    <Flame className="w-2.5 h-2.5 text-calorie-orange" />
                  </span>
                </div>
                <span className="text-[15px] text-on-surface">
                  AI tự động quét calo &amp; thời gian
                </span>
              </li>

              <li className="flex items-center gap-4 px-4 py-4">
                <div className="glass-icon-badge w-10 h-10 rounded-xl flex items-center justify-center shrink-0">
                  <GoogleDriveIcon className="w-5 h-5" />
                </div>
                <span className="text-[15px] text-on-surface">
                  Lưu ảnh &amp; ngày giờ tự động
                </span>
              </li>
            </ul>
          </article>
        </section>

        <section className="flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={loginWithGoogle}
            className="google-cta-shadow min-h-[52px] w-full inline-flex items-center justify-center gap-3 rounded-full bg-primary-button text-on-primary-button px-6 py-4 text-[16px] font-semibold transition-transform hover:opacity-95 active:scale-[0.98] cursor-pointer"
          >
            <GoogleGIcon className="w-5 h-5 shrink-0" />
            <span>Đăng nhập bằng Google</span>
          </button>
        </section>
      </main>

      <footer className="relative z-10 w-full pb-safe">
        <div className="w-full px-6 pb-6 pt-2 flex flex-col items-center">
          <div className="glass-pill inline-flex items-center justify-center gap-2 rounded-full px-4 py-2">
            <Share className="w-3.5 h-3.5 text-on-surface-variant" />
            <span className="text-[12px] font-medium text-on-surface-variant">
              Mở Safari → Thêm vào Màn hình chính
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
