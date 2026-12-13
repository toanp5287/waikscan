export const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const TOKEN_STORAGE_KEY = 'walkscan_access_token';
export const PWA_DISMISSED_STORAGE_KEY = 'walkscan_pwa_install_dismissed';

export const IMAGE_CONFIG = {
  MAX_UPLOAD_BYTES: 5 * 1024 * 1024,
  TARGET_COMPRESSED_BYTES: 950 * 1024,
  MAX_DIMENSION_PX: 1280,
  INITIAL_QUALITY: 0.8,
  MIN_QUALITY: 0.45,
  ALLOWED_TYPES: [
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/heic',
  ] as const,
};

export const ROUTES = {
  HOME: '/',
  SQUADS: '/squads',
  SQUAD_DETAIL: '/squads/:id',
  HISTORY: '/history',
  PROFILE: '/profile',
  LOGIN: '/login',
  AUTH_CALLBACK: '/auth/callback',
} as const;

export const QUERY_KEYS = {
  ME: ['auth', 'me'] as const,
  SCANS: ['scans'] as const,
  SQUADS: ['squads'] as const,
  SQUAD_FEED: ['squad-feed'] as const,
};
