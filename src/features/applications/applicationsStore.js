import { getDataSource } from '../../services/dataSource';
import { loadDemoJobs } from '../../services/demo/demoSource';
import {
  addDaysIso,
  DEFAULT_RESUME_VERSION,
  normalizeApplicationRecord,
  normalizeStatus,
  todayIso,
} from '../../utils/applicationHelpers';
import { STEP } from '../../utils/position';

const INITIAL_STATE = {
  key: '',
  items: [],
  loading: false,
  error: null,
  pendingJobIds: [],
  pendingAppIds: [],
  actionError: null,
};

let storeState = { ...INITIAL_STATE };
const listeners = new Set();
const inFlightLoads = new Map();

export function emitApplicationsState(patch) {
  storeState = { ...storeState, ...patch };
  for (const listener of listeners) listener(storeState);
}

export function subscribeApplications(listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      storeState = { ...INITIAL_STATE };
      inFlightLoads.clear();
    }
  };
}

export function getApplicationsSnapshot() {
  return storeState;
}

export function patchApplicationInStore(appId, patch) {
  emitApplicationsState({
    items: storeState.items.map((item) =>
      item.id === appId
        ? normalizeApplicationRecord({
            ...item,
            ...patch,
            status: patch.status !== undefined ? normalizeStatus(patch.status) : item.status,
          })
        : item,
    ),
    actionError: null,
  });
}

export function applyColumnReorderInStore(status, patches) {
  const patchMap = new Map(patches.map((p) => [p.id, p]));
  const next = storeState.items.map((item) => {
    const p = patchMap.get(item.id);
    if (!p) return item;
    return normalizeApplicationRecord({
      ...item,
      status: p.status !== undefined ? normalizeStatus(p.status) : status,
      position: p.position,
    });
  });
  next.sort((a, b) => (a.position ?? STEP) - (b.position ?? STEP));
  emitApplicationsState({ items: next, actionError: null });
}

export async function ensureApplicationsLoaded({ modeKey, isDemoMode, userId, force = false }) {
  if (!isDemoMode && !userId) {
    emitApplicationsState({ key: modeKey, items: [], loading: false, error: null });
    return;
  }
  if (!force && storeState.key === modeKey && !storeState.error) return;
  if (inFlightLoads.has(modeKey)) return inFlightLoads.get(modeKey);

  emitApplicationsState({
    key: modeKey,
    items: storeState.key === modeKey ? storeState.items : [],
    loading: true,
    error: null,
  });

  const promise = (async () => {
    try {
      const source = getDataSource({ isDemoMode, userId });
      const items = await source.applications.list();
      if (listeners.size > 0) emitApplicationsState({ key: modeKey, items, loading: false, error: null });
    } catch (error) {
      const message = error?.message || 'Could not load applications.';
      if (listeners.size > 0) emitApplicationsState({ key: modeKey, items: [], loading: false, error: message });
    } finally {
      inFlightLoads.delete(modeKey);
    }
  })();

  inFlightLoads.set(modeKey, promise);
  return promise;
}

export async function trackApplicationAction({ modeKey, isDemoMode, userId, job, overrides = {} }) {
  const payload = {
    jobId: job.id,
    title: job.title,
    company: job.company,
    location: job.location ?? 'Remote',
    applyUrl: job.applyUrl ?? null,
    status: normalizeStatus(overrides.status ?? 'applied'),
    resume_version: overrides.resume_version ?? DEFAULT_RESUME_VERSION,
    follow_up_date: overrides.follow_up_date !== undefined ? overrides.follow_up_date : addDaysIso(7),
    appliedAt: overrides.appliedAt ?? todayIso(),
    notes: overrides.notes ?? '',
  };

  if (!isDemoMode && !userId) {
    emitApplicationsState({ actionError: { jobId: job.id, message: 'Log in to track applications.' } });
    return null;
  }

  const existing = storeState.items.find((item) => item.jobId === job.id);
  if (existing) return existing;

  emitApplicationsState({ pendingJobIds: [...storeState.pendingJobIds, job.id], actionError: null });
  try {
    const source = getDataSource({ isDemoMode, userId });
    const created = await source.applications.create(payload);
    const filtered = storeState.items.filter((item) => item.id !== created.id && item.jobId !== created.jobId);
    emitApplicationsState({ key: modeKey, items: [created, ...filtered], actionError: null });
    return created;
  } catch (error) {
    emitApplicationsState({
      actionError: {
        jobId: job.id,
        message: error?.message || 'Could not track this application.',
      },
    });
    return null;
  } finally {
    emitApplicationsState({ pendingJobIds: storeState.pendingJobIds.filter((id) => id !== job.id) });
  }
}

export async function updateApplicationRemote({ isDemoMode, userId, appId, updates }) {
  const source = getDataSource({ isDemoMode, userId });
  return source.applications.update(appId, updates);
}

export async function reorderApplicationsRemote({ isDemoMode, userId, patches }) {
  const source = getDataSource({ isDemoMode, userId });
  return source.applications.reorder(patches);
}

export async function removeApplicationAction({ modeKey, isDemoMode, userId, appId }) {
  if (!isDemoMode && !userId) return;

  emitApplicationsState({ pendingAppIds: [...storeState.pendingAppIds, appId], actionError: null });
  try {
    const source = getDataSource({ isDemoMode, userId });
    await source.applications.remove(appId);
    emitApplicationsState({
      key: modeKey,
      items: storeState.items.filter((item) => item.id !== appId),
      actionError: null,
    });
  } catch (error) {
    emitApplicationsState({
      actionError: { appId, message: error?.message || 'Could not remove application.' },
    });
  } finally {
    emitApplicationsState({ pendingAppIds: storeState.pendingAppIds.filter((id) => id !== appId) });
  }
}

export async function loadAvailableDemoJobs(applications) {
  const jobs = await loadDemoJobs();
  return jobs.filter((job) => !applications.some((app) => app.jobId === job.id));
}
