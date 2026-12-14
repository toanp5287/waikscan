import { Fire, SignOut } from '@phosphor-icons/react';
import type { UserProfile } from '../../types';
import {
  formatVietnamDate,
  getInitialLetter,
  getShortFirstName,
} from '../../utils/formatters';

interface HeaderProps {
  user: UserProfile;
  streakDays?: number;
  onLogout: () => void;
}

export function Header({ user, streakDays, onLogout }: HeaderProps) {
  const shortName = getShortFirstName(user.name);
  const initial = getInitialLetter(user.name);
  const todayLabel = formatVietnamDate();
  const displayStreak = streakDays ?? user.streak?.currentStreak ?? 0;

  return (
    <header className="shrink-0 sticky top-0 z-20 w-full pt-[env(safe-area-inset-top)] bg-[#080c10]/85 backdrop-blur-xl border-b border-white/[0.06]">
      <div className="w-full px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          {user.avatarUrl ? (
            <img
              src={user.avatarUrl}
              alt={user.name}
              referrerPolicy="no-referrer"
              className="w-10 h-10 rounded-full object-cover border border-emerald-accent/45 shrink-0"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-emerald-accent/15 border border-emerald-accent/35 flex items-center justify-center shrink-0">
              <span className="text-[16px] font-semibold text-emerald-soft">
                {initial}
              </span>
            </div>
          )}
          <div className="flex flex-col min-w-0 flex-1">
            <h1 className="text-[17px] font-semibold leading-[22px] text-on-background truncate">
              Xin chào, {shortName}
            </h1>
            <p className="text-[12.5px] text-on-surface-variant tabular-nums truncate">
              {todayLabel}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <div
            aria-label={`Chuỗi ${displayStreak} ngày`}
            className="inline-flex items-center gap-1.5 rounded-full px-3 h-9 bg-amber-500/15 border border-amber-400/35 shadow-[0_0_16px_rgba(245,158,11,0.2)]"
          >
            <Fire
              className="w-4 h-4 text-amber-400 flame-glow shrink-0"
              weight="fill"
              aria-hidden="true"
            />
            <span className="text-[13px] font-bold text-amber-200 tabular-nums whitespace-nowrap">
              {displayStreak} ngày
            </span>
          </div>

          <button
            type="button"
            onClick={onLogout}
            aria-label="Đăng xuất"
            title="Đăng xuất"
            className="glass-pill active:scale-90 transition-transform duration-150 ease-out w-9 h-9 rounded-full flex items-center justify-center text-on-surface-variant hover:text-error cursor-pointer shrink-0"
          >
            <SignOut className="w-4 h-4" weight="bold" aria-hidden="true" />
          </button>
        </div>
      </div>
    </header>
  );
}
