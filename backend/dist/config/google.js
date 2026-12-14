"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.driveClient = void 0;
exports.createOAuthClient = createOAuthClient;
const googleapis_1 = require("googleapis");
const env_1 = require("./env");
function createOAuthClient(redirectUri) {
    return new googleapis_1.google.auth.OAuth2(env_1.env.GOOGLE_CLIENT_ID, env_1.env.GOOGLE_CLIENT_SECRET, redirectUri ?? env_1.env.GOOGLE_CALLBACK_URL);
}
const driveAuth = new googleapis_1.google.auth.OAuth2(env_1.env.GOOGLE_CLIENT_ID, env_1.env.GOOGLE_CLIENT_SECRET);
let cachedDriveAccessToken;
let cachedDriveRefreshToken = env_1.env.GOOGLE_DRIVE_REFRESH_TOKEN.trim();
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
exports.driveClient = googleapis_1.google.drive({ version: 'v3', auth: driveAuth });
