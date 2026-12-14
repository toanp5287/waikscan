import { Fire, Path, Trophy } from '@phosphor-icons/react';
import type { ScanSummaryStats } from '../../types';
import { formatCalories, formatDistance } from '../../utils/formatters';

interface HistorySummaryCardProps {
  summary: ScanSummaryStats;
  longestStreak?: number;
  isLoading?: boolean;
}

export function HistorySummaryCard({
  summary,
  longestStreak = 0,
  isLoading = false,
}: HistorySummaryCardProps) {
  return (
    <section aria-label="Tổng quan tích lũy">
      <article className="glass-card w-full rounded-2xl p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[12.5px] font-medium text-on-surface-variant truncate">
            Tổng quan tích lũy
          </h2>
          <span className="text-[12px] font-semibold text-emerald-soft tabular-nums shrink-0">
            {summary.totalScans} buổi quét
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2.5 items-stretch">
          <div className="glass-tile rounded-2xl px-2.5 py-3 flex flex-col items-center text-center gap-1.5 justify-center min-w-0">
            <Path
              className="w-5 h-5 text-emerald-accent shrink-0"
              weight="duotone"
              aria-hidden="true"
            />
            {isLoading ? (
              <div className="h-5 w-14 rounded-md skeleton-shimmer" />
            ) : (
              <span className="text-[15px] font-bold text-on-surface tabular-nums truncate w-full">
                {formatDistance(summary.totalDistanceKm)}
              </span>
            )}
            <span className="text-[11px] text-on-surface-variant truncate w-full">
              Quãng đường
            </span>
          </div>

          <div className="glass-tile rounded-2xl px-2.5 py-3 flex flex-col items-center text-center gap-1.5 justify-center min-w-0">
            <Fire
              className="w-5 h-5 text-amber-400 flame-glow shrink-0"
              weight="fill"
              aria-hidden="true"
            />
            {isLoading ? (
              <div className="h-5 w-14 rounded-md skeleton-shimmer" />
            ) : (
              <span className="text-[15px] font-bold text-amber-200 tabular-nums truncate w-full">
                {formatCalories(summary.totalCalories)}
              </span>
            )}
            <span className="text-[11px] text-on-surface-variant truncate w-full">
              Tổng Calo
            </span>
          </div>

          <div className="glass-tile rounded-2xl px-2.5 py-3 flex flex-col items-center text-center gap-1.5 justify-center min-w-0">
            <Trophy
              className="w-5 h-5 text-amber-400 shrink-0"
              weight="duotone"
              aria-hidden="true"
            />
            {isLoading ? (
              <div className="h-5 w-12 rounded-md skeleton-shimmer" />
            ) : (
              <span className="text-[15px] font-bold text-on-surface tabular-nums truncate w-full">
                {longestStreak} ngày
              </span>
            )}
            <span className="text-[11px] text-on-surface-variant truncate w-full">
              Chuỗi dài nhất
            </span>
          </div>
        </div>
      </article>
    </section>
  );
}
