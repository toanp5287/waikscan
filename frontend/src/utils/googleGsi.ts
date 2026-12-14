interface GoogleCodeResponse {
  code?: string;
  error?: string;
  error_description?: string;
}

interface GoogleErrorResponse {
  type?: 'popup_failed_to_open' | 'popup_closed' | 'unknown';
  message?: string;
}

interface GoogleCodeClient {
  requestCode: () => void;
}

interface GoogleOAuth2Namespace {
  initCodeClient: (config: {
    client_id: string;
    scope: string;
    ux_mode: 'popup' | 'redirect';
    callback: (response: GoogleCodeResponse) => void;
    error_callback?: (error: GoogleErrorResponse) => void;
  }) => GoogleCodeClient;
}

interface WindowWithGoogle extends Window {
  google?: {
    accounts?: {
      oauth2?: GoogleOAuth2Namespace;
    };
  };
}

export const GOOGLE_POPUP_CLOSED = 'GOOGLE_POPUP_CLOSED';
export const GOOGLE_POPUP_BLOCKED = 'GOOGLE_POPUP_BLOCKED';

const GSI_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';

let gsiLoadPromise: Promise<GoogleOAuth2Namespace> | null = null;

export function loadGoogleGsi(): Promise<GoogleOAuth2Namespace> {
  const win = window as WindowWithGoogle;
  if (win.google?.accounts?.oauth2) {
    return Promise.resolve(win.google.accounts.oauth2);
  }

  if (gsiLoadPromise) {
    return gsiLoadPromise;
  }

  gsiLoadPromise = new Promise<GoogleOAuth2Namespace>((resolve, reject) => {
    const existingScript = document.querySelector<HTMLScriptElement>(
      `script[src="${GSI_SCRIPT_SRC}"]`
    );

    const handleReady = () => {
      const oauth2 = (window as WindowWithGoogle).google?.accounts?.oauth2;
      if (oauth2) {
        resolve(oauth2);
      } else {
        gsiLoadPromise = null;
        reject(new Error('Không thể khởi tạo Google Identity Services.'));
      }
    };

    const handleError = () => {
      gsiLoadPromise = null;
      reject(new Error('Không thể tải Google Identity Services.'));
    };

    if (existingScript) {
      existingScript.addEventListener('load', handleReady, { once: true });
      existingScript.addEventListener('error', handleError, { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = GSI_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = handleReady;
    script.onerror = handleError;
    document.head.appendChild(script);
  });

  return gsiLoadPromise;
}

export async function requestGooglePopupCode(
  clientId: string
): Promise<string> {
  const oauth2 = await loadGoogleGsi();

  return new Promise<string>((resolve, reject) => {
    const client = oauth2.initCodeClient({
      client_id: clientId,
      scope: 'openid email profile',
      ux_mode: 'popup',
      callback: (response) => {
        if (response.error || !response.code) {
          reject(
            new Error(
              response.error_description ||
                'Đăng nhập Google bị hủy hoặc không hợp lệ.'
            )
          );
          return;
        }
        resolve(response.code);
      },
      error_callback: (err) => {
        if (err.type === 'popup_closed') {
          reject(new Error(GOOGLE_POPUP_CLOSED));
          return;
        }
        if (err.type === 'popup_failed_to_open') {
          reject(new Error(GOOGLE_POPUP_BLOCKED));
          return;
        }
        reject(
          new Error(err.message || 'Không thể mở cửa sổ đăng nhập Google.')
        );
      },
    });

    client.requestCode();
  });
}
