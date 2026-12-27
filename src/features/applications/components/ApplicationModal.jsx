import { X } from 'lucide-react';
import { useRef, useState } from 'react';
import { Button } from '../../../components/ui/Button';
import { RESUME_VERSIONS } from '../../../utils/applicationHelpers';
import { ApplicationModalFields } from './ApplicationModalFields';
import { ApplicationNotesEditor } from './ApplicationNotesEditor';

export function ApplicationModal({ application, resumes = [], onClose, onSave, onSaveNotes }) {
  const [status, setStatus] = useState(application.status);
  const [resumeVersion, setResumeVersion] = useState(application.resume_version);
  const [resumeId, setResumeId] = useState(application.resumeId ?? '');
  const [followUpDate, setFollowUpDate] = useState(application.follow_up_date ?? '');
  const [notes, setNotes] = useState(application.notes ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const notesControlRef = useRef(null);

  const resumeOptions = resumes.length > 0
    ? resumes.map((r) => ({ id: r.id, label: r.label }))
    : RESUME_VERSIONS.map((v) => ({ id: '', label: v }));

  function handleResumeSelect(value) {
    const match = resumeOptions.find((opt) => (opt.id || opt.label) === value);
    setResumeId(match?.id ?? '');
    setResumeVersion(match?.label ?? value);
  }

  function handleClose() {
    notesControlRef.current?.flush();
    onClose();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const currentNotes = notesControlRef.current?.getValue() ?? notes;
    notesControlRef.current?.markCommitted(currentNotes);
    setSaving(true);
    setError(null);
    try {
      await onSave(application.id, {
        status,
        resume_version: resumeVersion,
        ...(resumeId ? { resume_id: resumeId } : {}),
        follow_up_date: followUpDate || null,
        notes: currentNotes,
      });
      onClose();
    } catch (err) {
      setError(err?.message || 'Could not save changes.');
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/40 p-4" role="dialog" aria-modal="true" aria-labelledby="edit-app-title">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="edit-app-title" className="text-lg font-bold text-slate-900">Edit application</h2>
            <p className="mt-0.5 text-xs text-slate-600">{application.title} · {application.company}</p>
          </div>
          <button type="button" onClick={handleClose} aria-label="Close modal" className="grid h-8 w-8 cursor-pointer place-items-center rounded-lg text-slate-500 hover:bg-slate-100">
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        <form className="mt-5 flex flex-col gap-4" onSubmit={handleSubmit}>
          <ApplicationModalFields
            application={application}
            status={status}
            onStatusChange={setStatus}
            resumeValue={resumeId || resumeVersion}
            resumeOptions={resumeOptions}
            onResumeChange={handleResumeSelect}
            followUpDate={followUpDate}
            onFollowUpChange={setFollowUpDate}
            notes={notes}
          />
          <ApplicationNotesEditor
            key={application.id}
            applicationId={application.id}
            initialNotes={application.notes ?? ''}
            onChangeNotes={setNotes}
            onCommitNotes={(id, val) => onSaveNotes?.(id, { notes: val })}
            registerControl={(ctrl) => { notesControlRef.current = ctrl; }}
          />
          {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700" role="alert">{error}</p>}
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="secondary" onClick={handleClose}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</Button>
          </div>
        </form>
      </div>
    </div>
  );
}
