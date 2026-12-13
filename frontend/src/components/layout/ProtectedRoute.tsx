import { Navigate, Outlet } from 'react-router-dom';
import { ROUTES } from '../../constants/config';
import { useAuth } from '../../hooks/useAuth';
import { InstallPwaBanner } from '../common/InstallPwaBanner';
import { Spinner } from '../common/Spinner';
import { BottomNav } from './BottomNav';

export function ProtectedRoute() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-dvh w-full max-w-md mx-auto flex items-center justify-center bg-background pt-safe pb-safe">
        <Spinner size="lg" label="Đang tải phiên đăng nhập..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to={ROUTES.LOGIN} replace />;
  }

  return (
    <div className="relative min-h-dvh w-full max-w-md mx-auto flex flex-col bg-background overflow-x-hidden pb-28">
      <div
        className="pointer-events-none fixed inset-0 ambient-emerald-glow-top"
        aria-hidden="true"
      />
      <InstallPwaBanner />
      <Outlet />
      <BottomNav />
    </div>
  );
}
