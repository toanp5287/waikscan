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
const HTTP_MAIL_TIMEOUT_MS = 12_000;
const SMTP_TIMEOUT_MS = 8_000;
function buildOtpEmailContent(recipientEmail, otpCode) {
    const text = [
        'Xin chào,',
        '',
        `Mã xác thực đăng nhập WalkScan của bạn là: ${otpCode}`,
        '',
        'Mã có hiệu lực trong 5 phút và chỉ sử dụng được một lần.',
        'Nếu bạn không yêu cầu mã này, vui lòng bỏ qua email này.',
        '',
        '— WalkScan',
    ].join('\n');
    const html = `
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
    return {
        recipientEmail,
        subject: `[WalkScan] Mã xác thực đăng nhập: ${otpCode}`,
        text,
        html,
    };
}
async function sendViaBrevo(content) {
    const apiKey = env_1.env.BREVO_API_KEY.trim();
    const senderEmail = env_1.env.BREVO_SENDER_EMAIL.trim();
    if (!senderEmail) {
        throw new appError_1.AppError('Thiếu BREVO_SENDER_EMAIL (hoặc SMTP_USER) cho dịch vụ gửi email Brevo.', 503);
    }
    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
            accept: 'application/json',
            'content-type': 'application/json',
            'api-key': apiKey,
        },
        body: JSON.stringify({
            sender: {
                name: env_1.env.BREVO_SENDER_NAME.trim() || 'WalkScan',
                email: senderEmail,
            },
            to: [{ email: content.recipientEmail }],
            subject: content.subject,
            textContent: content.text,
            htmlContent: content.html,
        }),
        signal: AbortSignal.timeout(HTTP_MAIL_TIMEOUT_MS),
    });
    if (!response.ok) {
        const errorText = await response.text().catch(() => '');
        console.error('[Brevo Send OTP Error]', response.status, errorText);
        throw new appError_1.AppError('Không thể gửi email mã xác thực qua Brevo. Vui lòng thử lại sau ít phút.', 502);
    }
}
async function sendViaResend(content) {
    const apiKey = env_1.env.RESEND_API_KEY.trim();
    const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            from: env_1.env.RESEND_FROM.trim(),
            to: [content.recipientEmail],
            subject: content.subject,
            text: content.text,
            html: content.html,
        }),
        signal: AbortSignal.timeout(HTTP_MAIL_TIMEOUT_MS),
    });
    if (!response.ok) {
        const errorText = await response.text().catch(() => '');
        console.error('[Resend Send OTP Error]', response.status, errorText);
        throw new appError_1.AppError('Không thể gửi email mã xác thực qua Resend. Vui lòng thử lại sau ít phút.', 502);
    }
}
function getSmtpTransporter() {
    const user = env_1.env.SMTP_USER.trim();
    const pass = env_1.env.SMTP_PASS.trim();
    if (!cachedTransporter) {
        cachedTransporter = nodemailer_1.default.createTransport({
            host: env_1.env.SMTP_HOST,
            port: env_1.env.SMTP_PORT,
            secure: env_1.env.SMTP_SECURE,
            connectionTimeout: SMTP_TIMEOUT_MS,
            greetingTimeout: SMTP_TIMEOUT_MS,
            socketTimeout: SMTP_TIMEOUT_MS,
            auth: {
                user,
                pass,
            },
        });
    }
    return cachedTransporter;
}
async function sendViaSmtp(content) {
    const transporter = getSmtpTransporter();
    try {
        await transporter.sendMail({
            from: env_1.env.SMTP_FROM,
            to: content.recipientEmail,
            subject: content.subject,
            text: content.text,
            html: content.html,
        });
    }
    catch (error) {
        console.error('[SMTP Send OTP Error]', error);
        const code = typeof error === 'object' && error !== null && 'code' in error
            ? String(error.code ?? '')
            : '';
        if (code === 'ETIMEDOUT' || code === 'ESOCKET' || code === 'ECONNREFUSED') {
            throw new appError_1.AppError('Máy chủ bị chặn cổng SMTP (587/465). Vui lòng cấu hình BREVO_API_KEY hoặc RESEND_API_KEY để gửi email qua HTTPS.', 502);
        }
        throw new appError_1.AppError('Không thể gửi email mã xác thực lúc này. Vui lòng thử lại sau ít phút.', 502);
    }
}
async function sendOtpEmail(recipientEmail, otpCode) {
    const content = buildOtpEmailContent(recipientEmail, otpCode);
    if (env_1.env.BREVO_API_KEY.trim()) {
        await sendViaBrevo(content);
        return;
    }
    if (env_1.env.RESEND_API_KEY.trim()) {
        await sendViaResend(content);
        return;
    }
    if (env_1.env.SMTP_USER.trim() && env_1.env.SMTP_PASS.trim()) {
        await sendViaSmtp(content);
        return;
    }
    throw new appError_1.AppError('Hệ thống gửi email chưa được cấu hình (thiếu BREVO_API_KEY, RESEND_API_KEY hoặc SMTP_USER/SMTP_PASS).', 503);
}
