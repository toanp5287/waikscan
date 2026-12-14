export const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const GOOGLE_CLIENT_ID = (
  (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined) || ''
).trim();

export const TOKEN_STORAGE_KEY = 'walkscan_access_token';
export const PWA_DISMISSED_STORAGE_KEY = 'walkscan_pwa_install_dismissed';

export const IMAGE_CONFIG = {
  MAX_UPLOAD_BYTES: 5 * 1024 * 1024,
  MAX_ORIGINAL_UPLOAD_BYTES: 15 * 1024 * 1024,
  TARGET_COMPRESSED_BYTES: 950 * 1024,
  MAX_DIMENSION_PX: 1280,
  INITIAL_QUALITY: 0.8,
  MIN_QUALITY: 0.45,
  AI_MAX_DIMENSION_PX: 1024,
  AI_QUALITY: 0.82,
  AI_TARGET_BYTES: 180 * 1024,
  AI_MIN_QUALITY: 0.65,
  ORIGINAL_JPEG_QUALITY: 0.92,
  ORIGINAL_TARGET_BYTES: 3 * 1024 * 1024,
  ORIGINAL_HEIC_QUALITY: 0.92,
  ALLOWED_TYPES: [
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/heic',
    'image/heif',
  ] as const,
};

export const ROUTES = {
  HOME: '/',
  SQUADS: '/squads',
  SQUAD_DETAIL: '/squads/:id',
  HISTORY: '/history',
  PROFILE: '/profile',
  LOGIN: '/login',
} as const;

export const QUERY_KEYS = {
  ME: ['auth', 'me'] as const,
  SCANS: ['scans'] as const,
  SQUADS: ['squads'] as const,
  SQUAD_FEED: ['squad-feed'] as const,
  TEAM_CHALLENGES: ['team-challenges'] as const,
  UNREAD_NOTIFICATIONS: ['notifications', 'unread'] as const,
};
