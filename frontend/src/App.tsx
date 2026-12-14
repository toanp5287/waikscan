import { lazy, Suspense, useEffect, useState } from 'react';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { authApi } from './api/auth.api';
import { ScanListSkeleton } from './components/common/ScanListSkeleton';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { ROUTES } from './constants/config';
import { AuthProvider } from './context/AuthContext';
import { useNativeApp } from './hooks/useNativeApp';
import { AuthCallbackPage } from './pages/AuthCallbackPage';
import { LoginPage } from './pages/LoginPage';
import { ScanPage } from './pages/ScanPage';

const HistoryPage = lazy(() =>
  import('./pages/HistoryPage').then((m) => ({ default: m.HistoryPage }))
);
const SquadPage = lazy(() =>
  import('./pages/SquadPage').then((m) => ({ default: m.SquadPage }))
);
const SquadDetailPage = lazy(() =>
  import('./pages/SquadDetailPage').then((m) => ({
    default: m.SquadDetailPage,
  }))
);
const ProfilePage = lazy(() =>
  import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage }))
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      gcTime: 15 * 60 * 1000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

function PageFallback() {
  return (
    <div className="flex-1 w-full max-w-md mx-auto px-6 pt-safe py-6">
      <ScanListSkeleton count={3} />
    </div>
  );
}

function NativeAppBridge() {
  useNativeApp();
  return null;
}

export function App() {
  const [googleClientId, setGoogleClientId] = useState<string>(
    () => (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim() || ''
  );

  useEffect(() => {
    if (googleClientId) return;
    let active = true;
    void authApi
      .getGoogleClientId()
      .then((id) => {
        if (active && id) {
          setGoogleClientId(id);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [googleClientId]);

  const appTree = (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <NativeAppBridge />
          <Suspense fallback={<PageFallback />}>
            <Routes>
              <Route path={ROUTES.LOGIN} element={<LoginPage />} />
              <Route
                path={ROUTES.AUTH_CALLBACK}
                element={<AuthCallbackPage />}
              />

              <Route element={<ProtectedRoute />}>
                <Route path={ROUTES.HOME} element={<ScanPage />} />
                <Route path={ROUTES.SQUADS} element={<SquadPage />} />
                <Route
                  path={ROUTES.SQUAD_DETAIL}
                  element={<SquadDetailPage />}
                />
                <Route path={ROUTES.HISTORY} element={<HistoryPage />} />
                <Route path={ROUTES.PROFILE} element={<ProfilePage />} />
              </Route>

              <Route path="*" element={<Navigate to={ROUTES.HOME} replace />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );

  return (
    <GoogleOAuthProvider
      key={googleClientId || 'pending'}
      clientId={googleClientId || 'pending-client-id'}
    >
      {appTree}
    </GoogleOAuthProvider>
  );
}

export default App;
