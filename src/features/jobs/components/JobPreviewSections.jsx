import { Building2, CheckCircle2, CircleDashed } from 'lucide-react';
import { analyzeSkillMatch } from '../../../utils/scoreMatch';
import { useTargetSkills } from '../hooks/useTargetSkills';

function BulletSection({ title, items }) {
  if (!Array.isArray(items) || items.length === 0) return null;
  return (
    <div>
      <h4 className="mb-1.5 text-xs font-bold tracking-wide text-slate-800 uppercase">{title}</h4>
      <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-slate-600">
        {items.map((item, idx) => (
          <li key={idx}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

export function JobPreviewSections({ job }) {
  const { targetSkills } = useTargetSkills();
  const { matchedSkills, missingSkills } = analyzeSkillMatch(job, targetSkills);
  const hasStructured =
    Array.isArray(job.responsibilities) || Array.isArray(job.requirements) || Array.isArray(job.perks);

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3">
        <p className="mb-2 text-[11px] font-bold tracking-wide text-slate-500 uppercase">
          Skill Match Breakdown
        </p>
        <div className="flex flex-wrap gap-1.5">
          {matchedSkills.map((skill) => (
            <span
              key={skill}
              className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700"
            >
              <CheckCircle2 size={11} aria-hidden="true" />
              {skill}
            </span>
          ))}
          {missingSkills.map((skill) => (
            <span
              key={skill}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-500"
            >
              <CircleDashed size={11} aria-hidden="true" />
              {skill}
            </span>
          ))}
        </div>
      </div>

      {job.summary && (
        <div>
          <h4 className="mb-1 text-xs font-bold tracking-wide text-slate-800 uppercase">Role Overview</h4>
          <p className="text-xs leading-relaxed text-slate-600">{job.summary}</p>
        </div>
      )}

      {hasStructured ? (
        <>
          <BulletSection title="Responsibilities" items={job.responsibilities} />
          <BulletSection title="Requirements" items={job.requirements} />
          <BulletSection title="Perks & Benefits" items={job.perks} />
        </>
      ) : (
        <div className="whitespace-pre-line text-xs leading-relaxed text-slate-600">
          {job.description || 'Description not provided by the employer.'}
        </div>
      )}

      {(job.companyOverview || job.companySize) && (
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-3">
          <div className="mb-1 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800">
              <Building2 size={13} className="text-indigo-600" aria-hidden="true" />
              About {job.company}
            </span>
            {job.companySize && <span className="text-[11px] text-slate-500">{job.companySize}</span>}
          </div>
          {job.companyOverview && (
            <p className="text-xs leading-relaxed text-slate-600">{job.companyOverview}</p>
          )}
        </div>
      )}
    </div>
  );
}
