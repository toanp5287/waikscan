export const PENDING_INVITE_STORAGE_KEY = 'walkscan_pending_invite';
const AUTO_JOIN_AFTER_LOGIN_KEY = 'walkscan_auto_join_after_login';

export function buildSquadInviteUrl(inviteCode: string): string {
  const origin =
    typeof window !== 'undefined'
      ? window.location.origin
      : 'https://waikscan.vercel.app';
  return `${origin}/?invite=${encodeURIComponent(inviteCode.trim().toUpperCase())}`;
}

export function getPendingInviteCode(): string | null {
  try {
    const raw = window.localStorage.getItem(PENDING_INVITE_STORAGE_KEY);
    const normalized = raw?.trim().toUpperCase() || '';
    return normalized || null;
  } catch {
    return null;
  }
}

export function setPendingInviteCode(code: string): void {
  const normalized = code.trim().toUpperCase();
  if (!normalized) {
    return;
  }
  try {
    window.localStorage.setItem(PENDING_INVITE_STORAGE_KEY, normalized);
  } catch {
    // Bỏ qua nếu trình duyệt chặn localStorage
  }
}

export function clearPendingInviteCode(): void {
  try {
    window.localStorage.removeItem(PENDING_INVITE_STORAGE_KEY);
    window.sessionStorage.removeItem(AUTO_JOIN_AFTER_LOGIN_KEY);
  } catch {
    // Bỏ qua nếu trình duyệt chặn storage
  }
}

export function markAutoJoinAfterLogin(): void {
  try {
    window.sessionStorage.setItem(AUTO_JOIN_AFTER_LOGIN_KEY, '1');
  } catch {
    // Bỏ qua nếu trình duyệt chặn sessionStorage
  }
}

export function shouldAutoJoinAfterLogin(): boolean {
  try {
    return window.sessionStorage.getItem(AUTO_JOIN_AFTER_LOGIN_KEY) === '1';
  } catch {
    return false;
  }
}

export function captureInviteFromUrl(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }

  const params = new URLSearchParams(window.location.search);
  const rawInvite = params.get('invite');
  if (!rawInvite) {
    return null;
  }

  const normalized = rawInvite.trim().toUpperCase();
  if (normalized) {
    setPendingInviteCode(normalized);
  }

  params.delete('invite');
  const nextQuery = params.toString();
  const nextUrl = `${window.location.pathname}${nextQuery ? `?${nextQuery}` : ''}${window.location.hash}`;
  window.history.replaceState(null, '', nextUrl);

  return normalized || null;
}
