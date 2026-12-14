import { useEffect, useState } from 'react';
import { Bell, BellRinging, X } from '@phosphor-icons/react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ROUTES } from '../../constants/config';
import { useAuth } from '../../hooks/useAuth';
import { usePushNotifications } from '../../hooks/usePushNotifications';
import { useUnreadNotifications } from '../../hooks/useUnreadNotifications';
import { triggerHaptic } from '../../utils/haptic.util';

const PUSH_PROMPT_DISMISSED_KEY = 'walkscan_push_prompt_dismissed';

function isPushPromptDismissed(): boolean {
  try {
    return window.sessionStorage.getItem(PUSH_PROMPT_DISMISSED_KEY) === '1';
  } catch {
    return false;
  }
}

export function NotificationListener() {
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const { activeToast, dismissToast, markAllRead, unreadCount } =
    useUnreadNotifications();
  const {
    isSupported,
    isSubscribed,
    isChecking,
    isToggling,
    isIosSafariNotStandalone,
    toggleNotifications,
  } = usePushNotifications();

  const [promptDismissed, setPromptDismissed] = useState<boolean>(() =>
    isPushPromptDismissed()
  );

  // Khi mở tab Tổ đội, tự động đánh dấu đã đọc
  useEffect(() => {
    if (
      isAuthenticated &&
      unreadCount > 0 &&
      location.pathname.startsWith(ROUTES.SQUADS)
    ) {
      markAllRead();
    }
  }, [isAuthenticated, location.pathname, markAllRead, unreadCount]);

  if (!isAuthenticated) {
    return null;
  }

  const canShowPushPrompt =
    !promptDismissed &&
    !isChecking &&
    isSupported &&
    !isSubscribed &&
    !isIosSafariNotStandalone &&
    typeof Notification !== 'undefined' &&
    Notification.permission === 'default';

  const handleDismissPrompt = () => {
    setPromptDismissed(true);
    try {
      window.sessionStorage.setItem(PUSH_PROMPT_DISMISSED_KEY, '1');
    } catch {
      // Bỏ qua lỗi sessionStorage
    }
  };

  const handleToastClick = () => {
    if (!activeToast) return;
    triggerHaptic(12);
    const target = activeToast.teamId
      ? `/squads/${activeToast.teamId}`
      : ROUTES.SQUADS;
    dismissToast();
    markAllRead();
    navigate(target);
  };

  return (
    <>
      {activeToast && (
        <div
          role="status"
          className="fixed top-[calc(env(safe-area-inset-top,0px)+12px)] left-1/2 -translate-x-1/2 z-[120] w-[calc(100%-28px)] max-w-md"
        >
          <div
            role="button"
            tabIndex={0}
            onClick={handleToastClick}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleToastClick();
              }
            }}
            className="w-full rounded-2xl px-4 py-3 bg-[#11181c]/95 border border-[#10b981]/50 backdrop-blur-xl shadow-2xl flex items-start gap-3 cursor-pointer active:scale-[0.99] transition-transform"
          >
            <div className="w-9 h-9 rounded-xl bg-emerald-accent/15 border border-emerald-accent/35 flex items-center justify-center shrink-0 mt-0.5">
              <BellRinging
                className="w-4 h-4 text-emerald-soft"
                weight="fill"
                aria-hidden="true"
              />
            </div>

            <div className="flex-1 min-w-0 flex flex-col gap-0.5">
              <span className="text-[13.5px] font-semibold text-white leading-snug">
                {activeToast.title}
              </span>
              <span className="text-[12.5px] text-white/80 leading-snug">
                {activeToast.message}
              </span>
            </div>

            <button
              type="button"
              aria-label="Đóng thông báo"
              onClick={(e) => {
                e.stopPropagation();
                dismissToast();
              }}
              className="text-white/55 hover:text-white shrink-0 p-0.5 cursor-pointer"
            >
              <X className="w-4 h-4" weight="bold" />
            </button>
          </div>
        </div>
      )}

      {canShowPushPrompt && !activeToast && (
        <div className="fixed bottom-[calc(env(safe-area-inset-bottom,0px)+74px)] left-1/2 -translate-x-1/2 z-[60] w-[calc(100%-32px)] max-w-md">
          <div className="rounded-2xl px-3.5 py-2.5 bg-[#11181c]/95 border border-emerald-accent/35 backdrop-blur-xl shadow-xl flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <Bell
                className="w-4 h-4 text-emerald-soft shrink-0"
                weight="duotone"
              />
              <span className="text-[12px] text-white/85 leading-snug truncate">
                Bật thông báo đẩy cho tổ đội &amp; thử thách?
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                disabled={isToggling}
                onClick={() => {
                  triggerHaptic(12);
                  void toggleNotifications();
                }}
                className="h-7 px-3 rounded-full bg-[#10b981] text-[#052e16] text-[11.5px] font-semibold active:scale-95 disabled:opacity-60 cursor-pointer"
              >
                {isToggling ? 'Đang bật...' : 'Bật ngay'}
              </button>
              <button
                type="button"
                aria-label="Đóng gợi ý bật thông báo"
                onClick={handleDismissPrompt}
                className="w-7 h-7 rounded-full bg-white/8 text-white/60 hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-3.5 h-3.5" weight="bold" />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
