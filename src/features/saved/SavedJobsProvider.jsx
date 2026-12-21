import { useCallback, useEffect, useMemo, useState } from 'react';
import { getDemoSavedJobs, toggleDemoSavedJob } from '../../services/demo/demoSource';
import { useAuth } from '../auth/useAuth';
import { useDemoMode } from '../demo/useDemoMode';
import { SavedJobsContext } from './SavedJobsContextStore';
import { useSavedJobsLoader } from './hooks/useSavedJobsLoader';
import { useSavedJobsMutations } from './hooks/useSavedJobsMutations';

const emptyJobs = [];
const emptyPending = [];

export function SavedJobsProvider({ children }) {
  const { user } = useAuth();
  const { isDemoMode, demoVersion } = useDemoMode();
  const ownerId = user?.id ?? null;
  const [reloadVersion, setReloadVersion] = useState(0);
  const [demoState, setDemoState] = useState({ key: '', jobs: emptyJobs });
  const demoKey = `${demoVersion}:${reloadVersion}`;

  useEffect(() => {
    if (ownerId || !isDemoMode) return;
    let active = true;
    void getDemoSavedJobs().then((loaded) => {
      if (active) setDemoState({ key: demoKey, jobs: loaded });
    });
    return () => { active = false; };
  }, [demoKey, isDemoMode, ownerId]);

  const { activeOwnerId, savedState, setSavedState } = useSavedJobsLoader(ownerId, reloadVersion);
  const { pendingJobIds, visibleActionError, toggleRemoteSaved } = useSavedJobsMutations({
    ownerId,
    activeOwnerId,
    savedState,
    setSavedState,
  });

  const reload = useCallback(() => {
    if (ownerId) {
      setSavedState((current) =>
        current?.ownerId === ownerId ? { ...current, loading: true, error: null } : current,
      );
    }
    setReloadVersion((version) => version + 1);
  }, [ownerId, setSavedState]);

  const toggleSaved = useCallback(
    async (job) => {
      if (!ownerId && isDemoMode) {
        const nextJobs = await toggleDemoSavedJob(job);
        setDemoState({ key: demoKey, jobs: nextJobs });
        return;
      }
      await toggleRemoteSaved(job);
    },
    [demoKey, isDemoMode, ownerId, toggleRemoteSaved],
  );

  const demoJobs = demoState.key === demoKey ? demoState.jobs : emptyJobs;
  const jobs = ownerId
    ? (savedState?.ownerId === ownerId ? savedState.jobs : emptyJobs)
    : isDemoMode ? demoJobs : emptyJobs;
  const loading = ownerId
    ? Boolean(savedState?.ownerId !== ownerId) || Boolean(savedState?.ownerId === ownerId && savedState.loading)
    : Boolean(isDemoMode && demoState.key !== demoKey);
  const error = ownerId && savedState?.ownerId === ownerId ? savedState.error : null;

  const value = useMemo(
    () => ({
      jobs,
      loading,
      error,
      actionError: visibleActionError,
      pendingJobIds: ownerId ? pendingJobIds : emptyPending,
      isSaved: (jobId) => jobs.some((job) => job.id === jobId),
      isPending: (jobId) => (ownerId ? pendingJobIds.includes(jobId) : false),
      toggleSaved,
      reload,
    }),
    [error, jobs, loading, ownerId, pendingJobIds, reload, toggleSaved, visibleActionError],
  );

  return <SavedJobsContext.Provider value={value}>{children}</SavedJobsContext.Provider>;
}
