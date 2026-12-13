import { useCallback, useEffect, useState } from 'react';
import {
  type BeforeInstallPromptEvent,
  isIosDevice,
  isPwaBannerDismissed,
  isStandaloneMode,
  setPwaBannerDismissed,
} from '../utils/pwa';

export type PwaInstallPlatform = 'android' | 'ios' | null;

export interface UsePwaInstallResult {
  platform: PwaInstallPlatform;
  shouldShow: boolean;
  isInstalling: boolean;
  promptInstall: () => Promise<void>;
  dismiss: () => void;
}

export function usePwaInstall(): UsePwaInstallResult {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(() =>
    isStandaloneMode()
  );
  const [isDismissed, setIsDismissed] = useState<boolean>(() =>
    isPwaBannerDismissed()
  );
  const [isInstalling, setIsInstalling] = useState<boolean>(false);

  useEffect(() => {
    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    const mediaQuery = window.matchMedia('(display-mode: standalone)');
    const handleDisplayModeChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        setIsInstalled(true);
      }
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    mediaQuery.addEventListener('change', handleDisplayModeChange);

    return () => {
      window.removeEventListener(
        'beforeinstallprompt',
        handleBeforeInstallPrompt
      );
      window.removeEventListener('appinstalled', handleAppInstalled);
      mediaQuery.removeEventListener('change', handleDisplayModeChange);
    };
  }, []);

  const promptInstall = useCallback(async () => {
    if (!deferredPrompt || isInstalling) {
      return;
    }

    setIsInstalling(true);
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setIsInstalled(true);
      }
      setDeferredPrompt(null);
    } finally {
      setIsInstalling(false);
    }
  }, [deferredPrompt, isInstalling]);

  const dismiss = useCallback(() => {
    setPwaBannerDismissed();
    setIsDismissed(true);
  }, []);

  let platform: PwaInstallPlatform = null;
  if (!isInstalled && !isDismissed) {
    if (deferredPrompt !== null) {
      platform = 'android';
    } else if (isIosDevice()) {
      platform = 'ios';
    }
  }

  return {
    platform,
    shouldShow: platform !== null,
    isInstalling,
    promptInstall,
    dismiss,
  };
}
