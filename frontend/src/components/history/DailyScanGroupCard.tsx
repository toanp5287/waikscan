import { Fire, Path, Timer } from '@phosphor-icons/react';
import type { DailyScanGroup, ScanRecord } from '../../types';
import {
  formatCalories,
  formatDateKeyGroupHeader,
  formatDistance,
  formatDuration,
} from '../../utils/formatters';
import { HistoryItem } from '../scan/HistoryItem';

interface DailyScanGroupCardProps {
  group: DailyScanGroup;
  isDeleting: boolean;
  deletingId: string | null;
  onPreviewImage: (scan: ScanRecord) => void;
  onRequestDelete: (scan: ScanRecord) => void;
}

export function DailyScanGroupCard({
  group,
  isDeleting,
  deletingId,
  onPreviewImage,
  onRequestDelete,
}: DailyScanGroupCardProps) {
  return (
    <section className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <h3 className="text-[13px] font-semibold text-on-surface tabular-nums">
          {formatDateKeyGroupHeader(group.date)}
        </h3>

        <div className="glass-tile rounded-full px-2.5 py-1 inline-flex items-center gap-2 text-[11px] font-medium tabular-nums">
          <span className="inline-flex items-center gap-0.5 text-calorie-soft">
            <Fire className="w-3 h-3 text-calorie-orange" weight="fill" />
            {formatCalories(group.totalCalories)}
          </span>
          <span className="text-white/20">·</span>
          <span className="inline-flex items-center gap-0.5 text-on-surface-variant">
            <Timer className="w-3 h-3 text-emerald-accent" weight="regular" />
            {formatDuration(group.totalMinutes)}
          </span>
          <span className="text-white/20">·</span>
          <span className="inline-flex items-center gap-0.5 text-on-surface-variant">
            <Path className="w-3 h-3 text-emerald-accent" weight="regular" />
            {formatDistance(group.totalDistanceKm)}
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        {group.scans.map((scan) => (
          <HistoryItem
            key={scan.id}
            scan={scan}
            isDeleting={isDeleting && deletingId === scan.id}
            onPreviewImage={onPreviewImage}
            onRequestDelete={onRequestDelete}
          />
        ))}
      </div>
    </section>
  );
}
