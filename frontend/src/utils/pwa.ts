import { PWA_DISMISSED_STORAGE_KEY } from '../constants/config';

export interface BeforeInstallPromptChoice {
  outcome: 'accepted' | 'dismissed';
  platform: string;
}

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: ReadonlyArray<string>;
  readonly userChoice: Promise<BeforeInstallPromptChoice>;
  prompt: () => Promise<void>;
}

interface NavigatorWithStandalone extends Navigator {
  standalone?: boolean;
}

export function isStandaloneMode(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }

  const nav = window.navigator as NavigatorWithStandalone;
  if (nav.standalone === true) {
    return true;
  }

  return window.matchMedia('(display-mode: standalone)').matches;
}

export function isIosDevice(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }

  const ua = window.navigator.userAgent;
  if (/iphone|ipad|ipod/i.test(ua)) {
    return true;
  }

  return (
    window.navigator.platform === 'MacIntel' &&
    window.navigator.maxTouchPoints > 1
  );
}

export function isIos16Standalone(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }

  const ua = window.navigator.userAgent;
  if (!/iPad|iPhone|iPod/.test(ua)) {
    return false;
  }

  if (!/\bOS 16_/.test(ua)) {
    return false;
  }

  return isStandaloneMode();
}

export function isPwaBannerDismissed(): boolean {
  try {
    return window.localStorage.getItem(PWA_DISMISSED_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function setPwaBannerDismissed(): void {
  try {
    window.localStorage.setItem(PWA_DISMISSED_STORAGE_KEY, '1');
  } catch {
    // Bỏ qua nếu trình duyệt chặn localStorage
  }
}
