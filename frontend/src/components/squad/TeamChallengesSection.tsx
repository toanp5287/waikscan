import { useState } from 'react';
import { Plus, Trophy, WarningCircle } from '@phosphor-icons/react';
import { useTeamChallenges } from '../../hooks/useTeamChallenges';
import { triggerHaptic } from '../../utils/haptic.util';
import { CreateChallengeModal } from './CreateChallengeModal';
import { TeamChallengeCard } from './TeamChallengeCard';

interface TeamChallengesSectionProps {
  teamId: string | undefined;
}

export function TeamChallengesSection({ teamId }: TeamChallengesSectionProps) {
  const {
    challenges,
    isLoading,
    error,
    createChallenge,
    isCreating,
    deleteChallenge,
    deletingId,
    actionError,
    resetErrors,
  } = useTeamChallenges(teamId);

  const [isModalOpen, setIsModalOpen] = useState(false);

  const activeCount = challenges.filter((c) => c.status === 'ACTIVE').length;

  const openModal = () => {
    triggerHaptic(12);
    resetErrors();
    setIsModalOpen(true);
  };

  return (
    <section
      aria-label="Thử thách chung của tổ đội"
      className="flex flex-col gap-3"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Trophy
            className="w-4 h-4 text-emerald-accent"
            weight="duotone"
            aria-hidden="true"
          />
          <h2 className="text-[14px] font-semibold text-white">
            Thử thách chung
          </h2>
          {activeCount > 0 && (
            <span className="rounded-full px-2 py-0.5 bg-emerald-accent/15 border border-emerald-accent/30 text-[11px] font-semibold text-emerald-soft tabular-nums">
              {activeCount}/3
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={openModal}
          className="active:scale-95 transition-transform inline-flex items-center gap-1 rounded-full px-3 py-1.5 bg-emerald-accent/15 border border-emerald-accent/40 text-emerald-soft text-[12px] font-semibold hover:bg-emerald-accent/25 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" weight="bold" />
          <span>Tạo thử thách</span>
        </button>
      </div>

      {(error || (actionError && !isModalOpen)) && (
        <div className="rounded-2xl px-3.5 py-2.5 bg-error/15 border border-error/35 flex items-center gap-2 text-[12.5px] text-error">
          <WarningCircle className="w-4 h-4 shrink-0" weight="fill" />
          <span>{actionError || error}</span>
        </div>
      )}

      {isLoading ? (
        <div className="glass-card rounded-[22px] p-4 h-28 skeleton-shimmer" />
      ) : challenges.length === 0 ? (
        <button
          type="button"
          onClick={openModal}
          className="glass-card rounded-[22px] p-4 border border-dashed border-emerald-accent/30 hover:border-emerald-accent/60 bg-emerald-accent/[0.04] flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
        >
          <div className="flex flex-col gap-0.5">
            <span className="text-[13.5px] font-semibold text-white">
              Chưa có thử thách nào
            </span>
            <span className="text-[12px] text-white/60">
              Đặt mục tiêu chung (km, kcal hoặc số buổi) để cả đội cùng thi đua!
            </span>
          </div>
          <span className="w-9 h-9 rounded-full bg-emerald-accent/20 border border-emerald-accent/40 text-emerald-soft flex items-center justify-center shrink-0">
            <Plus className="w-4 h-4" weight="bold" />
          </span>
        </button>
      ) : (
        <div className="flex flex-col gap-3">
          {challenges.map((challenge) => (
            <TeamChallengeCard
              key={challenge.id}
              challenge={challenge}
              isDeleting={deletingId === challenge.id}
              onDelete={deleteChallenge}
            />
          ))}
        </div>
      )}

      <CreateChallengeModal
        isOpen={isModalOpen}
        isCreating={isCreating}
        errorMessage={actionError}
        onSubmit={createChallenge}
        onClose={() => setIsModalOpen(false)}
      />
    </section>
  );
}
