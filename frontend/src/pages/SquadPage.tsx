import { useState } from 'react';
import { CheckCircle, UsersThree, WarningCircle } from '@phosphor-icons/react';
import { useNavigate } from 'react-router-dom';
import { ConfirmModal } from '../components/common/ConfirmModal';
import { EmptyState } from '../components/common/EmptyState';
import { ScanListSkeleton } from '../components/common/ScanListSkeleton';
import { CreateSquadForm } from '../components/squad/CreateSquadForm';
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
    leaveSquad,
    isLeaving,
    leavingId,
    actionError,
    feedbackMessage,
    copiedCode,
    copyInviteLink,
    shareInviteLink,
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
      <header className="shrink-0 sticky top-0 z-20 w-full pt-[env(safe-area-inset-top)] bg-[#080c10]/85 backdrop-blur-xl border-b border-white/[0.06]">
        <div className="px-4 py-3.5">
          <h1 className="text-[22px] font-bold tracking-tight text-on-background">
            Chuỗi tổ đội
          </h1>
          <p className="text-[12.5px] text-on-surface-variant mt-0.5">
            Chuỗi đôi (2 người) &amp; chuỗi nhóm (3–6 người) cùng giữ lửa mỗi
            ngày
          </p>
        </div>
      </header>

      <main className="relative z-10 flex-1 flex flex-col px-4 pt-4 pb-[calc(env(safe-area-inset-bottom,0px)+6.5rem)] space-y-5">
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
              description="Tạo nhóm mới rồi chia sẻ link mời cho bạn bè, hoặc mở link mời từ bạn bè để bắt đầu giữ chuỗi chung."
            />
          ) : (
            squads.map((squad) => (
              <SquadCard
                key={squad.id}
                squad={squad}
                copiedCode={copiedCode}
                isLeaving={isLeaving && leavingId === squad.id}
                onOpenDetail={(squadId) => navigate(`/squads/${squadId}`)}
                onShareInvite={(item) => void shareInviteLink(item)}
                onCopyInviteLink={(code) => void copyInviteLink(code)}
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
