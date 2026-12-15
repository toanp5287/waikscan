import { Navigate, Outlet } from 'react-router-dom';
import { ROUTES } from '../../constants/config';
import { useAuth } from '../../hooks/useAuth';
import { InstallPwaBanner } from '../common/InstallPwaBanner';
import { SplashIntro } from '../common/SplashIntro';
import { Spinner } from '../common/Spinner';
import { BottomNav } from './BottomNav';

export function ProtectedRoute() {
  const { user, isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="fixed inset-0 flex flex-col w-full items-center justify-center bg-background overflow-hidden pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
        <Spinner size="lg" label="Đang tải phiên đăng nhập..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to={ROUTES.LOGIN} replace />;
  }

  return (
    <div className="fixed inset-0 flex flex-col w-full overflow-hidden bg-background">
      <SplashIntro streak={user?.streak} />
      <div
        className="pointer-events-none fixed inset-0 ambient-emerald-glow-top"
        aria-hidden="true"
      />
      <div className="relative z-10 flex-1 min-h-0 w-full max-w-md mx-auto flex flex-col overflow-y-auto overscroll-contain">
        <InstallPwaBanner />
        <Outlet />
      </div>
      <BottomNav />
    </div>
  );
}
