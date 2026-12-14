import { useState } from 'react';
import { MagnifyingGlassPlus } from '@phosphor-icons/react';
import type { ReactionType, SquadFeedScanItem } from '../../types';
import {
  countTotalComments,
  formatCalories,
  formatDistance,
  formatDuration,
  formatVietnamTime,
} from '../../utils/formatters';
import { DriveImage } from '../common/DriveImage';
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
    <div className="rounded-2xl bg-[#111820]/90 border border-white/[0.08] p-3.5 space-y-3 shadow-xl">
      <button
        type="button"
        onClick={() => onPreviewImage(scan, memberName)}
        className="tap-scale relative w-full aspect-[16/10] rounded-xl bg-[#080c10] overflow-hidden group cursor-pointer block"
      >
        {scan.driveFileId || scan.thumbnailUrl || scan.driveFileUrl ? (
          <DriveImage
            src={scan.thumbnailUrl || scan.driveFileUrl}
            fileId={scan.driveFileId}
            alt={`Ảnh quét của ${memberName}`}
            fallbackSize="w1000"
            className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="w-full h-full skeleton-shimmer" />
        )}

        {/* Phủ gradient tối đáy ảnh để nhãn thông số nổi bật sắc nét */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/85 via-black/45 to-transparent"
        />

        <span className="absolute top-2.5 left-2.5 rounded-full px-2.5 py-1 bg-black/60 backdrop-blur-md border border-white/10 text-[11px] font-medium text-white tabular-nums">
          {formatVietnamTime(scan.createdAt)}
        </span>

        <div className="absolute bottom-2.5 left-2.5 right-12 flex items-center flex-wrap gap-1.5 text-[12px] font-semibold tabular-nums">
          <span className="rounded-full px-2.5 py-1 bg-black/65 backdrop-blur-md border border-white/12 text-emerald-soft">
            {formatDistance(scan.distanceKm)}
          </span>
          <span className="rounded-full px-2.5 py-1 bg-black/65 backdrop-blur-md border border-white/12 text-amber-300">
            {formatCalories(scan.calories)}
          </span>
          <span className="rounded-full px-2.5 py-1 bg-black/65 backdrop-blur-md border border-white/12 text-white/90">
            {formatDuration(scan.durationMinutes)}
          </span>
        </div>

        <span className="absolute bottom-2.5 right-2.5 w-8 h-8 rounded-full bg-black/65 backdrop-blur-md border border-white/12 flex items-center justify-center text-white">
          <MagnifyingGlassPlus className="w-4 h-4" weight="bold" />
        </span>
      </button>

      <div className="border-t border-white/[0.06] pt-3">
        <ScanReactionBar
          reactions={scan.reactions}
          commentCount={countTotalComments(scan.comments)}
          isCommentsOpen={isCommentsOpen}
          isDisabled={isTogglingReaction}
          onToggleReaction={(type) => onToggleReaction(scan.id, type)}
          onToggleComments={() => setIsCommentsOpen((prev) => !prev)}
        />
      </div>

      {isCommentsOpen && (
        <div className="border-t border-white/[0.06] pt-3">
          <ScanCommentSection
            comments={scan.comments}
            isSubmitting={isSubmittingComment}
            isDeleting={isDeletingComment}
            onSubmitComment={(text, parentId) =>
              onSubmitComment(scan.id, text, parentId)
            }
            onDeleteComment={(commentId) =>
              onDeleteComment(scan.id, commentId)
            }
          />
        </div>
      )}
    </div>
  );
}
