import { Fire, Path, Timer } from '@phosphor-icons/react';
import type { ScanSummaryStats } from '../../types';
import {
  formatCalories,
  formatDistance,
  formatDuration,
} from '../../utils/formatters';

interface HistorySummaryCardProps {
  summary: ScanSummaryStats;
}

export function HistorySummaryCard({ summary }: HistorySummaryCardProps) {
  return (
    <section aria-label="Tổng quan tích lũy">
      <article className="glass-card w-full rounded-[24px] p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-[12px] font-medium text-on-surface-variant">
            Tổng quan tích lũy
          </h2>
          <span className="text-[12px] font-medium text-emerald-accent tabular-nums">
            {summary.totalScans} buổi quét
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2 items-stretch">
          <div className="glass-tile rounded-[16px] px-2 py-2.5 flex flex-col items-center text-center gap-1 justify-center">
            <Fire className="w-5 h-5 text-calorie-orange" weight="fill" aria-hidden="true" />
            <span className="text-[15px] font-semibold text-on-surface tabular-nums">
              {formatCalories(summary.totalCalories)}
            </span>
            <span className="text-[12px] text-on-surface-variant">
              Tổng calo
            </span>
          </div>

          <div className="glass-tile rounded-[16px] px-2 py-2.5 flex flex-col items-center text-center gap-1 justify-center">
            <Timer className="w-5 h-5 text-emerald-accent" weight="regular" aria-hidden="true" />
            <span className="text-[15px] font-semibold text-on-surface tabular-nums">
              {summary.totalDurationMinutes > 0
                ? formatDuration(summary.totalDurationMinutes)
                : '0 phút'}
            </span>
            <span className="text-[12px] text-on-surface-variant">
              Thời gian
            </span>
          </div>

          <div className="glass-tile rounded-[16px] px-2 py-2.5 flex flex-col items-center text-center gap-1 justify-center">
            <Path className="w-5 h-5 text-emerald-accent" weight="regular" aria-hidden="true" />
            <span className="text-[15px] font-semibold text-on-surface tabular-nums">
              {formatDistance(summary.totalDistanceKm)}
            </span>
            <span className="text-[12px] text-on-surface-variant">
              Quãng đường
            </span>
          </div>
        </div>
      </article>
    </section>
  );
}
