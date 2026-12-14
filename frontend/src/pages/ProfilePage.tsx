import { useState } from 'react';
import {
  Bell,
  BellRinging,
  CaretRight,
  CheckCircle,
  CircleNotch,
  Export,
  Fire,
  PaperPlaneTilt,
  SignOut,
  WarningCircle,
} from '@phosphor-icons/react';
import { GoogleDriveIcon, GoogleGIcon } from '../components/common/BrandIcons';
import { useAuth } from '../hooks/useAuth';
import { usePushNotifications } from '../hooks/usePushNotifications';
import { useScanHistory } from '../hooks/useScanHistory';
import {
  formatCalories,
  getInitialLetter,
  getShortFirstName,
} from '../utils/formatters';

export function ProfilePage() {
  const { user, logout } = useAuth();
  const { summary } = useScanHistory();
  const [showPwaGuide, setShowPwaGuide] = useState(false);
  const {
    isIosSafariNotStandalone,
    isSubscribed,
    isChecking,
    isToggling,
    isSendingTest,
    toast,
    toggleNotifications,
    sendTestNotification,
  } = usePushNotifications();

  if (!user) return null;

  const shortName = getShortFirstName(user.name);
  const initial = getInitialLetter(user.name);

  return (
    <>
      <header className="shrink-0 sticky top-0 z-20 w-full pt-[env(safe-area-inset-top)] bg-[#080c10]/85 backdrop-blur-xl border-b border-white/[0.06]">
        <div className="px-4 py-3.5">
          <h1 className="text-[22px] font-bold tracking-tight text-on-background">
            Cá nhân
          </h1>
        </div>
      </header>

      <main className="relative z-10 flex-1 flex flex-col px-4 pt-4 pb-[calc(env(safe-area-inset-bottom,0px)+6.5rem)] space-y-5">
        <article className="glass-card w-full rounded-[24px] p-4 flex items-center gap-4">
          <div className="relative w-14 h-14 rounded-full bg-emerald-accent/15 border border-emerald-accent/35 flex items-center justify-center shrink-0">
            {user.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.name}
                referrerPolicy="no-referrer"
                className="w-full h-full rounded-full object-cover"
              />
            ) : (
              <span className="text-[24px] font-semibold text-emerald-soft">
                {initial}
              </span>
            )}
            <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-primary-button border border-white/20 flex items-center justify-center shadow-sm">
              <GoogleGIcon className="w-3 h-3" />
            </span>
          </div>

          <div className="flex flex-col items-start gap-1 min-w-0">
            <h2 className="text-[17px] font-semibold text-on-background truncate w-full">
              {user.name}
            </h2>
            <p className="text-[13px] text-on-surface-variant truncate w-full">
              {user.email}
            </p>
            <div className="mt-0.5 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 bg-emerald-accent/15 border border-emerald-accent/30">
              <CheckCircle className="w-3 h-3 text-emerald-accent" weight="fill" />
              <span className="text-[12px] font-medium text-emerald-soft">
                Đã liên kết Google
              </span>
            </div>
          </div>
        </article>

        {toast && (
          <div
            role="status"
            className={[
              'rounded-2xl px-4 py-3 border flex items-center gap-2.5 text-[13px]',
              toast.tone === 'success'
                ? 'bg-emerald-accent/15 border-emerald-accent/35 text-emerald-soft'
                : 'bg-error/15 border-error/35 text-error',
            ].join(' ')}
          >
            {toast.tone === 'success' ? (
              <CheckCircle className="w-4 h-4 shrink-0" weight="fill" />
            ) : (
              <WarningCircle className="w-4 h-4 shrink-0" weight="fill" />
            )}
            <span>{toast.message}</span>
          </div>
        )}

        <article className="glass-card w-full rounded-[24px] overflow-hidden">
          <div className="divide-y glass-divider">
            <div className="px-4 py-3.5 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={[
                      'w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border',
                      isSubscribed
                        ? 'bg-emerald-accent/15 border-emerald-accent/35'
                        : 'glass-icon-badge border-white/10',
                    ].join(' ')}
                  >
                    {isSubscribed ? (
                      <BellRinging
                        className="w-4 h-4 text-emerald-accent"
                        weight="fill"
                      />
                    ) : (
                      <Bell
                        className="w-4 h-4 text-on-surface-variant"
                        weight="regular"
                      />
                    )}
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="text-[15px] text-on-surface truncate">
                      Nhắc nhở tập luyện hàng ngày
                    </span>
                    <span className="text-[12px] text-on-surface-variant">
                      {isSubscribed
                        ? 'Đang bật thông báo giữ chuỗi'
                        : 'Nhận thông báo nếu hôm nay chưa tập'}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={isSubscribed}
                  aria-label="Bật hoặc tắt nhắc nhở tập luyện hàng ngày"
                  disabled={isChecking || isToggling || isIosSafariNotStandalone}
                  onClick={() => void toggleNotifications()}
                  className={[
                    'active:scale-90 transition-transform duration-150 ease-out relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border p-0.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed',
                    isSubscribed
                      ? 'bg-emerald-accent border-emerald-accent/60'
                      : 'bg-white/10 border-white/15',
                  ].join(' ')}
                >
                  <span
                    className={[
                      'inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-150 ease-out transform-gpu',
                      isSubscribed ? 'translate-x-5' : 'translate-x-0',
                    ].join(' ')}
                  />
                </button>
              </div>

              {isIosSafariNotStandalone && (
                <p className="rounded-xl px-3 py-2 bg-white/[0.04] border border-white/10 text-[12px] text-on-surface-variant leading-relaxed">
                  Hãy bấm{' '}
                  <span className="text-on-surface font-medium">Chia sẻ</span> →{' '}
                  <span className="text-on-surface font-medium">
                    Thêm vào Màn hình chính
                  </span>{' '}
                  trước để bật thông báo về iPhone.
                </p>
              )}

              {isSubscribed && !isIosSafariNotStandalone && (
                <button
                  type="button"
                  disabled={isSendingTest}
                  onClick={() => void sendTestNotification()}
                  className="active:scale-90 transition-transform duration-150 ease-out glass-pill h-10 w-full rounded-full px-4 inline-flex items-center justify-center gap-2 text-[13px] font-semibold text-emerald-soft hover:bg-emerald-accent/10 disabled:opacity-50 cursor-pointer"
                >
                  {isSendingTest ? (
                    <>
                      <CircleNotch
                        className="w-4 h-4 animate-spin"
                        weight="bold"
                      />
                      <span>Đang gửi thông báo thử...</span>
                    </>
                  ) : (
                    <>
                      <PaperPlaneTilt className="w-4 h-4" weight="fill" />
                      <span>Gửi thử thông báo ngay</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </article>

        <article className="glass-card w-full rounded-[24px] overflow-hidden">
          <ul className="divide-y glass-divider">
            <li className="flex items-center justify-between gap-2 px-4 py-3.5">
              <div className="flex items-center gap-3 min-w-0">
                <div className="glass-icon-badge w-9 h-9 rounded-xl flex items-center justify-center shrink-0">
                  <GoogleDriveIcon className="w-4 h-4" />
                </div>
                <span className="text-[15px] text-on-surface truncate">
                  Thư mục lưu ảnh
                </span>
              </div>
              <span className="text-[13px] text-on-surface-variant shrink-0">
                Drive / {shortName}
              </span>
            </li>

            <li className="flex items-center justify-between gap-2 px-4 py-3.5">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-calorie-orange/15 border border-calorie-orange/30 flex items-center justify-center shrink-0">
                  <Fire className="w-4 h-4 text-calorie-orange" weight="fill" />
                </div>
                <span className="text-[15px] text-on-surface truncate">
                  Tổng calo tích lũy
                </span>
              </div>
              <span className="text-[16px] font-semibold text-on-surface tabular-nums shrink-0">
                {formatCalories(summary.totalCalories)}
              </span>
            </li>
          </ul>
        </article>

        <article className="glass-card w-full rounded-[24px] overflow-hidden">
          <div className="divide-y glass-divider">
            <button
              type="button"
              onClick={() => setShowPwaGuide((prev) => !prev)}
              className="active:scale-90 transition-transform duration-150 ease-out w-full flex items-center justify-between gap-2 px-4 py-3.5 text-left hover:bg-white/5 cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="glass-icon-badge w-9 h-9 rounded-xl flex items-center justify-center shrink-0">
                  <Export className="w-4 h-4 text-on-surface" weight="regular" />
                </div>
                <span className="text-[15px] text-on-surface">
                  Hướng dẫn thêm ra Màn hình chính iPhone
                </span>
              </div>
              <CaretRight className="w-4 h-4 text-on-surface-variant shrink-0" weight="bold" />
            </button>

            {showPwaGuide && (
              <div className="px-4 py-3 bg-white/[0.03] text-[13px] text-on-surface-variant leading-relaxed">
                Mở WalkScan bằng Safari → nhấn Chia sẻ (Share) → chọn &ldquo;Thêm
                vào MH chính&rdquo; để dùng toàn màn hình như ứng dụng thật.
              </div>
            )}

            <button
              type="button"
              onClick={logout}
              className="active:scale-90 transition-transform duration-150 ease-out w-full flex items-center justify-between gap-2 px-4 py-3.5 text-left hover:bg-error/10 cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-error/15 border border-error/30 flex items-center justify-center shrink-0">
                  <SignOut className="w-4 h-4 text-error" weight="bold" />
                </div>
                <span className="text-[15px] text-error font-medium">
                  Đăng xuất
                </span>
              </div>
            </button>
          </div>
        </article>
      </main>
    </>
  );
}
