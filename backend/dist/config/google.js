"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.driveClient = void 0;
exports.createOAuthClient = createOAuthClient;
const googleapis_1 = require("googleapis");
const env_1 = require("./env");
function createOAuthClient() {
    return new googleapis_1.google.auth.OAuth2(env_1.env.GOOGLE_CLIENT_ID, env_1.env.GOOGLE_CLIENT_SECRET, env_1.env.GOOGLE_CALLBACK_URL);
}
const driveAuth = new googleapis_1.google.auth.OAuth2(env_1.env.GOOGLE_CLIENT_ID, env_1.env.GOOGLE_CLIENT_SECRET);
driveAuth.setCredentials({
    refresh_token: env_1.env.GOOGLE_DRIVE_REFRESH_TOKEN,
});
exports.driveClient = googleapis_1.google.drive({ version: 'v3', auth: driveAuth });
