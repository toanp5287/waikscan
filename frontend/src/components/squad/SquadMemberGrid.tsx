import { Flame } from '@phosphor-icons/react';
import type { SquadMemberProgress } from '../../types';
import { getInitialLetter, getShortFirstName } from '../../utils/formatters';

interface SquadMemberGridProps {
  members: SquadMemberProgress[];
}

export function SquadMemberGrid({ members }: SquadMemberGridProps) {
  return (
    <div className="flex items-stretch gap-2 overflow-x-auto no-scrollbar pt-1 -mx-0.5 px-0.5">
      {members.map((member) => {
        const hasScannedToday = member.hasScannedToday ?? member.scannedToday;
        const streakDays = member.personalStreak ?? 0;

        return (
          <div
            key={member.userId}
            className={[
              'shrink-0 min-w-[96px] flex-1 max-w-[126px] rounded-2xl px-2.5 py-2 flex flex-col items-center text-center gap-1.5 border transition-colors',
              hasScannedToday
                ? 'bg-orange-500/[0.08] border-amber-400/35'
                : 'bg-white/[0.04] border-white/10',
            ].join(' ')}
          >
            <div className="relative">
              {member.avatarUrl ? (
                <img
                  src={member.avatarUrl}
                  alt={member.name}
                  referrerPolicy="no-referrer"
                  className={[
                    'w-10 h-10 rounded-full object-cover transition-opacity',
                    hasScannedToday
                      ? 'ring-2 ring-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.35)]'
                      : 'ring-1 ring-white/15 opacity-75',
                  ].join(' ')}
                />
              ) : (
                <div
                  className={[
                    'w-10 h-10 rounded-full flex items-center justify-center text-[14px] font-semibold',
                    hasScannedToday
                      ? 'bg-amber-400/15 ring-2 ring-amber-400 text-amber-200'
                      : 'bg-white/5 ring-1 ring-white/15 text-zinc-400 opacity-75',
                  ].join(' ')}
                >
                  {getInitialLetter(member.name)}
                </div>
              )}
            </div>

            <span
              className={[
                'text-[12px] font-medium truncate w-full leading-tight',
                hasScannedToday ? 'text-white' : 'text-zinc-400',
              ].join(' ')}
            >
              {getShortFirstName(member.name)}
            </span>

            <div
              className={[
                'inline-flex items-center justify-center gap-1 rounded-full px-2 py-0.5 border tabular-nums',
                hasScannedToday
                  ? 'bg-orange-500/20 border-orange-400/45'
                  : 'bg-white/5 border-white/10',
              ].join(' ')}
              title={
                hasScannedToday
                  ? `Đã giữ lửa hôm nay (${streakDays} ngày)`
                  : `Chưa chụp hôm nay (chuỗi hiện tại ${streakDays} ngày)`
              }
            >
              <Flame
                weight={hasScannedToday ? 'fill' : 'regular'}
                className={
                  hasScannedToday
                    ? 'w-3.5 h-3.5 text-orange-500 drop-shadow-[0_0_6px_rgba(249,115,22,0.7)]'
                    : 'w-3.5 h-3.5 text-zinc-500'
                }
                aria-hidden="true"
              />
              <span
                className={
                  hasScannedToday
                    ? 'text-[12px] font-bold text-orange-200'
                    : 'text-[12px] font-medium text-zinc-400'
                }
              >
                {streakDays}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
