interface StickyProgressBarProps {
  brandName: string;
  currentModuleNumber: number;
  totalModules: number;
  completedCount: number;
  onExitToStart?: () => void;
}

export function StickyProgressBar({
  brandName,
  currentModuleNumber,
  totalModules,
  completedCount,
  onExitToStart,
}: StickyProgressBarProps) {
  const safeTotal = Math.max(totalModules, 1);
  const clampedCompleted = Math.min(completedCount, safeTotal);
  const percentage = Math.round((clampedCompleted / safeTotal) * 100);

  return (
    <div className="sticky top-0 z-30 border-b border-rose-500/20 bg-[#0c0204]/90 backdrop-blur-md">
      <div className="mx-auto max-w-5xl px-4 py-3 sm:px-6">
        <div className="flex items-center justify-between gap-3 text-xs sm:text-sm">
          <div className="flex items-center gap-2.5">
            {onExitToStart && (
              <button
                type="button"
                onClick={onExitToStart}
                className="font-bold text-white transition hover:text-rose-200"
              >
                {brandName}
              </button>
            )}
            {onExitToStart && <span className="text-rose-300/35">/</span>}
            <span className="font-semibold text-rose-50">
              Module {currentModuleNumber} of {totalModules}
            </span>
          </div>

          <span className="tabular-nums text-xs font-semibold text-rose-200/80">
            {percentage}% complete
          </span>
        </div>

        <div
          className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/10"
          role="progressbar"
          aria-valuenow={percentage}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Course progress"
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-rose-500 via-red-400 to-rose-200 shadow-[0_0_12px_rgba(244,63,94,0.7)] transition-all duration-500 ease-out"
            style={{ width: `${percentage}%` }}
          />
        </div>
      </div>
    </div>
  );
}
