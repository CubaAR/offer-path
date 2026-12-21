import { ArrowUpRight, Bookmark } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { Button } from '../../../components/ui/Button';
import { useApplications } from '../../applications/hooks/useApplications';
import { useAuth } from '../../auth/useAuth';
import { useDemoMode } from '../../demo/useDemoMode';
import { useSavedJobs } from '../../saved/useSavedJobs';
import { TrackApplicationButton } from './TrackApplicationButton';

export function JobDetailsActions({ job }) {
  const location = useLocation();
  const { user } = useAuth();
  const { isDemoMode } = useDemoMode();
  const { isSaved, isPending, loading, actionError, toggleSaved } = useSavedJobs();
  const { actionError: trackActionError } = useApplications();

  const saved = isSaved(job.id);
  const pending = isPending(job.id);
  const canSave = Boolean(user || isDemoMode);
  const saveError = actionError?.jobId === job.id ? actionError.message : null;
  const trackError = trackActionError?.jobId === job.id ? trackActionError.message : null;
  const displayError = saveError ?? trackError;

  return (
    <>
      <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
        {canSave ? (
          <Button
            variant="secondary"
            type="button"
            disabled={pending || loading}
            aria-busy={pending}
            aria-label={saved ? `Unsave ${job.title}` : `Save ${job.title}`}
            aria-pressed={saved}
            onClick={() => void toggleSaved(job)}
          >
            <Bookmark size={14} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
            {pending ? (saved ? 'Removing…' : 'Saving…') : saved ? 'Saved' : 'Save job'}
          </Button>
        ) : (
          <Link
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            to="/login"
            state={{ from: { pathname: location.pathname + location.search } }}
          >
            <Bookmark size={14} aria-hidden="true" />
            Log in to save
          </Link>
        )}
        <TrackApplicationButton job={job} />
        {job.applyUrl ? (
          <a
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
            href={job.applyUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            Apply on employer site <ArrowUpRight size={14} aria-hidden="true" />
          </a>
        ) : (
          <p className="text-xs text-slate-400">Application link unavailable</p>
        )}
      </div>
      {displayError && (
        <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700" role="alert">
          {displayError}
        </p>
      )}
    </>
  );
}
