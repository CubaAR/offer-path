import { useEffect, useMemo, useState } from 'react';
import { Button } from '../../components/ui/Button';
import { ErrorState } from '../../components/ui/ErrorState';
import { useDemoMode } from '../demo/useDemoMode';
import { ActiveFiltersList } from './components/ActiveFiltersList';
import { FilterSidebar } from './components/FilterSidebar';
import { JobCard } from './components/JobCard';
import { JobPreviewPane } from './components/JobPreviewPane';
import { JobsEmptyState } from './components/JobsEmptyState';
import { JobsHero } from './components/JobsHero';
import { JobsLoadingSkeleton } from './components/JobsLoadingSkeleton';
import { JobsPagination } from './components/JobsPagination';
import { JobsResultsHeader } from './components/JobsResultsHeader';
import { useJobs } from './hooks/useJobs';
import { JOBS_PER_PAGE, useJobsSearchParams } from './hooks/useJobsSearchParams';
import { useTargetSkills } from './hooks/useTargetSkills';
import { computeFacetCounts, filterJobs, paginateJobs, sortJobs } from './utils/filterJobs';

export function JobsPage() {
  const { isDemoMode } = useDemoMode();
  const { targetSkills } = useTargetSkills();
  const params = useJobsSearchParams();
  const { result, error, isLoading, retry } = useJobs(params.apiPage);
  const [selectedJobId, setSelectedJobId] = useState(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [mobilePreviewOpen, setMobilePreviewOpen] = useState(false);

  const criteria = useMemo(() => ({
    query: params.query, location: params.location, jobType: params.jobType, tag: params.tag,
    workModes: params.workModes, experienceLevels: params.experienceLevels, minSalary: params.minSalary,
  }), [params.experienceLevels, params.jobType, params.location, params.minSalary, params.query, params.tag, params.workModes]);

  const facetCounts = useMemo(() => computeFacetCounts(result?.jobs ?? [], criteria), [criteria, result]);
  const filteredJobs = useMemo(
    () => (result ? sortJobs(filterJobs(result.jobs, criteria), params.sort, targetSkills, params.query) : []),
    [criteria, params.query, params.sort, result, targetSkills],
  );
  const pagination = useMemo(() => paginateJobs(filteredJobs, params.page, JOBS_PER_PAGE), [filteredJobs, params.page]);
  const activeJob = pagination.items.find((job) => job.id === selectedJobId) ?? pagination.items[0] ?? null;

  useEffect(() => {
    if (result && pagination.page !== params.page) {
      const nextParams = new URLSearchParams(params.searchParams);
      if (pagination.page === 1) nextParams.delete('page');
      else nextParams.set('page', String(pagination.page));
      params.setSearchParams(nextParams, { replace: true });
    }
  }, [pagination.page, params, result]);

  const availableTypes = [...new Set(result?.jobs.flatMap((job) => job.jobTypes) ?? [])].sort();

  return (
    <>
      <JobsHero isDemoMode={isDemoMode} query={params.query} location={params.location} onSearch={params.submitSearch}
        onOpenFilters={() => setMobileFiltersOpen(true)} activeCount={params.activeFilters.length} />
      <section className="mx-auto w-[min(1440px,calc(100%-2rem))] py-5 pb-12 sm:w-[min(1440px,calc(100%-3rem))]" aria-labelledby="jobs-results-title">
        <div className="grid items-start gap-4 lg:grid-cols-[240px_minmax(0,1fr)_370px] xl:grid-cols-[260px_minmax(0,1fr)_420px]">
          <FilterSidebar mobileOpen={mobileFiltersOpen} onCloseMobile={() => setMobileFiltersOpen(false)}
            hasActiveFilters={params.activeFilters.length > 0} onClear={params.clearFilters}
            query={params.query} location={params.location} jobType={params.jobType}
            workModes={params.workModes} experienceLevels={params.experienceLevels} minSalary={params.minSalary}
            availableTypes={availableTypes} facetCounts={facetCounts}
            onFilterChange={params.updateFilter} onToggleList={params.toggleListFilter} />
          <div className="min-w-0">
            <JobsResultsHeader isDemoMode={isDemoMode} result={result} isLoading={isLoading}
              filteredCount={filteredJobs.length} pagination={pagination} sort={params.sort} onSortChange={params.updateFilter} />
            {!isLoading && (
              <ActiveFiltersList activeFilters={params.activeFilters}
                onRemove={(item) => item.value ? params.toggleListFilter(item.key, item.value) : params.updateFilter(item.key, '')} />
            )}
            {isLoading && <JobsLoadingSkeleton />}
            {!isLoading && error && (
              <div className="flex flex-col items-start gap-3">
                <ErrorState title="Job listings could not be loaded" message={error} />
                <Button type="button" variant="secondary" onClick={retry}>Try again</Button>
              </div>
            )}
            {!isLoading && !error && result && (filteredJobs.length > 0 ? (
              <>
                <div className="flex flex-col gap-3">
                  {pagination.items.map((job) => (
                    <JobCard key={job.id} job={job} isSelected={activeJob?.id === job.id}
                      onSelect={(clicked) => { setSelectedJobId(clicked.id); setMobilePreviewOpen(true); }} />
                  ))}
                </div>
                <JobsPagination page={params.page} apiPage={params.apiPage} pagination={pagination} result={result}
                  onPageChange={params.goToPage} onApiPageChange={params.goToApiPage} />
              </>
            ) : (
              <JobsEmptyState result={result} hasActiveFilters={params.activeFilters.length > 0}
                onClear={params.clearFilters} onMoreJobs={() => params.goToApiPage(params.apiPage + 1)} onRetry={retry} />
            ))}
          </div>
          <JobPreviewPane job={activeJob} mobileOpen={mobilePreviewOpen} onCloseMobile={() => setMobilePreviewOpen(false)} />
        </div>
      </section>
    </>
  );
}
