import { google } from 'googleapis';
import { env } from './env';

export function createOAuthClient() {
  return new google.auth.OAuth2(
    env.GOOGLE_CLIENT_ID,
    env.GOOGLE_CLIENT_SECRET,
    env.GOOGLE_CALLBACK_URL
  );
}

const driveAuth = new google.auth.OAuth2(
  env.GOOGLE_CLIENT_ID,
  env.GOOGLE_CLIENT_SECRET
);

driveAuth.setCredentials({
  refresh_token: env.GOOGLE_DRIVE_REFRESH_TOKEN,
});

export const driveClient = google.drive({ version: 'v3', auth: driveAuth });