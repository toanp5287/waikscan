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

export interface DriveImageStreamResult {
  stream: Readable;
  contentType: string;
}

const DRIVE_FILE_ID_REGEX = /^[a-zA-Z0-9_-]{10,128}$/;

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/heic': 'heic',
  'image/heif': 'heif',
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
  return error instanceof Error ? error.message : error;
}

function extractDriveStatusCode(error: unknown): number | null {
  if (typeof error === 'object' && error !== null) {
    if (
      'code' in error &&
      typeof (error as { code?: unknown }).code === 'number'
    ) {
      return (error as { code: number }).code;
    }
    if ('response' in error) {
      const status = (error as { response?: { status?: unknown } }).response
        ?.status;
      if (typeof status === 'number') {
        return status;
      }
    }
  }
  return null;
}

function isInvalidGrantError(error: unknown): boolean {
  const detail = extractDriveErrorDetail(error);
  const serialized =
    typeof detail === 'string'
      ? detail
      : JSON.stringify(detail ?? '').toLowerCase();
  const message =
    error instanceof Error ? error.message.toLowerCase() : '';

  return (
    serialized.toLowerCase().includes('invalid_grant') ||
    message.includes('invalid_grant') ||
    serialized.toLowerCase().includes('token has been expired or revoked')
  );
}

export async function ensureUserDriveFolder(
  userId: string,
  forceRefresh = false
): Promise<string> {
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

  if (user.driveFolderId && !forceRefresh) {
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
    supportsAllDrives: true,
    includeItemsFromAllDrives: true,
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
      supportsAllDrives: true,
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

async function createFileInDriveFolder(
  folderId: string,
  fileName: string,
  buffer: Buffer,
  mimeType: string
): Promise<DriveUploadResult> {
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
    supportsAllDrives: true,
  });

  const fileId = createdFile.data.id;
  if (!fileId) {
    throw new Error('Google Drive không trả về file ID.');
  }

  try {
    await driveClient.permissions.create({
      fileId,
      requestBody: {
        role: 'reader',
        type: 'anyone',
      },
      supportsAllDrives: true,
    });
  } catch (permError: unknown) {
    console.warn(
      '[Google Drive Permission Warning]:',
      extractDriveErrorDetail(permError)
    );
  }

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
}

export async function uploadScanImageToDrive(
  userId: string,
  buffer: Buffer,
  mimeType: string
): Promise<DriveUploadResult> {
  const ext = MIME_TO_EXT[mimeType] ?? 'jpg';
  const fileName = `walkscan_${Date.now()}.${ext}`;

  try {
    const folderId = await ensureUserDriveFolder(userId);
    try {
      return await createFileInDriveFolder(folderId, fileName, buffer, mimeType);
    } catch (uploadError: unknown) {
      // Nếu thư mục đã lưu trong DB bị xóa hoặc không còn tồn tại (404), tự tạo lại thư mục và thử upload lại 1 lần
      if (extractDriveStatusCode(uploadError) === 404) {
        console.warn(
          '[Google Drive] Thư mục cũ không tồn tại (404), đang tạo lại thư mục cho user:',
          userId
        );
        const refreshedFolderId = await ensureUserDriveFolder(userId, true);
        return await createFileInDriveFolder(
          refreshedFolderId,
          fileName,
          buffer,
          mimeType
        );
      }
      throw uploadError;
    }
  } catch (error: unknown) {
    console.error('[Google Drive Upload Error]:', extractDriveErrorDetail(error));

    if (isInvalidGrantError(error)) {
      throw new AppError(
        'Phiên kết nối Google Drive đã hết hạn hoặc bị thu hồi. Vui lòng đăng nhập lại Google hoặc cấp mới Google Drive token.',
        502,
        'DRIVE_AUTH_EXPIRED'
      );
    }

    if (error instanceof AppError) {
      throw error;
    }

    throw new AppError(
      'Không thể tải ảnh lên Google Drive lúc này. Vui lòng thử lại.',
      502
    );
  }
}

export async function getDriveImageStream(
  fileId: string
): Promise<DriveImageStreamResult> {
  const normalizedId = fileId.trim();
  if (!DRIVE_FILE_ID_REGEX.test(normalizedId)) {
    throw new AppError('Mã ảnh Google Drive không hợp lệ.', 400);
  }

  try {
    const response = await driveClient.files.get(
      {
        fileId: normalizedId,
        alt: 'media',
        supportsAllDrives: true,
      },
      {
        responseType: 'stream',
      }
    );

    const rawContentType =
      typeof response.headers?.['content-type'] === 'string'
        ? response.headers['content-type']
        : '';
    const contentType =
      rawContentType && rawContentType.startsWith('image/')
        ? rawContentType
        : 'image/jpeg';

    return {
      stream: response.data as Readable,
      contentType,
    };
  } catch (error: unknown) {
    const statusCode = extractDriveStatusCode(error);
    if (statusCode === 404) {
      throw new AppError('Không tìm thấy ảnh trên Google Drive.', 404);
    }

    console.error('[Google Drive Proxy Error]', {
      fileId: normalizedId,
      detail: extractDriveErrorDetail(error),
    });

    throw new AppError(
      'Không thể tải ảnh từ Google Drive lúc này. Vui lòng thử lại.',
      502
    );
  }
}

export async function deleteScanImageFromDrive(
  driveFileId: string
): Promise<void> {
  if (!driveFileId) return;
  try {
    await driveClient.files.delete({
      fileId: driveFileId,
      supportsAllDrives: true,
    });
  } catch (error: unknown) {
    console.error('[Google Drive Delete Error]', {
      driveFileId,
      detail: extractDriveErrorDetail(error),
    });
  }
}
