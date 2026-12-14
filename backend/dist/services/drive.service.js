"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ensureUserDriveFolder = ensureUserDriveFolder;
exports.uploadScanImageToDrive = uploadScanImageToDrive;
exports.getDriveImageStream = getDriveImageStream;
exports.deleteScanImageFromDrive = deleteScanImageFromDrive;
const stream_1 = require("stream");
const google_1 = require("../config/google");
const env_1 = require("../config/env");
const prisma_1 = require("../config/prisma");
const appError_1 = require("../utils/appError");
const DRIVE_FILE_ID_REGEX = /^[a-zA-Z0-9_-]{10,128}$/;
const MIME_TO_EXT = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/heic': 'heic',
    'image/heif': 'heif',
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
    return error instanceof Error ? error.message : error;
}
function extractDriveStatusCode(error) {
    if (typeof error === 'object' && error !== null) {
        if ('code' in error &&
            typeof error.code === 'number') {
            return error.code;
        }
        if ('response' in error) {
            const status = error.response
                ?.status;
            if (typeof status === 'number') {
                return status;
            }
        }
    }
    return null;
}
function isInvalidGrantError(error) {
    const detail = extractDriveErrorDetail(error);
    const serialized = typeof detail === 'string'
        ? detail
        : JSON.stringify(detail ?? '').toLowerCase();
    const message = error instanceof Error ? error.message.toLowerCase() : '';
    return (serialized.toLowerCase().includes('invalid_grant') ||
        message.includes('invalid_grant') ||
        serialized.toLowerCase().includes('token has been expired or revoked'));
}
async function ensureUserDriveFolder(userId, forceRefresh = false) {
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
    if (user.driveFolderId && !forceRefresh) {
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
        supportsAllDrives: true,
        includeItemsFromAllDrives: true,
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
            supportsAllDrives: true,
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
async function createFileInDriveFolder(folderId, fileName, buffer, mimeType) {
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
        supportsAllDrives: true,
    });
    const fileId = createdFile.data.id;
    if (!fileId) {
        throw new Error('Google Drive không trả về file ID.');
    }
    try {
        await google_1.driveClient.permissions.create({
            fileId,
            requestBody: {
                role: 'reader',
                type: 'anyone',
            },
            supportsAllDrives: true,
        });
    }
    catch (permError) {
        console.warn('[Google Drive Permission Warning]:', extractDriveErrorDetail(permError));
    }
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
async function uploadScanImageToDrive(userId, buffer, mimeType) {
    const ext = MIME_TO_EXT[mimeType] ?? 'jpg';
    const fileName = `walkscan_${Date.now()}.${ext}`;
    try {
        const folderId = await ensureUserDriveFolder(userId);
        try {
            return await createFileInDriveFolder(folderId, fileName, buffer, mimeType);
        }
        catch (uploadError) {
            // Nếu thư mục đã lưu trong DB bị xóa hoặc không còn tồn tại (404), tự tạo lại thư mục và thử upload lại 1 lần
            if (extractDriveStatusCode(uploadError) === 404) {
                console.warn('[Google Drive] Thư mục cũ không tồn tại (404), đang tạo lại thư mục cho user:', userId);
                const refreshedFolderId = await ensureUserDriveFolder(userId, true);
                return await createFileInDriveFolder(refreshedFolderId, fileName, buffer, mimeType);
            }
            throw uploadError;
        }
    }
    catch (error) {
        console.error('[Google Drive Upload Error]:', extractDriveErrorDetail(error));
        if (isInvalidGrantError(error)) {
            throw new appError_1.AppError('Phiên kết nối Google Drive đã hết hạn hoặc bị thu hồi. Vui lòng đăng nhập lại Google hoặc cấp mới Google Drive token.', 502, 'DRIVE_AUTH_EXPIRED');
        }
        if (error instanceof appError_1.AppError) {
            throw error;
        }
        throw new appError_1.AppError('Không thể tải ảnh lên Google Drive lúc này. Vui lòng thử lại.', 502);
    }
}
async function getDriveImageStream(fileId) {
    const normalizedId = fileId.trim();
    if (!DRIVE_FILE_ID_REGEX.test(normalizedId)) {
        throw new appError_1.AppError('Mã ảnh Google Drive không hợp lệ.', 400);
    }
    try {
        const response = await google_1.driveClient.files.get({
            fileId: normalizedId,
            alt: 'media',
            supportsAllDrives: true,
        }, {
            responseType: 'stream',
        });
        const rawContentType = typeof response.headers?.['content-type'] === 'string'
            ? response.headers['content-type']
            : '';
        const contentType = rawContentType && rawContentType.startsWith('image/')
            ? rawContentType
            : 'image/jpeg';
        return {
            stream: response.data,
            contentType,
        };
    }
    catch (error) {
        const statusCode = extractDriveStatusCode(error);
        if (statusCode === 404) {
            throw new appError_1.AppError('Không tìm thấy ảnh trên Google Drive.', 404);
        }
        console.error('[Google Drive Proxy Error]', {
            fileId: normalizedId,
            detail: extractDriveErrorDetail(error),
        });
        throw new appError_1.AppError('Không thể tải ảnh từ Google Drive lúc này. Vui lòng thử lại.', 502);
    }
}
async function deleteScanImageFromDrive(driveFileId) {
    if (!driveFileId)
        return;
    try {
        await google_1.driveClient.files.delete({
            fileId: driveFileId,
            supportsAllDrives: true,
        });
    }
    catch (error) {
        console.error('[Google Drive Delete Error]', {
            driveFileId,
            detail: extractDriveErrorDetail(error),
        });
    }
}
