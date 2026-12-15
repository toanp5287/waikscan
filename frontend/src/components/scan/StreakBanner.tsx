import { Fire, Sparkle, Trophy } from '@phosphor-icons/react';
import type { LitSquadInfo, PersonalStreakInfo } from '../../types';
import { WalkMascot, type WalkMascotMood } from '../WalkMascot';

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
  const isBrokenWithHistory =
    streak.status === 'BROKEN' && streak.longestStreak > 0;

  const mascotMood: WalkMascotMood = isActive
    ? 'fire'
    : isBrokenWithHistory
      ? 'sad'
      : 'sweat';

  const walkyHint = isActive
    ? 'Walky tự hào quá! Hôm nay giữ lửa thành công'
    : isAtRisk
      ? 'Walky đang đợi ảnh quét hôm nay đó!'
      : isBrokenWithHistory
        ? 'Chuỗi vừa đứt về 0 — bắt đầu lại cùng Walky nhé!'
        : 'Quét ảnh đầu tiên để cùng Walky mở chuỗi!';

  return (
    <div className="flex flex-col gap-2 shrink-0">
      <div
        className={[
          'glass-card w-full rounded-[20px] px-3.5 py-3 flex items-center justify-between gap-2.5 overflow-visible shrink-0',
          isActive
            ? 'border-calorie-orange/35 bg-calorie-orange/10'
            : isAtRisk
              ? 'border-amber-400/35 bg-amber-500/10'
              : '',
        ].join(' ')}
      >
        <div className="flex items-center gap-3 min-w-0 flex-1 overflow-visible">
          <div className="shrink-0 flex items-center justify-center overflow-visible">
            <WalkMascot mood={mascotMood} size={52} />
          </div>
          <div className="flex flex-col justify-center gap-0.5 min-w-0 flex-1">
            <span className="text-[15px] font-semibold leading-[1.35] text-on-surface tabular-nums">
              {streak.currentStreak > 0
                ? `Chuỗi ${streak.currentStreak} ngày`
                : 'Chưa có chuỗi'}
            </span>
            <span className="text-[12px] text-on-surface-variant leading-[1.4]">
              {walkyHint}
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
