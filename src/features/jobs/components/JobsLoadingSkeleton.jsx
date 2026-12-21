export function JobsLoadingSkeleton() {
  return (
    <div className="flex flex-col gap-3" role="status" aria-label="Loading jobs">
      <span className="sr-only">Loading job listings…</span>
      {Array.from({ length: 6 }, (_, index) => (
        <div
          className="job-card-skeleton flex animate-pulse flex-col gap-2.5 rounded-xl border border-slate-200 bg-white p-4"
          key={index}
          aria-hidden="true"
        >
          <div className="flex items-center justify-between">
            <span className="h-4 w-32 rounded bg-slate-200" />
            <span className="h-4 w-16 rounded-full bg-slate-100" />
          </div>
          <span className="h-4 w-3/4 rounded bg-slate-200" />
          <span className="h-3.5 w-1/2 rounded bg-slate-100" />
          <span className="h-3.5 w-full rounded bg-slate-100" />
        </div>
      ))}
    </div>
  );
}
