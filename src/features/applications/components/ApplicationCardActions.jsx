import { CalendarPlus, Pencil, Trash2 } from 'lucide-react';
import { downloadInterviewIcs } from '../../../utils/exportUtils';

export function ApplicationCardActions({ application, pending, onEdit, onRemove }) {
  const showIcs = Boolean(
    application.follow_up_date ||
      application.status === 'screening' ||
      application.status === 'technical',
  );

  return (
    <div className="flex shrink-0 items-center gap-0.5">
      {showIcs && (
        <button
          type="button"
          aria-label={`Download interview calendar event for ${application.title}`}
          onClick={() => downloadInterviewIcs(application)}
          className="grid h-7 w-7 cursor-pointer place-items-center rounded-md text-slate-500 transition hover:bg-slate-100 hover:text-indigo-600"
        >
          <CalendarPlus size={13} aria-hidden="true" />
        </button>
      )}
      <button
        type="button"
        aria-label={`Edit ${application.title}`}
        onClick={() => onEdit(application)}
        className="grid h-7 w-7 cursor-pointer place-items-center rounded-md text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
      >
        <Pencil size={13} aria-hidden="true" />
      </button>
      <button
        type="button"
        disabled={pending}
        aria-label={`Remove ${application.title}`}
        onClick={() => void onRemove(application.id)}
        className="grid h-7 w-7 cursor-pointer place-items-center rounded-md text-slate-400 transition hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
      >
        <Trash2 size={13} aria-hidden="true" />
      </button>
    </div>
  );
}
