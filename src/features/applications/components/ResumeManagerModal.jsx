import { Download, FileText, Trash2, Upload, X } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../../../components/ui/Button';

export function ResumeManagerModal({ resumes, loading, error, onClose, onUpload, onDownload, onDelete }) {
  const [label, setLabel] = useState('');
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState(null);

  async function handleUpload(event) {
    event.preventDefault();
    if (!file) return;
    setSubmitting(true);
    setActionError(null);
    try {
      await onUpload(file, label || file.name);
      setLabel('');
      setFile(null);
    } catch (err) {
      setActionError(err?.message || 'Could not upload resume.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/40 p-4" role="dialog" aria-modal="true" aria-labelledby="resume-mgr-title">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="resume-mgr-title" className="text-lg font-bold text-slate-900">Resume versions</h2>
            <p className="mt-0.5 text-xs text-slate-600">Upload PDF or DOCX files (max 5 MB) and attach them to applications.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close resume manager" className="grid h-8 w-8 cursor-pointer place-items-center rounded-lg text-slate-500 hover:bg-slate-100">
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <form className="mt-4 flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5" onSubmit={handleUpload}>
          <div className="grid gap-2 sm:grid-cols-2">
            <input type="text" placeholder="Version label (e.g. Frontend v2)" value={label} onChange={(e) => setLabel(e.target.value)} className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900 focus:border-[#3157d5] focus:outline-none" />
            <input type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="text-xs text-slate-600 file:mr-2 file:rounded-md file:border-0 file:bg-indigo-50 file:px-2.5 file:py-1.5 file:text-xs file:font-semibold file:text-indigo-700" />
          </div>
          <div className="flex justify-end">
            <Button type="submit" disabled={!file || submitting}>
              <Upload size={13} aria-hidden="true" />
              {submitting ? 'Uploading…' : 'Upload resume'}
            </Button>
          </div>
        </form>

        {(actionError || error) && (
          <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700" role="alert">
            {actionError || error}
          </p>
        )}

        <ul className="mt-4 max-h-60 divide-y divide-slate-100 overflow-y-auto">
          {loading ? (
            <li className="py-4 text-center text-xs text-slate-500">Loading resumes…</li>
          ) : resumes.length === 0 ? (
            <li className="py-4 text-center text-xs text-slate-500">No resumes uploaded yet.</li>
          ) : (
            resumes.map((resume) => (
              <li key={resume.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <FileText size={15} className="shrink-0 text-indigo-600" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-900">{resume.label}</p>
                    <p className="truncate text-[11px] text-slate-500">{resume.fileName} · {Math.max(1, Math.round((resume.sizeBytes ?? 0) / 1024))} KB</p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button type="button" onClick={() => void onDownload(resume)} aria-label={`Download ${resume.label}`} className="grid h-7 w-7 cursor-pointer place-items-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900">
                    <Download size={13} aria-hidden="true" />
                  </button>
                  <button type="button" onClick={() => void onDelete(resume)} aria-label={`Delete ${resume.label}`} className="grid h-7 w-7 cursor-pointer place-items-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-700">
                    <Trash2 size={13} aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  );
}
