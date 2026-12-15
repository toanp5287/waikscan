import { useEffect } from 'react';
import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';

export function useNativeApp(): void {
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) {
      return;
    }

    void StatusBar.setOverlaysWebView({ overlay: true }).catch(() => {
      // Bỏ qua nếu nền tảng không hỗ trợ chế độ tràn viền StatusBar
    });
    void StatusBar.setStyle({ style: Style.Dark }).catch(() => {
      // Bỏ qua nếu nền tảng không hỗ trợ đổi style StatusBar
    });
    void StatusBar.setBackgroundColor({ color: '#080c10' }).catch(() => {
      // Bỏ qua trên iOS (chỉ Android hỗ trợ setBackgroundColor)
    });
  }, []);
}
