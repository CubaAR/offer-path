import { ArrowLeft, BriefcaseBusiness } from 'lucide-react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { ErrorState } from '../../components/ui/ErrorState';
import { Loading } from '../../components/ui/Loading';
import { JobDetailsCard } from './components/JobDetailsCard';
import { useJobs } from './hooks/useJobs';
import { isJob } from './utils/jobFormatters';

export function JobDetailsPage() {
  const { jobId } = useParams();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const candidate = location.state;
  const stateJob =
    typeof candidate === 'object' &&
    candidate !== null &&
    'job' in candidate &&
    isJob(candidate.job) &&
    candidate.job.id === jobId
      ? candidate.job
      : null;
  const requestedApiPage = Number(searchParams.get('apiPage') ?? '1');
  const apiPage = Number.isSafeInteger(requestedApiPage) && requestedApiPage > 0 ? requestedApiPage : 1;
  const { result, error, isLoading, retry } = useJobs(apiPage, !stateJob);
  const job = stateJob ?? result?.jobs.find((item) => item.id === jobId) ?? null;

  return (
    <div className="mx-auto w-[min(860px,calc(100%-3rem))] py-8 pb-14">
      <Link
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 transition hover:text-[#3157d5]"
        to="/jobs"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        Back to jobs
      </Link>
      {isLoading ? (
        <Loading label="Loading job details…" />
      ) : error ? (
        <div className="flex flex-col items-start gap-3">
          <ErrorState title="Job details could not be loaded" message={error} />
          <Button variant="secondary" type="button" onClick={retry}>
            Try again
          </Button>
        </div>
      ) : job ? (
        <JobDetailsCard job={job} />
      ) : (
        <EmptyState
          icon={BriefcaseBusiness}
          title="This job isn’t available"
          description="The listing may have expired or the link may be out of date. Return to search to explore current opportunities."
          action={
            <Link
              className="inline-flex min-h-10 items-center justify-center rounded-lg bg-[#3157d5] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#2544b2]"
              to="/jobs"
            >
              Browse jobs
            </Link>
          }
        />
      )}
    </div>
  );
}
