import { BriefcaseBusiness } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { EmptyState } from '../../../components/ui/EmptyState';

export function JobsEmptyState({ result, hasActiveFilters, onClear, onMoreJobs, onRetry }) {
  const isEmpty = result.jobs.length === 0;
  const description = isEmpty
    ? 'There are no job listings in this set. Try again or explore more jobs.'
    : result.hasNextPage
      ? 'Try broadening your search or explore more jobs.'
      : 'Try broadening your search or clearing the filters.';

  return (
    <EmptyState
      icon={BriefcaseBusiness}
      title={isEmpty ? 'No jobs available right now' : 'No jobs match your search'}
      description={description}
      action={
        <div className="flex flex-wrap justify-center gap-2.5">
          {hasActiveFilters && (
            <Button type="button" variant="secondary" onClick={onClear}>
              Clear filters
            </Button>
          )}
          {result.hasNextPage && (
            <Button type="button" onClick={onMoreJobs}>
              More jobs
            </Button>
          )}
          {isEmpty && !result.hasNextPage && (
            <Button type="button" variant="secondary" onClick={onRetry}>
              Try again
            </Button>
          )}
        </div>
      }
    />
  );
}
