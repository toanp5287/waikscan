import { useRef, useState, type FormEvent } from 'react';
import { PaperPlaneTilt, X } from '@phosphor-icons/react';
import type { ScanCommentItem } from '../../types';
import { getShortFirstName } from '../../utils/formatters';
import { CommentItemRow } from './CommentItemRow';

interface ReplyingTarget {
  commentId: string;
  userName: string;
}

interface ScanCommentSectionProps {
  comments: ScanCommentItem[];
  isSubmitting: boolean;
  isDeleting: boolean;
  onSubmitComment: (content: string, parentId?: string | null) => void;
  onDeleteComment: (commentId: string) => void;
}

export function ScanCommentSection({
  comments,
  isSubmitting,
  isDeleting,
  onSubmitComment,
  onDeleteComment,
}: ScanCommentSectionProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [content, setContent] = useState('');
  const [replyingTo, setReplyingTo] = useState<ReplyingTarget | null>(null);

  const handleStartReply = (comment: ScanCommentItem, isReply: boolean) => {
    const shortName = getShortFirstName(comment.user.name);
    setReplyingTo({ commentId: comment.id, userName: shortName });
    if (isReply) {
      setContent((prev) => {
        const mention = `@${shortName} `;
        return prev.startsWith(mention) ? prev : `${mention}${prev.trimStart()}`;
      });
    }
    inputRef.current?.focus();
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = content.trim();
    if (!trimmed) return;
    onSubmitComment(trimmed, replyingTo?.commentId ?? null);
    setContent('');
    setReplyingTo(null);
  };

  return (
    <div className="flex flex-col gap-3">
      {comments.length > 0 && (
        <ul className="flex flex-col gap-2.5">
          {comments.map((comment) => (
            <li key={comment.id} className="flex flex-col gap-2">
              <CommentItemRow
                comment={comment}
                isDeleting={isDeleting}
                onReply={handleStartReply}
                onDelete={onDeleteComment}
              />

              {comment.replies && comment.replies.length > 0 && (
                <div className="ml-7 border-l border-white/10 pl-2.5 flex flex-col gap-2">
                  {comment.replies.map((reply) => (
                    <CommentItemRow
                      key={reply.id}
                      comment={reply}
                      isReply
                      isDeleting={isDeleting}
                      onReply={handleStartReply}
                      onDelete={onDeleteComment}
                    />
                  ))}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {replyingTo && (
        <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-emerald-accent/10 border border-emerald-accent/25 text-[11px] text-emerald-soft">
          <span className="truncate">
            Đang trả lời <strong className="font-semibold">@{replyingTo.userName}</strong>
          </span>
          <button
            type="button"
            onClick={() => setReplyingTo(null)}
            aria-label="Hủy trả lời"
            className="active:scale-90 transition-transform duration-150 ease-out p-0.5 rounded-full hover:bg-white/10 shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" weight="bold" />
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <input
          ref={inputRef}
          type="text"
          maxLength={300}
          placeholder={
            replyingTo
              ? `Trả lời @${replyingTo.userName}...`
              : 'Viết bình luận...'
          }
          value={content}
          onChange={(e) => setContent(e.target.value)}
          className="flex-1 min-w-0 h-10 rounded-full bg-white/5 border border-white/12 px-4 text-base text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:border-emerald-accent"
        />
        <button
          type="submit"
          disabled={isSubmitting || !content.trim()}
          aria-label="Gửi bình luận"
          className="tap-scale h-10 px-4 rounded-full bg-emerald-accent text-on-emerald-accent text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 transition-opacity hover:opacity-90 disabled:opacity-40 cursor-pointer"
        >
          <PaperPlaneTilt className="w-4 h-4 shrink-0" weight="fill" />
          <span>Gửi</span>
        </button>
      </form>
    </div>
  );
}
