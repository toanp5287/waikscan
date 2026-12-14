import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { authApi } from '../api/auth.api';
import { ROUTES } from '../constants/config';
import { useAuth } from './useAuth';

export type OtpLoginStep = 'email' | 'otp';

const RESEND_COOLDOWN_SECONDS = 60;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface UseEmailOtpLoginResult {
  step: OtpLoginStep;
  email: string;
  otp: string;
  isSubmitting: boolean;
  errorMessage: string | null;
  infoMessage: string | null;
  resendSeconds: number;
  setEmail: (value: string) => void;
  setOtp: (value: string) => void;
  handleSendOtp: (event?: FormEvent<HTMLFormElement>) => Promise<void>;
  handleVerifyOtp: (event?: FormEvent<HTMLFormElement>) => Promise<void>;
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

  const setEmail = useCallback((value: string) => {
    setEmailState(value);
    setErrorMessage(null);
  }, []);

  const setOtp = useCallback((value: string) => {
    const digitsOnly = value.replace(/\D/g, '').slice(0, 6);
    setOtpState(digitsOnly);
    setErrorMessage(null);
  }, []);

  const requestOtpForEmail = useCallback(async (rawEmail: string) => {
    const normalized = rawEmail.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(normalized)) {
      setErrorMessage('Vui lòng nhập địa chỉ email hợp lệ.');
      return;
    }

    setErrorMessage(null);
    setInfoMessage(null);
    setIsSubmitting(true);

    try {
      await authApi.sendEmailOtp(normalized);
      setEmailState(normalized);
      setStep('otp');
      setOtpState('');
      setResendSeconds(RESEND_COOLDOWN_SECONDS);
      setInfoMessage(`Đã gửi mã 6 số tới ${normalized}. Kiểm tra hộp thư nhé!`);
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : 'Không thể gửi mã xác thực. Vui lòng thử lại.';
      setErrorMessage(message);
    } finally {
      setIsSubmitting(false);
    }
  }, []);

  const handleSendOtp = useCallback(
    async (event?: FormEvent<HTMLFormElement>) => {
      event?.preventDefault();
      await requestOtpForEmail(email);
    },
    [email, requestOtpForEmail]
  );

  const handleResendOtp = useCallback(async () => {
    if (resendSeconds > 0 || isSubmitting) {
      return;
    }
    await requestOtpForEmail(email);
  }, [email, isSubmitting, requestOtpForEmail, resendSeconds]);

  const handleVerifyOtp = useCallback(
    async (event?: FormEvent<HTMLFormElement>) => {
      event?.preventDefault();
      if (otp.length !== 6) {
        setErrorMessage('Vui lòng nhập đủ 6 chữ số của mã xác thực.');
        return;
      }

      setErrorMessage(null);
      setIsSubmitting(true);

      try {
        await loginWithEmailOtp(email, otp);
        navigate(ROUTES.HOME, { replace: true });
      } catch (error: unknown) {
        const message =
          error instanceof Error
            ? error.message
            : 'Mã xác thực không hợp lệ. Vui lòng thử lại.';
        setErrorMessage(message);
      } finally {
        setIsSubmitting(false);
      }
    },
    [email, loginWithEmailOtp, navigate, otp]
  );

  const handleChangeEmail = useCallback(() => {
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
    setEmail,
    setOtp,
    handleSendOtp,
    handleVerifyOtp,
    handleResendOtp,
    handleChangeEmail,
  };
}
