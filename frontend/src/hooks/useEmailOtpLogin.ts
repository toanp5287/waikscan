import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authApi } from '../api/auth.api';
import { ROUTES } from '../constants/config';
import { useAuth } from './useAuth';

export type OtpLoginStep = 'email' | 'otp';

const RESEND_COOLDOWN_SECONDS = 60;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_EMAIL_LENGTH = 80;

export interface UseEmailOtpLoginResult {
  step: OtpLoginStep;
  email: string;
  otp: string;
  isSubmitting: boolean;
  errorMessage: string | null;
  infoMessage: string | null;
  resendSeconds: number;
  appendEmailChar: (char: string) => void;
  appendGmailDomain: () => void;
  backspaceEmail: () => void;
  clearEmail: () => void;
  pasteEmailFromClipboard: () => Promise<void>;
  appendOtpDigit: (digit: string) => void;
  backspaceOtp: () => void;
  clearOtp: () => void;
  handleSendOtp: () => Promise<void>;
  handleVerifyOtp: () => Promise<void>;
  handleResendOtp: () => Promise<void>;
  handleChangeEmail: () => void;
}

export function useEmailOtpLogin(): UseEmailOtpLoginResult {
  const navigate = useNavigate();
  const { loginWithEmailOtp } = useAuth();

  const [step, setStep] = useState<OtpLoginStep>('email');
  const [email, setEmailState] = useState('');
  const [otp, setOtpState] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [resendSeconds, setResendSeconds] = useState(0);

  const submittingRef = useRef(false);

  useEffect(() => {
    if (resendSeconds <= 0) {
      return;
    }

    const timer = window.setInterval(() => {
      setResendSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);

    return () => {
      window.clearInterval(timer);
    };
  }, [resendSeconds]);

  const appendEmailChar = useCallback((char: string) => {
    setErrorMessage(null);
    setEmailState((prev) => {
      if (prev.length >= MAX_EMAIL_LENGTH) {
        return prev;
      }
      return prev + char.toLowerCase();
    });
  }, []);

  const appendGmailDomain = useCallback(() => {
    setErrorMessage(null);
    setEmailState((prev) => {
      const trimmed = prev.trim().toLowerCase();
      if (!trimmed || trimmed.endsWith('@gmail.com')) {
        return trimmed;
      }
      const atIndex = trimmed.indexOf('@');
      if (atIndex >= 0) {
        const localPart = trimmed.slice(0, atIndex);
        return localPart ? `${localPart}@gmail.com` : trimmed;
      }
      return `${trimmed}@gmail.com`.slice(0, MAX_EMAIL_LENGTH);
    });
  }, []);

  const backspaceEmail = useCallback(() => {
    setErrorMessage(null);
    setEmailState((prev) => prev.slice(0, -1));
  }, []);

  const clearEmail = useCallback(() => {
    setErrorMessage(null);
    setEmailState('');
  }, []);

  const pasteEmailFromClipboard = useCallback(async () => {
    setErrorMessage(null);
    if (!navigator.clipboard?.readText) {
      setErrorMessage(
        'Trình duyệt không hỗ trợ đọc bộ nhớ tạm. Hãy nhập trực tiếp bằng bàn phím bên dưới.'
      );
      return;
    }

    try {
      const rawText = await navigator.clipboard.readText();
      const sanitized = rawText.replace(/\s+/g, '').toLowerCase().slice(0, MAX_EMAIL_LENGTH);
      if (!sanitized) {
        setErrorMessage('Bộ nhớ tạm đang trống.');
        return;
      }
      setEmailState(sanitized);
    } catch {
      setErrorMessage(
        'Không thể dán từ bộ nhớ tạm. Hãy nhập trực tiếp bằng bàn phím bên dưới.'
      );
    }
  }, []);

  const requestOtpForEmail = useCallback(async (rawEmail: string) => {
    if (submittingRef.current) {
      return;
    }

    const normalized = rawEmail.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(normalized)) {
      setErrorMessage('Vui lòng nhập địa chỉ email hợp lệ.');
      return;
    }

    setErrorMessage(null);
    setInfoMessage(null);
    submittingRef.current = true;
    setIsSubmitting(true);

    try {
      await authApi.sendEmailOtp(normalized);
      setEmailState(normalized);
      setStep('otp');
      setOtpState('');
      setResendSeconds(RESEND_COOLDOWN_SECONDS);
      setInfoMessage(`Đã gửi mã 6 số tới ${normalized}.`);
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : 'Không thể gửi mã xác thực. Vui lòng thử lại.';
      setErrorMessage(message);
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }, []);

  const verifyOtpCode = useCallback(
    async (targetEmail: string, code: string) => {
      if (submittingRef.current) {
        return;
      }
      if (code.length !== 6) {
        setErrorMessage('Vui lòng nhập đủ 6 chữ số của mã xác thực.');
        return;
      }

      setErrorMessage(null);
      submittingRef.current = true;
      setIsSubmitting(true);

      try {
        await loginWithEmailOtp(targetEmail, code);
        navigate(ROUTES.HOME, { replace: true });
      } catch (error: unknown) {
        const message =
          error instanceof Error
            ? error.message
            : 'Mã xác thực không hợp lệ. Vui lòng thử lại.';
        setErrorMessage(message);
      } finally {
        submittingRef.current = false;
        setIsSubmitting(false);
      }
    },
    [loginWithEmailOtp, navigate]
  );

  const appendOtpDigit = useCallback(
    (digit: string) => {
      if (submittingRef.current || !/^\d$/.test(digit)) {
        return;
      }

      setErrorMessage(null);
      setOtpState((prev) => {
        if (prev.length >= 6) {
          return prev;
        }
        const nextOtp = prev + digit;
        if (nextOtp.length === 6) {
          void verifyOtpCode(email, nextOtp);
        }
        return nextOtp;
      });
    },
    [email, verifyOtpCode]
  );

  const backspaceOtp = useCallback(() => {
    if (submittingRef.current) {
      return;
    }
    setErrorMessage(null);
    setOtpState((prev) => prev.slice(0, -1));
  }, []);

  const clearOtp = useCallback(() => {
    if (submittingRef.current) {
      return;
    }
    setErrorMessage(null);
    setOtpState('');
  }, []);

  const handleSendOtp = useCallback(async () => {
    await requestOtpForEmail(email);
  }, [email, requestOtpForEmail]);

  const handleResendOtp = useCallback(async () => {
    if (resendSeconds > 0 || submittingRef.current) {
      return;
    }
    await requestOtpForEmail(email);
  }, [email, requestOtpForEmail, resendSeconds]);

  const handleVerifyOtp = useCallback(async () => {
    await verifyOtpCode(email, otp);
  }, [email, otp, verifyOtpCode]);

  const handleChangeEmail = useCallback(() => {
    if (submittingRef.current) {
      return;
    }
    setStep('email');
    setOtpState('');
    setErrorMessage(null);
    setInfoMessage(null);
  }, []);

  return {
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
    handleVerifyOtp,
    handleResendOtp,
    handleChangeEmail,
  };
}
