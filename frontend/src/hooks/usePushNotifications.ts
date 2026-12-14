import { useCallback, useEffect, useState } from 'react';
import { notificationApi } from '../api/notification.api';
import { extractErrorMessage } from '../utils/formatters';
import { triggerHaptic } from '../utils/haptic.util';
import {
  isWebPushSupported,
  serializePushSubscription,
  urlBase64ToUint8Array,
} from '../utils/push';
import { isIosDevice, isStandaloneMode } from '../utils/pwa';

export interface PushToastState {
  tone: 'success' | 'error';
  message: string;
}

export function usePushNotifications() {
  const isIosSafariNotStandalone = isIosDevice() && !isStandaloneMode();
  const isSupported = isWebPushSupported();

  const [isSubscribed, setIsSubscribed] = useState(false);
  const [isChecking, setIsChecking] = useState(true);
  const [isToggling, setIsToggling] = useState(false);
  const [isSendingTest, setIsSendingTest] = useState(false);
  const [toast, setToast] = useState<PushToastState | null>(null);

  const showToast = useCallback(
    (tone: 'success' | 'error', message: string) => {
      setToast({ tone, message });
    },
    []
  );

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    let active = true;

    async function checkExistingSubscription() {
      if (!isSupported || isIosSafariNotStandalone) {
        if (active) {
          setIsSubscribed(false);
          setIsChecking(false);
        }
        return;
      }

      try {
        const registration = await navigator.serviceWorker.getRegistration();
        if (!registration) {
          if (active) {
            setIsSubscribed(false);
            setIsChecking(false);
          }
          return;
        }
        const existing = await registration.pushManager.getSubscription();
        if (active) {
          setIsSubscribed(Boolean(existing) && Notification.permission === 'granted');
        }
      } catch {
        if (active) {
          setIsSubscribed(false);
        }
      } finally {
        if (active) {
          setIsChecking(false);
        }
      }
    }

    void checkExistingSubscription();
    return () => {
      active = false;
    };
  }, [isSupported, isIosSafariNotStandalone]);

  const toggleNotifications = useCallback(async () => {
    if (isToggling || isIosSafariNotStandalone) {
      return;
    }

    if (!isSupported) {
      showToast(
        'error',
        'Trình duyệt hiện tại chưa hỗ trợ thông báo đẩy Web Push.'
      );
      return;
    }

    triggerHaptic(15);
    setIsToggling(true);

    try {
      const registration = await navigator.serviceWorker.ready;

      if (isSubscribed) {
        const existing = await registration.pushManager.getSubscription();
        await notificationApi.unsubscribe(existing?.endpoint);
        if (existing) {
          await existing.unsubscribe();
        }
        setIsSubscribed(false);
        showToast('success', 'Đã tắt nhắc nhở tập luyện hàng ngày.');
        return;
      }

      const vapidPublicKey = import.meta.env.VITE_VAPID_PUBLIC_KEY as
        | string
        | undefined;
      if (!vapidPublicKey) {
        throw new Error('Thiếu cấu hình VITE_VAPID_PUBLIC_KEY trên ứng dụng.');
      }

      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        throw new Error(
          'Bạn đã từ chối quyền thông báo. Hãy bật lại trong Cài đặt thông báo của thiết bị.'
        );
      }

      let subscription = await registration.pushManager.getSubscription();
      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
        });
      }

      const serialized = serializePushSubscription(subscription);
      if (!serialized) {
        throw new Error('Không thể lấy khóa đăng ký thông báo từ trình duyệt.');
      }

      await notificationApi.subscribe(serialized);
      setIsSubscribed(true);
      showToast('success', 'Đã bật nhắc nhở tập luyện hàng ngày thành công!');
    } catch (error: unknown) {
      showToast(
        'error',
        extractErrorMessage(
          error,
          'Không thể cập nhật cài đặt thông báo. Vui lòng thử lại.'
        )
      );
    } finally {
      setIsToggling(false);
    }
  }, [isSubscribed, isToggling, isIosSafariNotStandalone, isSupported, showToast]);

  const sendTestNotification = useCallback(async () => {
    if (isSendingTest || !isSubscribed) {
      return;
    }

    triggerHaptic(15);
    setIsSendingTest(true);
    try {
      const summary = await notificationApi.sendTest();
      if (summary.sent > 0) {
        showToast(
          'success',
          'Đã gửi thông báo thử nghiệm! Kiểm tra màn hình iPhone của bạn.'
        );
      } else {
        showToast(
          'error',
          'Thiết bị đã hết hạn đăng ký. Hãy tắt và bật lại công tắc thông báo.'
        );
      }
    } catch (error: unknown) {
      showToast(
        'error',
        extractErrorMessage(
          error,
          'Không thể gửi thông báo thử nghiệm lúc này.'
        )
      );
    } finally {
      setIsSendingTest(false);
    }
  }, [isSendingTest, isSubscribed, showToast]);

  return {
    isIosSafariNotStandalone,
    isSupported,
    isSubscribed,
    isChecking,
    isToggling,
    isSendingTest,
    toast,
    toggleNotifications,
    sendTestNotification,
  };
}
