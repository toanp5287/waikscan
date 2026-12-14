import { useState } from 'react';
import { Fire, MagnifyingGlassPlus, Path, Timer } from '@phosphor-icons/react';
import type { ReactionType, SquadFeedScanItem } from '../../types';
import {
  countTotalComments,
  formatCalories,
  formatDistance,
  formatDuration,
  formatVietnamTime,
  getOptimizedDriveImageUrl,
} from '../../utils/formatters';
import { ScanCommentSection } from './ScanCommentSection';
import { ScanReactionBar } from './ScanReactionBar';

interface SquadScanItemCardProps {
  scan: SquadFeedScanItem;
  memberName: string;
  isTogglingReaction: boolean;
  isSubmittingComment: boolean;
  isDeletingComment: boolean;
  onPreviewImage: (scan: SquadFeedScanItem, memberName: string) => void;
  onToggleReaction: (scanId: string, type: ReactionType) => void;
  onSubmitComment: (
    scanId: string,
    content: string,
    parentId?: string | null
  ) => void;
  onDeleteComment: (scanId: string, commentId: string) => void;
}

export function SquadScanItemCard({
  scan,
  memberName,
  isTogglingReaction,
  isSubmittingComment,
  isDeletingComment,
  onPreviewImage,
  onToggleReaction,
  onSubmitComment,
  onDeleteComment,
}: SquadScanItemCardProps) {
  const [isCommentsOpen, setIsCommentsOpen] = useState(
    scan.comments.length > 0
  );

  return (
    <div className="glass-tile rounded-2xl overflow-hidden flex flex-col">
      <button
        type="button"
        onClick={() => onPreviewImage(scan, memberName)}
        className="tap-scale relative w-full aspect-[16/10] bg-surface overflow-hidden group cursor-pointer"
      >
        {scan.driveFileId || scan.thumbnailUrl ? (
          <img
            src={getOptimizedDriveImageUrl(
              scan.driveFileId,
              'w600',
              scan.thumbnailUrl
            )}
            alt={`Ảnh quét của ${memberName}`}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="w-full h-full skeleton-shimmer" />
        )}
        <span className="absolute top-2.5 left-2.5 rounded-full px-2.5 py-0.5 bg-black/60 backdrop-blur-sm text-[11px] font-medium text-white tabular-nums">
          {formatVietnamTime(scan.createdAt)}
        </span>
        <span className="absolute bottom-2.5 right-2.5 w-8 h-8 rounded-full bg-black/60 backdrop-blur-sm flex items-center justify-center text-white">
          <MagnifyingGlassPlus className="w-4 h-4" weight="bold" />
        </span>
      </button>

      <div className="p-3 flex items-center justify-between gap-2 text-[13px] tabular-nums">
        <span className="inline-flex items-center gap-1 font-semibold text-calorie-soft">
          <Fire className="w-4 h-4 text-calorie-orange" weight="fill" />
          {formatCalories(scan.calories)}
        </span>
        <span className="inline-flex items-center gap-1 text-on-surface">
          <Timer className="w-3.5 h-3.5 text-emerald-accent" weight="regular" />
          {formatDuration(scan.durationMinutes)}
        </span>
        <span className="inline-flex items-center gap-1 text-on-surface">
          <Path className="w-3.5 h-3.5 text-emerald-accent" weight="regular" />
          {formatDistance(scan.distanceKm)}
        </span>
      </div>

      <ScanReactionBar
        reactions={scan.reactions}
        commentCount={countTotalComments(scan.comments)}
        isCommentsOpen={isCommentsOpen}
        isDisabled={isTogglingReaction}
        onToggleReaction={(type) => onToggleReaction(scan.id, type)}
        onToggleComments={() => setIsCommentsOpen((prev) => !prev)}
      />

      {isCommentsOpen && (
        <ScanCommentSection
          comments={scan.comments}
          isSubmitting={isSubmittingComment}
          isDeleting={isDeletingComment}
          onSubmitComment={(text, parentId) =>
            onSubmitComment(scan.id, text, parentId)
          }
          onDeleteComment={(commentId) => onDeleteComment(scan.id, commentId)}
        />
      )}
    </div>
  );
}
