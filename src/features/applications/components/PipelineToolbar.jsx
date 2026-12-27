import { Download, FileText, LayoutGrid, Plus, RotateCcw, Table2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../../components/ui/Button';

export function PipelineToolbar({
  isDemoMode, availableJobs, viewMode, onViewChange,
  onTrackDemoJob, onResetDemo, onOpenResumes, onExportJson,
}) {
  const [selectedJobId, setSelectedJobId] = useState('');

  function handleAdd(event) {
    event.preventDefault();
    const job = availableJobs.find((item) => item.id === selectedJobId) ?? availableJobs[0];
    if (!job) return;
    void onTrackDemoJob(job);
    setSelectedJobId('');
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
      {isDemoMode ? (
        <form className="flex flex-1 flex-wrap items-center gap-2" onSubmit={handleAdd}>
          <select
            aria-label="Add demo job to pipeline"
            value={selectedJobId}
            onChange={(e) => setSelectedJobId(e.target.value)}
            disabled={availableJobs.length === 0}
            className="h-8 min-w-[220px] flex-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none"
          >
            <option value="">{availableJobs.length > 0 ? 'Select a role to track…' : 'All demo roles tracked'}</option>
            {availableJobs.map((job) => (
              <option key={job.id} value={job.id}>{job.title} — {job.company}</option>
            ))}
          </select>
          <Button type="submit" disabled={availableJobs.length === 0}>
            <Plus size={14} aria-hidden="true" />
            Add to pipeline
          </Button>
        </form>
      ) : (
        <div className="flex items-center gap-2 text-xs text-slate-600">
          <span>Track more opportunities from</span>
          <Link className="font-semibold text-indigo-600 hover:underline" to="/jobs">the jobs board</Link>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5" role="group" aria-label="Pipeline view mode">
          <button
            type="button"
            aria-pressed={viewMode === 'kanban'}
            onClick={() => onViewChange('kanban')}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition ${
              viewMode === 'kanban' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <LayoutGrid size={13} aria-hidden="true" />
            Kanban
          </button>
          <button
            type="button"
            aria-pressed={viewMode === 'table'}
            onClick={() => onViewChange('table')}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition ${
              viewMode === 'table' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Table2 size={13} aria-hidden="true" />
            Table
          </button>
        </div>
        <Button type="button" variant="secondary" onClick={onOpenResumes}>
          <FileText size={13} aria-hidden="true" />
          Resumes
        </Button>
        <Button type="button" variant="secondary" onClick={onExportJson}>
          <Download size={13} aria-hidden="true" />
          Export JSON
        </Button>
        {isDemoMode && (
          <Button type="button" variant="secondary" onClick={() => void onResetDemo()}>
            <RotateCcw size={13} aria-hidden="true" />
            Reset demo data
          </Button>
        )}
      </div>
    </div>
  );
}
