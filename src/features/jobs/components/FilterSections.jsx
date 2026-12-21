import { Search } from 'lucide-react';
import { EXP_OPTIONS, LOCATION_OPTIONS, SALARY_OPTIONS, WORK_MODE_OPTIONS } from '../utils/filterOptions';
import { FacetGroup } from './FacetGroup';

export function FilterSections({
  query, location, jobType, workModes, experienceLevels, minSalary,
  availableTypes, facetCounts, onFilterChange, onToggleList,
}) {
  const selectedLocations = location.split(',').map((item) => item.trim()).filter(Boolean);

  return (
    <div className="flex flex-col gap-3">
      <div>
        <label className="mb-1.5 block text-[11px] font-bold tracking-wide text-slate-500 uppercase" htmlFor="sidebar-skill-filter">
          Skill or Title
        </label>
        <div className="relative flex items-center">
          <Search size={13} className="pointer-events-none absolute left-2.5 text-slate-400" aria-hidden="true" />
          <input
            id="sidebar-skill-filter"
            type="text"
            value={query}
            onChange={(e) => onFilterChange('q', e.target.value)}
            placeholder="Filter by React, SQL, Go…"
            className="h-8 w-full rounded-lg border border-slate-200 bg-slate-50/70 pr-2.5 pl-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      <FacetGroup title="Work Mode" options={WORK_MODE_OPTIONS} selected={workModes}
        onToggle={(val) => onToggleList('workMode', val)} counts={facetCounts?.workMode} />

      <FacetGroup title="Experience" options={EXP_OPTIONS} selected={experienceLevels}
        onToggle={(val) => onToggleList('exp', val)} counts={facetCounts?.experience} />

      <div className="border-t border-slate-100 pt-3">
        <p className="mb-2 text-[11px] font-bold tracking-wide text-slate-500 uppercase">Minimum Salary</p>
        <div className="grid grid-cols-2 gap-1.5">
          {SALARY_OPTIONS.map(({ value, label }) => {
            const active = minSalary === value;
            const count = value ? facetCounts?.salary?.[value] : null;
            return (
              <button
                key={label}
                type="button"
                aria-pressed={active}
                onClick={() => onFilterChange('salary', active ? '' : value)}
                className={`flex cursor-pointer items-center justify-between rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition ${
                  active ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span>{label}</span>
                {count !== null && <span className="text-[10px] opacity-70 tabular-nums">{count}</span>}
              </button>
            );
          })}
        </div>
      </div>

      <FacetGroup title="Top Locations" options={LOCATION_OPTIONS} selected={selectedLocations}
        onToggle={(val) => onToggleList('location', val)} counts={facetCounts?.location} />

      <div className="border-t border-slate-100 pt-3">
        <label className="mb-1.5 block text-[11px] font-bold tracking-wide text-slate-500 uppercase" htmlFor="sidebar-type-filter">
          Employment Type
        </label>
        <select
          id="sidebar-type-filter"
          aria-label="Filter by employment type"
          value={jobType}
          onChange={(e) => onFilterChange('type', e.target.value)}
          className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
        >
          <option value="">All employment types</option>
          {availableTypes.map((type) => (
            <option key={type} value={type}>{type}</option>
          ))}
        </select>
      </div>
    </div>
  );
}
