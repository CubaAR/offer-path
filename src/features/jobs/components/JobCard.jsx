import { BriefcaseBusiness, Clock, MapPin, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatRelativePosted, getCompanyInitials, uniqueLabels } from '../utils/jobFormatters';
import { JobCardActions } from './JobCardActions';
import { SkillMatchBadge } from './SkillMatchBadge';

export function JobCard({ job, showRemoveAction = false, isSelected = false, onSelect }) {
  const detailsHref = `/jobs/${encodeURIComponent(job.id)}?apiPage=${job.apiPage ?? 1}`;
  const tags = uniqueLabels(job.tags);
  const jobTypes = uniqueLabels(job.jobTypes);
  const visibleTags = tags.slice(0, 3);
  const postedLabel = formatRelativePosted(job.createdAt);

  return (
    <article
      onClick={() => onSelect?.(job)}
      className={`flex flex-col rounded-xl border p-4 transition ${onSelect ? 'cursor-pointer' : ''} ${
        isSelected
          ? 'border-indigo-600 bg-indigo-50/20 ring-1 ring-indigo-600/20 shadow-xs'
          : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-xs'
      }`}
    >
      <div className="job-card__company flex items-center justify-between gap-2 text-xs">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-indigo-100 bg-indigo-50 text-[11px] font-bold text-indigo-700" aria-hidden="true">
            {getCompanyInitials(job.company)}
          </span>
          <div className="flex min-w-0 items-center gap-1.5">
            <span className="truncate font-semibold text-slate-700">{job.company}</span>
            {job.companyRating && (
              <span className="inline-flex shrink-0 items-center gap-0.5 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-700">
                <Star size={10} fill="currentColor" aria-hidden="true" />
                {job.companyRating}
              </span>
            )}
          </div>
        </div>
        <SkillMatchBadge job={job} />
      </div>

      <h3 className="job-card__title mt-2.5 text-sm font-bold leading-snug text-slate-900">
        <Link className="transition hover:text-indigo-600" to={detailsHref} state={{ job }} onClick={(e) => e.stopPropagation()}>
          {job.title}
        </Link>
      </h3>

      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-600" aria-label="Job location and employment">
        {job.salaryLabel && (
          <span className="rounded-md bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700">{job.salaryLabel}</span>
        )}
        {job.experienceLabel && (
          <span className="rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-700">{job.experienceLabel}</span>
        )}
        <span className="job-card__location inline-flex items-center gap-1 rounded-md bg-slate-50 px-2 py-0.5">
          <MapPin size={11} className="text-slate-400" aria-hidden="true" />
          <span>{job.location}</span>
        </span>
        {(job.workMode === 'Remote' || job.remote === true) && (
          <span className="rounded-md bg-indigo-50 px-2 py-0.5 font-semibold text-indigo-700">Remote</span>
        )}
        {job.workMode === 'Hybrid' && (
          <span className="rounded-md bg-sky-50 px-2 py-0.5 font-semibold text-sky-700">Hybrid</span>
        )}
        {jobTypes.map((type) => (
          <span className="job-card__employment inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-700" key={type}>
            <BriefcaseBusiness size={11} aria-hidden="true" />
            {type}
          </span>
        ))}
      </div>

      {tags.length > 0 && (
        <ul className="mt-2.5 flex flex-wrap gap-1" aria-label="Job tags">
          {visibleTags.map((tag, index) => (
            <li className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[11px] font-medium text-slate-600" key={`${tag}-${index}`}>
              {tag}
            </li>
          ))}
          {tags.length > visibleTags.length && (
            <li className="px-1 py-0.5 text-[11px] font-medium text-slate-500">+{tags.length - visibleTags.length} more</li>
          )}
        </ul>
      )}

      <p className="mt-2 line-clamp-2 flex-1 text-xs leading-relaxed text-slate-600">
        {job.summary || job.description || 'Description not provided by the employer.'}
      </p>

      <div className="mt-2 inline-flex items-center gap-1 text-[11px] text-slate-400">
        <Clock size={11} aria-hidden="true" />
        <span>Posted</span>
        {job.createdAt ? <time dateTime={job.createdAt}>{postedLabel}</time> : <span>{postedLabel}</span>}
      </div>

      <JobCardActions job={job} detailsHref={detailsHref} showRemoveAction={showRemoveAction} />
    </article>
  );
}
