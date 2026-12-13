import { CheckCircle2 } from 'lucide-react';
import type { SquadMemberProgress } from '../../types';
import { getInitialLetter, getShortFirstName } from '../../utils/formatters';

interface SquadMemberGridProps {
  members: SquadMemberProgress[];
}

export function SquadMemberGrid({ members }: SquadMemberGridProps) {
  return (
    <div className="grid grid-cols-3 gap-2 pt-1">
      {members.map((member) => (
        <div
          key={member.userId}
          className={[
            'glass-tile rounded-2xl p-2 flex flex-col items-center text-center gap-1.5',
            member.scannedToday ? 'border-emerald-accent/35' : '',
          ].join(' ')}
        >
          <div className="relative">
            {member.avatarUrl ? (
              <img
                src={member.avatarUrl}
                alt={member.name}
                referrerPolicy="no-referrer"
                className={[
                  'w-10 h-10 rounded-full object-cover border-2',
                  member.scannedToday
                    ? 'border-emerald-accent'
                    : 'border-white/15 opacity-60',
                ].join(' ')}
              />
            ) : (
              <div
                className={[
                  'w-10 h-10 rounded-full flex items-center justify-center border-2 text-[14px] font-semibold',
                  member.scannedToday
                    ? 'bg-emerald-accent/15 border-emerald-accent text-emerald-soft'
                    : 'bg-white/5 border-white/15 text-on-surface-variant',
                ].join(' ')}
              >
                {getInitialLetter(member.name)}
              </div>
            )}
            {member.scannedToday && (
              <CheckCircle2 className="w-4 h-4 text-emerald-accent bg-background rounded-full absolute -bottom-0.5 -right-0.5" />
            )}
          </div>
          <span className="text-[12px] font-medium text-on-surface truncate w-full">
            {getShortFirstName(member.name)}
          </span>
        </div>
      ))}
    </div>
  );
}
