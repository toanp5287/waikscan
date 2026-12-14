import { CalendarBlank, CaretLeft, CaretRight } from '@phosphor-icons/react';

interface SquadDateNavigatorProps {
  selectedDate: string;
  maxDate: string;
  displayLabel: string;
  canGoNext: boolean;
  isFetching?: boolean;
  onPrevDay: () => void;
  onNextDay: () => void;
  onSelectDate: (date: string) => void;
}

export function SquadDateNavigator({
  selectedDate,
  maxDate,
  displayLabel,
  canGoNext,
  isFetching = false,
  onPrevDay,
  onNextDay,
  onSelectDate,
}: SquadDateNavigatorProps) {
  return (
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
          aria-label="Chọn ngày xem ảnh"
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
  );
}
