import { DownloadSimple, Export, X } from '@phosphor-icons/react';
import { usePwaInstall } from '../../hooks/usePwaInstall';

export function InstallPwaBanner() {
  const { platform, shouldShow, isInstalling, promptInstall, dismiss } =
    usePwaInstall();

  if (!shouldShow) {
    return null;
  }

  return (
    <div className="px-5 pt-3 pb-safe relative z-20">
      <div
        role="region"
        aria-label="Cài đặt ứng dụng WalkScan"
        className="glass-card rounded-2xl px-3.5 py-3 flex items-center gap-3 shadow-lg shadow-black/30"
      >
        <img
          src="/icons/icon-192.png"
          alt="WalkScan"
          className="w-10 h-10 rounded-xl shrink-0 border border-white/10"
        />

        {platform === 'android' ? (
          <div className="flex-1 min-w-0 flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-on-surface truncate">
              Mở nhanh như ứng dụng
            </p>
            <button
              type="button"
              disabled={isInstalling}
              onClick={() => void promptInstall()}
              className="active:scale-90 transition-transform duration-150 ease-out shrink-0 h-9 px-3 rounded-xl bg-emerald-accent text-on-emerald-accent text-xs font-semibold flex items-center gap-1.5 disabled:opacity-60"
            >
              <DownloadSimple className="w-3.5 h-3.5" weight="bold" aria-hidden="true" />
              <span>Cài đặt WalkScan</span>
            </button>
          </div>
        ) : (
          <p className="flex-1 min-w-0 text-xs text-on-surface-variant leading-snug">
            Bấm nút{' '}
            <Export
              className="inline w-3.5 h-3.5 text-emerald-accent align-text-bottom"
              weight="bold"
              aria-hidden="true"
            />{' '}
            <span className="text-on-surface font-medium">Chia sẻ</span> ở dưới
            {' → '}Chọn{' '}
            <span className="text-on-surface font-medium">
              &apos;Thêm vào MH chính&apos;
            </span>
          </p>
        )}

        <button
          type="button"
          onClick={dismiss}
          aria-label="Đóng thông báo cài đặt"
          className="active:scale-90 transition-transform duration-150 ease-out shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-white/10"
        >
          <X className="w-4 h-4" weight="bold" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
