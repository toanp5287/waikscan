"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ensureUserDriveFolder = ensureUserDriveFolder;
exports.uploadScanImageToDrive = uploadScanImageToDrive;
exports.deleteScanImageFromDrive = deleteScanImageFromDrive;
const stream_1 = require("stream");
const google_1 = require("../config/google");
const env_1 = require("../config/env");
const prisma_1 = require("../config/prisma");
const appError_1 = require("../utils/appError");
const MIME_TO_EXT = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/heic': 'heic',
};
function sanitizeFolderName(raw) {
    return raw.replace(/[^a-zA-Z0-9._@-]/g, '_');
}
function extractDriveErrorDetail(error) {
    if (typeof error === 'object' && error !== null && 'response' in error) {
        const response = error.response;
        if (response?.data !== undefined) {
            return response.data;
        }
    }
    return error;
}
async function ensureUserDriveFolder(userId) {
    const user = await prisma_1.prisma.user.findUnique({
        where: { id: userId },
        select: {
            id: true,
            email: true,
            driveFolderId: true,
        },
    });
    if (!user) {
        throw new appError_1.AppError('Không tìm thấy thông tin người dùng.', 404);
    }
    if (user.driveFolderId) {
        return user.driveFolderId;
    }
    const folderName = sanitizeFolderName(`${user.email}_${user.id}`);
    const searchRes = await google_1.driveClient.files.list({
        q: [
            `name = '${folderName.replace(/'/g, "\\'")}'`,
            `'${env_1.env.GOOGLE_DRIVE_ROOT_FOLDER_ID}' in parents`,
            `mimeType = 'application/vnd.google-apps.folder'`,
            `trashed = false`,
        ].join(' and '),
        fields: 'files(id, name)',
        spaces: 'drive',
        pageSize: 1,
    });
    let folderId = searchRes.data.files?.[0]?.id ?? null;
    if (!folderId) {
        const created = await google_1.driveClient.files.create({
            requestBody: {
                name: folderName,
                mimeType: 'application/vnd.google-apps.folder',
                parents: [env_1.env.GOOGLE_DRIVE_ROOT_FOLDER_ID],
            },
            fields: 'id',
        });
        folderId = created.data.id ?? null;
    }
    if (!folderId) {
        throw new appError_1.AppError('Không thể khởi tạo thư mục lưu trữ trên Google Drive.', 502);
    }
    await prisma_1.prisma.user.update({
        where: { id: userId },
        data: { driveFolderId: folderId },
    });
    return folderId;
}
async function uploadScanImageToDrive(userId, buffer, mimeType) {
    try {
        const folderId = await ensureUserDriveFolder(userId);
        const ext = MIME_TO_EXT[mimeType] ?? 'jpg';
        const fileName = `walkscan_${Date.now()}.${ext}`;
        const createdFile = await google_1.driveClient.files.create({
            requestBody: {
                name: fileName,
                parents: [folderId],
            },
            media: {
                mimeType,
                body: stream_1.Readable.from(buffer),
            },
            fields: 'id, webViewLink, thumbnailLink',
        });
        const fileId = createdFile.data.id;
        if (!fileId) {
            throw new Error('Google Drive không trả về file ID.');
        }
        await google_1.driveClient.permissions.create({
            fileId,
            requestBody: {
                role: 'reader',
                type: 'anyone',
            },
        });
        const driveFileUrl = createdFile.data.webViewLink ||
            `https://drive.google.com/file/d/${fileId}/view`;
        const thumbnailUrl = createdFile.data.thumbnailLink ||
            `https://drive.google.com/thumbnail?id=${fileId}&sz=w800`;
        return {
            driveFileId: fileId,
            driveFileUrl,
            thumbnailUrl,
        };
    }
    catch (error) {
        console.error('[Google Drive Upload Error]:', extractDriveErrorDetail(error));
        if (error instanceof appError_1.AppError) {
            throw error;
        }
        throw new appError_1.AppError('Không thể tải ảnh lên Google Drive lúc này. Vui lòng thử lại.', 502);
    }
}
async function deleteScanImageFromDrive(driveFileId) {
    try {
        await google_1.driveClient.files.delete({ fileId: driveFileId });
    }
    catch (error) {
        console.error('[Google Drive Delete Error]', { driveFileId, error });
    }
}
