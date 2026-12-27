import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { CalendarClock, FileText, GripVertical } from 'lucide-react';
import { Link } from 'react-router-dom';
import { APPLICATION_STAGES, isFollowUpDue } from '../../../utils/applicationHelpers';
import { ApplicationCardActions } from './ApplicationCardActions';

export function ApplicationCard({ application, pending, onStageChange, onEdit, onRemove, isOverlay = false }) {
  const followUpDue = isFollowUpDue(application);
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: application.id,
    data: { status: application.status },
    disabled: isOverlay,
  });
  const dndStyle = transform || transition
    ? { transform: CSS.Transform.toString(transform), transition }
    : undefined;

  return (
    <article
      ref={isOverlay ? undefined : setNodeRef}
      style={dndStyle}
      className={`flex flex-col gap-2 rounded-xl border p-3.5 shadow-xs transition ${
        isDragging ? 'opacity-50 ring-2 ring-indigo-400' : ''
      } ${followUpDue ? 'border-amber-300 bg-amber-50/40' : 'border-slate-200 bg-white'}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-start gap-1.5">
          {!isOverlay && (
            <button
              type="button"
              aria-label={`Drag ${application.title}`}
              className="mt-0.5 grid h-6 w-5 shrink-0 cursor-grab place-items-center rounded text-slate-400 hover:bg-slate-100 hover:text-slate-700 active:cursor-grabbing"
              {...attributes}
              {...listeners}
            >
              <GripVertical size={13} aria-hidden="true" />
            </button>
          )}
          <div className="min-w-0">
            <h3 className="truncate text-sm font-bold text-slate-900">
              <Link className="transition hover:text-[#3157d5]" to={`/jobs/${encodeURIComponent(application.jobId)}`}>
                {application.title}
              </Link>
            </h3>
            <p className="mt-0.5 truncate text-xs font-medium text-slate-600">{application.company}</p>
          </div>
        </div>
        <ApplicationCardActions application={application} pending={pending} onEdit={onEdit} onRemove={onRemove} />
      </div>
      {followUpDue && (
        <span className="inline-flex w-fit items-center gap-1 rounded-full border border-amber-200 bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
          <CalendarClock size={12} aria-hidden="true" />
          Needs Follow-Up
        </span>
      )}
      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
        <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 font-medium text-slate-700">
          <FileText size={11} aria-hidden="true" />
          {application.resume_version}
        </span>
        {application.follow_up_date && <span>Follow-up {application.follow_up_date}</span>}
      </div>
      {application.notes && <p className="line-clamp-2 text-xs leading-relaxed text-slate-600">{application.notes}</p>}
      <div className="pt-1">
        <label className="sr-only" htmlFor={`stage-${application.id}`}>Stage for {application.title}</label>
        <select
          id={`stage-${application.id}`}
          disabled={pending}
          value={application.status}
          onChange={(e) => void onStageChange(application.id, e.target.value)}
          className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-700 focus:border-[#3157d5] focus:outline-none"
        >
          {APPLICATION_STAGES.map((stage) => (
            <option key={stage.id} value={stage.id}>{stage.label}</option>
          ))}
        </select>
      </div>
    </article>
  );
}
