import { Readable } from 'stream';
import { driveClient } from '../config/google';
import { env } from '../config/env';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/appError';

export interface DriveUploadResult {
  driveFileId: string;
  driveFileUrl: string;
  thumbnailUrl: string;
}

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/heic': 'heic',
};

function sanitizeFolderName(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9._@-]/g, '_');
}

function extractDriveErrorDetail(error: unknown): unknown {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = (error as { response?: { data?: unknown } }).response;
    if (response?.data !== undefined) {
      return response.data;
    }
  }
  return error;
}

export async function ensureUserDriveFolder(userId: string): Promise<string> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      driveFolderId: true,
    },
  });

  if (!user) {
    throw new AppError('Không tìm thấy thông tin người dùng.', 404);
  }

  if (user.driveFolderId) {
    return user.driveFolderId;
  }

  const folderName = sanitizeFolderName(`${user.email}_${user.id}`);

  const searchRes = await driveClient.files.list({
    q: [
      `name = '${folderName.replace(/'/g, "\\'")}'`,
      `'${env.GOOGLE_DRIVE_ROOT_FOLDER_ID}' in parents`,
      `mimeType = 'application/vnd.google-apps.folder'`,
      `trashed = false`,
    ].join(' and '),
    fields: 'files(id, name)',
    spaces: 'drive',
    pageSize: 1,
  });

  let folderId = searchRes.data.files?.[0]?.id ?? null;

  if (!folderId) {
    const created = await driveClient.files.create({
      requestBody: {
        name: folderName,
        mimeType: 'application/vnd.google-apps.folder',
        parents: [env.GOOGLE_DRIVE_ROOT_FOLDER_ID],
      },
      fields: 'id',
    });

    folderId = created.data.id ?? null;
  }

  if (!folderId) {
    throw new AppError(
      'Không thể khởi tạo thư mục lưu trữ trên Google Drive.',
      502
    );
  }

  await prisma.user.update({
    where: { id: userId },
    data: { driveFolderId: folderId },
  });

  return folderId;
}

export async function uploadScanImageToDrive(
  userId: string,
  buffer: Buffer,
  mimeType: string
): Promise<DriveUploadResult> {
  try {
    const folderId = await ensureUserDriveFolder(userId);
    const ext = MIME_TO_EXT[mimeType] ?? 'jpg';
    const fileName = `walkscan_${Date.now()}.${ext}`;

    const createdFile = await driveClient.files.create({
      requestBody: {
        name: fileName,
        parents: [folderId],
      },
      media: {
        mimeType,
        body: Readable.from(buffer),
      },
      fields: 'id, webViewLink, thumbnailLink',
    });

    const fileId = createdFile.data.id;
    if (!fileId) {
      throw new Error('Google Drive không trả về file ID.');
    }

    await driveClient.permissions.create({
      fileId,
      requestBody: {
        role: 'reader',
        type: 'anyone',
      },
    });

    const driveFileUrl =
      createdFile.data.webViewLink ||
      `https://drive.google.com/file/d/${fileId}/view`;
    const thumbnailUrl =
      createdFile.data.thumbnailLink ||
      `https://drive.google.com/thumbnail?id=${fileId}&sz=w800`;

    return {
      driveFileId: fileId,
      driveFileUrl,
      thumbnailUrl,
    };
  } catch (error: unknown) {
    console.error('[Google Drive Upload Error]:', extractDriveErrorDetail(error));
    if (error instanceof AppError) {
      throw error;
    }
    throw new AppError(
      'Không thể tải ảnh lên Google Drive lúc này. Vui lòng thử lại.',
      502
    );
  }
}

export async function deleteScanImageFromDrive(
  driveFileId: string
): Promise<void> {
  try {
    await driveClient.files.delete({ fileId: driveFileId });
  } catch (error: unknown) {
    console.error('[Google Drive Delete Error]', { driveFileId, error });
  }
}
