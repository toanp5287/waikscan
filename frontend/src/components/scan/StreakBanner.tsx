import { Fire, Sparkle, Trophy, Warning } from '@phosphor-icons/react';
import type { LitSquadInfo, PersonalStreakInfo } from '../../types';

interface StreakBannerProps {
  streak: PersonalStreakInfo;
  isPersonalStreakLitToday?: boolean;
  litSquads?: LitSquadInfo[];
}

export function StreakBanner({
  streak,
  isPersonalStreakLitToday = false,
  litSquads = [],
}: StreakBannerProps) {
  const isActive = streak.status === 'ACTIVE_TODAY';
  const isAtRisk = streak.status === 'AT_RISK';

  return (
    <div className="flex flex-col gap-2">
      <div
        className={[
          'glass-card w-full rounded-[20px] px-4 py-3 flex items-center justify-between gap-3',
          isActive
            ? 'border-calorie-orange/35 bg-calorie-orange/10'
            : isAtRisk
              ? 'border-amber-400/35 bg-amber-500/10'
              : '',
        ].join(' ')}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={[
              'w-10 h-10 rounded-xl flex items-center justify-center shrink-0',
              isActive
                ? 'bg-calorie-orange/20 border border-calorie-orange/40'
                : isAtRisk
                  ? 'bg-amber-500/20 border border-amber-400/40'
                  : 'glass-icon-badge',
            ].join(' ')}
          >
            {isAtRisk ? (
              <Warning className="w-5 h-5 text-amber-400" weight="fill" />
            ) : (
              <Fire
                weight={isActive ? 'fill' : 'regular'}
                className={[
                  'w-5 h-5',
                  isActive
                    ? 'text-calorie-orange flame-glow'
                    : 'text-on-surface-variant',
                ].join(' ')}
              />
            )}
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-[15px] font-semibold text-on-surface tabular-nums">
              {streak.currentStreak > 0
                ? `Chuỗi ${streak.currentStreak} ngày`
                : 'Chưa có chuỗi'}
            </span>
            <span className="text-[12px] text-on-surface-variant truncate">
              {isActive
                ? 'Đã giữ lửa hôm nay'
                : isAtRisk
                  ? 'Quét ngay hôm nay để giữ chuỗi'
                  : 'Quét ảnh đầu tiên để bắt đầu chuỗi'}
            </span>
          </div>
        </div>

        <div className="glass-pill inline-flex items-center gap-1 rounded-full px-2.5 py-1 shrink-0">
          <Trophy className="w-3.5 h-3.5 text-emerald-accent" weight="fill" />
          <span className="text-[12px] font-medium text-on-surface tabular-nums">
            Max {streak.longestStreak}
          </span>
        </div>
      </div>

      {isPersonalStreakLitToday && (
        <div className="rounded-[16px] px-4 py-2.5 bg-calorie-orange/15 border border-calorie-orange/35 flex items-center gap-2.5">
          <Fire className="w-4 h-4 text-calorie-orange flame-glow shrink-0" weight="fill" />
          <p className="text-[13px] font-medium text-calorie-soft">
            Chuỗi cá nhân đã bật sáng! Bạn đạt chuỗi {streak.currentStreak} ngày
            liên tiếp.
          </p>
        </div>
      )}

      {litSquads.map((squad) => (
        <div
          key={squad.id}
          className="rounded-[16px] px-4 py-2.5 bg-emerald-accent/15 border border-emerald-accent/35 flex items-center gap-2.5"
        >
          <Sparkle className="w-4 h-4 text-emerald-accent shrink-0" weight="fill" />
          <p className="text-[13px] font-medium text-emerald-soft">
            Chuỗi tổ đội &ldquo;{squad.name}&rdquo; đã bật sáng ({squad.currentStreak}{' '}
            ngày)!
          </p>
        </div>
      ))}
    </div>
  );
}
