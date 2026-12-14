import { Check, UsersThree } from '@phosphor-icons/react';
import type { SquadMemberDailyFeed } from '../../types';
import { getInitialLetter, getShortFirstName } from '../../utils/formatters';
import { triggerHaptic } from '../../utils/haptic.util';

interface SquadMemberFilterBarProps {
  members: SquadMemberDailyFeed[];
  selectedMemberId: string | null;
  onSelectMember: (memberId: string | null) => void;
}

export function SquadMemberFilterBar({
  members,
  selectedMemberId,
  onSelectMember,
}: SquadMemberFilterBarProps) {
  if (members.length === 0) {
    return null;
  }

  return (
    <div
      className="flex items-start gap-3 overflow-x-auto no-scrollbar py-1 -mx-1 px-1"
      role="tablist"
      aria-label="Lọc theo thành viên"
    >
      <button
        type="button"
        role="tab"
        aria-selected={selectedMemberId === null}
        onClick={() => {
          triggerHaptic(10);
          onSelectMember(null);
        }}
        className="active:scale-90 transition-transform duration-150 ease-out flex flex-col items-center gap-1.5 shrink-0 cursor-pointer"
      >
        <div
          className={[
            'w-12 h-12 rounded-full flex items-center justify-center border-2 transition-colors',
            selectedMemberId === null
              ? 'bg-emerald-accent/20 border-emerald-accent text-emerald-accent shadow-[0_0_14px_rgba(16,185,129,0.3)]'
              : 'glass-tile border-white/15 text-on-surface-variant',
          ].join(' ')}
        >
          <UsersThree
            className="w-5 h-5"
            weight={selectedMemberId === null ? 'fill' : 'regular'}
          />
        </div>
        <span
          className={[
            'text-[11px] font-medium leading-tight max-w-[56px] truncate',
            selectedMemberId === null
              ? 'text-emerald-soft'
              : 'text-on-surface-variant',
          ].join(' ')}
        >
          Tất cả
        </span>
      </button>

      {members.map((member) => {
        const isSelected = selectedMemberId === member.userId;
        const shortName = getShortFirstName(member.name);

        return (
          <button
            key={member.userId}
            type="button"
            role="tab"
            aria-selected={isSelected}
            onClick={() => {
              triggerHaptic(10);
              onSelectMember(isSelected ? null : member.userId);
            }}
            className="active:scale-90 transition-transform duration-150 ease-out flex flex-col items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <div className="relative">
              {member.avatarUrl ? (
                <img
                  src={member.avatarUrl}
                  alt={member.name}
                  referrerPolicy="no-referrer"
                  className={[
                    'w-12 h-12 rounded-full object-cover border-2 transition-opacity',
                    isSelected
                      ? 'border-emerald-accent shadow-[0_0_16px_rgba(16,185,129,0.45)]'
                      : member.hasScanned
                        ? 'border-emerald-accent shadow-[0_0_12px_rgba(16,185,129,0.3)]'
                        : 'border-white/15 opacity-55 grayscale',
                  ].join(' ')}
                />
              ) : (
                <div
                  className={[
                    'w-12 h-12 rounded-full flex items-center justify-center text-[14px] font-semibold border-2',
                    isSelected
                      ? 'bg-emerald-accent/20 border-emerald-accent text-emerald-soft shadow-[0_0_16px_rgba(16,185,129,0.4)]'
                      : member.hasScanned
                        ? 'bg-emerald-accent/15 border-emerald-accent text-emerald-soft shadow-[0_0_12px_rgba(16,185,129,0.28)]'
                        : 'bg-white/5 border-white/15 text-on-surface-variant opacity-55',
                  ].join(' ')}
                >
                  {getInitialLetter(member.name)}
                </div>
              )}

              {member.hasScanned && (
                <span className="absolute -bottom-0.5 -right-0.5 w-[18px] h-[18px] rounded-full bg-emerald-accent text-on-emerald-accent flex items-center justify-center border-2 border-[#080c10] shadow">
                  <Check className="w-2.5 h-2.5" weight="bold" aria-hidden="true" />
                </span>
              )}
            </div>

            <span
              className={[
                'text-[11px] font-medium leading-tight max-w-[56px] truncate',
                isSelected
                  ? 'text-emerald-soft'
                  : member.hasScanned
                    ? 'text-on-surface'
                    : 'text-on-surface-variant',
              ].join(' ')}
            >
              {shortName}
            </span>
          </button>
        );
      })}
    </div>
  );
}
