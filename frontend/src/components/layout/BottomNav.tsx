import { History, ScanLine, User, Users } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { ROUTES } from '../../constants/config';
import { triggerHaptic } from '../../utils/haptic.util';

const NAV_ITEMS = [
  { to: ROUTES.HOME, label: 'Quét ảnh', icon: ScanLine },
  { to: ROUTES.SQUADS, label: 'Tổ đội', icon: Users },
  { to: ROUTES.HISTORY, label: 'Lịch sử', icon: History },
  { to: ROUTES.PROFILE, label: 'Cá nhân', icon: User },
] as const;

export function BottomNav() {
  return (
    <footer className="fixed bottom-0 left-0 right-0 z-30 pointer-events-none pb-safe">
      <div className="w-full max-w-md mx-auto px-5 pb-4 pt-2 pointer-events-auto">
        <nav
          aria-label="Điều hướng chính"
          className="glass-pill w-full rounded-full p-1.5 grid grid-cols-4 items-center gap-1 shadow-xl shadow-black/40"
        >
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === ROUTES.HOME}
              onClick={() => triggerHaptic(15)}
              className={({ isActive }) =>
                [
                  'tap-scale min-h-[48px] flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-full transition-colors',
                  isActive
                    ? 'bg-emerald-accent/15 border border-emerald-accent/30 text-emerald-accent'
                    : 'text-on-surface-variant hover:text-on-surface border border-transparent',
                ].join(' ')
              }
            >
              <Icon className="w-5 h-5" aria-hidden="true" />
              <span className="text-[11px] font-medium leading-4">{label}</span>
            </NavLink>
          ))}
        </nav>
      </div>
    </footer>
  );
}
