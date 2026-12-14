import { useState } from 'react';
import {
  ArrowClockwise,
  CheckCircle,
  ClipboardText,
  EnvelopeSimple,
  WarningCircle,
  X,
} from '@phosphor-icons/react';
import { Spinner } from '../common/Spinner';
import { useEmailOtpLogin } from '../../hooks/useEmailOtpLogin';
import { triggerHaptic } from '../../utils/haptic.util';
import { EmailOnScreenKeyboard } from './EmailOnScreenKeyboard';
import { OtpNumericKeyboard } from './OtpNumericKeyboard';

const OTP_SLOTS = [0, 1, 2, 3, 4, 5] as const;

export function Ios16OtpLoginForm() {
  const {
    step,
    email,
    otp,
    isSubmitting,
    errorMessage,
    infoMessage,
    resendSeconds,
    appendEmailChar,
    appendGmailDomain,
    backspaceEmail,
    clearEmail,
    pasteEmailFromClipboard,
    appendOtpDigit,
    backspaceOtp,
    clearOtp,
    handleSendOtp,
    handleResendOtp,
    handleChangeEmail,
  } = useEmailOtpLogin();

  const [isEmailKeyboardOpen, setIsEmailKeyboardOpen] = useState(true);

  return (
    <div className="relative z-20 glass-card w-full rounded-[24px] p-3.5 border border-emerald-accent/25 bg-[#0b1116]/95 flex flex-col gap-3 shadow-2xl shadow-black/50">
      {errorMessage && (
        <div
          role="alert"
          className="w-full rounded-xl px-3 py-2 bg-red-500/15 border border-red-400/35 flex items-start gap-2 text-[12px] leading-snug text-red-200"
        >
          <WarningCircle
            className="w-4 h-4 text-red-300 shrink-0 mt-0.5"
            weight="fill"
            aria-hidden="true"
          />
          <span>{errorMessage}</span>
        </div>
      )}

      {infoMessage && !errorMessage && (
        <div className="w-full rounded-xl px-3 py-2 bg-emerald-accent/15 border border-emerald-accent/35 flex items-start gap-2 text-[12px] leading-snug text-emerald-soft">
          <CheckCircle
            className="w-4 h-4 text-emerald-accent shrink-0 mt-0.5"
            weight="fill"
            aria-hidden="true"
          />
          <span>{infoMessage}</span>
        </div>
      )}

      {step === 'email' ? (
        <div className="flex flex-col gap-2.5">
          <div
            role="textbox"
            aria-label="Địa chỉ Gmail"
            aria-readonly="true"
            tabIndex={0}
            onClick={() => setIsEmailKeyboardOpen(true)}
            className={`min-h-[50px] w-full rounded-2xl bg-[#0b1116] px-3 py-2 border transition-colors flex items-center gap-2 cursor-pointer ${
              isEmailKeyboardOpen
                ? 'border-[#10b981] shadow-[0_0_0_1px_rgba(16,185,129,0.35)]'
                : 'border-white/15'
            }`}
          >
            <EnvelopeSimple
              className="w-5 h-5 text-emerald-soft/80 shrink-0"
              weight="duotone"
              aria-hidden="true"
            />
            <div className="flex-1 min-w-0 flex items-center overflow-x-auto no-scrollbar">
              {email ? (
                <span className="text-[15px] text-white whitespace-nowrap">
                  {email}
                </span>
              ) : (
                <span className="text-[14px] text-white/40 whitespace-nowrap">
                  Nhập địa chỉ Gmail...
                </span>
              )}
              {isEmailKeyboardOpen && !isSubmitting && (
                <span
                  aria-hidden="true"
                  className="inline-block w-[2px] h-5 bg-[#10b981] ml-0.5 shrink-0 animate-pulse"
                />
              )}
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {email && (
                <button
                  type="button"
                  aria-label="Xóa hết"
                  disabled={isSubmitting}
                  onClick={(e) => {
                    e.stopPropagation();
                    triggerHaptic(10);
                    clearEmail();
                  }}
                  className="h-7 px-2 rounded-lg bg-white/10 text-white/75 text-[11px] font-medium inline-flex items-center gap-0.5 active:scale-95 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" weight="bold" />
                </button>
              )}
              <button
                type="button"
                disabled={isSubmitting}
                onClick={(e) => {
                  e.stopPropagation();
                  triggerHaptic(10);
                  void pasteEmailFromClipboard();
                }}
                className="h-7 px-2.5 rounded-lg bg-emerald-accent/15 border border-emerald-accent/35 text-emerald-soft text-[11.5px] font-semibold inline-flex items-center gap-1 active:scale-95 cursor-pointer"
              >
                <ClipboardText className="w-3.5 h-3.5" weight="duotone" />
                <span>Dán</span>
              </button>
            </div>
          </div>

          <button
            type="button"
            disabled={isSubmitting || !email.trim()}
            onClick={() => {
              triggerHaptic(15);
              void handleSendOtp();
            }}
            className="active:scale-95 transition-transform duration-150 ease-out google-cta-shadow min-h-[48px] w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#10b981] text-[#052e16] px-6 py-3 text-[15px] font-semibold hover:opacity-95 disabled:opacity-55 disabled:cursor-not-allowed cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Spinner size="sm" />
                <span>Đang gửi mã...</span>
              </>
            ) : (
              <span>Gửi mã xác thực</span>
            )}
          </button>

          {isEmailKeyboardOpen && (
            <EmailOnScreenKeyboard
              disabled={isSubmitting}
              onKeyPress={appendEmailChar}
              onGmailShortcut={appendGmailDomain}
              onBackspace={backspaceEmail}
            />
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between text-[12px] text-white/70 px-1">
            <span className="truncate">{email}</span>
            <button
              type="button"
              onClick={handleChangeEmail}
              disabled={isSubmitting}
              className="text-emerald-soft font-semibold shrink-0 ml-2 hover:underline cursor-pointer"
            >
              Đổi email
            </button>
          </div>

          <div
            aria-label="Mã xác thực 6 chữ số"
            className="grid grid-cols-6 gap-2"
          >
            {OTP_SLOTS.map((index) => {
              const digit = otp[index] ?? '';
              const isActiveSlot = !isSubmitting && otp.length === index;
              return (
                <div
                  key={index}
                  className={`h-12 rounded-2xl bg-[#0b1116] border flex items-center justify-center font-mono text-[22px] font-bold text-white transition-colors ${
                    isActiveSlot
                      ? 'border-[#10b981] shadow-[0_0_0_1px_rgba(16,185,129,0.4)]'
                      : digit
                        ? 'border-emerald-accent/50'
                        : 'border-white/15'
                  }`}
                >
                  {digit ||
                    (isActiveSlot ? (
                      <span
                        aria-hidden="true"
                        className="w-[2px] h-6 bg-[#10b981] animate-pulse"
                      />
                    ) : null)}
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between px-1 min-h-[28px]">
            {isSubmitting ? (
              <div className="inline-flex items-center gap-2 text-[12.5px] font-medium text-emerald-soft mx-auto">
                <Spinner size="sm" />
                <span>Đang xác thực mã OTP...</span>
              </div>
            ) : (
              <button
                type="button"
                disabled={resendSeconds > 0}
                onClick={() => {
                  triggerHaptic(10);
                  void handleResendOtp();
                }}
                className="inline-flex items-center justify-center gap-1.5 text-[12.5px] font-medium text-emerald-soft disabled:text-white/45 disabled:cursor-not-allowed cursor-pointer mx-auto"
              >
                <ArrowClockwise className="w-3.5 h-3.5" weight="bold" />
                <span>
                  {resendSeconds > 0
                    ? `Gửi lại mã sau ${resendSeconds}s`
                    : 'Gửi lại mã xác thực'}
                </span>
              </button>
            )}
          </div>

          <OtpNumericKeyboard
            disabled={isSubmitting}
            onDigitPress={appendOtpDigit}
            onBackspace={backspaceOtp}
            onClearAll={clearOtp}
          />
        </div>
      )}
    </div>
  );
}
