import { UsersThree } from '@phosphor-icons/react';
import type { SquadInviteInfo } from '../../types';

interface LoginInviteBannerProps {
  inviteInfo: SquadInviteInfo;
}

export function LoginInviteBanner({ inviteInfo }: LoginInviteBannerProps) {
  return (
    <div className="w-full rounded-[22px] p-3.5 bg-emerald-accent/15 border border-emerald-accent/40 backdrop-blur-xl flex items-start gap-3 shadow-xl shadow-black/30">
      <div className="w-10 h-10 rounded-xl bg-emerald-accent/20 border border-emerald-accent/40 flex items-center justify-center shrink-0 mt-0.5">
        <UsersThree
          className="w-5 h-5 text-emerald-soft"
          weight="duotone"
          aria-hidden="true"
        />
      </div>
      <div className="flex flex-col gap-0.5 min-w-0 text-left">
        <p className="text-[13.5px] leading-snug text-white">
          Bạn nhận được lời mời tham gia tổ đội{' '}
          <strong className="text-emerald-soft">{inviteInfo.name}</strong> — Đăng
          nhập để gia nhập ngay.
        </p>
        <span className="text-[12px] text-white/70">
          Mời bởi {inviteInfo.ownerName} • {inviteInfo.memberCount}/
          {inviteInfo.maxMembers} thành viên
        </span>
      </div>
    </div>
  );
}
