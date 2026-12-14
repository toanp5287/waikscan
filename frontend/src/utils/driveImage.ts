import { API_BASE_URL } from '../constants/config';

const RAW_DRIVE_ID_PATTERN = /^[a-zA-Z0-9_-]{15,128}$/;

export function extractDriveFileId(urlOrId?: string | null): string | null {
  if (!urlOrId) {
    return null;
  }

  const trimmed = urlOrId.trim();
  if (!trimmed) {
    return null;
  }

  if (trimmed.startsWith('blob:') || trimmed.startsWith('data:')) {
    return null;
  }

  if (RAW_DRIVE_ID_PATTERN.test(trimmed)) {
    return trimmed;
  }

  const proxyMatch = trimmed.match(/\/drive\/image\/([a-zA-Z0-9_-]{10,128})/i);
  if (proxyMatch?.[1]) {
    return proxyMatch[1];
  }

  const filePathMatch = trimmed.match(/\/file\/d\/([a-zA-Z0-9_-]{10,128})/i);
  if (filePathMatch?.[1]) {
    return filePathMatch[1];
  }

  const googleUserContentMatch = trimmed.match(
    /googleusercontent\.com\/d\/([a-zA-Z0-9_-]{10,128})/i
  );
  if (googleUserContentMatch?.[1]) {
    return googleUserContentMatch[1];
  }

  try {
    const parsed = new URL(trimmed);
    const idParam = parsed.searchParams.get('id');
    if (idParam && /^[a-zA-Z0-9_-]{10,128}$/.test(idParam)) {
      return idParam;
    }
  } catch {
    // Không phải URL hợp lệ, thử regex query id
    const queryMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]{10,128})/i);
    if (queryMatch?.[1]) {
      return queryMatch[1];
    }
  }

  return null;
}

export function buildDriveProxyUrl(fileId: string): string {
  const normalizedBase = API_BASE_URL.replace(/\/+$/, '');
  return `${normalizedBase}/drive/image/${encodeURIComponent(fileId)}`;
}

export function buildDriveThumbnailFallbackUrl(
  fileId: string,
  size: 'w600' | 'w1000' | 'w1600' = 'w1000'
): string {
  return `https://drive.google.com/thumbnail?id=${encodeURIComponent(fileId)}&sz=${size}`;
}

export function getDisplayImageUrl(
  urlOrId?: string | null,
  explicitFileId?: string | null
): string {
  const rawSrc = urlOrId?.trim() || '';
  if (rawSrc.startsWith('blob:') || rawSrc.startsWith('data:')) {
    return rawSrc;
  }

  const resolvedFileId =
    explicitFileId?.trim() || extractDriveFileId(rawSrc);

  if (resolvedFileId) {
    return buildDriveProxyUrl(resolvedFileId);
  }

  return rawSrc;
}
