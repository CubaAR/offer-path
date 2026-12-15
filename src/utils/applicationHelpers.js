export const APPLICATION_STAGES = [
  { id: 'saved', label: 'Saved' },
  { id: 'applied', label: 'Applied' },
  { id: 'screening', label: 'Screening' },
  { id: 'technical', label: 'Technical' },
  { id: 'offer', label: 'Offer' },
  { id: 'rejected', label: 'Rejected' },
];

export const RESUME_VERSIONS = [
  'Frontend_v1.pdf',
  'FullStack_v1.pdf',
  'React_Specialist.pdf',
];

export const DEFAULT_RESUME_VERSION = 'Frontend_v1.pdf';
export const DEFAULT_TARGET_SKILLS = ['React', 'JavaScript', 'Tailwind CSS', 'SQL', 'Node.js'];

export const STAGE_BADGE_STYLES = {
  saved: 'bg-slate-100 text-slate-700',
  applied: 'bg-[#eff3ff] text-[#3157d5]',
  screening: 'bg-sky-50 text-sky-700',
  technical: 'bg-violet-50 text-violet-700',
  offer: 'bg-emerald-50 text-emerald-700',
  rejected: 'bg-rose-50 text-rose-700',
};

const LEGACY_STATUS_MAP = {
  saved: 'saved',
  applied: 'applied',
  screening: 'screening',
  technical: 'technical',
  interview: 'technical',
  offer: 'offer',
  rejected: 'rejected',
};

export function todayIso(baseDate = new Date()) {
  return baseDate.toISOString().slice(0, 10);
}

export function addDaysIso(days, baseDate = new Date()) {
  const next = new Date(baseDate.getTime());
  next.setUTCDate(next.getUTCDate() + days);
  return next.toISOString().slice(0, 10);
}

export function normalizeStatus(value) {
  if (typeof value !== 'string') return 'applied';
  const key = value.trim().toLowerCase();
  return LEGACY_STATUS_MAP[key] ?? 'applied';
}

export function getStageLabel(status) {
  const normalized = normalizeStatus(status);
  return APPLICATION_STAGES.find((stage) => stage.id === normalized)?.label ?? 'Applied';
}

export function isFollowUpDue(application, referenceDate = todayIso()) {
  if (!application) return false;
  const status = normalizeStatus(application.status ?? application.stage);
  if (status !== 'applied' && status !== 'screening') return false;
  const followUp = application.follow_up_date ?? application.followUpDate;
  if (!followUp) return false;
  return String(followUp).slice(0, 10) <= referenceDate;
}

export function normalizeApplicationRecord(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const status = normalizeStatus(raw.status ?? raw.stage);
  const followUpRaw = raw.follow_up_date ?? raw.followUpDate ?? null;
  const appliedRaw = raw.applied_at ?? raw.appliedAt ?? raw.created_at ?? raw.createdAt ?? null;
  const resumeVersion = raw.resume_version ?? raw.resumeVersion ?? DEFAULT_RESUME_VERSION;
  const followUpDate = followUpRaw ? String(followUpRaw).slice(0, 10) : null;
  const position = Number.isFinite(Number(raw.position)) ? Number(raw.position) : 1024;
  return {
    id: String(raw.id ?? `app-${raw.job_id ?? raw.jobId ?? ''}`),
    clientRef: raw.client_ref ?? raw.clientRef ?? null,
    jobId: String(raw.job_id ?? raw.jobId ?? ''),
    title: raw.title ?? raw.job_title ?? 'Untitled role',
    company: raw.company ?? 'Unknown company',
    location: raw.location ?? 'Remote',
    applyUrl: raw.apply_url ?? raw.applyUrl ?? null,
    status,
    position,
    resumeId: raw.resume_id ?? raw.resumeId ?? null,
    resume_version: resumeVersion,
    resumeVersion,
    notes: typeof raw.notes === 'string' ? raw.notes : '',
    follow_up_date: followUpDate,
    followUpDate,
    appliedAt: appliedRaw ? String(appliedRaw).slice(0, 10) : todayIso(),
    lastActivityAt: raw.last_activity_at ?? raw.lastActivityAt ?? raw.created_at ?? raw.createdAt ?? null,
    createdAt: raw.created_at ?? raw.createdAt ?? null,
  };
}

function getWeekStartKey(isoDate) {
  const parsed = Date.parse(`${String(isoDate).slice(0, 10)}T00:00:00.000Z`);
  if (Number.isNaN(parsed)) return null;
  const d = new Date(parsed);
  const day = d.getUTCDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setUTCDate(d.getUTCDate() + diff);
  return d.toISOString().slice(0, 10);
}

export function computeApplicationsPerWeek(applications = []) {
  const counts = new Map();
  for (const app of applications) {
    if (!app || app.status === 'saved') continue;
    const key = getWeekStartKey(app.appliedAt ?? app.createdAt ?? todayIso());
    if (!key) continue;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-8)
    .map(([weekKey, count]) => ({
      weekKey,
      week: weekKey.slice(5),
      count,
    }));
}

export function computePipelineMetrics(applications = [], referenceDate = todayIso()) {
  const totalTracked = applications.length;
  const activeInterviews = applications.filter(
    (app) => app.status === 'screening' || app.status === 'technical',
  ).length;
  const submitted = applications.filter((app) => app.status !== 'saved');
  const responded = submitted.filter((app) =>
    ['screening', 'technical', 'offer', 'rejected'].includes(app.status),
  );
  const responseRate =
    submitted.length === 0 ? 0 : Math.round((responded.length / submitted.length) * 100);
  const dueFollowUps = applications.filter((app) => isFollowUpDue(app, referenceDate)).length;
  const stageCounts = APPLICATION_STAGES.map((stage) => ({
    stage: stage.label,
    status: stage.id,
    count: applications.filter((app) => app.status === stage.id).length,
  }));

  return {
    totalTracked,
    activeInterviews,
    responseRate,
    dueFollowUps,
    stageCounts,
    weeklyCounts: computeApplicationsPerWeek(applications),
  };
}
