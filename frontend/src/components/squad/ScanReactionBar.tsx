import { ChatCircle } from '@phosphor-icons/react';
import type { ReactionType, ScanReactionsSummary } from '../../types';

interface ScanReactionBarProps {
  reactions: ScanReactionsSummary;
  commentCount: number;
  isCommentsOpen: boolean;
  isDisabled?: boolean;
  onToggleReaction: (type: ReactionType) => void;
  onToggleComments: () => void;
}

const REACTION_BUTTONS: Array<{
  type: ReactionType;
  emoji: string;
  label: string;
}> = [
  { type: 'LIKE', emoji: '🔥', label: 'Cháy quá' },
  { type: 'HEART', emoji: '💪', label: 'Cố lên' },
  { type: 'HAHA', emoji: '👏', label: 'Tuyệt vời' },
];

export function ScanReactionBar({
  reactions,
  commentCount,
  isCommentsOpen,
  isDisabled = false,
  onToggleReaction,
  onToggleComments,
}: ScanReactionBarProps) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-2.5 flex-wrap">
        {REACTION_BUTTONS.map(({ type, emoji, label }) => {
          const isActive = reactions.myReaction === type;
          const count = reactions.counts[type] ?? 0;

          return (
            <button
              key={type}
              type="button"
              disabled={isDisabled}
              onClick={() => onToggleReaction(type)}
              aria-label={label}
              aria-pressed={isActive}
              className={[
                'tap-scale h-9 px-3 rounded-full inline-flex items-center gap-1.5 text-[12.5px] font-semibold tabular-nums transition-colors cursor-pointer disabled:opacity-50',
                isActive
                  ? 'bg-emerald-accent/20 border border-emerald-accent/60 text-emerald-soft shadow-[0_0_12px_rgba(16,185,129,0.28)]'
                  : 'bg-white/5 border border-white/10 text-on-surface-variant hover:bg-white/10',
              ].join(' ')}
            >
              <span className="text-[15px] leading-none" aria-hidden="true">
                {emoji}
              </span>
              {count > 0 && <span>{count}</span>}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={onToggleComments}
        aria-expanded={isCommentsOpen}
        className={[
          'active:scale-90 transition-transform duration-150 ease-out h-9 px-3 rounded-full inline-flex items-center gap-1.5 text-[12.5px] font-medium tabular-nums shrink-0 cursor-pointer',
          isCommentsOpen
            ? 'bg-white/15 border border-white/20 text-on-surface'
            : 'bg-white/5 border border-white/10 text-on-surface-variant hover:text-on-surface',
        ].join(' ')}
      >
        <ChatCircle
          className="w-4 h-4 shrink-0"
          weight={isCommentsOpen ? 'fill' : 'regular'}
          aria-hidden="true"
        />
        <span>{commentCount}</span>
      </button>
    </div>
  );
}
