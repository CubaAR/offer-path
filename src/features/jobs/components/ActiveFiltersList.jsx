import { X } from 'lucide-react';

export function ActiveFiltersList({ activeFilters, onRemove }) {
  if (activeFilters.length === 0) return null;

  return (
    <ul className="mb-3 flex flex-wrap gap-1.5" aria-label="Active filters">
      {activeFilters.map((filter, idx) => (
        <li
          key={`${filter.key}-${filter.value ?? idx}`}
          className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 py-0.5 pr-1.5 pl-2.5 text-[11px] font-semibold text-indigo-700"
        >
          <span>{filter.label}</span>
          <button
            className="grid h-4 w-4 cursor-pointer place-items-center rounded-full hover:bg-indigo-200/60"
            type="button"
            aria-label={`Remove ${filter.label}`}
            onClick={() => onRemove(filter)}
          >
            <X size={11} aria-hidden="true" />
          </button>
        </li>
      ))}
    </ul>
  );
}
