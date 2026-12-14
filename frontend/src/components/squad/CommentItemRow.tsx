import { Trash } from '@phosphor-icons/react';
import type { ScanCommentItem } from '../../types';
import {
  formatVietnamTime,
  getInitialLetter,
  getShortFirstName,
} from '../../utils/formatters';

interface CommentItemRowProps {
  comment: ScanCommentItem;
  isReply?: boolean;
  isDeleting: boolean;
  onReply: (comment: ScanCommentItem, isReply: boolean) => void;
  onDelete: (commentId: string) => void;
}

export function CommentItemRow({
  comment,
  isReply = false,
  isDeleting,
  onReply,
  onDelete,
}: CommentItemRowProps) {
  const shortName = getShortFirstName(comment.user.name);

  return (
    <div className="flex items-start justify-between gap-2 text-[12px]">
      <div className="flex items-start gap-2 min-w-0">
        {comment.user.avatarUrl ? (
          <img
            src={comment.user.avatarUrl}
            alt={comment.user.name}
            referrerPolicy="no-referrer"
            className="w-6 h-6 rounded-full object-cover border border-white/15 shrink-0 mt-0.5"
          />
        ) : (
          <div className="w-6 h-6 rounded-full bg-white/10 border border-white/15 flex items-center justify-center text-[10px] font-semibold text-on-surface shrink-0 mt-0.5">
            {getInitialLetter(comment.user.name)}
          </div>
        )}

        <div className="flex flex-col min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-on-surface truncate">
              {shortName}
            </span>
            <span className="text-[11px] text-on-surface-variant tabular-nums">
              {formatVietnamTime(comment.createdAt)}
            </span>
          </div>
          <p className="text-on-surface/90 break-words leading-snug">
            {comment.content}
          </p>
          <button
            type="button"
            onClick={() => onReply(comment, isReply)}
            className="self-start mt-0.5 text-[11px] font-medium text-on-surface-variant hover:text-emerald-soft transition-colors cursor-pointer"
          >
            Trả lời
          </button>
        </div>
      </div>

      {comment.isMine && (
        <button
          type="button"
          disabled={isDeleting}
          onClick={() => onDelete(comment.id)}
          aria-label="Xóa bình luận"
          className="active:scale-90 transition-transform duration-150 ease-out p-1 rounded-full text-on-surface-variant hover:text-error shrink-0 cursor-pointer disabled:opacity-40"
        >
          <Trash className="w-3.5 h-3.5" weight="regular" />
        </button>
      )}
    </div>
  );
}
