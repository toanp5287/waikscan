import { google } from 'googleapis';
import { env } from './env';

export function createOAuthClient(redirectUri?: string) {
  return new google.auth.OAuth2(
    env.GOOGLE_CLIENT_ID,
    env.GOOGLE_CLIENT_SECRET,
    redirectUri ?? env.GOOGLE_CALLBACK_URL
  );
}

const driveAuth = new google.auth.OAuth2(
  env.GOOGLE_CLIENT_ID,
  env.GOOGLE_CLIENT_SECRET
);

let cachedDriveAccessToken: string | undefined;
let cachedDriveRefreshToken: string = env.GOOGLE_DRIVE_REFRESH_TOKEN.trim();

driveAuth.setCredentials({
  refresh_token: cachedDriveRefreshToken,
});

driveAuth.on('tokens', (tokens) => {
  if (tokens.access_token) {
    cachedDriveAccessToken = tokens.access_token;
  }
  if (tokens.refresh_token) {
    cachedDriveRefreshToken = tokens.refresh_token;
  }
  driveAuth.setCredentials({
    ...(cachedDriveAccessToken ? { access_token: cachedDriveAccessToken } : {}),
    refresh_token: cachedDriveRefreshToken,
  });
});

export const driveClient = google.drive({ version: 'v3', auth: driveAuth });