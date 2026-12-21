import { BriefcaseBusiness } from 'lucide-react';
import { JobPreviewHeader } from './JobPreviewHeader';
import { JobPreviewSections } from './JobPreviewSections';

export function JobPreviewPane({ job, mobileOpen, onCloseMobile }) {
  if (!job) {
    return (
      <aside
        className="hidden rounded-xl border border-dashed border-slate-200 bg-white p-8 text-center lg:sticky lg:top-4 lg:block"
        aria-label="Job preview"
      >
        <BriefcaseBusiness size={28} className="mx-auto text-slate-300" aria-hidden="true" />
        <p className="mt-2 text-xs font-semibold text-slate-600">
          Select a job to preview full details
        </p>
      </aside>
    );
  }

  return (
    <>
      <aside
        aria-label="Job preview"
        className="hidden rounded-xl border border-slate-200 bg-white shadow-xs lg:sticky lg:top-4 lg:flex lg:max-h-[calc(100vh-2rem)] lg:flex-col"
      >
        <JobPreviewHeader job={job} />
        <div className="flex-1 overflow-y-auto p-4">
          <JobPreviewSections job={job} />
        </div>
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-slate-900/40 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Job preview"
        >
          <div className="flex max-h-[88vh] w-full flex-col rounded-t-2xl bg-white shadow-xl">
            <JobPreviewHeader job={job} onClose={onCloseMobile} />
            <div className="flex-1 overflow-y-auto p-4">
              <JobPreviewSections job={job} />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
