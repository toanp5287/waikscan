import { useMemo, useState } from 'react';
import { ArrowLeft, Fire, WarningCircle } from '@phosphor-icons/react';
import { useNavigate, useParams } from 'react-router-dom';
import { ImageLightboxModal } from '../components/common/ImageLightboxModal';
import { ScanListSkeleton } from '../components/common/ScanListSkeleton';
import { SquadDateNavigator } from '../components/squad/SquadDateNavigator';
import { SquadMemberFeedCard } from '../components/squad/SquadMemberFeedCard';
import { SquadMemberFilterBar } from '../components/squad/SquadMemberFilterBar';
import { TeamChallengesSection } from '../components/squad/TeamChallengesSection';
import { ROUTES } from '../constants/config';
import { useScanSocial } from '../hooks/useScanSocial';
import { useSquadFeed } from '../hooks/useSquadFeed';
import type { SquadFeedScanItem } from '../types';
import {
  formatCalories,
  getOptimizedDriveImageUrl,
} from '../utils/formatters';

interface LightboxState {
  imageUrl: string;
  driveFileId: string;
  driveFileUrl: string;
  caption: string;
}

export function SquadDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    feed,
    selectedDate,
    todayKey,
    displayDateLabel,
    canGoNext,
    setSelectedDate,
    goToPrevDay,
    goToNextDay,
    isLoading,
    isFetching,
    error,
  } = useSquadFeed(id);

  const {
    toggleReaction,
    submitComment,
    removeComment,
    isTogglingReaction,
    isSubmittingComment,
    isDeletingComment,
    socialError,
  } = useScanSocial(id);

  const [lightbox, setLightbox] = useState<LightboxState | null>(null);
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);

  const displayedMembers = useMemo(() => {
    const members = feed?.members ?? [];
    if (selectedMemberId) {
      return members.filter((m) => m.userId === selectedMemberId);
    }
    return [...members].sort((a, b) => Number(b.hasScanned) - Number(a.hasScanned));
  }, [feed?.members, selectedMemberId]);

  const handlePreviewImage = (scan: SquadFeedScanItem, memberName: string) => {
    setLightbox({
      imageUrl: getOptimizedDriveImageUrl(
        scan.driveFileId,
        'w1600',
        scan.thumbnailUrl || scan.driveFileUrl
      ),
      driveFileId: scan.driveFileId,
      driveFileUrl: scan.driveFileUrl,
      caption: `${memberName} • ${formatCalories(scan.calories)}`,
    });
  };

  return (
    <>
      <header className="shrink-0 sticky top-0 z-20 w-full pt-[env(safe-area-inset-top)] bg-[#080c10]/85 backdrop-blur-xl border-b border-white/[0.06]">
        <div className="px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => navigate(ROUTES.SQUADS)}
              aria-label="Quay lại danh sách tổ đội"
              className="glass-pill active:scale-90 transition-transform duration-150 ease-out w-9 h-9 rounded-full flex items-center justify-center text-on-background shrink-0 hover:bg-white/10 cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" weight="bold" />
            </button>
            <div className="flex flex-col min-w-0 flex-1">
              <h1 className="text-[18px] font-bold text-on-background truncate">
                {feed?.squad.name || 'Chi tiết tổ đội'}
              </h1>
              <span className="text-[12px] text-on-surface-variant truncate">
                Ảnh quét &amp; thử thách tổ đội
              </span>
            </div>
          </div>
          {feed && (
            <div className="inline-flex items-center gap-1.5 rounded-full px-3 h-9 bg-amber-500/15 border border-amber-400/35 shrink-0">
              <Fire
                className="w-4 h-4 text-amber-400 flame-glow shrink-0"
                weight="fill"
              />
              <span className="text-[13px] font-bold text-amber-200 tabular-nums whitespace-nowrap">
                {feed.squad.currentStreak} ngày
              </span>
            </div>
          )}
        </div>
      </header>

      <main className="relative z-10 flex-1 flex flex-col px-4 pt-4 pb-[calc(env(safe-area-inset-bottom,0px)+6.5rem)] space-y-5">
        {feed && (
          <SquadMemberFilterBar
            members={feed.members}
            selectedMemberId={selectedMemberId}
            onSelectMember={setSelectedMemberId}
          />
        )}

        <TeamChallengesSection teamId={id} />

        <SquadDateNavigator
          selectedDate={selectedDate}
          maxDate={todayKey}
          displayLabel={displayDateLabel}
          canGoNext={canGoNext}
          isFetching={isFetching}
          onPrevDay={goToPrevDay}
          onNextDay={goToNextDay}
          onSelectDate={setSelectedDate}
        />

        {(error || socialError) && (
          <div className="rounded-2xl px-4 py-3 bg-error/15 border border-error/35 flex items-center gap-2.5 text-[13px] text-error">
            <WarningCircle className="w-4 h-4 shrink-0" weight="fill" />
            <span>{socialError || error}</span>
          </div>
        )}

        {isLoading ? (
          <ScanListSkeleton />
        ) : (
          <section
            className="flex flex-col gap-3"
            aria-label="Danh sách thành viên theo ngày"
          >
            {displayedMembers.map((member) => (
              <SquadMemberFeedCard
                key={member.userId}
                member={member}
                isTogglingReaction={isTogglingReaction}
                isSubmittingComment={isSubmittingComment}
                isDeletingComment={isDeletingComment}
                onPreviewImage={handlePreviewImage}
                onToggleReaction={toggleReaction}
                onSubmitComment={submitComment}
                onDeleteComment={removeComment}
              />
            ))}
          </section>
        )}
      </main>

      <ImageLightboxModal
        imageUrl={lightbox?.imageUrl ?? null}
        driveFileId={lightbox?.driveFileId}
        driveFileUrl={lightbox?.driveFileUrl}
        caption={lightbox?.caption}
        onClose={() => setLightbox(null)}
      />
    </>
  );
}
