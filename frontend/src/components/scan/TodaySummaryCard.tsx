import { CheckCircle, Fire, Timer } from '@phosphor-icons/react';
import { formatCalories, formatDuration } from '../../utils/formatters';

interface TodaySummaryCardProps {
  calories: number;
  durationMinutes: number;
  sessions: number;
}

export function TodaySummaryCard({
  calories,
  durationMinutes,
  sessions,
}: TodaySummaryCardProps) {
  return (
    <section aria-label="Tóm tắt hôm nay">
      <article className="glass-card w-full rounded-[24px] p-4 flex flex-col gap-3">
        <h2 className="text-[12px] font-medium text-on-surface-variant">
          Hôm nay
        </h2>

        <div className="grid grid-cols-3 gap-2 items-stretch">
          <div className="glass-tile rounded-[16px] px-2 py-2.5 flex flex-col items-center text-center gap-1 justify-center">
            <Fire className="w-5 h-5 text-calorie-orange" weight="fill" aria-hidden="true" />
            <span className="text-[15px] font-semibold text-on-surface tabular-nums">
              {formatCalories(calories)}
            </span>
            <span className="text-[12px] text-on-surface-variant">
              Tổng calo
            </span>
          </div>

          <div className="glass-tile rounded-[16px] px-2 py-2.5 flex flex-col items-center text-center gap-1 justify-center">
            <Timer className="w-5 h-5 text-emerald-accent" weight="regular" aria-hidden="true" />
            <span className="text-[15px] font-semibold text-on-surface tabular-nums">
              {sessions > 0 ? formatDuration(durationMinutes) : '0 phút'}
            </span>
            <span className="text-[12px] text-on-surface-variant">
              Thời gian
            </span>
          </div>

          <div className="glass-tile rounded-[16px] px-2 py-2.5 flex flex-col items-center text-center gap-1 justify-center">
            <CheckCircle
              className="w-5 h-5 text-emerald-accent"
              weight="fill"
              aria-hidden="true"
            />
            <span className="text-[15px] font-semibold text-on-surface tabular-nums">
              {sessions} buổi
            </span>
            <span className="text-[12px] text-on-surface-variant">Đã lưu</span>
          </div>
        </div>
      </article>
    </section>
  );
}
