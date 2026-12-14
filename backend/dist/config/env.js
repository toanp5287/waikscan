"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.env = void 0;
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
function requireEnv(key) {
    const value = process.env[key];
    if (!value) {
        throw new Error(`Thiếu biến môi trường bắt buộc: ${key}`);
    }
    return value;
}
exports.env = {
    PORT: Number(process.env.PORT) || 5000,
    NODE_ENV: process.env.NODE_ENV || 'development',
    FRONTEND_URL: process.env.FRONTEND_URL || 'http://localhost:5173',
    JWT_SECRET: requireEnv('JWT_SECRET'),
    DATABASE_URL: requireEnv('DATABASE_URL'),
    GOOGLE_CLIENT_ID: requireEnv('GOOGLE_CLIENT_ID'),
    GOOGLE_CLIENT_SECRET: requireEnv('GOOGLE_CLIENT_SECRET'),
    GOOGLE_CALLBACK_URL: process.env.GOOGLE_CALLBACK_URL || '',
    GOOGLE_DRIVE_REFRESH_TOKEN: requireEnv('GOOGLE_DRIVE_REFRESH_TOKEN'),
    GOOGLE_DRIVE_ROOT_FOLDER_ID: requireEnv('GOOGLE_DRIVE_ROOT_FOLDER_ID'),
    GEMINI_API_KEY: requireEnv('GEMINI_API_KEY'),
    GEMINI_MODEL: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
    VAPID_PUBLIC_KEY: process.env.VAPID_PUBLIC_KEY || '',
    VAPID_PRIVATE_KEY: process.env.VAPID_PRIVATE_KEY || '',
    VAPID_SUBJECT: process.env.VAPID_SUBJECT || 'mailto:admin@walkscan.app',
    CRON_SECRET: process.env.CRON_SECRET || '',
};
