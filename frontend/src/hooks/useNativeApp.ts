import { useEffect } from 'react';
import { App as CapacitorApp, type URLOpenListenerEvent } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '../constants/config';
import { useAuth } from './useAuth';

const DEEP_LINK_AUTH_PREFIX = 'walkscan://auth/callback';

export function useNativeApp(): void {
  const navigate = useNavigate();
  const { completeLogin } = useAuth();

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) {
      return;
    }

    void StatusBar.setStyle({ style: Style.Dark }).catch(() => {
      // Bỏ qua nếu nền tảng không hỗ trợ đổi style StatusBar
    });
    void StatusBar.setBackgroundColor({ color: '#09090b' }).catch(() => {
      // Bỏ qua trên iOS (chỉ Android hỗ trợ setBackgroundColor)
    });

    const listenerPromise = CapacitorApp.addListener(
      'appUrlOpen',
      (event: URLOpenListenerEvent) => {
        if (!event.url.startsWith(DEEP_LINK_AUTH_PREFIX)) {
          return;
        }

        void (async () => {
          await Browser.close().catch(() => {
            // Bỏ qua nếu trình duyệt hệ thống đã tự đóng
          });

          try {
            const parsedUrl = new URL(event.url);
            const token = parsedUrl.searchParams.get('token');
            const error = parsedUrl.searchParams.get('error');

            if (token) {
              await completeLogin(token);
              navigate(ROUTES.HOME, { replace: true });
              return;
            }

            if (error) {
              navigate(
                `${ROUTES.AUTH_CALLBACK}?error=${encodeURIComponent(error)}`,
                { replace: true }
              );
            }
          } catch {
            // Bỏ qua URL deep link không hợp lệ
          }
        })();
      }
    );

    return () => {
      void listenerPromise.then((handle) => handle.remove());
    };
  }, [completeLogin, navigate]);
}
