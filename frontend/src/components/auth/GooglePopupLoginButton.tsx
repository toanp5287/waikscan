import { WarningCircle } from '@phosphor-icons/react';
import { GoogleGIcon } from '../common/BrandIcons';
import { Spinner } from '../common/Spinner';
import { useGooglePopupLogin } from '../../hooks/useGooglePopupLogin';
import { triggerHaptic } from '../../utils/haptic.util';

interface GooglePopupLoginButtonProps {
  bridgeSessionId?: string;
  onBridgeSuccess?: () => void;
}

export function GooglePopupLoginButton({
  bridgeSessionId,
  onBridgeSuccess,
}: GooglePopupLoginButtonProps) {
  const { startGoogleLogin, isSigningIn, errorMessage } = useGooglePopupLogin({
    bridgeSessionId,
    onBridgeSuccess,
  });

  return (
    <div className="w-full flex flex-col items-center gap-3">
      {errorMessage && (
        <div
          role="alert"
          className="w-full rounded-2xl px-3.5 py-2.5 bg-red-500/15 border border-red-400/35 backdrop-blur-xl flex items-start gap-2.5 text-[12.5px] leading-relaxed text-red-200"
        >
          <WarningCircle
            className="w-4 h-4 text-red-300 shrink-0 mt-0.5"
            weight="fill"
            aria-hidden="true"
          />
          <span>{errorMessage}</span>
        </div>
      )}

      <button
        type="button"
        disabled={isSigningIn}
        onClick={() => {
          triggerHaptic(15);
          startGoogleLogin();
        }}
        className="active:scale-95 transition-transform duration-150 ease-out google-cta-shadow min-h-[52px] w-full inline-flex items-center justify-center gap-3 rounded-full bg-primary-button text-on-primary-button px-6 py-4 text-[16px] font-semibold hover:opacity-95 disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
      >
        {isSigningIn ? (
          <>
            <Spinner size="sm" />
            <span>Đang đăng nhập...</span>
          </>
        ) : (
          <>
            <GoogleGIcon className="w-5 h-5 shrink-0" />
            <span>Đăng nhập bằng Google</span>
          </>
        )}
      </button>
    </div>
  );
}
