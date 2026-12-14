import { useCallback, useState } from 'react';
import { useGoogleLogin } from '@react-oauth/google';
import { useNavigate } from 'react-router-dom';
import { authApi } from '../api/auth.api';
import { ROUTES } from '../constants/config';
import { useAuth } from './useAuth';

const GOOGLE_OAUTH_SCOPE =
  'openid email profile https://www.googleapis.com/auth/drive.file';

export interface UseGooglePopupLoginOptions {
  bridgeSessionId?: string;
  onBridgeSuccess?: () => void;
}

export interface UseGooglePopupLoginResult {
  startGoogleLogin: () => void;
  isSigningIn: boolean;
  errorMessage: string | null;
  clearError: () => void;
}

export function useGooglePopupLogin(
  options?: UseGooglePopupLoginOptions
): UseGooglePopupLoginResult {
  const navigate = useNavigate();
  const { loginWithGoogleCode } = useAuth();
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const bridgeSessionId = options?.bridgeSessionId;
  const onBridgeSuccess = options?.onBridgeSuccess;

  const triggerGoogleLogin = useGoogleLogin({
    flow: 'auth-code',
    ux_mode: 'popup',
    scope: GOOGLE_OAUTH_SCOPE,
    onSuccess: (codeResponse) => {
      if (!codeResponse.code) {
        setErrorMessage('Không nhận được mã xác thực từ Google.');
        return;
      }

      setErrorMessage(null);
      setIsSigningIn(true);

      const authPromise = bridgeSessionId
        ? authApi
            .loginWithGoogleCode(codeResponse.code, bridgeSessionId)
            .then(() => {
              onBridgeSuccess?.();
            })
        : loginWithGoogleCode(codeResponse.code).then(() => {
            navigate(ROUTES.HOME, { replace: true });
          });

      void authPromise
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
      setErrorMessage(
        'Không thể mở cửa sổ đăng nhập Google. Vui lòng thử lại.'
      );
    },
  });

  const startGoogleLogin = useCallback(() => {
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
