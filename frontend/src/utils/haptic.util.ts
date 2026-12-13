export function triggerHaptic(pattern: number | number[] = 15): void {
  if (typeof navigator === 'undefined' || !('vibrate' in navigator)) {
    return;
  }

  try {
    navigator.vibrate(pattern);
  } catch {
    // Bỏ qua nếu trình duyệt chặn rung
  }
}
