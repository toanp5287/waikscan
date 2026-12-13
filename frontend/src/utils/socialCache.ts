import type {
  ReactionType,
  ScanCommentItem,
  SquadDailyFeed,
  SquadFeedScanItem,
  UserProfile,
} from '../types';

function mapFeedScans(
  feed: SquadDailyFeed,
  scanId: string,
  updater: (scan: SquadFeedScanItem) => SquadFeedScanItem
): SquadDailyFeed {
  let changed = false;

  const members = feed.members.map((member) => {
    let memberChanged = false;
    const scans = member.scans.map((scan) => {
      if (scan.id !== scanId) return scan;
      memberChanged = true;
      changed = true;
      return updater(scan);
    });
    return memberChanged ? { ...member, scans } : member;
  });

  return changed ? { ...feed, members } : feed;
}

export function applyOptimisticReaction(
  feed: SquadDailyFeed,
  scanId: string,
  type: ReactionType
): SquadDailyFeed {
  return mapFeedScans(feed, scanId, (scan) => {
    const prev = scan.reactions.myReaction;
    const counts = { ...scan.reactions.counts };

    if (prev) {
      counts[prev] = Math.max(0, (counts[prev] ?? 0) - 1);
    }

    const nextReaction: ReactionType | null = prev === type ? null : type;
    if (nextReaction) {
      counts[nextReaction] = (counts[nextReaction] ?? 0) + 1;
    }

    return {
      ...scan,
      reactions: { counts, myReaction: nextReaction },
    };
  });
}

export function applyOptimisticComment(
  feed: SquadDailyFeed,
  scanId: string,
  content: string,
  parentId: string | null | undefined,
  currentUser: UserProfile | null
): SquadDailyFeed {
  const optimisticItem: ScanCommentItem = {
    id: `optimistic_${Date.now()}`,
    content: content.trim(),
    createdAt: new Date().toISOString(),
    parentId: parentId ?? null,
    isMine: true,
    user: {
      id: currentUser?.id ?? 'me',
      name: currentUser?.name ?? 'Bạn',
      avatarUrl: currentUser?.avatarUrl ?? null,
    },
    replies: [],
  };

  return mapFeedScans(feed, scanId, (scan) => {
    if (!parentId) {
      return {
        ...scan,
        comments: [...scan.comments, optimisticItem],
      };
    }

    const comments = scan.comments.map((root) => {
      const matchesRoot = root.id === parentId;
      const matchesReply = root.replies?.some((r) => r.id === parentId);
      if (!matchesRoot && !matchesReply) return root;

      return {
        ...root,
        replies: [
          ...(root.replies ?? []),
          { ...optimisticItem, parentId: root.id },
        ],
      };
    });

    return { ...scan, comments };
  });
}

export function applyOptimisticDeleteComment(
  feed: SquadDailyFeed,
  scanId: string,
  commentId: string
): SquadDailyFeed {
  return mapFeedScans(feed, scanId, (scan) => ({
    ...scan,
    comments: scan.comments
      .filter((comment) => comment.id !== commentId)
      .map((comment) => ({
        ...comment,
        replies: comment.replies?.filter((reply) => reply.id !== commentId),
      })),
  }));
}
