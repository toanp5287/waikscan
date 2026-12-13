import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: EmptyStateProps) {
  return (
    <div className="glass-card w-full rounded-[24px] px-6 py-8 flex flex-col items-center text-center gap-3">
      <div className="glass-icon-badge w-12 h-12 rounded-2xl flex items-center justify-center text-emerald-accent">
        {icon}
      </div>
      <div className="flex flex-col gap-1">
        <h3 className="text-[17px] font-semibold text-on-surface">{title}</h3>
        <p className="text-[13px] text-on-surface-variant">{description}</p>
      </div>
      {action && <div className="pt-1">{action}</div>}
    </div>
  );
}
