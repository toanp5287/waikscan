import type { AuthUserProfile, GoogleLoginResult } from './auth.service';

interface BridgeSessionEntry {
  token: string;
  user: AuthUserProfile;
  expiresAt: number;
}

export type BridgeStatusResult =
  | {
      status: 'completed';
      token: string;
      user: AuthUserProfile;
    }
  | {
      status: 'pending';
    };

const BRIDGE_SESSION_TTL_MS = 10 * 60 * 1000;
const CLEANUP_INTERVAL_MS = 2 * 60 * 1000;

const bridgeSessions = new Map<string, BridgeSessionEntry>();

function pruneExpiredBridgeSessions(): void {
  const now = Date.now();
  for (const [sessionId, entry] of bridgeSessions.entries()) {
    if (entry.expiresAt <= now) {
      bridgeSessions.delete(sessionId);
    }
  }
}

const cleanupTimer = setInterval(
  pruneExpiredBridgeSessions,
  CLEANUP_INTERVAL_MS
);
cleanupTimer.unref();

export function saveBridgeSession(
  sessionId: string,
  result: GoogleLoginResult
): void {
  pruneExpiredBridgeSessions();
  const normalizedId = sessionId.trim();
  if (!normalizedId) {
    return;
  }

  bridgeSessions.set(normalizedId, {
    token: result.token,
    user: result.user,
    expiresAt: Date.now() + BRIDGE_SESSION_TTL_MS,
  });
}

export function consumeBridgeSession(sessionId: string): BridgeStatusResult {
  pruneExpiredBridgeSessions();
  const normalizedId = sessionId.trim();
  if (!normalizedId) {
    return { status: 'pending' };
  }

  const entry = bridgeSessions.get(normalizedId);
  if (!entry) {
    return { status: 'pending' };
  }

  bridgeSessions.delete(normalizedId);

  if (entry.expiresAt <= Date.now()) {
    return { status: 'pending' };
  }

  return {
    status: 'completed',
    token: entry.token,
    user: entry.user,
  };
}
