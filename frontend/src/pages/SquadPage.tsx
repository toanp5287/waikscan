import { useState } from 'react';
import { CheckCircle, UsersThree, WarningCircle } from '@phosphor-icons/react';
import { useNavigate } from 'react-router-dom';
import { ConfirmModal } from '../components/common/ConfirmModal';
import { EmptyState } from '../components/common/EmptyState';
import { ScanListSkeleton } from '../components/common/ScanListSkeleton';
import { CreateSquadForm } from '../components/squad/CreateSquadForm';
import { JoinSquadForm } from '../components/squad/JoinSquadForm';
import { SquadCard } from '../components/squad/SquadCard';
import { useSquads } from '../hooks/useSquads';
import type { SquadDetail } from '../types';

export function SquadPage() {
  const navigate = useNavigate();
  const {
    squads,
    isLoading,
    error,
    createSquad,
    isCreating,
    joinSquad,
    isJoining,
    leaveSquad,
    isLeaving,
    leavingId,
    actionError,
    feedbackMessage,
    copiedCode,
    copyInviteCode,
  } = useSquads();

  const [squadToLeave, setSquadToLeave] = useState<SquadDetail | null>(null);

  const handleConfirmLeave = () => {
    if (!squadToLeave) return;
    leaveSquad(squadToLeave.id, {
      onSettled: () => setSquadToLeave(null),
    });
  };

  return (
    <>
      <header className="shrink-0 sticky top-0 z-20 w-full pt-[env(safe-area-inset-top)] bg-[#0b0f19]/80 backdrop-blur-xl border-b border-white/5">
        <div className="px-6 pt-4 pb-3">
          <h1 className="text-[24px] font-semibold tracking-tight text-on-background">
            Chuỗi tổ đội
          </h1>
          <p className="text-[13px] text-on-surface-variant mt-0.5">
            Chuỗi đôi (2 người) &amp; chuỗi nhóm (3–6 người) cùng giữ lửa mỗi ngày
          </p>
        </div>
      </header>

      <main className="relative z-10 flex-1 flex flex-col px-6 pb-24 gap-4">
        {feedbackMessage && (
          <div className="rounded-2xl px-4 py-3 bg-emerald-accent/15 border border-emerald-accent/35 flex items-center gap-2.5 text-[13px] text-emerald-soft">
            <CheckCircle className="w-4 h-4 shrink-0" weight="fill" />
            <span>{feedbackMessage}</span>
          </div>
        )}

        {(error || actionError) && (
          <div className="rounded-2xl px-4 py-3 bg-error/15 border border-error/35 flex items-center gap-2.5 text-[13px] text-error">
            <WarningCircle className="w-4 h-4 shrink-0" weight="fill" />
            <span>{actionError || error}</span>
          </div>
        )}

        <JoinSquadForm isJoining={isJoining} onJoin={joinSquad} />
        <CreateSquadForm isCreating={isCreating} onCreate={createSquad} />

        <section className="flex flex-col gap-3" aria-label="Tổ đội của bạn">
          <h2 className="text-[13px] font-medium text-on-surface-variant px-1">
            Tổ đội đang tham gia ({squads.length})
          </h2>

          {isLoading ? (
            <ScanListSkeleton />
          ) : squads.length === 0 ? (
            <EmptyState
              icon={<UsersThree className="w-6 h-6" weight="regular" />}
              title="Chưa có tổ đội nào"
              description="Tạo nhóm mới để lấy mã mời 6 ký tự hoặc nhập mã từ bạn bè để bắt đầu giữ chuỗi chung."
            />
          ) : (
            squads.map((squad) => (
              <SquadCard
                key={squad.id}
                squad={squad}
                copiedCode={copiedCode}
                isLeaving={isLeaving && leavingId === squad.id}
                onOpenDetail={(squadId) => navigate(`/squads/${squadId}`)}
                onCopyCode={copyInviteCode}
                onRequestLeave={setSquadToLeave}
              />
            ))
          )}
        </section>
      </main>

      <ConfirmModal
        isOpen={Boolean(squadToLeave)}
        title="Rời khỏi tổ đội?"
        description={
          squadToLeave
            ? `Bạn có chắc muốn rời tổ đội "${squadToLeave.name}"?`
            : ''
        }
        confirmLabel="Rời nhóm"
        isLoading={isLeaving}
        onConfirm={handleConfirmLeave}
        onCancel={() => setSquadToLeave(null)}
      />
    </>
  );
}
