import { CircleNotch } from '@phosphor-icons/react';

interface SpinnerProps {
  label?: string;
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_MAP = {
  sm: 'w-4 h-4',
  md: 'w-7 h-7',
  lg: 'w-10 h-10',
} as const;

export function Spinner({ label, size = 'md' }: SpinnerProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-2.5 text-center">
      <CircleNotch
        className={`${SIZE_MAP[size]} text-emerald-accent animate-spin`}
        weight="bold"
        aria-hidden="true"
      />
      {label && (
        <p className="text-[13px] text-on-surface-variant">{label}</p>
      )}
    </div>
  );
}
