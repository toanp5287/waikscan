import { useCallback, useEffect, useState } from 'react';
import type { PersonalStreakInfo } from '../../types';
import { WalkMascot, type WalkMascotMood } from '../WalkMascot';

const SPLASH_SEEN_KEY = 'walkscan_splash_seen';

interface SplashIntroProps {
  streak: PersonalStreakInfo | undefined;
}

function getSplashContent(streak: PersonalStreakInfo | undefined): {
  mood: WalkMascotMood;
  speech: string;
} {
  if (!streak) {
    return {
      mood: 'welcome',
      speech: 'Chào mừng trở lại! Cùng Walky chạy bộ nhé!',
    };
  }

  if (streak.status === 'ACTIVE_TODAY') {
    return {
      mood: 'fire',
      speech: 'Đỉnh quá! Hôm nay giữ lửa thành công rồi!',
    };
  }

  if (streak.status === 'BROKEN' && streak.longestStreak > 0) {
    return {
      mood: 'sad',
      speech: 'Chuỗi cũ vừa đứt mất rồi... Quét lại cùng Walky nhé!',
    };
  }

  return {
    mood: 'sweat',
    speech: 'Sẵn sàng quét ảnh máy chạy bộ hôm nay chưa?',
  };
}

function hasSeenSplashThisSession(): boolean {
  try {
    return window.sessionStorage.getItem(SPLASH_SEEN_KEY) === '1';
  } catch {
    return false;
  }
}

function markSplashSeen(): void {
  try {
    window.sessionStorage.setItem(SPLASH_SEEN_KEY, '1');
  } catch {
    // Bỏ qua nếu trình duyệt chặn sessionStorage
  }
}

export function SplashIntro({ streak }: SplashIntroProps) {
  const [isVisible, setIsVisible] = useState<boolean>(
    () => !hasSeenSplashThisSession()
  );
  const [isClosing, setIsClosing] = useState<boolean>(false);

  const dismiss = useCallback(() => {
    setIsClosing(true);
    markSplashSeen();
  }, []);

  useEffect(() => {
    if (!isVisible) return;

    const autoCloseTimer = window.setTimeout(() => {
      dismiss();
    }, 1200);

    return () => {
      window.clearTimeout(autoCloseTimer);
    };
  }, [isVisible, dismiss]);

  useEffect(() => {
    if (!isClosing) return;

    const unmountTimer = window.setTimeout(() => {
      setIsVisible(false);
    }, 280);

    return () => {
      window.clearTimeout(unmountTimer);
    };
  }, [isClosing]);

  if (!isVisible) {
    return null;
  }

  const { mood, speech } = getSplashContent(streak);

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="Chạm để vào WalkScan ngay"
      onClick={dismiss}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
          dismiss();
        }
      }}
      className={[
        'fixed inset-0 h-[100dvh] w-full bg-background z-50 flex flex-col items-center justify-center px-6 pt-[env(safe-area-inset-top,0px)] pb-[env(safe-area-inset-bottom,0px)] select-none cursor-pointer will-change-transform transform-gpu transition-[transform,opacity] duration-300 ease-out',
        isClosing
          ? 'opacity-0 -translate-y-4 pointer-events-none'
          : 'opacity-100 translate-y-0',
      ].join(' ')}
    >
      <div
        className="pointer-events-none absolute inset-0 ambient-emerald-glow-center"
        aria-hidden="true"
      />

      <div className="relative z-10 flex flex-col items-center gap-5 text-center">
        <WalkMascot mood={mood} size={120} speechBubble={speech} />

        <div className="flex flex-col items-center gap-1">
          <span className="text-[22px] font-bold tracking-tight text-white">
            WalkScan
          </span>
          <span className="text-[12px] text-white/50">
            Chạm bất kỳ đâu để vào ngay
          </span>
        </div>
      </div>
    </div>
  );
}
