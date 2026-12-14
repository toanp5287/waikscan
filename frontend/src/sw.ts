import {
  cleanupOutdatedCaches,
  precacheAndRoute,
  type PrecacheEntry,
} from 'workbox-precaching';

interface PushPayloadData {
  title?: string;
  body?: string;
  message?: string;
  teamId?: string;
  url?: string;
  tag?: string;
}

interface SwWindowClient {
  url: string;
  focus: () => Promise<SwWindowClient>;
  navigate?: (url: string) => Promise<SwWindowClient | null>;
}

interface SwClients {
  claim: () => Promise<void>;
  matchAll: (options?: {
    type?: 'window' | 'worker' | 'sharedworker' | 'all';
    includeUncontrolled?: boolean;
  }) => Promise<SwWindowClient[]>;
  openWindow: (url: string) => Promise<SwWindowClient | null>;
}

interface SwRegistration {
  showNotification: (
    title: string,
    options?: NotificationOptions
  ) => Promise<void>;
}

interface SwExtendableEvent extends Event {
  waitUntil: (promise: Promise<unknown>) => void;
}

interface SwPushEvent extends SwExtendableEvent {
  data: {
    json: () => PushPayloadData;
    text: () => string;
  } | null;
}

interface SwNotificationEvent extends SwExtendableEvent {
  notification: Notification & {
    data?: {
      url?: string;
    };
  };
}

interface SwGlobalScope {
  __WB_MANIFEST: Array<PrecacheEntry | string>;
  location: Location;
  clients: SwClients;
  registration: SwRegistration;
  skipWaiting: () => Promise<void>;
  addEventListener: {
    (type: 'install' | 'activate', listener: (event: SwExtendableEvent) => void): void;
    (type: 'push', listener: (event: SwPushEvent) => void): void;
    (type: 'notificationclick', listener: (event: SwNotificationEvent) => void): void;
  };
}

const sw = self as unknown as SwGlobalScope;

cleanupOutdatedCaches();
precacheAndRoute((self as unknown as SwGlobalScope).__WB_MANIFEST);

sw.addEventListener('install', () => {
  void sw.skipWaiting();
});

sw.addEventListener('activate', (event) => {
  event.waitUntil(sw.clients.claim());
});

sw.addEventListener('push', (event) => {
  let payload: PushPayloadData = {};

  if (event.data) {
    try {
      payload = event.data.json();
    } catch {
      payload = { body: event.data.text() };
    }
  }

  const title = payload.title || 'WalkScan';
  const body =
    payload.message ||
    payload.body ||
    'Hôm nay bạn chưa quét ảnh tập luyện. Mở WalkScan ngay nhé!';
  const targetUrl =
    payload.url || (payload.teamId ? `/squads/${payload.teamId}` : '/');

  event.waitUntil(
    sw.registration.showNotification(title, {
      body,
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-192.png',
      tag: payload.tag || 'walkscan-reminder',
      data: { url: targetUrl, teamId: payload.teamId },
    })
  );
});

sw.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const targetPath = event.notification.data?.url || '/';
  const targetUrl = new URL(targetPath, sw.location.origin).href;

  event.waitUntil(
    sw.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((windowClients) => {
        for (const client of windowClients) {
          if (client.url.startsWith(sw.location.origin)) {
            if (client.navigate && client.url !== targetUrl) {
              return client
                .navigate(targetUrl)
                .then(() => client.focus())
                .catch(() => sw.clients.openWindow(targetUrl));
            }
            return client.focus();
          }
        }
        return sw.clients.openWindow(targetUrl);
      })
  );
});
