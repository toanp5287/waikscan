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
    <div className="fixed inset-0 h-[100dvh] w-full overflow-hidden flex flex-col items-center justify-center bg-background">
      <div className="w-full max-w-md mx-auto px-6 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] flex flex-col items-center justify-center text-center gap-4">
        {errorMessage ? (
          <div className="glass-card w-full rounded-[24px] p-6 flex flex-col items-center gap-4">
            <p className="text-[15px] text-error font-medium">{errorMessage}</p>
            <button
              type="button"
              onClick={() => navigate(ROUTES.LOGIN, { replace: true })}
              className="active:scale-90 transition-transform duration-150 ease-out h-11 px-6 rounded-full bg-primary-button text-on-primary-button text-[14px] font-semibold cursor-pointer"
            >
              Quay lại đăng nhập
            </button>
          </div>
        ) : (
          <Spinner size="lg" label="Đang hoàn tất đăng nhập Google..." />
        )}
      </div>
    </div>
  );
}
