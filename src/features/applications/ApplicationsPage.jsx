import { useDemoMode } from '../demo/useDemoMode';
import { PipelineWorkspace } from './components/PipelineWorkspace';

export function ApplicationsPage() {
  const { isDemoMode } = useDemoMode();

  return (
    <div className="mx-auto w-[min(1440px,calc(100%-2rem))] py-7 pb-12 sm:w-[min(1440px,calc(100%-3rem))]">
      <div className="mb-5">
        <p className="text-[11px] font-bold tracking-wider text-indigo-600 uppercase">
          Application tracking
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
          My applications
        </h1>
        <p className="mt-1 text-xs text-slate-600">
          {isDemoMode
            ? 'Demo Mode active: track sample pipeline stages locally in your browser.'
            : 'Manage your application stages, resume versions, and follow-up dates across your account.'}
        </p>
      </div>
      <PipelineWorkspace />
    </div>
  );
}
