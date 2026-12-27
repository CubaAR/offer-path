import { ArrowUpRight, CalendarPlus, Pencil, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { APPLICATION_STAGES, isFollowUpDue, STAGE_BADGE_STYLES } from '../../../utils/applicationHelpers';
import { downloadInterviewIcs } from '../../../utils/exportUtils';

export function ApplicationsTable({ applications, isAppPending, onStageChange, onEdit, onRemove }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
      <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
        <thead className="bg-slate-50/80 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
          <tr>
            <th scope="col" className="px-4 py-3">Role &amp; Company</th>
            <th scope="col" className="px-4 py-3">Stage</th>
            <th scope="col" className="px-4 py-3">Resume</th>
            <th scope="col" className="px-4 py-3">Follow-Up</th>
            <th scope="col" className="px-4 py-3">Notes</th>
            <th scope="col" className="px-4 py-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {applications.map((app) => {
            const due = isFollowUpDue(app);
            const pending = isAppPending(app.id);
            const showIcs = Boolean(app.follow_up_date || app.status === 'screening' || app.status === 'technical');
            return (
              <tr key={app.id} className="transition hover:bg-slate-50/70">
                <td className="px-4 py-3">
                  <Link className="font-semibold text-slate-900 hover:text-[#3157d5] focus:outline-none focus:underline" to={`/jobs/${encodeURIComponent(app.jobId)}`}>
                    {app.title}
                  </Link>
                  <p className="text-slate-500">{app.company}</p>
                </td>
                <td className="px-4 py-3">
                  <select
                    aria-label={`Stage for ${app.title}`}
                    disabled={pending}
                    value={app.status}
                    onChange={(e) => void onStageChange(app.id, e.target.value)}
                    className={`h-8 rounded-lg border border-slate-200 px-2 font-semibold focus:border-[#3157d5] focus:outline-none ${STAGE_BADGE_STYLES[app.status] ?? ''}`}
                  >
                    {APPLICATION_STAGES.map((stage) => (
                      <option key={stage.id} value={stage.id} className="bg-white text-slate-800">{stage.label}</option>
                    ))}
                  </select>
                </td>
                <td className="px-4 py-3 font-medium text-slate-700">{app.resume_version}</td>
                <td className="px-4 py-3">
                  <div className="flex flex-col items-start gap-1">
                    <span className="text-slate-600">{app.follow_up_date ?? '—'}</span>
                    {due && (
                      <span className="rounded-full border border-amber-200 bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                        Needs Follow-Up
                      </span>
                    )}
                  </div>
                </td>
                <td className="max-w-[220px] truncate px-4 py-3 text-slate-500" title={app.notes}>{app.notes || '—'}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-1.5">
                    {showIcs && (
                      <button type="button" onClick={() => downloadInterviewIcs(app)} aria-label={`Download interview calendar event for ${app.title}`} className="grid h-8 w-8 cursor-pointer place-items-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50">
                        <CalendarPlus size={14} aria-hidden="true" />
                      </button>
                    )}
                    {app.applyUrl && (
                      <a href={app.applyUrl} target="_blank" rel="noopener noreferrer" aria-label={`Open ${app.title} listing`} className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50">
                        <ArrowUpRight size={14} aria-hidden="true" />
                      </a>
                    )}
                    <button type="button" onClick={() => onEdit(app)} aria-label={`Edit ${app.title}`} className="grid h-8 w-8 cursor-pointer place-items-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50">
                      <Pencil size={14} aria-hidden="true" />
                    </button>
                    <button type="button" disabled={pending} onClick={() => void onRemove(app.id)} aria-label={`Remove ${app.title}`} className="grid h-8 w-8 cursor-pointer place-items-center rounded-lg border border-slate-200 text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-700 disabled:opacity-50">
                      <Trash2 size={14} aria-hidden="true" />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
