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

const GOOGLE_OAUTH_SCOPES = [
  'https://www.googleapis.com/auth/userinfo.email',
  'https://www.googleapis.com/auth/userinfo.profile',
];

const JWT_EXPIRES_IN = '90d';

function buildAuthUserProfile(user: {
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

export function signUserJwt(userId: string): string {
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

async function exchangeGoogleCodeForSession(
  code: string,
  redirectUri?: string
): Promise<GoogleCallbackResult> {
  const oauthClient = createOAuthClient(redirectUri);
  const { tokens } = await oauthClient.getToken(code);
  oauthClient.setCredentials(tokens);

  let googleId: string | undefined;
  let email: string | undefined;
  let name: string | undefined;
  let avatarUrl: string | null = null;

  if (tokens.id_token) {
    const ticket = await oauthClient.verifyIdToken({
      idToken: tokens.id_token,
      audience: env.GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    googleId = payload?.sub;
    email = payload?.email;
    name = payload?.name;
    avatarUrl = payload?.picture ?? null;
  }

  if (!googleId || !email) {
    const oauth2 = google.oauth2({ version: 'v2', auth: oauthClient });
    const { data: profile } = await oauth2.userinfo.get();
    googleId = profile.id ?? undefined;
    email = profile.email ?? undefined;
    name = profile.name ?? undefined;
    avatarUrl = profile.picture ?? null;
  }

  if (!googleId || !email) {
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
    where: { googleId },
    update: {
      email,
      name: name || email.split('@')[0],
      avatarUrl,
      ...tokenUpdateFields,
    },
    create: {
      googleId,
      email,
      name: name || email.split('@')[0],
      avatarUrl,
      ...tokenUpdateFields,
    },
  });

  const token = signUserJwt(user.id);

  return {
    token,
    user: buildAuthUserProfile(user),
  };
}

export async function handleGoogleCallback(
  code: string
): Promise<GoogleCallbackResult> {
  try {
    return await exchangeGoogleCodeForSession(code);
  } catch (error: unknown) {
    if (error instanceof AppError) {
      throw error;
    }
    console.error('[Google OAuth Callback Error]', error);
    throw new AppError('Đăng nhập Google thất bại. Vui lòng thử lại.', 401);
  }
}

export async function handleGoogleCodeLogin(
  code: string
): Promise<GoogleCallbackResult> {
  try {
    return await exchangeGoogleCodeForSession(code, 'postmessage');
  } catch (error: unknown) {
    if (error instanceof AppError) {
      throw error;
    }
    console.error('[Google Popup Code Login Error]', error);
    throw new AppError('Đăng nhập Google thất bại. Vui lòng thử lại.', 401);
  }
}

export async function handleGoogleGisLogin(input: {
  credential?: string;
  accessToken?: string;
}): Promise<GoogleCallbackResult> {
  try {
    const oauthClient = createOAuthClient();
    let googleId: string | undefined;
    let email: string | undefined;
    let name: string | undefined;
    let avatarUrl: string | null = null;

    if (input.credential) {
      const ticket = await oauthClient.verifyIdToken({
        idToken: input.credential,
        audience: env.GOOGLE_CLIENT_ID,
      });
      const payload = ticket.getPayload();
      googleId = payload?.sub;
      email = payload?.email;
      name = payload?.name;
      avatarUrl = payload?.picture ?? null;
    } else if (input.accessToken) {
      oauthClient.setCredentials({ access_token: input.accessToken });
      const oauth2 = google.oauth2({ version: 'v2', auth: oauthClient });
      const { data: profile } = await oauth2.userinfo.get();
      googleId = profile.id ?? undefined;
      email = profile.email ?? undefined;
      name = profile.name ?? undefined;
      avatarUrl = profile.picture ?? null;
    } else {
      throw new AppError('Thiếu thông tin xác thực Google.', 400);
    }

    if (!googleId || !email) {
      throw new AppError(
        'Không lấy được thông tin tài khoản Google hợp lệ.',
        400
      );
    }

    const user = await prisma.user.upsert({
      where: { googleId },
      update: {
        email,
        name: name || email.split('@')[0],
        avatarUrl,
        ...(input.accessToken ? { googleAccessToken: input.accessToken } : {}),
      },
      create: {
        googleId,
        email,
        name: name || email.split('@')[0],
        avatarUrl,
        ...(input.accessToken ? { googleAccessToken: input.accessToken } : {}),
      },
    });

    const token = signUserJwt(user.id);
    return {
      token,
      user: buildAuthUserProfile(user),
    };
  } catch (error: unknown) {
    if (error instanceof AppError) {
      throw error;
    }
    console.error('[Google GIS Login Error]', error);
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
