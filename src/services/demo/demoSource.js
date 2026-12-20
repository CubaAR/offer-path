import {
  addDaysIso,
  APPLICATION_STAGES,
  DEFAULT_RESUME_VERSION,
  DEFAULT_TARGET_SKILLS,
  normalizeApplicationRecord,
  normalizeStatus,
  todayIso,
} from '../../utils/applicationHelpers';
import { STEP } from '../../utils/position';

export const KEY = 'offerpath:demo:v1:applications';
const DEMO_MODE_KEY = 'offerpath:demo:v1:enabled';
const DEMO_SAVED_KEY = 'offerpath:demo:v1:saved-jobs';
const DEMO_SAVED_SEEDED_KEY = 'offerpath:demo:v1:saved-seeded';
const DEMO_APPS_SEEDED_KEY = 'offerpath:demo:v1:apps-seeded';
const DEMO_SKILLS_KEY = 'offerpath:demo:v1:target-skills';
const DEMO_RESUMES_KEY = 'offerpath:demo:v1:resumes';
const DEMO_RESUMES_SEEDED_KEY = 'offerpath:demo:v1:resumes-seeded';

export { APPLICATION_STAGES, DEFAULT_TARGET_SKILLS };

let cachedSeedJobs = null;

export async function loadDemoJobs() {
  if (cachedSeedJobs) return cachedSeedJobs;
  const module = await import('../../data/jobs.seed.json');
  cachedSeedJobs = Array.isArray(module.default) ? module.default : [];
  return cachedSeedJobs;
}

