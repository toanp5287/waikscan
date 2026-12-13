import { ReactionType } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/appError';
import { invalidateSquadCache } from '../utils/cache.util';

export type ReactionTypeValue = 'LIKE' | 'HEART' | 'HAHA';

export interface ReactionCounts {
  LIKE: number;
  HEART: number;
  HAHA: number;
}

export interface ScanReactionsSummary {
  counts: ReactionCounts;
  myReaction: ReactionTypeValue | null;
}

export interface ScanCommentReplyDTO {
  id: string;
  content: string;
  createdAt: Date;
  parentId: string | null;
  isMine: boolean;
  user: {
    id: string;
    name: string;
    avatarUrl: string | null;
  };
}

export interface ScanCommentDTO extends ScanCommentReplyDTO {
  replies: ScanCommentReplyDTO[];
}

export interface ToggleReactionResult {
  scanId: string;
  reactions: ScanReactionsSummary;
}

export function summarizeScanReactions(
  reactions: Array<{ userId: string; type: ReactionType }>,
  viewerUserId: string
): ScanReactionsSummary {
  const counts: ReactionCounts = { LIKE: 0, HEART: 0, HAHA: 0 };
  let myReaction: ReactionTypeValue | null = null;

  for (const reaction of reactions) {
    counts[reaction.type] += 1;
    if (reaction.userId === viewerUserId) {
      myReaction = reaction.type;
    }
  }

  return { counts, myReaction };
}

export async function assertCanInteractWithScan(
  userId: string,
  scanId: string
): Promise<{ scanId: string; ownerId: string }> {
  const scan = await prisma.scanRecord.findUnique({
    where: { id: scanId },
    select: { id: true, userId: true },
  });

  if (!scan) {
    throw new AppError('Không tìm thấy ảnh quét.', 404);
  }

  if (scan.userId === userId) {
    return { scanId: scan.id, ownerId: scan.userId };
  }

  const sharedSquad = await prisma.squad.findFirst({
    where: {
      AND: [
        { members: { some: { userId } } },
        { members: { some: { userId: scan.userId } } },
      ],
    },
    select: { id: true },
  });

  if (!sharedSquad) {
    throw new AppError('Bạn không có quyền tương tác với ảnh này.', 403);
  }

  return { scanId: scan.id, ownerId: scan.userId };
}

async function invalidateOwnerSquadFeeds(ownerId: string): Promise<void> {
  const memberships = await prisma.squadMember.findMany({
    where: { userId: ownerId },
    select: { squadId: true },
  });
  for (const membership of memberships) {
    invalidateSquadCache(membership.squadId);
  }
}

export async function toggleReaction(
  userId: string,
  scanId: string,
  type: ReactionTypeValue
): Promise<ToggleReactionResult> {
  const { ownerId } = await assertCanInteractWithScan(userId, scanId);

  const existing = await prisma.scanReaction.findUnique({
    where: {
      scanId_userId: { scanId, userId },
    },
    select: { id: true, type: true },
  });

  if (!existing) {
    await prisma.scanReaction.create({
      data: { scanId, userId, type },
    });
  } else if (existing.type === type) {
    await prisma.scanReaction.delete({
      where: { id: existing.id },
    });
  } else {
    await prisma.scanReaction.update({
      where: { id: existing.id },
      data: { type },
    });
  }

  const [allReactions] = await Promise.all([
    prisma.scanReaction.findMany({
      where: { scanId },
      select: { userId: true, type: true },
    }),
    invalidateOwnerSquadFeeds(ownerId),
  ]);

  return {
    scanId,
    reactions: summarizeScanReactions(allReactions, userId),
  };
}

export async function addComment(
  userId: string,
  scanId: string,
  content: string,
  parentId?: string | null
): Promise<ScanCommentDTO> {
  const { ownerId } = await assertCanInteractWithScan(userId, scanId);

  const trimmed = content.trim();
  if (trimmed.length < 1 || trimmed.length > 300) {
    throw new AppError('Nội dung bình luận phải từ 1 đến 300 ký tự.', 400);
  }

  let resolvedParentId: string | null = null;
  if (parentId) {
    const parentComment = await prisma.scanComment.findFirst({
      where: { id: parentId, scanId },
      select: { id: true, parentId: true },
    });

    if (!parentComment) {
      throw new AppError('Bình luận gốc không tồn tại.', 404);
    }

    // Chuẩn hóa độ sâu 1 cấp: reply của reply sẽ gắn vào bình luận gốc trên cùng
    resolvedParentId = parentComment.parentId ?? parentComment.id;
  }

  const created = await prisma.scanComment.create({
    data: {
      scanId,
      userId,
      parentId: resolvedParentId,
      content: trimmed,
    },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          avatarUrl: true,
        },
      },
    },
  });

  await invalidateOwnerSquadFeeds(ownerId);

  return {
    id: created.id,
    content: created.content,
    createdAt: created.createdAt,
    parentId: created.parentId,
    isMine: true,
    user: created.user,
    replies: [],
  };
}

export async function deleteComment(
  userId: string,
  scanId: string,
  commentId: string
): Promise<{ id: string; scanId: string }> {
  const comment = await prisma.scanComment.findFirst({
    where: { id: commentId, scanId },
    select: {
      id: true,
      userId: true,
      scan: {
        select: { userId: true },
      },
    },
  });

  if (!comment) {
    throw new AppError('Không tìm thấy bình luận.', 404);
  }

  const isCommentAuthor = comment.userId === userId;
  const isScanOwner = comment.scan.userId === userId;

  if (!isCommentAuthor && !isScanOwner) {
    throw new AppError('Bạn không có quyền xóa bình luận này.', 403);
  }

  await prisma.scanComment.delete({
    where: { id: comment.id },
  });

  await invalidateOwnerSquadFeeds(comment.scan.userId);

  return { id: comment.id, scanId };
}
