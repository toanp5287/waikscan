import {
  ArrowClockwise,
  CheckCircle,
  EnvelopeSimple,
  Key,
  WarningCircle,
} from '@phosphor-icons/react';
import { Spinner } from '../common/Spinner';
import { useEmailOtpLogin } from '../../hooks/useEmailOtpLogin';
import { triggerHaptic } from '../../utils/haptic.util';

export function Ios16OtpLoginForm() {
  const {
    step,
    email,
    otp,
    isSubmitting,
    errorMessage,
    infoMessage,
    resendSeconds,
    setEmail,
    setOtp,
    handleSendOtp,
    handleVerifyOtp,
    handleResendOtp,
    handleChangeEmail,
  } = useEmailOtpLogin();

  return (
    <div className="relative z-20 glass-card w-full rounded-[24px] p-4 border border-emerald-accent/25 bg-[#0b1116]/90 flex flex-col gap-3 shadow-2xl shadow-black/40">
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
        <form
          onSubmit={(e) => {
            triggerHaptic(15);
            void handleSendOtp(e);
          }}
          className="flex flex-col gap-3"
        >
          <div className="relative flex items-center">
            <EnvelopeSimple
              className="w-5 h-5 text-emerald-soft/80 absolute left-4 z-30 pointer-events-none"
              weight="duotone"
              aria-hidden="true"
            />
            <input
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              autoCorrect="off"
              required
              disabled={isSubmitting}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Nhập địa chỉ Gmail của bạn..."
              style={{ WebkitUserSelect: 'text', userSelect: 'text' }}
              className="relative z-20 w-full h-12 rounded-2xl bg-white/5 border border-white/15 pl-11 pr-4 text-base text-white placeholder:text-base placeholder:text-white/45 focus:outline-none focus:border-emerald-accent/70 focus:bg-white/[0.08] transition-colors select-text"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting || !email.trim()}
            className="active:scale-95 transition-transform duration-150 ease-out google-cta-shadow min-h-[50px] w-full inline-flex items-center justify-center gap-2.5 rounded-full bg-[#10b981] text-[#052e16] px-6 py-3 text-[15px] font-semibold hover:opacity-95 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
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
        </form>
      ) : (
        <form
          onSubmit={(e) => {
            triggerHaptic(15);
            void handleVerifyOtp(e);
          }}
          className="flex flex-col gap-3"
        >
          <div className="flex items-center justify-between text-[12px] text-white/70 px-1">
            <span className="truncate">{email}</span>
            <button
              type="button"
              onClick={handleChangeEmail}
              disabled={isSubmitting}
              className="text-emerald-soft font-medium shrink-0 ml-2 hover:underline cursor-pointer"
            >
              Đổi email
            </button>
          </div>

          <div className="relative flex items-center">
            <Key
              className="w-5 h-5 text-emerald-soft/80 absolute left-4 z-30 pointer-events-none"
              weight="duotone"
              aria-hidden="true"
            />
            <input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              required
              disabled={isSubmitting}
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              placeholder="Nhập mã 6 số..."
              style={{ WebkitUserSelect: 'text', userSelect: 'text' }}
              className="relative z-20 w-full h-12 rounded-2xl bg-white/5 border border-white/15 pl-11 pr-4 text-base font-mono tracking-[0.35em] text-white placeholder:font-sans placeholder:tracking-normal placeholder:text-base placeholder:text-white/45 focus:outline-none focus:border-emerald-accent/70 focus:bg-white/[0.08] transition-colors select-text"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting || otp.length !== 6}
            className="active:scale-95 transition-transform duration-150 ease-out google-cta-shadow min-h-[50px] w-full inline-flex items-center justify-center gap-2.5 rounded-full bg-[#10b981] text-[#052e16] px-6 py-3 text-[15px] font-semibold hover:opacity-95 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Spinner size="sm" />
                <span>Đang xác thực...</span>
              </>
            ) : (
              <span>Xác nhận &amp; Vào ứng dụng</span>
            )}
          </button>

          <button
            type="button"
            disabled={resendSeconds > 0 || isSubmitting}
            onClick={() => {
              triggerHaptic(10);
              void handleResendOtp();
            }}
            className="inline-flex items-center justify-center gap-1.5 text-[12.5px] font-medium text-emerald-soft disabled:text-white/45 disabled:cursor-not-allowed cursor-pointer py-1"
          >
            <ArrowClockwise className="w-3.5 h-3.5" weight="bold" />
            <span>
              {resendSeconds > 0
                ? `Gửi lại mã sau ${resendSeconds}s`
                : 'Gửi lại mã xác thực'}
            </span>
          </button>
        </form>
      )}
    </div>
  );
}