function generateId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function getDefaultStorage() {
  if (typeof localStorage !== 'undefined') return localStorage;
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

function safeRead(storage, key) {
  try {
    return storage?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

function safeWrite(storage, key, value) {
  try {
    storage?.setItem(key, value);
  } catch {
    // Ignore storage quota or privacy mode errors
  }
}

function sortApplications(items) {
  return [...items].sort((a, b) => {
    const posDiff = (a.position ?? STEP) - (b.position ?? STEP);
    if (posDiff !== 0) return posDiff;
    return String(b.createdAt ?? '').localeCompare(String(a.createdAt ?? ''));
  });
}

export function createDemoApplications(storage = getDefaultStorage()) {
  function readList() {
    const raw = safeRead(storage, KEY);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return sortApplications(parsed.map(normalizeApplicationRecord).filter(Boolean));
    } catch {
      return [];
    }
  }

  function writeList(items) {
    const sorted = sortApplications(items);
    safeWrite(storage, KEY, JSON.stringify(sorted));
    return sorted;
  }

  async function list() {
    return readList();
  }

  async function create(input = {}) {
    const current = readList();
    const clientRef = input.clientRef ?? input.client_ref ?? generateId();
    const existing = current.find((item) => item.clientRef === clientRef);
    if (existing) return existing;

    const status = normalizeStatus(input.status ?? input.stage ?? 'applied');
    const columnItems = current.filter((item) => item.status === status);
    const maxPos = columnItems.reduce((max, item) => Math.max(max, item.position ?? 0), 0);
    const position = Number.isFinite(Number(input.position)) ? Number(input.position) : maxPos + STEP;
    const now = new Date().toISOString();

    const record = normalizeApplicationRecord({
      id: generateId(),
      client_ref: clientRef,
      job_id: input.jobId ?? input.job_id ?? '',
      title: input.title ?? 'Untitled role',
      company: input.company ?? 'Unknown company',
      location: input.location ?? 'Remote',
      apply_url: input.applyUrl ?? input.apply_url ?? null,
      status,
      position,
      resume_id: input.resumeId ?? input.resume_id ?? null,
      resume_version: input.resumeVersion ?? input.resume_version ?? DEFAULT_RESUME_VERSION,
      notes: typeof input.notes === 'string' ? input.notes : '',
      follow_up_date: input.followUpDate !== undefined
        ? input.followUpDate
        : input.follow_up_date !== undefined
          ? input.follow_up_date
          : addDaysIso(7),
      applied_at: input.appliedAt ?? input.applied_at ?? todayIso(),
      last_activity_at: now,
      created_at: now,
    });

    writeList([record, ...current]);
    return record;
  }

  async function update(id, patch = {}) {
    const current = readList();
    const idx = current.findIndex((item) => item.id === id);
    if (idx === -1) throw new Error('NOT_FOUND');

    const prev = current[idx];
    const nextStatus = patch.status !== undefined
      ? normalizeStatus(patch.status)
      : patch.stage !== undefined
        ? normalizeStatus(patch.stage)
        : prev.status;
    const nextNotes = patch.notes !== undefined ? patch.notes : prev.notes;
    const activityChanged = nextStatus !== prev.status || nextNotes !== prev.notes;

    const updated = normalizeApplicationRecord({
      ...prev,
      ...patch,
      id: prev.id,
      clientRef: prev.clientRef,
      status: nextStatus,
      notes: nextNotes,
      lastActivityAt: activityChanged ? new Date().toISOString() : prev.lastActivityAt,
    });

    const next = [...current];
    next[idx] = updated;
    writeList(next);
    return updated;
  }

  async function reorder(patches = []) {
    const current = readList();
    const map = new Map(current.map((item) => [item.id, item]));
    for (const patch of patches) {
      const existing = map.get(patch.id);
      if (!existing) throw new Error('NOT_FOUND');
      const nextStatus = patch.status !== undefined ? normalizeStatus(patch.status) : existing.status;
      const activityChanged = nextStatus !== existing.status;
      map.set(
        patch.id,
        normalizeApplicationRecord({
          ...existing,
          status: nextStatus,
          position: Number.isFinite(Number(patch.position)) ? Number(patch.position) : existing.position,
          lastActivityAt: activityChanged ? new Date().toISOString() : existing.lastActivityAt,
        }),
      );
    }
    return writeList([...map.values()]);
  }

  async function remove(id) {
    const current = readList();
    const exists = current.some((item) => item.id === id);
    if (!exists) throw new Error('NOT_FOUND');
    writeList(current.filter((item) => item.id !== id));
  }

  return { list, create, update, reorder, remove };
}

function buildInitialDemoSeedApps(jobs) {
  return [
    {
      id: 'app-verve-1',
      clientRef: 'seed-app-verve-1',
      jobId: jobs[0].id,
      title: jobs[0].title,
      company: jobs[0].company,
      location: jobs[0].location,
      status: 'technical',
      position: STEP,
      resume_version: 'React_Specialist.pdf',
      follow_up_date: addDaysIso(3),
      appliedAt: addDaysIso(-5),
      notes: 'Technical architecture round scheduled for Thursday.',
      applyUrl: jobs[0].applyUrl,
    },
    {
      id: 'app-lumen-2',
      clientRef: 'seed-app-lumen-2',
      jobId: jobs[2].id,
      title: jobs[2].title,
      company: jobs[2].company,
      location: jobs[2].location,
      status: 'screening',
      position: STEP,
      resume_version: 'Frontend_v1.pdf',
      follow_up_date: addDaysIso(-2),
      appliedAt: addDaysIso(-6),
      notes: 'Recruiter call completed; portfolio review next.',
      applyUrl: jobs[2].applyUrl,
    },
    {
      id: 'app-meridian-3',
      clientRef: 'seed-app-meridian-3',
      jobId: jobs[4].id,
      title: jobs[4].title,
      company: jobs[4].company,
      location: jobs[4].location,
      status: 'applied',
      position: STEP,
      resume_version: 'FullStack_v1.pdf',
      follow_up_date: todayIso(),
      appliedAt: addDaysIso(-7),
      notes: 'Submitted tailored frontend & Postgres resume.',
      applyUrl: jobs[4].applyUrl,
    },
    {
      id: 'app-stride-4',
      clientRef: 'seed-app-stride-4',
      jobId: jobs[7].id,
      title: jobs[7].title,
      company: jobs[7].company,
      location: jobs[7].location,
      status: 'offer',
      position: STEP,
      resume_version: 'React_Specialist.pdf',
      follow_up_date: addDaysIso(5),
      appliedAt: addDaysIso(-14),
      notes: 'Reviewing compensation and equity breakdown.',
      applyUrl: jobs[7].applyUrl,
    },
    {
      id: 'app-spark-5',
      clientRef: 'seed-app-spark-5',
      jobId: jobs[22].id,
      title: jobs[22].title,
      company: jobs[22].company,
      location: jobs[22].location,
      status: 'saved',
      position: STEP,
      resume_version: 'FullStack_v1.pdf',
      follow_up_date: null,
      appliedAt: todayIso(),
      notes: 'Strong skill overlap — tailor cover note before applying.',
      applyUrl: jobs[22].applyUrl,
    },
  ].map(normalizeApplicationRecord);
}

function getInitialDemoResumes() {
  return [
    {
      id: 'res-frontend-v1',
      label: 'Frontend_v1.pdf',
      fileName: 'Frontend_v1.pdf',
      storagePath: 'demo/Frontend_v1.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 142000,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'res-fullstack-v1',
      label: 'FullStack_v1.pdf',
      fileName: 'FullStack_v1.pdf',
      storagePath: 'demo/FullStack_v1.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 158000,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'res-react-spec',
      label: 'React_Specialist.pdf',
      fileName: 'React_Specialist.pdf',
      storagePath: 'demo/React_Specialist.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 136000,
      createdAt: new Date().toISOString(),
    },
  ];
}

export function isDemoModeEnabled() {
  return safeRead(getDefaultStorage(), DEMO_MODE_KEY) !== 'false';
}

export function setDemoModeEnabled(enabled) {
  safeWrite(getDefaultStorage(), DEMO_MODE_KEY, enabled ? 'true' : 'false');
}

export async function fetchDemoJobsPage() {
  const jobs = await loadDemoJobs();
  return {
    jobs,
    currentPage: 1,
    hasNextPage: false,
    skippedRecords: 0,
  };
}

export async function getDemoSavedJobs() {
  const storage = getDefaultStorage();
  if (safeRead(storage, DEMO_SAVED_SEEDED_KEY) !== '1') {
    const jobs = await loadDemoJobs();
    const initial = [jobs[0], jobs[2], jobs[5], jobs[8]].filter(Boolean);
    safeWrite(storage, DEMO_SAVED_KEY, JSON.stringify(initial));
    safeWrite(storage, DEMO_SAVED_SEEDED_KEY, '1');
    return initial;
  }
  try {
    const parsed = JSON.parse(safeRead(storage, DEMO_SAVED_KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function toggleDemoSavedJob(job) {
  const storage = getDefaultStorage();
  const current = await getDemoSavedJobs();
  const exists = current.some((item) => item.id === job.id);
  const next = exists ? current.filter((item) => item.id !== job.id) : [job, ...current];
  safeWrite(storage, DEMO_SAVED_KEY, JSON.stringify(next));
  safeWrite(storage, DEMO_SAVED_SEEDED_KEY, '1');
  return next;
}

export function getDemoTargetSkills() {
  const raw = safeRead(getDefaultStorage(), DEMO_SKILLS_KEY);
  if (!raw) return [...DEFAULT_TARGET_SKILLS];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [...DEFAULT_TARGET_SKILLS];
  } catch {
    return [...DEFAULT_TARGET_SKILLS];
  }
}

export function saveDemoTargetSkills(skills) {
  const next = Array.isArray(skills) ? skills : [...DEFAULT_TARGET_SKILLS];
  safeWrite(getDefaultStorage(), DEMO_SKILLS_KEY, JSON.stringify(next));
  return next;
}

export async function ensureDemoApplicationsSeeded(storage = getDefaultStorage()) {
  if (safeRead(storage, DEMO_APPS_SEEDED_KEY) !== '1') {
    const jobs = await loadDemoJobs();
    const initial = buildInitialDemoSeedApps(jobs);
    safeWrite(storage, KEY, JSON.stringify(initial));
    safeWrite(storage, DEMO_APPS_SEEDED_KEY, '1');
    return initial;
  }
  return createDemoApplications(storage).list();
}

export function getDemoResumes(storage = getDefaultStorage()) {
  if (safeRead(storage, DEMO_RESUMES_SEEDED_KEY) !== '1') {
    const initial = getInitialDemoResumes();
    safeWrite(storage, DEMO_RESUMES_KEY, JSON.stringify(initial));
    safeWrite(storage, DEMO_RESUMES_SEEDED_KEY, '1');
    return initial;
  }
  try {
    const parsed = JSON.parse(safeRead(storage, DEMO_RESUMES_KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function uploadDemoResume(file, label, storage = getDefaultStorage()) {
  const maxBytes = 5 * 1024 * 1024;
  const allowedTypes = [
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ];
  if (file.size > maxBytes) {
    throw new Error('Resume file must be 5 MB or smaller.');
  }
  if (file.type && !allowedTypes.includes(file.type)) {
    throw new Error('Only PDF and DOCX files are supported.');
  }
  const current = getDemoResumes(storage);
  const entry = {
    id: generateId(),
    label: (label || file.name || 'Resume').trim(),
    fileName: file.name,
    storagePath: `demo/${generateId()}-${file.name}`,
    mimeType: file.type || 'application/pdf',
    sizeBytes: file.size ?? 0,
    createdAt: new Date().toISOString(),
  };
  const next = [entry, ...current];
  safeWrite(storage, DEMO_RESUMES_KEY, JSON.stringify(next));
  safeWrite(storage, DEMO_RESUMES_SEEDED_KEY, '1');
  return entry;
}

export function deleteDemoResume(resumeId, storage = getDefaultStorage()) {
  const current = getDemoResumes(storage);
  const next = current.filter((item) => item.id !== resumeId);
  safeWrite(storage, DEMO_RESUMES_KEY, JSON.stringify(next));

  const rawApps = safeRead(storage, KEY);
  if (rawApps) {
    try {
      const apps = JSON.parse(rawApps);
      if (Array.isArray(apps)) {
        const updatedApps = apps.map((app) =>
          app.resumeId === resumeId || app.resume_id === resumeId
            ? { ...app, resumeId: null, resume_id: null }
            : app,
        );
        safeWrite(storage, KEY, JSON.stringify(updatedApps));
      }
    } catch {
      // Ignore malformed stored apps
    }
  }
  return next;
}

export async function resetDemoData(storage = getDefaultStorage()) {
  const jobs = await loadDemoJobs();
  const initialSaved = [jobs[0], jobs[2], jobs[5], jobs[8]].filter(Boolean);
  const initialApps = buildInitialDemoSeedApps(jobs);
  const initialResumes = getInitialDemoResumes();
  safeWrite(storage, DEMO_SAVED_KEY, JSON.stringify(initialSaved));
  safeWrite(storage, DEMO_SAVED_SEEDED_KEY, '1');
  safeWrite(storage, KEY, JSON.stringify(initialApps));
  safeWrite(storage, DEMO_APPS_SEEDED_KEY, '1');
  safeWrite(storage, DEMO_SKILLS_KEY, JSON.stringify(DEFAULT_TARGET_SKILLS));
  safeWrite(storage, DEMO_RESUMES_KEY, JSON.stringify(initialResumes));
  safeWrite(storage, DEMO_RESUMES_SEEDED_KEY, '1');
  return {
    savedJobs: initialSaved,
    applications: initialApps,
    targetSkills: [...DEFAULT_TARGET_SKILLS],
    resumes: initialResumes,
  };
}
