import {
  ClockCounterClockwise,
  Scan,
  User,
  UsersThree,
} from '@phosphor-icons/react';
import { useQuery } from '@tanstack/react-query';
import { NavLink } from 'react-router-dom';
import { notificationApi } from '../../api/notification.api';
import { QUERY_KEYS, ROUTES } from '../../constants/config';
import { useAuth } from '../../hooks/useAuth';
import { triggerHaptic } from '../../utils/haptic.util';

const NAV_ITEMS = [
  { to: ROUTES.HOME, label: 'Quét ảnh', icon: Scan },
  { to: ROUTES.SQUADS, label: 'Tổ đội', icon: UsersThree },
  { to: ROUTES.HISTORY, label: 'Lịch sử', icon: ClockCounterClockwise },
  { to: ROUTES.PROFILE, label: 'Cá nhân', icon: User },
] as const;

export function BottomNav() {
  const { isAuthenticated } = useAuth();
  const { data: unreadList } = useQuery({
    queryKey: QUERY_KEYS.UNREAD_NOTIFICATIONS,
    queryFn: notificationApi.getUnread,
    enabled: isAuthenticated,
    staleTime: 10_000,
  });

  const unreadCount = unreadList?.length ?? 0;

  return (
    <nav
      aria-label="Điều hướng chính"
      className="fixed bottom-0 inset-x-0 z-50 bg-[#0d131a]/90 backdrop-blur-xl border-t border-white/10 pt-2 pb-[calc(env(safe-area-inset-bottom,0px)+8px)]"
    >
      <div className="w-full max-w-md mx-auto px-4 grid grid-cols-4 items-center gap-2">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => {
          const showBadge = to === ROUTES.SQUADS && unreadCount > 0;
          return (
            <NavLink
              key={to}
              to={to}
              end={to === ROUTES.HOME}
              onClick={() => triggerHaptic(15)}
              className={({ isActive }) =>
                [
                  'active:scale-95 transition-all duration-150 ease-out min-h-[48px] flex flex-col items-center justify-center gap-1 py-1.5 px-2 rounded-2xl',
                  isActive
                    ? 'bg-emerald-accent/15 border border-emerald-accent/35 text-emerald-accent shadow-[0_0_16px_rgba(16,185,129,0.16)]'
                    : 'text-on-surface-variant hover:text-on-surface border border-transparent',
                ].join(' ')
              }
            >
              {({ isActive }) => (
                <>
                  <span className="relative inline-flex">
                    <Icon
                      className="w-5 h-5"
                      weight={isActive ? 'fill' : 'regular'}
                      aria-hidden="true"
                    />
                    {showBadge && (
                      <span
                        aria-label={`${unreadCount} thông báo chưa đọc`}
                        className="absolute -top-1.5 -right-2.5 min-w-[16px] h-[16px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold leading-none flex items-center justify-center shadow tabular-nums"
                      >
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                    )}
                  </span>
                  <span className="text-[11px] font-medium leading-none truncate">
                    {label}
                  </span>
                </>
              )}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
