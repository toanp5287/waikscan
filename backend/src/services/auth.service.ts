import { google } from 'googleapis';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { createOAuthClient } from '../config/google';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/appError';
import { computeStreakState, PersonalStreakInfo } from './streak.service';

export interface AuthUserProfile {
  id: string;
  googleId: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  driveFolderId: string | null;
  currentStreak: number;
  longestStreak: number;
  lastScanDate: string | null;
  createdAt: Date;
  updatedAt: Date;
  streak: PersonalStreakInfo;
}

export interface GoogleCallbackResult {
  token: string;
  user: AuthUserProfile;
}

const JWT_EXPIRES_IN = '90d';

const GOOGLE_OAUTH_SCOPES = [
  'https://www.googleapis.com/auth/userinfo.email',
  'https://www.googleapis.com/auth/userinfo.profile',
];

function buildAuthProfile(user: {
  id: string;
  googleId: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  driveFolderId: string | null;
  currentStreak: number;
  longestStreak: number;
  lastScanDate: string | null;
  createdAt: Date;
  updatedAt: Date;
}): AuthUserProfile {
  const streak = computeStreakState(
    user.currentStreak,
    user.longestStreak,
    user.lastScanDate
  );

  return {
    id: user.id,
    googleId: user.googleId,
    email: user.email,
    name: user.name,
    avatarUrl: user.avatarUrl,
    driveFolderId: user.driveFolderId,
    currentStreak: streak.currentStreak,
    longestStreak: streak.longestStreak,
    lastScanDate: user.lastScanDate,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
    streak,
  };
}

function issueUserJwt(userId: string): string {
  return jwt.sign({ userId }, env.JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN,
  });
}

export function getGoogleAuthUrl(state?: string): string {
  const oauthClient = createOAuthClient();
  return oauthClient.generateAuthUrl({
    access_type: 'offline',
    prompt: 'consent',
    scope: GOOGLE_OAUTH_SCOPES,
    ...(state ? { state } : {}),
  });
}

export async function handleGoogleCallback(
  code: string,
  redirectUriOverride?: string
): Promise<GoogleCallbackResult> {
  try {
    const oauthClient = createOAuthClient();
    const { tokens } = redirectUriOverride
      ? await oauthClient.getToken({ code, redirect_uri: redirectUriOverride })
      : await oauthClient.getToken(code);
    oauthClient.setCredentials(tokens);

    const oauth2 = google.oauth2({ version: 'v2', auth: oauthClient });
    const { data: profile } = await oauth2.userinfo.get();

    if (!profile.id || !profile.email) {
      throw new AppError(
        'Không lấy được thông tin tài khoản Google hợp lệ.',
        400
      );
    }

    const tokenUpdateFields: {
      googleAccessToken?: string;
      googleRefreshToken?: string;
    } = {};
    if (tokens.access_token) {
      tokenUpdateFields.googleAccessToken = tokens.access_token;
    }
    if (tokens.refresh_token) {
      tokenUpdateFields.googleRefreshToken = tokens.refresh_token;
    }

    const user = await prisma.user.upsert({
      where: { googleId: profile.id },
      update: {
        email: profile.email,
        name: profile.name || profile.email.split('@')[0],
        avatarUrl: profile.picture ?? null,
        ...tokenUpdateFields,
      },
      create: {
        googleId: profile.id,
        email: profile.email,
        name: profile.name || profile.email.split('@')[0],
        avatarUrl: profile.picture ?? null,
        ...tokenUpdateFields,
      },
    });

    const token = issueUserJwt(user.id);

    return {
      token,
      user: buildAuthProfile(user),
    };
  } catch (error: unknown) {
    if (error instanceof AppError) {
      throw error;
    }
    console.error('[Google OAuth Callback Error]', error);
    throw new AppError('Đăng nhập Google thất bại. Vui lòng thử lại.', 401);
  }
}

export async function handleGoogleCredentialLogin(
  idToken: string
): Promise<GoogleCallbackResult> {
  try {
    const oauthClient = createOAuthClient();
    const ticket = await oauthClient.verifyIdToken({
      idToken,
      audience: env.GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();

    if (!payload?.sub || !payload.email) {
      throw new AppError(
        'Không xác thực được thông tin tài khoản Google.',
        401
      );
    }

    const user = await prisma.user.upsert({
      where: { googleId: payload.sub },
      update: {
        email: payload.email,
        name: payload.name || payload.email.split('@')[0],
        avatarUrl: payload.picture ?? null,
      },
      create: {
        googleId: payload.sub,
        email: payload.email,
        name: payload.name || payload.email.split('@')[0],
        avatarUrl: payload.picture ?? null,
      },
    });

    const token = issueUserJwt(user.id);

    return {
      token,
      user: buildAuthProfile(user),
    };
  } catch (error: unknown) {
    if (error instanceof AppError) {
      throw error;
    }
    console.error('[Google Credential Login Error]', error);
    throw new AppError('Đăng nhập Google thất bại. Vui lòng thử lại.', 401);
  }
}

export async function getCurrentUser(userId: string): Promise<AuthUserProfile> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw new AppError('Không tìm thấy tài khoản người dùng.', 404);
  }

  const streak = computeStreakState(
    user.currentStreak,
    user.longestStreak,
    user.lastScanDate
  );

  return {
    id: user.id,
    googleId: user.googleId,
    email: user.email,
    name: user.name,
    avatarUrl: user.avatarUrl,
    driveFolderId: user.driveFolderId,
    currentStreak: streak.currentStreak,
    longestStreak: streak.longestStreak,
    lastScanDate: user.lastScanDate,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
    streak,
  };
}
