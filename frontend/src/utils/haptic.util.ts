import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';

export function triggerHaptic(pattern: number | number[] = 15): void {
  if (Capacitor.isNativePlatform()) {
    void Haptics.impact({ style: ImpactStyle.Light }).catch(() => {
      // Bỏ qua nếu thiết bị không hỗ trợ Haptics
    });
    return;
  }

  if (typeof navigator === 'undefined' || !('vibrate' in navigator)) {
    return;
  }

  try {
    navigator.vibrate(pattern);
  } catch {
    // Bỏ qua nếu trình duyệt chặn rung
  }
}
