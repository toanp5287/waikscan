import { CaretRight, Check, Copy, Fire, SignOut } from '@phosphor-icons/react';
import type { SquadDetail } from '../../types';
import { SquadMemberGrid } from './SquadMemberGrid';

interface SquadCardProps {
  squad: SquadDetail;
  copiedCode: string | null;
  isLeaving: boolean;
  onOpenDetail: (squadId: string) => void;
  onCopyCode: (code: string) => void;
  onRequestLeave: (squad: SquadDetail) => void;
}

export function SquadCard({
  squad,
  copiedCode,
  isLeaving,
  onOpenDetail,
  onCopyCode,
  onRequestLeave,
}: SquadCardProps) {
  const isCopied = copiedCode === squad.inviteCode;
  const squadTypeLabel = squad.maxMembers === 2 ? 'Chuỗi đôi' : 'Chuỗi nhóm';
  const progressPct =
    squad.totalMembers > 0
      ? Math.round((squad.completedTodayCount / squad.totalMembers) * 100)
      : 0;

  return (
    <article
      onClick={() => onOpenDetail(squad.id)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpenDetail(squad.id);
        }
      }}
      className="active:scale-95 transition-transform duration-150 ease-out glass-card rounded-[24px] p-4 flex flex-col gap-3.5 hover:bg-white/[0.08] cursor-pointer"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-col gap-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="text-[17px] font-semibold text-on-surface truncate">
              {squad.name}
            </h3>
            <span className="glass-tile rounded-full px-2 py-0.5 text-[11px] font-medium text-on-surface-variant shrink-0">
              {squadTypeLabel}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onCopyCode(squad.inviteCode);
              }}
              className="active:scale-90 transition-transform duration-150 ease-out inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 bg-white/5 border border-white/10 hover:bg-white/10 cursor-pointer"
            >
              <span className="font-mono text-[12px] tracking-wider text-emerald-soft">
                {squad.inviteCode}
              </span>
              {isCopied ? (
                <Check className="w-3 h-3 text-emerald-accent" weight="bold" />
              ) : (
                <Copy className="w-3 h-3 text-on-surface-variant" weight="regular" />
              )}
            </button>
            <span className="text-[12px] text-on-surface-variant tabular-nums">
              {squad.totalMembers}/{squad.maxMembers} thành viên
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <div
            className={[
              'inline-flex items-center gap-1 rounded-full px-2.5 py-1 border',
              squad.isCompletedToday
                ? 'bg-calorie-orange/20 border-calorie-orange/40 text-calorie-soft'
                : 'glass-tile text-on-surface-variant',
            ].join(' ')}
          >
            <Fire
              weight={squad.isCompletedToday ? 'fill' : 'regular'}
              className={[
                'w-3.5 h-3.5',
                squad.isCompletedToday ? 'text-calorie-orange flame-glow' : '',
              ].join(' ')}
            />
            <span className="text-[13px] font-semibold tabular-nums">
              {squad.currentStreak}
            </span>
          </div>

          <button
            type="button"
            disabled={isLeaving}
            onClick={(e) => {
              e.stopPropagation();
              onRequestLeave(squad);
            }}
            aria-label="Rời tổ đội"
            className="active:scale-90 transition-transform duration-150 ease-out w-8 h-8 rounded-full flex items-center justify-center text-on-surface-variant hover:text-error hover:bg-error/10 cursor-pointer"
          >
            <SignOut className="w-4 h-4" weight="bold" />
          </button>
          <CaretRight
            className="w-4 h-4 text-on-surface-variant shrink-0"
            weight="bold"
            aria-hidden="true"
          />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between text-[12px]">
          <span className="text-on-surface-variant">
            {squad.isCompletedToday
              ? 'Cả tổ đội đã hoàn thành hôm nay!'
              : squad.totalMembers < 2
                ? 'Mời thêm ít nhất 1 người để kích hoạt chuỗi'
                : 'Tiến độ quét hôm nay'}
          </span>
          <span className="font-semibold text-emerald-accent tabular-nums">
            {squad.completedTodayCount}/{squad.totalMembers}
          </span>
        </div>
        <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full rounded-full bg-emerald-accent transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      <SquadMemberGrid members={squad.members} />
    </article>
  );
}
