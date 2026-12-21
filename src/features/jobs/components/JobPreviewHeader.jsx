import { ArrowUpRight, Bookmark, MapPin, Star, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../auth/useAuth';
import { useDemoMode } from '../../demo/useDemoMode';
import { useSavedJobs } from '../../saved/useSavedJobs';
import { formatRelativePosted, getCompanyInitials } from '../utils/jobFormatters';
import { SkillMatchBadge } from './SkillMatchBadge';
import { TrackApplicationButton } from './TrackApplicationButton';

export function JobPreviewHeader({ job, onClose }) {
  const { user } = useAuth();
  const { isDemoMode } = useDemoMode();
  const { isSaved, isPending, loading, toggleSaved } = useSavedJobs();
  const saved = isSaved(job.id);
  const pending = isPending(job.id);
  const canSave = Boolean(user || isDemoMode);
  const detailsHref = `/jobs/${encodeURIComponent(job.id)}?apiPage=${job.apiPage ?? 1}`;

  return (
    <div className="border-b border-slate-100 p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-indigo-100 bg-indigo-50 text-xs font-bold text-indigo-700">
            {getCompanyInitials(job.company)}
          </span>
          <div className="min-w-0">
            <h3 className="truncate text-sm font-bold text-slate-900">{job.title}</h3>
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-600">
              <span className="font-medium">{job.company}</span>
              {job.companyRating && (
                <span className="inline-flex items-center gap-0.5 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-700">
                  <Star size={10} fill="currentColor" aria-hidden="true" />
                  {job.companyRating}
                </span>
              )}
              <span className="text-[11px] text-slate-400">· {formatRelativePosted(job.createdAt)}</span>
            </div>
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close job preview"
            className="grid h-7 w-7 cursor-pointer place-items-center rounded-lg text-slate-500 hover:bg-slate-100 lg:hidden"
          >
            <X size={15} aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-600">
        {job.salaryLabel && (
          <span className="rounded-md bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700">{job.salaryLabel}</span>
        )}
        {job.experienceLabel && (
          <span className="rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-700">{job.experienceLabel}</span>
        )}
        <span className="inline-flex items-center gap-1 rounded-md bg-slate-50 px-2 py-0.5">
          <MapPin size={11} className="text-slate-400" aria-hidden="true" />
          {job.location}
        </span>
        <SkillMatchBadge job={job} />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <TrackApplicationButton job={job} compact />
        {job.applyUrl && (
          <a
            href={job.applyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700"
          >
            External Apply <ArrowUpRight size={13} aria-hidden="true" />
          </a>
        )}
        {canSave && (
          <button
            type="button"
            disabled={pending || loading}
            onClick={() => void toggleSaved(job)}
            className={`inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
              saved ? 'border-indigo-200 bg-indigo-50 text-indigo-700' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Bookmark size={13} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
            {saved ? 'Saved' : 'Save'}
          </button>
        )}
        <Link to={detailsHref} state={{ job }} className="ml-auto text-xs font-semibold text-indigo-600 hover:underline">
          Full page
        </Link>
      </div>
    </div>
  );
}
