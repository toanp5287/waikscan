import { Clock, Trash, Trophy } from '@phosphor-icons/react';
import type { TeamChallenge } from '../../types';
import {
  formatChallengeCountdown,
  formatChallengeMetric,
  getMetricUnit,
} from '../../utils/challenge';
import { triggerHaptic } from '../../utils/haptic.util';

interface TeamChallengeCardProps {
  challenge: TeamChallenge;
  isDeleting: boolean;
  onDelete: (challengeId: string) => void;
}

const STATUS_BADGE: Record<
  TeamChallenge['status'],
  { label: string; className: string }
> = {
  ACTIVE: {
    label: 'Đang diễn ra',
    className:
      'bg-emerald-accent/15 border-emerald-accent/35 text-emerald-soft',
  },
  COMPLETED: {
    label: 'Đã hoàn thành 🏆',
    className: 'bg-amber-500/20 border-amber-400/45 text-amber-200',
  },
  EXPIRED: {
    label: 'Hết hạn',
    className: 'bg-white/8 border-white/15 text-white/60',
  },
};

export function TeamChallengeCard({
  challenge,
  isDeleting,
  onDelete,
}: TeamChallengeCardProps) {
  const unit = getMetricUnit(challenge.metricType);
  const badge = STATUS_BADGE[challenge.status];
  const countdown =
    challenge.status === 'ACTIVE'
      ? formatChallengeCountdown(challenge.endDate)
      : challenge.status === 'COMPLETED'
        ? 'Đạt mục tiêu'
        : 'Đã hết hạn';

  return (
    <article className="glass-card rounded-2xl p-4 space-y-3.5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1.5 min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 border text-[11px] font-semibold shrink-0 ${badge.className}`}
            >
              {badge.label}
            </span>
            <span className="inline-flex items-center gap-1 text-[11.5px] text-white/60 tabular-nums shrink-0">
              <Clock className="w-3.5 h-3.5 shrink-0" weight="duotone" />
              {countdown}
            </span>
          </div>
          <h3 className="text-[16px] font-bold text-white leading-snug line-clamp-1">
            {challenge.title}
          </h3>
        </div>

        {challenge.canDelete && (
          <button
            type="button"
            aria-label="Xóa thử thách"
            disabled={isDeleting}
            onClick={() => {
              triggerHaptic(10);
              onDelete(challenge.id);
            }}
            className="w-9 h-9 rounded-full bg-white/5 hover:bg-error/15 text-white/60 hover:text-error flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-40"
          >
            <Trash className="w-4 h-4" weight="bold" />
          </button>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-baseline justify-between gap-2 text-[13px]">
          <span className="font-semibold text-white tabular-nums">
            {formatChallengeMetric(challenge.currentValue, challenge.metricType)}{' '}
            <span className="text-white/55 font-normal">
              / {formatChallengeMetric(challenge.targetValue, challenge.metricType)}{' '}
              {unit}
            </span>
          </span>
          <span className="font-bold text-emerald-soft tabular-nums">
            {challenge.progressPercent}%
          </span>
        </div>

        <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              challenge.status === 'COMPLETED'
                ? 'bg-amber-400'
                : 'bg-[#10b981]'
            }`}
            style={{ width: `${Math.min(100, challenge.progressPercent)}%` }}
          />
        </div>
      </div>

      {challenge.contributions.length > 0 && (
        <div className="flex flex-col gap-2 pt-1 border-t border-white/8">
          <div className="flex items-center gap-1.5 text-[11.5px] font-medium text-white/55">
            <Trophy className="w-3.5 h-3.5 text-emerald-soft" weight="duotone" />
            <span>Đóng góp thành viên</span>
          </div>

          <ul className="flex flex-col gap-2">
            {challenge.contributions.map((member, idx) => (
              <li
                key={member.userId}
                className="flex items-center gap-2.5 text-[12.5px]"
              >
                <span className="w-4 text-[11px] font-mono text-white/45 text-center shrink-0">
                  {idx + 1}
                </span>

                {member.avatar ? (
                  <img
                    src={member.avatar}
                    alt={member.name}
                    className="w-6 h-6 rounded-full object-cover border border-white/15 shrink-0"
                  />
                ) : (
                  <div className="w-6 h-6 rounded-full bg-emerald-accent/20 border border-emerald-accent/35 text-[11px] font-bold text-emerald-soft flex items-center justify-center shrink-0">
                    {member.name.charAt(0).toUpperCase()}
                  </div>
                )}

                <div className="flex-1 min-w-0 flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-white/90 font-medium truncate">
                      {member.name}
                    </span>
                    <span className="text-white/75 tabular-nums shrink-0 text-[12px]">
                      {formatChallengeMetric(member.value, challenge.metricType)}{' '}
                      {unit} ({member.percentage}%)
                    </span>
                  </div>
                  <div className="w-full h-1 rounded-full bg-white/8 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-accent/75"
                      style={{ width: `${Math.min(100, member.percentage)}%` }}
                    />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </article>
  );
}
