"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.summarizeScanReactions = summarizeScanReactions;
exports.assertCanInteractWithScan = assertCanInteractWithScan;
exports.toggleReaction = toggleReaction;
exports.addComment = addComment;
exports.deleteComment = deleteComment;
const prisma_1 = require("../config/prisma");
const appError_1 = require("../utils/appError");
const cache_util_1 = require("../utils/cache.util");
function summarizeScanReactions(reactions, viewerUserId) {
    const counts = { LIKE: 0, HEART: 0, HAHA: 0 };
    let myReaction = null;
    for (const reaction of reactions) {
        counts[reaction.type] += 1;
        if (reaction.userId === viewerUserId) {
            myReaction = reaction.type;
        }
    }
    return { counts, myReaction };
}
async function assertCanInteractWithScan(userId, scanId, squadId) {
    const [scan, actorMembership] = await Promise.all([
        prisma_1.prisma.scanRecord.findUnique({
            where: { id: scanId },
            select: { id: true, userId: true },
        }),
        prisma_1.prisma.squadMember.findUnique({
            where: { squadId_userId: { squadId, userId } },
            select: { id: true },
        }),
    ]);
    if (!scan) {
        throw new appError_1.AppError('Không tìm thấy ảnh quét.', 404);
    }
    if (!actorMembership) {
        throw new appError_1.AppError('Bạn không thuộc tổ đội này.', 403);
    }
    if (scan.userId !== userId) {
        const ownerMembership = await prisma_1.prisma.squadMember.findUnique({
            where: { squadId_userId: { squadId, userId: scan.userId } },
            select: { id: true },
        });
        if (!ownerMembership) {
            throw new appError_1.AppError('Ảnh quét này không thuộc thành viên trong tổ đội.', 403);
        }
    }
    return { scanId: scan.id, ownerId: scan.userId, squadId };
}
async function toggleReaction(userId, scanId, squadId, type) {
    await assertCanInteractWithScan(userId, scanId, squadId);
    const existing = await prisma_1.prisma.scanReaction.findFirst({
        where: { scanId, userId, squadId },
        select: { id: true, type: true },
    });
    if (!existing) {
        await prisma_1.prisma.scanReaction.create({
            data: { scanId, userId, squadId, type },
        });
    }
    else if (existing.type === type) {
        await prisma_1.prisma.scanReaction.delete({
            where: { id: existing.id },
        });
    }
    else {
        await prisma_1.prisma.scanReaction.update({
            where: { id: existing.id },
            data: { type },
        });
    }
    const allReactions = await prisma_1.prisma.scanReaction.findMany({
        where: { scanId, squadId },
        select: { userId: true, type: true },
    });
    (0, cache_util_1.invalidateSquadCache)(squadId);
    return {
        scanId,
        reactions: summarizeScanReactions(allReactions, userId),
    };
}
async function addComment(userId, scanId, squadId, content, parentId) {
    await assertCanInteractWithScan(userId, scanId, squadId);
    const trimmed = content.trim();
    if (trimmed.length < 1 || trimmed.length > 300) {
        throw new appError_1.AppError('Nội dung bình luận phải từ 1 đến 300 ký tự.', 400);
    }
    let resolvedParentId = null;
    if (parentId) {
        const parentComment = await prisma_1.prisma.scanComment.findFirst({
            where: { id: parentId, scanId, squadId },
            select: { id: true, parentId: true },
        });
        if (!parentComment) {
            throw new appError_1.AppError('Bình luận gốc không tồn tại trong tổ đội này.', 404);
        }
        // Chuẩn hóa độ sâu 1 cấp: reply của reply sẽ gắn vào bình luận gốc trên cùng
        resolvedParentId = parentComment.parentId ?? parentComment.id;
    }
    const created = await prisma_1.prisma.scanComment.create({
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
    (0, cache_util_1.invalidateSquadCache)(squadId);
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
async function deleteComment(userId, scanId, commentId) {
    const comment = await prisma_1.prisma.scanComment.findFirst({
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
        throw new appError_1.AppError('Không tìm thấy bình luận.', 404);
    }
    const isCommentAuthor = comment.userId === userId;
    const isScanOwner = comment.scan.userId === userId;
    if (!isCommentAuthor && !isScanOwner) {
        throw new appError_1.AppError('Bạn không có quyền xóa bình luận này.', 403);
    }
    await prisma_1.prisma.scanComment.delete({
        where: { id: comment.id },
    });
    if (comment.squadId) {
        (0, cache_util_1.invalidateSquadCache)(comment.squadId);
    }
    else {
        const memberships = await prisma_1.prisma.squadMember.findMany({
            where: { userId: comment.scan.userId },
            select: { squadId: true },
        });
        for (const membership of memberships) {
            (0, cache_util_1.invalidateSquadCache)(membership.squadId);
        }
    }
    return { id: comment.id, scanId };
}
