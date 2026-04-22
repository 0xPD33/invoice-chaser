export function ResultSkeleton() {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col items-end gap-1.5">
        <div className="flex gap-2">
          <div className="postmark h-3 w-16 animate-pulse rounded bg-paper-deep" />
          <div className="postmark h-3 w-12 animate-pulse rounded bg-paper-deep" />
        </div>
        <div className="bubble-out max-w-[88%] space-y-3 px-5 py-4 opacity-80">
          <div className="flex items-center justify-between gap-3 border-b border-white/15 pb-2.5">
            <div className="space-y-1.5">
              <div className="h-2 w-12 animate-pulse rounded bg-white/15" />
              <div className="h-4 w-56 animate-pulse rounded bg-white/20" />
            </div>
          </div>
          <div className="space-y-2 pt-1">
            <div className="h-3 w-full animate-pulse rounded bg-white/15" />
            <div className="h-3 w-11/12 animate-pulse rounded bg-white/15" />
            <div className="h-3 w-2/3 animate-pulse rounded bg-white/15" />
            <div className="h-3 w-9/12 animate-pulse rounded bg-white/15" />
          </div>
          <div className="pt-2 flex items-center gap-1.5">
            <span className="typing-dots text-white/60">
              <span />
              <span />
              <span />
            </span>
            <span className="text-[11px] text-white/60 italic">
              picking the tier, tuning the tone…
            </span>
          </div>
        </div>
      </div>

      <div className="flex justify-center">
        <div className="h-8 w-56 animate-pulse rounded-full bg-paper-deep" />
      </div>

      <div className="h-14 animate-pulse rounded-2xl border border-dashed border-line" />
      <div className="h-14 animate-pulse rounded-2xl border border-dashed border-line" />
      <div className="h-14 animate-pulse rounded-2xl border border-dashed border-line" />
    </div>
  );
}
