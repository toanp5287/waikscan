"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendOtpEmail = sendOtpEmail;
const nodemailer_1 = __importDefault(require("nodemailer"));
const env_1 = require("../config/env");
const appError_1 = require("../utils/appError");
let cachedTransporter = null;
function getMailTransporter() {
    const user = env_1.env.SMTP_USER.trim();
    const pass = env_1.env.SMTP_PASS.trim();
    if (!user || !pass) {
        throw new appError_1.AppError('Hệ thống gửi email chưa được cấu hình (thiếu SMTP_USER hoặc SMTP_PASS). Vui lòng liên hệ quản trị viên.', 503);
    }
    if (!cachedTransporter) {
        cachedTransporter = nodemailer_1.default.createTransport({
            host: env_1.env.SMTP_HOST,
            port: env_1.env.SMTP_PORT,
            secure: env_1.env.SMTP_SECURE,
            auth: {
                user,
                pass,
            },
        });
    }
    return cachedTransporter;
}
async function sendOtpEmail(recipientEmail, otpCode) {
    const transporter = getMailTransporter();
    const textBody = [
        'Xin chào,',
        '',
        `Mã xác thực đăng nhập WalkScan của bạn là: ${otpCode}`,
        '',
        'Mã có hiệu lực trong 5 phút và chỉ sử dụng được một lần.',
        'Nếu bạn không yêu cầu mã này, vui lòng bỏ qua email này.',
        '',
        '— WalkScan',
    ].join('\n');
    const htmlBody = `
    <div style="background-color:#0b1116;padding:28px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#f8fafc;">
      <div style="max-width:440px;margin:0 auto;background-color:#111a22;border:1px solid rgba(16,185,129,0.28);border-radius:20px;padding:28px 24px;text-align:center;">
        <div style="display:inline-block;padding:4px 12px;border-radius:999px;background-color:rgba(16,185,129,0.15);color:#34d399;font-size:12px;font-weight:600;margin-bottom:12px;">
          WalkScan — Xác thực đăng nhập
        </div>
        <h1 style="margin:0 0 10px;font-size:20px;font-weight:700;color:#ffffff;">
          Mã OTP của bạn
        </h1>
        <p style="margin:0 0 20px;font-size:14px;line-height:1.5;color:#cbd5e1;">
          Nhập mã 6 chữ số dưới đây vào ứng dụng WalkScan để đăng nhập:
        </p>
        <div style="background-color:#0b1116;border:1px solid rgba(16,185,129,0.45);border-radius:14px;padding:16px 20px;margin:0 auto 20px;letter-spacing:8px;font-size:32px;font-weight:700;color:#10b981;font-family:'SFMono-Regular',Consolas,monospace;">
          ${otpCode}
        </div>
        <p style="margin:0;font-size:12px;line-height:1.5;color:#94a3b8;">
          Mã có hiệu lực trong <strong style="color:#e2e8f0;">5 phút</strong> (tối đa 5 lần nhập sai).<br />
          Nếu bạn không yêu cầu đăng nhập, hãy bỏ qua email này.
        </p>
      </div>
    </div>
  `;
    try {
        await transporter.sendMail({
            from: env_1.env.SMTP_FROM,
            to: recipientEmail,
            subject: `[WalkScan] Mã xác thực đăng nhập: ${otpCode}`,
            text: textBody,
            html: htmlBody,
        });
    }
    catch (error) {
        console.error('[SMTP Send OTP Error]', error);
        throw new appError_1.AppError('Không thể gửi email mã xác thực lúc này. Vui lòng thử lại sau ít phút.', 502);
    }
}
