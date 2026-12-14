import { CloudCheck, SignOut } from '@phosphor-icons/react';
import type { UserProfile } from '../../types';
import {
  formatVietnamDate,
  getInitialLetter,
  getShortFirstName,
} from '../../utils/formatters';

interface HeaderProps {
  user: UserProfile;
  onLogout: () => void;
}

export function Header({ user, onLogout }: HeaderProps) {
  const shortName = getShortFirstName(user.name);
  const initial = getInitialLetter(user.name);
  const todayLabel = formatVietnamDate();

  return (
    <header className="shrink-0 sticky top-0 z-20 w-full pt-[env(safe-area-inset-top)] bg-[#0b0f19]/80 backdrop-blur-xl border-b border-white/5">
      <div className="w-full px-6 pt-4 pb-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
        {user.avatarUrl ? (
          <img
            src={user.avatarUrl}
            alt={user.name}
            referrerPolicy="no-referrer"
            className="w-10 h-10 rounded-full object-cover border border-emerald-accent/40 shrink-0"
          />
        ) : (
          <div className="w-10 h-10 rounded-full bg-emerald-accent/15 border border-emerald-accent/35 flex items-center justify-center shrink-0">
            <span className="text-[17px] font-semibold text-emerald-soft">
              {initial}
            </span>
          </div>
        )}
        <div className="flex flex-col min-w-0">
          <h1 className="text-[17px] font-semibold leading-[22px] text-on-background truncate">
            Xin chào, {shortName}
          </h1>
          <p className="text-[13px] text-on-surface-variant tabular-nums">
            {todayLabel}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <div className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1.5">
          <CloudCheck
            className="w-4 h-4 text-emerald-accent"
            weight="fill"
            aria-hidden="true"
          />
          <span className="text-[12px] font-medium text-on-surface">Drive</span>
        </div>

        <button
          type="button"
          onClick={onLogout}
          aria-label="Đăng xuất"
          title="Đăng xuất"
          className="glass-pill active:scale-90 transition-transform duration-150 ease-out w-9 h-9 rounded-full flex items-center justify-center text-on-surface-variant hover:text-error cursor-pointer"
        >
          <SignOut className="w-4 h-4" weight="bold" aria-hidden="true" />
        </button>
      </div>
      </div>
    </header>
  );
}
