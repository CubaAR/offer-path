import { ChevronLeft, ChevronRight } from 'lucide-react';
import { JOBS_PER_PAGE } from '../hooks/useJobsSearchParams';
import { getPaginationItems } from '../utils/filterJobs';

export function JobsPagination({
  page,
  apiPage,
  pagination,
  result,
  onPageChange,
  onApiPageChange,
}) {
  const pageItems = getPaginationItems(pagination.page, pagination.pageCount);

  return (
    <div className="mt-5 flex flex-col items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 sm:flex-row">
      <p className="text-xs text-slate-500">
        Page <span className="font-semibold text-slate-800">{pagination.page}</span> of{' '}
        <span className="font-semibold text-slate-800">{pagination.pageCount}</span> ·{' '}
        {JOBS_PER_PAGE} jobs per page
      </p>
      <nav className="flex flex-wrap items-center gap-1" aria-label="Jobs result pages">
        <button
          type="button"
          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
          disabled={page <= 1 && apiPage <= 1}
          onClick={() => {
            if (page > 1) onPageChange(page - 1);
            else {
              onApiPageChange(
                apiPage - 1,
                Math.ceil((result?.jobs.length ?? JOBS_PER_PAGE) / JOBS_PER_PAGE),
              );
            }
          }}
        >
          <ChevronLeft size={14} aria-hidden="true" />
          Previous
        </button>
        {pageItems.map((item, idx) =>
          item === '...' ? (
            <span key={`ellipsis-${idx}`} className="px-1.5 text-xs text-slate-400" aria-hidden="true">
              ...
            </span>
          ) : (
            <button
              key={item}
              type="button"
              aria-current={item === pagination.page ? 'page' : undefined}
              aria-label={`Page ${item}`}
              onClick={() => onPageChange(item)}
              className={`min-w-8 cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                item === pagination.page
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'border border-transparent text-slate-600 hover:border-slate-200 hover:bg-slate-50'
              }`}
            >
              {item}
            </button>
          ),
        )}
        <button
          type="button"
          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
          disabled={page >= pagination.pageCount && !result.hasNextPage}
          onClick={() => {
            if (page < pagination.pageCount) onPageChange(page + 1);
            else onApiPageChange(apiPage + 1);
          }}
        >
          Next
          <ChevronRight size={14} aria-hidden="true" />
        </button>
      </nav>
    </div>
  );
}
