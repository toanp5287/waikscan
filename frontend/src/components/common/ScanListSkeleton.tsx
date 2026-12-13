interface ScanListSkeletonProps {
  count?: number;
}

export function ScanListSkeleton({ count = 3 }: ScanListSkeletonProps) {
  return (
    <div
      role="status"
      aria-label="Đang tải dữ liệu"
      className="flex flex-col gap-3"
    >
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="glass-card rounded-[24px] p-4 flex flex-col gap-3.5"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-full skeleton-shimmer shrink-0" />
              <div className="flex flex-col gap-2">
                <div className="h-3.5 w-28 rounded-full skeleton-shimmer" />
                <div className="h-2.5 w-20 rounded-full skeleton-shimmer" />
              </div>
            </div>
            <div className="h-6 w-16 rounded-full skeleton-shimmer shrink-0" />
          </div>

          <div className="flex items-center gap-3">
            <div className="w-16 h-16 rounded-2xl skeleton-shimmer shrink-0" />
            <div className="flex-1 flex flex-col gap-2.5">
              <div className="h-4 w-24 rounded-full skeleton-shimmer" />
              <div className="h-3 w-36 rounded-full skeleton-shimmer" />
            </div>
          </div>

          <div className="pt-2 border-t border-white/8 flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <div className="h-7 w-12 rounded-full skeleton-shimmer" />
              <div className="h-7 w-12 rounded-full skeleton-shimmer" />
            </div>
            <div className="h-7 w-14 rounded-full skeleton-shimmer" />
          </div>
        </div>
      ))}
    </div>
  );
}
