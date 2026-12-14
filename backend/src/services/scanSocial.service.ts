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
  scanId: string,
  squadId: string
): Promise<{ scanId: string; ownerId: string; squadId: string }> {
  const [scan, actorMembership] = await Promise.all([
    prisma.scanRecord.findUnique({
      where: { id: scanId },
      select: { id: true, userId: true },
    }),
    prisma.squadMember.findUnique({
      where: { squadId_userId: { squadId, userId } },
      select: { id: true },
    }),
  ]);

  if (!scan) {
    throw new AppError('Không tìm thấy ảnh quét.', 404);
  }

  if (!actorMembership) {
    throw new AppError('Bạn không thuộc tổ đội này.', 403);
  }

  if (scan.userId !== userId) {
    const ownerMembership = await prisma.squadMember.findUnique({
      where: { squadId_userId: { squadId, userId: scan.userId } },
      select: { id: true },
    });

    if (!ownerMembership) {
      throw new AppError('Ảnh quét này không thuộc thành viên trong tổ đội.', 403);
    }
  }

  return { scanId: scan.id, ownerId: scan.userId, squadId };
}

export async function toggleReaction(
  userId: string,
  scanId: string,
  squadId: string,
  type: ReactionTypeValue
): Promise<ToggleReactionResult> {
  await assertCanInteractWithScan(userId, scanId, squadId);

  const existing = await prisma.scanReaction.findFirst({
    where: { scanId, userId, squadId },
    select: { id: true, type: true },
  });

  if (!existing) {
    await prisma.scanReaction.create({
      data: { scanId, userId, squadId, type },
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

  const allReactions = await prisma.scanReaction.findMany({
    where: { scanId, squadId },
    select: { userId: true, type: true },
  });

  invalidateSquadCache(squadId);

  return {
    scanId,
    reactions: summarizeScanReactions(allReactions, userId),
  };
}

export async function addComment(
  userId: string,
  scanId: string,
  squadId: string,
  content: string,
  parentId?: string | null
): Promise<ScanCommentDTO> {
  await assertCanInteractWithScan(userId, scanId, squadId);

  const trimmed = content.trim();
  if (trimmed.length < 1 || trimmed.length > 300) {
    throw new AppError('Nội dung bình luận phải từ 1 đến 300 ký tự.', 400);
  }

  let resolvedParentId: string | null = null;
  if (parentId) {
    const parentComment = await prisma.scanComment.findFirst({
      where: { id: parentId, scanId, squadId },
      select: { id: true, parentId: true },
    });

    if (!parentComment) {
      throw new AppError('Bình luận gốc không tồn tại trong tổ đội này.', 404);
    }

    // Chuẩn hóa độ sâu 1 cấp: reply của reply sẽ gắn vào bình luận gốc trên cùng
    resolvedParentId = parentComment.parentId ?? parentComment.id;
  }

  const created = await prisma.scanComment.create({
    data: {
      scanId,
      userId,
      squadId,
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

  invalidateSquadCache(squadId);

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
      squadId: true,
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

  if (comment.squadId) {
    invalidateSquadCache(comment.squadId);
  } else {
    const memberships = await prisma.squadMember.findMany({
      where: { userId: comment.scan.userId },
      select: { squadId: true },
    });
    for (const membership of memberships) {
      invalidateSquadCache(membership.squadId);
    }
  }

  return { id: comment.id, scanId };
}
