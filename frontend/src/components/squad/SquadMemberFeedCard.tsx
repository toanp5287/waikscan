import { useEffect, useRef, useState } from 'react';
import {
  CaretLeft,
  CaretRight,
  CheckCircle,
  Clock,
  Fire,
  MagnifyingGlassPlus,
  Path,
  Timer,
} from '@phosphor-icons/react';
import type {
  ReactionType,
  SquadFeedScanItem,
  SquadMemberDailyFeed,
} from '../../types';
import {
  countTotalComments,
  formatCalories,
  formatDistance,
  formatDuration,
  formatVietnamTime,
  getInitialLetter,
  getOptimizedDriveImageUrl,
} from '../../utils/formatters';
import { ScanCommentSection } from './ScanCommentSection';
import { ScanReactionBar } from './ScanReactionBar';

interface SquadMemberFeedCardProps {
  member: SquadMemberDailyFeed;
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

export function SquadMemberFeedCard({
  member,
  isTogglingReaction,
  isSubmittingComment,
  isDeletingComment,
  onPreviewImage,
  onToggleReaction,
  onSubmitComment,
  onDeleteComment,
}: SquadMemberFeedCardProps) {
  const carouselRef = useRef<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [openCommentsByScanId, setOpenCommentsByScanId] = useState<
    Record<string, boolean>
  >({});

  const scanCount = member.scans.length;
  const safeIndex = scanCount > 0 ? Math.min(activeIndex, scanCount - 1) : 0;

  useEffect(() => {
    setActiveIndex(0);
    if (carouselRef.current) {
      carouselRef.current.scrollTo({ left: 0, behavior: 'auto' });
    }
  }, [member.userId, scanCount]);

  if (!member.hasScanned || scanCount === 0) {
    return (
      <article className="glass-tile rounded-[22px] p-4 flex items-center justify-between gap-3 opacity-65">
        <div className="flex items-center gap-3 min-w-0">
          {member.avatarUrl ? (
            <img
              src={member.avatarUrl}
              alt={member.name}
              referrerPolicy="no-referrer"
              className="w-10 h-10 rounded-full object-cover border border-white/15 grayscale shrink-0"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-white/5 border border-white/15 flex items-center justify-center text-[14px] font-semibold text-on-surface-variant shrink-0">
              {getInitialLetter(member.name)}
            </div>
          )}
          <div className="flex flex-col min-w-0">
            <span className="text-[15px] font-semibold text-on-surface truncate">
              {member.name}
            </span>
            <span className="text-[12px] text-on-surface-variant">
              Chưa quét ảnh ngày này
            </span>
          </div>
        </div>
        <Clock className="w-4 h-4 text-on-surface-variant shrink-0" />
      </article>
    );
  }

  const totalCalories = member.scans.reduce(
    (sum, item) => sum + item.calories,
    0
  );
  const activeScan = member.scans[safeIndex];
  const isCommentsOpen =
    openCommentsByScanId[activeScan.id] ?? activeScan.comments.length > 0;

  const handleCarouselScroll = () => {
    const el = carouselRef.current;
    if (!el || el.clientWidth <= 0) return;
    const nextIndex = Math.round(el.scrollLeft / el.clientWidth);
    const clamped = Math.max(0, Math.min(scanCount - 1, nextIndex));
    if (clamped !== activeIndex) {
      setActiveIndex(clamped);
    }
  };

  const scrollToSlide = (index: number) => {
    const el = carouselRef.current;
    const clamped = Math.max(0, Math.min(scanCount - 1, index));
    setActiveIndex(clamped);
    if (el) {
      el.scrollTo({ left: clamped * el.clientWidth, behavior: 'smooth' });
    }
  };

  return (
    <article className="glass-card rounded-[24px] p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {member.avatarUrl ? (
            <img
              src={member.avatarUrl}
              alt={member.name}
              referrerPolicy="no-referrer"
              className="w-10 h-10 rounded-full object-cover border-2 border-emerald-accent shrink-0"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-emerald-accent/15 border-2 border-emerald-accent flex items-center justify-center text-[14px] font-semibold text-emerald-soft shrink-0">
              {getInitialLetter(member.name)}
            </div>
          )}
          <div className="flex flex-col min-w-0">
            <span className="text-[15px] font-semibold text-on-surface truncate">
              {member.name}
            </span>
            <span className="text-[12px] text-emerald-soft tabular-nums truncate">
              {scanCount} buổi • Tổng {formatCalories(totalCalories)}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {scanCount > 1 && (
            <span className="glass-pill rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-on-surface tabular-nums">
              {safeIndex + 1}/{scanCount}
            </span>
          )}
          <CheckCircle
            className="w-5 h-5 text-emerald-accent shrink-0"
            weight="fill"
          />
        </div>
      </div>

