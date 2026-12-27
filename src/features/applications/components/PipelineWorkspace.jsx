import { BriefcaseBusiness } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../../components/ui/Button';
import { EmptyState } from '../../../components/ui/EmptyState';
import { ErrorState } from '../../../components/ui/ErrorState';
import { Loading } from '../../../components/ui/Loading';
import { downloadApplicationsJson } from '../../../utils/exportUtils';
import { useApplications } from '../hooks/useApplications';
import { useResumes } from '../hooks/useResumes';
import { ApplicationModal } from './ApplicationModal';
import { ApplicationsTable } from './ApplicationsTable';
import { KanbanBoard } from './KanbanBoard';
import { PipelineStats } from './PipelineStats';
import { PipelineToolbar } from './PipelineToolbar';
import { ResumeManagerModal } from './ResumeManagerModal';

export function PipelineWorkspace() {
  const {
    applications, availableJobs, loading, error, actionError, isDemoMode,
    isAppPending, trackJob, updateStage, moveApplication, updateApplication,
    removeApplication, reload, resetDemo,
  } = useApplications({ includeAvailableJobs: true });
  const resumeMgr = useResumes(reload);
  const [viewMode, setViewMode] = useState('kanban');
  const [editingApp, setEditingApp] = useState(null);
  const [resumesOpen, setResumesOpen] = useState(false);

  if (loading) return <Loading label="Loading application pipeline…" />;
  if (error) {
    return (
      <div className="flex flex-col items-start gap-3">
        <ErrorState title="Could not load applications" message={error} />
        <Button type="button" variant="secondary" onClick={() => void reload()}>Try again</Button>
      </div>
    );
  }

  const boardProps = {
    applications, isAppPending, onStageChange: updateStage,
    onMoveApplication: moveApplication, onEdit: setEditingApp, onRemove: removeApplication,
  };

  return (
    <div className="flex flex-col gap-6">
      <PipelineStats applications={applications} />
      <PipelineToolbar
        isDemoMode={isDemoMode} availableJobs={availableJobs} viewMode={viewMode}
        onViewChange={setViewMode} onTrackDemoJob={trackJob} onResetDemo={resetDemo}
        onOpenResumes={() => setResumesOpen(true)} onExportJson={() => downloadApplicationsJson(applications)}
      />
      {actionError?.appId && (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700" role="alert">
          {actionError.message}
        </p>
      )}
      {applications.length === 0 ? (
        <EmptyState
          icon={BriefcaseBusiness}
          title="No tracked applications yet"
          description="Click Track on any job listing to add it to your pipeline and manage stages, resume versions, and follow-ups."
          action={
            <Link className="inline-flex min-h-10 items-center justify-center rounded-lg bg-[#3157d5] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#2544b2]" to="/jobs">
              Browse opportunities
            </Link>
          }
        />
      ) : viewMode === 'kanban' ? (
        <KanbanBoard {...boardProps} />
      ) : (
        <ApplicationsTable {...boardProps} />
      )}
      {editingApp && (
        <ApplicationModal
          key={editingApp.id} application={editingApp} resumes={resumeMgr.resumes}
          onClose={() => setEditingApp(null)} onSave={updateApplication} onSaveNotes={updateApplication}
        />
      )}
      {resumesOpen && (
        <ResumeManagerModal
          resumes={resumeMgr.resumes} loading={resumeMgr.loading} error={resumeMgr.error}
          onClose={() => setResumesOpen(false)} onUpload={resumeMgr.upload}
          onDownload={resumeMgr.download} onDelete={resumeMgr.remove}
        />
      )}
    </div>
  );
}
