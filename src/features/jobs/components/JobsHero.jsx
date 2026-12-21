import { JobSearchForm } from './JobSearchForm';

export function JobsHero({ isDemoMode, query, location, onSearch, onOpenFilters, activeCount }) {
  return (
    <section className="border-b border-slate-200 bg-white py-4">
      <div className="mx-auto w-[min(1440px,calc(100%-2rem))] sm:w-[min(1440px,calc(100%-3rem))]">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <h1 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
              Find your next opportunity
            </h1>
            <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
              {isDemoMode ? 'Demo Mode · 150 roles' : 'Live · Arbeitnow'}
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Compare salary, skill match, and track applications without leaving the feed.
          </p>
        </div>
        <JobSearchForm
          key={`${query}\u0000${location}`}
          initialQuery={query}
          initialLocation={location}
          onSearch={onSearch}
          onOpenFilters={onOpenFilters}
          activeCount={activeCount}
        />
      </div>
    </section>
  );
}
