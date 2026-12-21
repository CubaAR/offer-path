import { ArrowUpRight, Bookmark } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApplications } from '../../applications/hooks/useApplications';
import { useAuth } from '../../auth/useAuth';
import { useDemoMode } from '../../demo/useDemoMode';
import { useSavedJobs } from '../../saved/useSavedJobs';
import { TrackApplicationButton } from './TrackApplicationButton';

export function JobCardActions({ job, detailsHref, showRemoveAction }) {
  const { user } = useAuth();
  const { isDemoMode } = useDemoMode();
  const { isSaved, isPending, loading, actionError, toggleSaved } = useSavedJobs();
  const { actionError: trackActionError } = useApplications();
  const saved = isSaved(job.id);
  const pending = isPending(job.id);
  const saveError = actionError?.jobId === job.id ? actionError.message : null;
  const trackError = trackActionError?.jobId === job.id ? trackActionError.message : null;
  const displayError = saveError ?? trackError;
  const canSave = Boolean(user || isDemoMode);
  const saveLabel = saved && showRemoveAction
    ? `Remove ${job.title} from saved jobs`
    : saved ? `Unsave ${job.title}` : `Save ${job.title}`;
  const saveText = pending
    ? saved ? 'Removing…' : 'Saving…'
    : saved && showRemoveAction ? 'Remove' : saved ? 'Saved' : 'Save';

  return (
    <div onClick={(e) => e.stopPropagation()}>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
        <div className="flex items-center gap-1.5">
          {canSave ? (
            <button
              className={`inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold transition disabled:opacity-50 ${
                saved ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
              type="button"
              disabled={pending || loading}
              aria-busy={pending}
              aria-label={saveLabel}
              aria-pressed={saved}
              onClick={() => void toggleSaved(job)}
            >
              <Bookmark size={14} aria-hidden="true" fill={saved ? 'currentColor' : 'none'} />
              {saveText}
            </button>
          ) : (
            <Link
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
              to="/login"
              state={{ from: { pathname: detailsHref } }}
              aria-label={`Log in to save ${job.title}`}
            >
              <Bookmark size={14} aria-hidden="true" />
              Save
            </Link>
          )}
          <Link
            className="inline-flex items-center rounded-md px-2 py-1 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-50"
            to={detailsHref}
            state={{ job }}
          >
            View details
          </Link>
        </div>
        <div className="flex items-center gap-2">
          <TrackApplicationButton job={job} compact />
          {job.applyUrl ? (
            <a
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 hover:text-indigo-600"
              href={job.applyUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              Apply <ArrowUpRight size={13} aria-hidden="true" />
            </a>
          ) : (
            <span className="text-[11px] text-slate-400">Apply link unavailable</span>
          )}
        </div>
      </div>
      {displayError && (
        <p className="mt-2 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs text-red-700" role="alert">
          {displayError}
        </p>
      )}
    </div>
  );
}
