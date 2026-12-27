import { CalendarPlus } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { APPLICATION_STAGES } from '../../../utils/applicationHelpers';
import { downloadInterviewIcs } from '../../../utils/exportUtils';

export function ApplicationModalFields({
  application,
  status,
  onStatusChange,
  resumeValue,
  resumeOptions,
  onResumeChange,
  followUpDate,
  onFollowUpChange,
  notes,
}) {
  return (
    <>
      <label className="flex flex-col gap-1.5 text-xs font-semibold text-slate-700">
        Stage
        <select value={status} onChange={(e) => onStatusChange(e.target.value)} className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-900 focus:border-[#3157d5] focus:outline-none">
          {APPLICATION_STAGES.map((stage) => (
            <option key={stage.id} value={stage.id}>{stage.label}</option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1.5 text-xs font-semibold text-slate-700">
        Resume version
        <select value={resumeValue} onChange={(e) => onResumeChange(e.target.value)} className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-900 focus:border-[#3157d5] focus:outline-none">
          {resumeOptions.map((opt) => (
            <option key={opt.id || opt.label} value={opt.id || opt.label}>{opt.label}</option>
          ))}
        </select>
      </label>
      <div className="flex items-end gap-2">
        <label className="flex flex-1 flex-col gap-1.5 text-xs font-semibold text-slate-700">
          Follow-up date
          <input type="date" value={followUpDate} onChange={(e) => onFollowUpChange(e.target.value)} className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-900 focus:border-[#3157d5] focus:outline-none" />
        </label>
        <Button type="button" variant="secondary" onClick={() => downloadInterviewIcs({ ...application, follow_up_date: followUpDate || null, notes })}>
          <CalendarPlus size={14} aria-hidden="true" />
          .ics
        </Button>
      </div>
    </>
  );
}
