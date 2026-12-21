import { BriefcaseBusiness, CalendarDays, MapPin, Star } from 'lucide-react';
import { displayDate, getCompanyInitials } from '../utils/jobFormatters';
import { JobDetailsActions } from './JobDetailsActions';
import { JobPreviewSections } from './JobPreviewSections';
import { SkillMatchBadge } from './SkillMatchBadge';

export function JobDetailsCard({ job }) {
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-indigo-100 bg-indigo-50 text-xs font-bold text-indigo-700">
            {getCompanyInitials(job.company)}
          </span>
          <div>
            <p className="text-xs font-bold tracking-wider text-indigo-600 uppercase">Job details</p>
            <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-700">
              <span>{job.company}</span>
              {job.companyRating && (
                <span className="inline-flex items-center gap-0.5 rounded bg-amber-50 px-1.5 py-0.5 text-[11px] font-bold text-amber-700">
                  <Star size={10} fill="currentColor" aria-hidden="true" />
                  {job.companyRating}
                </span>
              )}
            </div>
          </div>
        </div>
        <SkillMatchBadge job={job} />
      </div>

      <h1 className="mt-3 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">{job.title}</h1>

      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-600">
        {job.salaryLabel && (
          <span className="rounded-md bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-700">{job.salaryLabel}</span>
        )}
        {job.experienceLabel && (
          <span className="rounded-md bg-slate-100 px-2.5 py-0.5 font-medium text-slate-700">{job.experienceLabel}</span>
        )}
        <span className="inline-flex items-center gap-1 rounded-md bg-slate-50 px-2.5 py-0.5">
          <MapPin size={13} className="text-slate-400" aria-hidden="true" />
          {job.location || 'Location not specified'}
        </span>
        {job.remote === true && (
          <span className="rounded-md bg-indigo-50 px-2.5 py-0.5 font-semibold text-indigo-700">Remote</span>
        )}
        {job.jobTypes.map((type) => (
          <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-0.5 font-medium text-slate-700" key={type}>
            <BriefcaseBusiness size={12} aria-hidden="true" />
            {type}
          </span>
        ))}
        <span className="inline-flex items-center gap-1 text-slate-500">
          <CalendarDays size={13} aria-hidden="true" />
          {job.createdAt ? <time dateTime={job.createdAt}>{displayDate(job.createdAt)}</time> : 'Date not listed'}
        </span>
      </div>

      {job.tags.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Job skills and tags">
          {job.tags.map((item, index) => (
            <li className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-600" key={`${item}-${index}`}>
              {item}
            </li>
          ))}
        </ul>
      )}

      <div className="job-details__description mt-5 border-t border-slate-100 pt-5">
        <JobPreviewSections job={job} />
      </div>

      <JobDetailsActions job={job} />
    </article>
  );
}
