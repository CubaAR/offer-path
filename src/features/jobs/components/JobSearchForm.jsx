import { BriefcaseBusiness, MapPin, Search, SlidersHorizontal } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../../../components/ui/Button';

export function JobSearchForm({ initialQuery, initialLocation, onSearch, onOpenFilters, activeCount = 0 }) {
  const [query, setQuery] = useState(initialQuery);
  const [location, setLocation] = useState(initialLocation);

  function handleSearch(event) {
    event.preventDefault();
    onSearch(query.trim(), location.trim());
  }

  return (
    <form
      className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-2 shadow-xs sm:flex-row sm:items-center"
      onSubmit={handleSearch}
      role="search"
    >
      <label className="relative flex flex-1 items-center">
        <span className="sr-only">Job title, skill, or company</span>
        <BriefcaseBusiness size={15} className="pointer-events-none absolute left-3 text-slate-400" aria-hidden="true" />
        <input
          name="q"
          aria-label="Job title, skill, or company"
          placeholder="Search roles, skills, or companies (e.g. React, Razorpay)"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50/60 pr-3 pl-9 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
        />
      </label>
      <label className="relative flex sm:w-56 items-center">
        <span className="sr-only">Location</span>
        <MapPin size={15} className="pointer-events-none absolute left-3 text-slate-400" aria-hidden="true" />
        <input
          name="location"
          aria-label="Location"
          placeholder="City or Remote"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50/60 pr-3 pl-9 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
        />
      </label>
      <div className="flex items-center gap-2">
        {onOpenFilters && (
          <Button type="button" variant="secondary" className="lg:hidden" onClick={onOpenFilters}>
            <SlidersHorizontal size={14} aria-hidden="true" />
            Filters{activeCount > 0 ? ` (${activeCount})` : ''}
          </Button>
        )}
        <Button className="flex-1 sm:flex-none" type="submit">
          <Search size={14} aria-hidden="true" />
          Search
        </Button>
      </div>
    </form>
  );
}
