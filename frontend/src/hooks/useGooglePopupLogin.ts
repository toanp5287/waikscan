import { useCallback, useState } from 'react';
import { useGoogleLogin } from '@react-oauth/google';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '../constants/config';
import { useAuth } from './useAuth';

const GOOGLE_DRIVE_FILE_SCOPE = 'https://www.googleapis.com/auth/drive.file';
const GOOGLE_CLIENT_ID = (
  (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined) || ''
).trim();

export interface UseGooglePopupLoginResult {
  startGoogleLogin: () => void;
  isSigningIn: boolean;
  errorMessage: string | null;
  clearError: () => void;
}

export function useGooglePopupLogin(): UseGooglePopupLoginResult {
  const navigate = useNavigate();
  const { loginWithGoogleCode } = useAuth();
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const triggerGoogleLogin = useGoogleLogin({
    flow: 'auth-code',
    ux_mode: 'popup',
    scope: GOOGLE_DRIVE_FILE_SCOPE,
    onSuccess: (codeResponse) => {
      if (!codeResponse.code) {
        setErrorMessage('Không nhận được mã xác thực từ Google.');
        return;
      }

      setErrorMessage(null);
      setIsSigningIn(true);

      void loginWithGoogleCode(codeResponse.code)
        .then(() => {
          navigate(ROUTES.HOME, { replace: true });
        })
        .catch((error: unknown) => {
          const message =
            error instanceof Error
              ? error.message
              : 'Đăng nhập Google thất bại. Vui lòng thử lại.';
          setErrorMessage(message);
        })
        .finally(() => {
          setIsSigningIn(false);
        });
    },
    onError: (errorResponse) => {
      setIsSigningIn(false);
      if (errorResponse.error === 'access_denied') {
        setErrorMessage('Bạn đã hủy đăng nhập Google.');
        return;
      }
      setErrorMessage(
        errorResponse.error_description ||
          'Đăng nhập Google thất bại. Vui lòng thử lại.'
      );
    },
    onNonOAuthError: (nonOAuthError) => {
      setIsSigningIn(false);
      if (nonOAuthError.type === 'popup_closed') {
        return;
      }
      if (nonOAuthError.type === 'popup_failed_to_open') {
        setErrorMessage(
          'Trình duyệt đang chặn cửa sổ đăng nhập Google. Vui lòng cho phép popup và thử lại.'
        );
        return;
      }
      setErrorMessage('Không thể mở cửa sổ đăng nhập Google. Vui lòng thử lại.');
    },
  });

  const startGoogleLogin = useCallback(() => {
    if (!GOOGLE_CLIENT_ID) {
      setErrorMessage(
        'Ứng dụng chưa được cấu hình VITE_GOOGLE_CLIENT_ID cho đăng nhập Google.'
      );
      return;
    }

    setErrorMessage(null);
    triggerGoogleLogin();
  }, [triggerGoogleLogin]);

  const clearError = useCallback(() => {
    setErrorMessage(null);
  }, []);

  return {
    startGoogleLogin,
    isSigningIn,
    errorMessage,
    clearError,
  };
}
