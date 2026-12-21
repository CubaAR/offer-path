import { SlidersHorizontal, X } from 'lucide-react';
import { FilterSections } from './FilterSections';

function SidebarHeader({ hasActiveFilters, onClear, onClose }) {
  return (
    <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2.5">
      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900">
        <SlidersHorizontal size={14} className="text-indigo-600" aria-hidden="true" />
        All Filters
      </span>
      <div className="flex items-center gap-2">
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onClear}
            className="cursor-pointer rounded px-2 py-1 text-[11px] font-semibold text-indigo-600 transition hover:bg-indigo-50"
          >
            Clear filters
          </button>
        )}
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close filters"
            className="grid h-7 w-7 cursor-pointer place-items-center rounded-lg text-slate-500 hover:bg-slate-100 lg:hidden"
          >
            <X size={15} aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}

export function FilterSidebar({
  mobileOpen,
  onCloseMobile,
  hasActiveFilters,
  onClear,
  ...sectionProps
}) {
  return (
    <>
      <aside
        aria-label="Job filters"
        className="hidden rounded-xl border border-slate-200 bg-white p-4 shadow-xs lg:sticky lg:top-4 lg:block"
      >
        <SidebarHeader hasActiveFilters={hasActiveFilters} onClear={onClear} />
        <FilterSections {...sectionProps} />
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-start bg-slate-900/40 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Filter jobs"
        >
          <div className="h-full w-[min(320px,88vw)] overflow-y-auto bg-white p-4 shadow-xl">
            <SidebarHeader
              hasActiveFilters={hasActiveFilters}
              onClear={onClear}
              onClose={onCloseMobile}
            />
            <FilterSections {...sectionProps} />
          </div>
        </div>
      )}
    </>
  );
}