      <div className="glass-tile rounded-2xl overflow-hidden flex flex-col">
        <div className="relative">
          <div
            ref={carouselRef}
            onScroll={handleCarouselScroll}
            className="flex overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar"
          >
            {member.scans.map((scan, index) => (
              <button
                key={scan.id}
                type="button"
                onClick={() => onPreviewImage(scan, member.name)}
                className="relative w-full shrink-0 snap-center aspect-[16/10] bg-surface overflow-hidden group cursor-pointer"
              >
                {scan.driveFileId || scan.thumbnailUrl ? (
                  <img
                    src={getOptimizedDriveImageUrl(
                      scan.driveFileId,
                      'w600',
                      scan.thumbnailUrl
                    )}
                    alt={`Ảnh quét ${index + 1} của ${member.name}`}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                  />
                ) : (
                  <div className="w-full h-full skeleton-shimmer" />
                )}

                <span className="absolute top-2.5 left-2.5 rounded-full px-2.5 py-0.5 bg-black/65 backdrop-blur-sm text-[11px] font-medium text-white tabular-nums">
                  {formatVietnamTime(scan.createdAt)}
                </span>

                <span className="absolute bottom-2.5 right-2.5 w-8 h-8 rounded-full bg-black/65 backdrop-blur-sm flex items-center justify-center text-white">
                  <MagnifyingGlassPlus className="w-4 h-4" weight="bold" />
                </span>
              </button>
            ))}
          </div>

          {scanCount > 1 && (
            <>
              {safeIndex > 0 && (
                <button
                  type="button"
                  aria-label="Ảnh trước"
                  onClick={() => scrollToSlide(safeIndex - 1)}
                  className="active:scale-90 transition-transform duration-150 ease-out absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/60 backdrop-blur-md border border-white/15 flex items-center justify-center text-white cursor-pointer"
                >
                  <CaretLeft className="w-4 h-4" weight="bold" />
                </button>
              )}
              {safeIndex < scanCount - 1 && (
                <button
                  type="button"
                  aria-label="Ảnh tiếp theo"
                  onClick={() => scrollToSlide(safeIndex + 1)}
                  className="active:scale-90 transition-transform duration-150 ease-out absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/60 backdrop-blur-md border border-white/15 flex items-center justify-center text-white cursor-pointer"
                >
                  <CaretRight className="w-4 h-4" weight="bold" />
                </button>
              )}
            </>
          )}
        </div>

        {scanCount > 1 && (
          <div className="flex items-center justify-center gap-1.5 pt-2.5">
            {member.scans.map((scan, idx) => (
              <button
                key={scan.id}
                type="button"
                aria-label={`Xem ảnh ${idx + 1} trên ${scanCount}`}
                onClick={() => scrollToSlide(idx)}
                className={[
                  'h-1.5 rounded-full transition-all duration-200 cursor-pointer',
                  idx === safeIndex
                    ? 'w-5 bg-emerald-accent'
                    : 'w-1.5 bg-white/25 hover:bg-white/45',
                ].join(' ')}
              />
            ))}
          </div>
        )}

        <div className="p-3 flex items-center justify-between gap-2 text-[13px] tabular-nums">
          <span className="inline-flex items-center gap-1 font-semibold text-calorie-soft">
            <Fire className="w-4 h-4 text-calorie-orange" weight="fill" />
            {formatCalories(activeScan.calories)}
          </span>
          <span className="inline-flex items-center gap-1 text-on-surface">
            <Timer
              className="w-3.5 h-3.5 text-emerald-accent"
              weight="regular"
            />
            {formatDuration(activeScan.durationMinutes)}
          </span>
          <span className="inline-flex items-center gap-1 text-on-surface">
            <Path
              className="w-3.5 h-3.5 text-emerald-accent"
              weight="regular"
            />
            {formatDistance(activeScan.distanceKm)}
          </span>
        </div>

        <ScanReactionBar
          reactions={activeScan.reactions}
          commentCount={countTotalComments(activeScan.comments)}
          isCommentsOpen={isCommentsOpen}
          isDisabled={isTogglingReaction}
          onToggleReaction={(type) => onToggleReaction(activeScan.id, type)}
          onToggleComments={() =>
            setOpenCommentsByScanId((prev) => ({
              ...prev,
              [activeScan.id]: !isCommentsOpen,
            }))
          }
        />

        {isCommentsOpen && (
          <ScanCommentSection
            comments={activeScan.comments}
            isSubmitting={isSubmittingComment}
            isDeleting={isDeletingComment}
            onSubmitComment={(text, parentId) =>
              onSubmitComment(activeScan.id, text, parentId)
            }
            onDeleteComment={(commentId) =>
              onDeleteComment(activeScan.id, commentId)
            }
          />
        )}
      </div>
    </article>
  );
}
