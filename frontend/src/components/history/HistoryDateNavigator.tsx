import { CalendarBlank, CaretLeft, CaretRight } from '@phosphor-icons/react';
import type { HistoryViewMode } from '../../hooks/useScanHistory';

interface HistoryDateNavigatorProps {
  viewMode: HistoryViewMode;
  selectedDate: string;
  maxDate: string;
  displayLabel: string;
  canGoNext: boolean;
  isFetching?: boolean;
  onChangeViewMode: (mode: HistoryViewMode) => void;
  onPrevDay: () => void;
  onNextDay: () => void;
  onSelectDate: (date: string) => void;
}

export function HistoryDateNavigator({
  viewMode,
  selectedDate,
  maxDate,
  displayLabel,
  canGoNext,
  isFetching = false,
  onChangeViewMode,
  onPrevDay,
  onNextDay,
  onSelectDate,
}: HistoryDateNavigatorProps) {
  return (
    <div className="flex flex-col gap-2.5">
      <div className="glass-pill rounded-full p-1 grid grid-cols-2 gap-1">
        <button
          type="button"
          onClick={() => onChangeViewMode('by-day')}
          className={[
            'active:scale-90 transition-transform duration-150 ease-out h-9 rounded-full text-[13px] font-semibold cursor-pointer',
            viewMode === 'by-day'
              ? 'bg-emerald-accent/20 border border-emerald-accent/40 text-emerald-soft'
              : 'text-on-surface-variant hover:text-on-surface',
          ].join(' ')}
        >
          Từng ngày
        </button>
        <button
          type="button"
          onClick={() => onChangeViewMode('all')}
          className={[
            'active:scale-90 transition-transform duration-150 ease-out h-9 rounded-full text-[13px] font-semibold cursor-pointer',
            viewMode === 'all'
              ? 'bg-emerald-accent/20 border border-emerald-accent/40 text-emerald-soft'
              : 'text-on-surface-variant hover:text-on-surface',
          ].join(' ')}
        >
          Tất cả
        </button>
      </div>

      {viewMode === 'by-day' && (
        <div className="glass-card rounded-full p-1.5 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onPrevDay}
            aria-label="Ngày trước"
            className="active:scale-90 transition-transform duration-150 ease-out w-10 h-10 rounded-full glass-tile flex items-center justify-center text-on-surface hover:bg-white/10 cursor-pointer"
          >
            <CaretLeft className="w-5 h-5" weight="bold" />
          </button>

          <label className="relative flex-1 min-h-[40px] flex items-center justify-center gap-2 rounded-full px-3 hover:bg-white/5 transition-colors cursor-pointer">
            <CalendarBlank className="w-4 h-4 text-emerald-accent shrink-0" weight="fill" />
            <span
              className={[
                'text-[14px] font-semibold text-on-surface tabular-nums',
                isFetching ? 'opacity-60' : '',
              ].join(' ')}
            >
              {displayLabel}
            </span>
            <input
              type="date"
              value={selectedDate}
              max={maxDate}
              onChange={(e) => onSelectDate(e.target.value)}
              aria-label="Chọn ngày xem lịch sử"
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
          </label>

          <button
            type="button"
            disabled={!canGoNext}
            onClick={onNextDay}
            aria-label="Ngày sau"
            className="active:scale-90 transition-transform duration-150 ease-out w-10 h-10 rounded-full glass-tile flex items-center justify-center text-on-surface hover:bg-white/10 disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
          >
            <CaretRight className="w-5 h-5" weight="bold" />
          </button>
        </div>
      )}
    </div>
  );
}
