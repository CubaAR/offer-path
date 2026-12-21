import { Bookmark } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { useDemoMode } from '../demo/useDemoMode';
import { JobCard } from '../jobs/components/JobCard';
import { useSavedJobs } from './useSavedJobs';

export function SavedJobsPage() {
  const { isDemoMode } = useDemoMode();
  const { jobs, loading, error, reload } = useSavedJobs();

  return (
    <div className="mx-auto w-[min(1440px,calc(100%-2rem))] py-7 pb-12 sm:w-[min(1440px,calc(100%-3rem))]">
      <div className="mb-5">
        <p className="text-[11px] font-bold tracking-wider text-indigo-600 uppercase">Your shortlist</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Saved jobs</h1>
        <p className="mt-1 text-xs text-slate-600">
          Keep the opportunities you want to come back to in one place.
        </p>
        {!loading && !error && (
          <p className="mt-1 text-[11px] text-slate-500">
            {isDemoMode
              ? 'Demo Mode active: saved jobs are stored locally in your browser.'
              : 'Saved jobs sync to your account and are available across your devices.'}
          </p>
        )}
      </div>
      {error && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-700" role="alert">
          <p>{error}</p>
          <Button variant="secondary" type="button" onClick={reload}>
            Try again
          </Button>
        </div>
      )}
      {loading ? (
        <p className="text-xs text-slate-600" role="status">Loading saved jobs…</p>
      ) : jobs.length > 0 ? (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {jobs.map((job) => (
            <JobCard key={job.id} job={job} showRemoveAction />
          ))}
        </div>
      ) : error ? null : (
        <EmptyState
          icon={Bookmark}
          title="No saved jobs yet"
          description="Save an opportunity while browsing to keep it here for later."
          action={
            <Link
              className="inline-flex items-center justify-center rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700"
              to="/jobs"
            >
              Explore jobs
            </Link>
          }
        />
      )}
    </div>
  );
}
