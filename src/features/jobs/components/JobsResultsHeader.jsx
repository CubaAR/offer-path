import { SORT_OPTIONS } from '../hooks/useJobsSearchParams';

export function JobsResultsHeader({ isDemoMode, result, isLoading, filteredCount, pagination, sort, onSortChange }) {
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5">
      <div>
        <h2 className="text-sm font-bold text-slate-900" id="jobs-results-title">
          {result && !isLoading ? (
            filteredCount === 0 ? (
              'No matching jobs'
            ) : (
              <>
                Showing {pagination.startIndex + 1}–{pagination.endIndex} of {filteredCount}{' '}
                {filteredCount === 1 ? 'matching job' : 'matching jobs'}
              </>
            )
          ) : (
            'Open opportunities'
          )}
        </h2>
        <p className="text-[11px] text-slate-500">
          {result
            ? `Search and filters cover these ${result.jobs.length} listings. `
            : 'Search jobs by title, company, skill, or location. '}
          {isDemoMode ? (
            'Pre-seeded Demo Mode listings.'
          ) : (
            <>
              Sourced from{' '}
              <a
                className="font-semibold text-indigo-600 hover:underline"
                href="https://www.arbeitnow.com/"
                target="_blank"
                rel="noopener noreferrer"
              >
                Arbeitnow
              </a>
              .
            </>
          )}
        </p>
      </div>
      {result && !isLoading && (
        <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
          <span>Sort by</span>
          <select
            className="h-8 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-slate-800 focus:border-indigo-500 focus:bg-white focus:outline-none"
            value={sort}
            onChange={(event) => onSortChange('sort', event.target.value)}
            aria-label="Sort jobs"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      )}
    </div>
  );
}
