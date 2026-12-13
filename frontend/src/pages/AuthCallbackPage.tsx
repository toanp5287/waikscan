import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Spinner } from '../components/common/Spinner';
import { ROUTES } from '../constants/config';
import { useAuth } from '../hooks/useAuth';

export function AuthCallbackPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { completeLogin } = useAuth();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const errorParam = searchParams.get('error');
    const tokenParam = searchParams.get('token');

    if (errorParam) {
      setErrorMessage(errorParam);
      return;
    }

    if (!tokenParam) {
      setErrorMessage('Thiếu mã xác thực đăng nhập. Vui lòng thử lại.');
      return;
    }

    let cancelled = false;
    void completeLogin(tokenParam).then(() => {
      if (!cancelled) {
        navigate(ROUTES.HOME, { replace: true });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [searchParams, completeLogin, navigate]);

  return (
    <div className="min-h-dvh w-full max-w-md mx-auto flex flex-col items-center justify-center px-6 pt-safe pb-safe bg-background text-center gap-4">
      {errorMessage ? (
        <div className="glass-card w-full rounded-[24px] p-6 flex flex-col items-center gap-4">
          <p className="text-[15px] text-error font-medium">{errorMessage}</p>
          <button
            type="button"
            onClick={() => navigate(ROUTES.LOGIN, { replace: true })}
            className="h-11 px-6 rounded-full bg-primary-button text-on-primary-button text-[14px] font-semibold cursor-pointer"
          >
            Quay lại đăng nhập
          </button>
        </div>
      ) : (
        <Spinner size="lg" label="Đang hoàn tất đăng nhập Google..." />
      )}
    </div>
  );
}
