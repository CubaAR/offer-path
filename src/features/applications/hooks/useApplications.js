import { useCallback, useEffect, useMemo, useState } from 'react';
import { useOptimisticAction } from '../../../hooks/useOptimisticAction';
import { useAuth } from '../../auth/useAuth';
import { useDemoMode } from '../../demo/useDemoMode';
import {
  applyColumnReorderInStore,
  emitApplicationsState,
  ensureApplicationsLoaded,
  getApplicationsSnapshot,
  loadAvailableDemoJobs,
  patchApplicationInStore,
  removeApplicationAction,
  reorderApplicationsRemote,
  subscribeApplications,
  trackApplicationAction,
  updateApplicationRemote,
} from '../applicationsStore';

export function useApplications({ includeAvailableJobs = false } = {}) {
  const { user } = useAuth();
  const { isDemoMode, demoVersion, resetDemo } = useDemoMode();
  const userId = isDemoMode ? null : user?.id ?? null;
  const modeKey = isDemoMode ? `demo:${demoVersion}` : userId ? `user:${userId}` : 'guest';
  const { runOptimistic, isPending: isLanePending, flush: flushOptimistic } = useOptimisticAction();

  const [snapshot, setSnapshot] = useState(() => {
    const current = getApplicationsSnapshot();
    if (current.key === modeKey) return current;
    return { ...current, key: modeKey, items: [], loading: Boolean(isDemoMode || userId), error: null };
  });
  const [availableJobs, setAvailableJobs] = useState([]);

  useEffect(() => {
    const unsubscribe = subscribeApplications((next) => setSnapshot(next));
    void ensureApplicationsLoaded({ modeKey, isDemoMode, userId });
    return unsubscribe;
  }, [isDemoMode, modeKey, userId]);

  const applications = useMemo(
    () => (snapshot.key === modeKey ? snapshot.items : []),
    [modeKey, snapshot.items, snapshot.key],
  );

  useEffect(() => {
    if (!isDemoMode || !includeAvailableJobs) return;
    let active = true;
    void loadAvailableDemoJobs(applications).then((list) => {
      if (active) setAvailableJobs(list);
    });
    return () => { active = false; };
  }, [applications, includeAvailableJobs, isDemoMode]);

  const loading = snapshot.key === modeKey ? snapshot.loading : Boolean(isDemoMode || userId);
  const error = snapshot.key === modeKey ? snapshot.error : null;

  const trackJob = useCallback(
    (job, overrides = {}) => trackApplicationAction({ modeKey, isDemoMode, userId, job, overrides }),
    [isDemoMode, modeKey, userId],
  );

  const updateApplication = useCallback(
    (appId, updates) => {
      if (!isDemoMode && !userId) return Promise.resolve(null);
      const current = getApplicationsSnapshot().items.find((item) => item.id === appId);
      const isNotesOnly = Object.keys(updates).length === 1 && updates.notes !== undefined;
      const laneKey = isNotesOnly ? `${appId}:notes` : updates.status !== undefined ? `${appId}:status` : `${appId}:meta`;
      const confirmedFields = current
        ? Object.fromEntries(Object.keys(updates).map((k) => [k, current[k]]))
        : {};

      return runOptimistic(laneKey, {
        snapshot: confirmedFields,
        applyOptimistic: () => patchApplicationInStore(appId, updates),
        commit: async () => {
          const updated = await updateApplicationRemote({ isDemoMode, userId, appId, updates });
          patchApplicationInStore(appId, updated);
          return Object.fromEntries(Object.keys(updates).map((k) => [k, updated[k]]));
        },
        rollback: (confirmed, err) => {
          patchApplicationInStore(appId, confirmed);
          emitApplicationsState({
            actionError: { appId, message: err?.message || 'Could not update application.' },
          });
        },
      });
    },
    [isDemoMode, runOptimistic, userId],
  );

  const updateStage = useCallback(
    (appId, status) => updateApplication(appId, { status }),
    [updateApplication],
  );

  const moveApplication = useCallback(
    (appId, targetStatus, plan) => {
      if (!isDemoMode && !userId) return Promise.resolve(null);
      const currentItems = getApplicationsSnapshot().items;
      const currentItem = currentItems.find((item) => item.id === appId);
      if (!currentItem) return Promise.resolve(null);
      const patches = plan.patches.map((p) => (p.id === appId ? { ...p, status: targetStatus } : p));
      const prevPatches = patches.map((p) => {
        const orig = currentItems.find((item) => item.id === p.id);
        return { id: p.id, status: orig?.status ?? targetStatus, position: orig?.position ?? p.position };
      });

      return runOptimistic(`${appId}:status`, {
        snapshot: prevPatches,
        applyOptimistic: () => applyColumnReorderInStore(targetStatus, patches),
        commit: async () => {
          await reorderApplicationsRemote({ isDemoMode, userId, patches });
          return patches;
        },
        rollback: (confirmedPrev, err) => {
          applyColumnReorderInStore(currentItem.status, confirmedPrev);
          emitApplicationsState({
            actionError: { appId, message: err?.message || 'Could not reorder application.' },
          });
        },
      });
    },
    [isDemoMode, runOptimistic, userId],
  );

  const removeApplication = useCallback(
    (appId) => removeApplicationAction({ modeKey, isDemoMode, userId, appId }),
    [isDemoMode, modeKey, userId],
  );

  const reload = useCallback(
    () => ensureApplicationsLoaded({ modeKey, isDemoMode, userId, force: true }),
    [isDemoMode, modeKey, userId],
  );

  return {
    applications,
    availableJobs: isDemoMode && includeAvailableJobs ? availableJobs : [],
    loading,
    error,
    actionError: snapshot.actionError,
    isDemoMode,
    canTrack: Boolean(isDemoMode || userId),
    isTracked: useCallback((jobId) => applications.some((app) => app.jobId === jobId), [applications]),
    isTrackingPending: useCallback((jobId) => snapshot.pendingJobIds.includes(jobId), [snapshot.pendingJobIds]),
    isAppPending: useCallback(
      (appId) => snapshot.pendingAppIds.includes(appId) || isLanePending(`${appId}:status`),
      [isLanePending, snapshot.pendingAppIds],
    ),
    trackJob,
    updateApplication,
    updateStage,
    moveApplication,
    removeApplication,
    reload,
    resetDemo,
    flushOptimistic,
  };
}
