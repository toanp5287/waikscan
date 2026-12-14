import { CheckCircle, UsersThree, WarningCircle, X } from '@phosphor-icons/react';
import { Spinner } from '../common/Spinner';
import { usePendingInvite } from '../../hooks/usePendingInvite';
import { triggerHaptic } from '../../utils/haptic.util';

export function PendingInviteManager() {
  const {
    modalInviteInfo,
    isJoining,
    modalError,
    toast,
    confirmJoin,
    dismissInvite,
    dismissToast,
  } = usePendingInvite();

  const isSquadFull =
    modalInviteInfo !== null &&
    modalInviteInfo.memberCount >= modalInviteInfo.maxMembers;

  return (
    <>
      {toast && (
        <div
          role="status"
          className="fixed top-[calc(env(safe-area-inset-top,0px)+12px)] left-1/2 -translate-x-1/2 z-50 w-[calc(100%-32px)] max-w-md"
        >
          <div
            className={`rounded-2xl px-4 py-3 border backdrop-blur-xl shadow-2xl flex items-center justify-between gap-2.5 text-[13px] ${
              toast.type === 'success'
                ? 'bg-[#0b1116]/95 border-emerald-accent/45 text-emerald-soft'
                : 'bg-[#0b1116]/95 border-error/45 text-error'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {toast.type === 'success' ? (
                <CheckCircle className="w-4 h-4 shrink-0" weight="fill" />
              ) : (
                <WarningCircle className="w-4 h-4 shrink-0" weight="fill" />
              )}
              <span className="leading-snug">{toast.message}</span>
            </div>
            <button
              type="button"
              aria-label="Đóng thông báo"
              onClick={dismissToast}
              className="text-white/60 hover:text-white shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" weight="bold" />
            </button>
          </div>
        </div>
      )}

      {modalInviteInfo && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pending-invite-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-5 bg-black/70 backdrop-blur-sm"
        >
          <div className="glass-card w-full max-w-sm rounded-[28px] p-5 border border-emerald-accent/30 bg-[#0b1116]/95 flex flex-col gap-4 shadow-2xl">
            <div className="flex flex-col items-center text-center gap-2.5">
              <div className="w-12 h-12 rounded-2xl bg-emerald-accent/15 border border-emerald-accent/35 flex items-center justify-center">
                <UsersThree
                  className="w-6 h-6 text-emerald-soft"
                  weight="duotone"
                  aria-hidden="true"
                />
              </div>

              <h2
                id="pending-invite-title"
                className="text-[19px] font-bold text-white"
              >
                Lời mời tham gia tổ đội
              </h2>

              <p className="text-[14px] leading-relaxed text-white/80">
                Bạn muốn tham gia tổ đội{' '}
                <strong className="text-emerald-soft">
                  {modalInviteInfo.name}
                </strong>{' '}
                (hiện có {modalInviteInfo.memberCount}/
                {modalInviteInfo.maxMembers} thành viên)?
              </p>

              <span className="text-[12px] text-white/55">
                Lời mời từ {modalInviteInfo.ownerName}
              </span>
            </div>

            {(modalError || isSquadFull) && (
              <div
                role="alert"
                className="rounded-xl px-3 py-2.5 bg-error/15 border border-error/35 flex items-start gap-2 text-[12.5px] text-error"
              >
                <WarningCircle
                  className="w-4 h-4 shrink-0 mt-0.5"
                  weight="fill"
                />
                <span>
                  {modalError || 'Tổ đội này đã đạt số lượng thành viên tối đa.'}
                </span>
              </div>
            )}

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={isJoining}
                onClick={() => {
                  triggerHaptic(10);
                  dismissInvite();
                }}
                className="active:scale-95 transition-transform duration-150 ease-out flex-1 h-11 rounded-full bg-white/8 border border-white/15 text-white/85 text-[14px] font-semibold hover:bg-white/12 cursor-pointer"
              >
                Bỏ qua
              </button>

              <button
                type="button"
                disabled={isJoining || isSquadFull}
                onClick={() => {
                  triggerHaptic(15);
                  void confirmJoin();
                }}
                className="active:scale-95 transition-transform duration-150 ease-out flex-1 h-11 rounded-full bg-[#10b981] text-[#052e16] text-[14px] font-semibold inline-flex items-center justify-center gap-2 hover:opacity-95 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {isJoining ? (
                  <>
                    <Spinner size="sm" />
                    <span>Đang vào...</span>
                  </>
                ) : (
                  <span>Tham gia ngay</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
