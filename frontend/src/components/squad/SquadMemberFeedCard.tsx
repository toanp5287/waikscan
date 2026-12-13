import { CheckCircle2, Clock } from 'lucide-react';
import type {
  ReactionType,
  SquadFeedScanItem,
  SquadMemberDailyFeed,
} from '../../types';
import { getInitialLetter } from '../../utils/formatters';
import { SquadScanItemCard } from './SquadScanItemCard';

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
  if (!member.hasScanned) {
    return (
      <article className="glass-tile rounded-[22px] p-4 flex items-center justify-between gap-3 opacity-65">
        <div className="flex items-center gap-3 min-w-0">
          {member.avatarUrl ? (
            <img
              src={member.avatarUrl}
              alt={member.name}
              referrerPolicy="no-referrer"
              className="w-10 h-10 rounded-full object-cover border border-white/15 grayscale"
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
            <span className="text-[12px] text-emerald-soft">
              Đã quét {member.scans.length} buổi
            </span>
          </div>
        </div>
        <CheckCircle2 className="w-5 h-5 text-emerald-accent shrink-0" />
      </div>

      <div className="flex flex-col gap-3">
        {member.scans.map((scan) => (
          <SquadScanItemCard
            key={scan.id}
            scan={scan}
            memberName={member.name}
            isTogglingReaction={isTogglingReaction}
            isSubmittingComment={isSubmittingComment}
            isDeletingComment={isDeletingComment}
            onPreviewImage={onPreviewImage}
            onToggleReaction={onToggleReaction}
            onSubmitComment={onSubmitComment}
            onDeleteComment={onDeleteComment}
          />
        ))}
      </div>
    </article>
  );
}
