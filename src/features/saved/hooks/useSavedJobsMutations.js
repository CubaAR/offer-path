import { useCallback, useRef, useState } from 'react';
import { databaseErrorMessage } from '../savedJobsHelpers';

export function useSavedJobsMutations({ ownerId, activeOwnerId, savedState, setSavedState }) {
  const inFlight = useRef(new Set());
  const [pendingState, setPendingState] = useState(null);
  const [actionError, setActionError] = useState(null);

  const toggleRemoteSaved = useCallback(
    async (job) => {
      if (!ownerId) {
        setActionError({ ownerId: '', jobId: job.id, message: 'Log in to save jobs to your account.' });
        return;
      }

      const requestKey = `${ownerId}:${job.id}`;
      if (inFlight.current.has(requestKey)) return;
      inFlight.current.add(requestKey);
      setPendingState((current) => ({
        ownerId,
        ids: [...(current?.ownerId === ownerId ? current.ids : []), job.id],
      }));
      setActionError(null);

      try {
        const currentlySaved =
          savedState?.ownerId === ownerId &&
          savedState.jobs.some((savedJob) => savedJob.id === job.id);
        const savedJobsService = await import('../../../services/supabase/savedJobsApi');
        if (currentlySaved) await savedJobsService.removeSavedJob(ownerId, job.id);
        else await savedJobsService.saveJob(ownerId, job);

        const updatedJobs = currentlySaved
          ? (savedState?.jobs ?? []).filter((savedJob) => savedJob.id !== job.id)
          : [job, ...(savedState?.jobs ?? []).filter((savedJob) => savedJob.id !== job.id)];
        if (activeOwnerId.current === ownerId) {
          setSavedState({ ownerId, jobs: updatedJobs, loading: false, error: null });
        }
        try {
          const jobs = await savedJobsService.getSavedJobs(ownerId);
          if (activeOwnerId.current === ownerId) {
            setSavedState({ ownerId, jobs, loading: false, error: null });
          }
        } catch (error) {
          if (activeOwnerId.current === ownerId) {
            setSavedState({
              ownerId,
              jobs: updatedJobs,
              loading: false,
              error: `Your saved-job change was made, but the list could not be refreshed. ${databaseErrorMessage(error)}`,
            });
          }
        }
      } catch (error) {
        if (activeOwnerId.current === ownerId) {
          setActionError({
            ownerId,
            jobId: job.id,
            message: databaseErrorMessage(error, 'update'),
          });
        }
      } finally {
        inFlight.current.delete(requestKey);
        if (activeOwnerId.current === ownerId) {
          setPendingState((current) => ({
            ownerId,
            ids:
              current?.ownerId === ownerId
                ? current.ids.filter((pendingId) => pendingId !== job.id)
                : [],
          }));
        }
      }
    },
    [activeOwnerId, ownerId, savedState, setSavedState],
  );

  const pendingJobIds = ownerId && pendingState?.ownerId === ownerId ? pendingState.ids : [];
  const visibleActionError =
    actionError && actionError.ownerId === (ownerId ?? '') ? actionError : null;

  return { pendingJobIds, visibleActionError, toggleRemoteSaved };
}
