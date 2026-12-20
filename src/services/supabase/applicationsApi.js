import { supabase, supabaseConfigError } from '../../lib/supabaseClient';
import {
  addDaysIso,
  DEFAULT_RESUME_VERSION,
  normalizeApplicationRecord,
  normalizeStatus,
  todayIso,
} from '../../utils/applicationHelpers';
import { STEP } from '../../utils/position';

function requireSupabase() {
  if (!supabase) {
    throw new Error(
      supabaseConfigError ?? 'Applications are not available because Supabase is not configured.',
    );
  }
  return supabase;
}

function generateUuid() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `00000000-0000-4000-8000-${Date.now().toString(16).padStart(12, '0')}`;
}

export function toClientApplication(row) {
  if (!row || typeof row !== 'object') return null;
  return normalizeApplicationRecord({
    ...row,
    clientRef: row.client_ref ?? row.clientRef ?? null,
    jobId: row.job_id ?? row.jobId ?? '',
    applyUrl: row.apply_url ?? row.applyUrl ?? null,
    resumeId: row.resume_id ?? row.resumeId ?? null,
    resumeVersion: row.resume_version ?? row.resumeVersion ?? DEFAULT_RESUME_VERSION,
    followUpDate: row.follow_up_date ?? row.followUpDate ?? null,
    appliedAt: row.applied_at ?? row.appliedAt ?? null,
    lastActivityAt: row.last_activity_at ?? row.lastActivityAt ?? null,
    createdAt: row.created_at ?? row.createdAt ?? null,
  });
}

export function toDbPatch(updates = {}) {
  const patch = {};
  if (updates.status !== undefined || updates.stage !== undefined) {
    patch.status = normalizeStatus(updates.status ?? updates.stage);
  }
  if (updates.position !== undefined && Number.isFinite(Number(updates.position))) {
    patch.position = Number(updates.position);
  }
  if (updates.resume_id !== undefined || updates.resumeId !== undefined) {
    patch.resume_id = updates.resume_id ?? updates.resumeId ?? null;
  }
  if (updates.resume_version !== undefined || updates.resumeVersion !== undefined) {
    patch.resume_version = updates.resume_version ?? updates.resumeVersion;
  }
  if (updates.notes !== undefined) {
    patch.notes = updates.notes;
  }
  if (updates.follow_up_date !== undefined || updates.followUpDate !== undefined) {
    const rawDate = updates.follow_up_date ?? updates.followUpDate;
    patch.follow_up_date = rawDate ? String(rawDate).slice(0, 10) : null;
  }
  return patch;
}

export function createSupabaseApplications(client, userId) {
  async function list() {
    const { data, error } = await client
      .from('applications')
      .select('*')
      .eq('user_id', userId)
      .order('position', { ascending: true })
      .order('created_at', { ascending: false });

    if (error) throw error;
    return (data ?? []).map(toClientApplication).filter(Boolean);
  }

  async function create(input = {}) {
    const clientRef = input.clientRef ?? input.client_ref ?? generateUuid();
    const status = normalizeStatus(input.status ?? input.stage ?? 'applied');
    const resumeVersion = input.resume_version ?? input.resumeVersion ?? DEFAULT_RESUME_VERSION;
    const followUpRaw = input.follow_up_date !== undefined
      ? input.follow_up_date
      : input.followUpDate !== undefined
        ? input.followUpDate
        : addDaysIso(7);
    const appliedAt = input.applied_at ?? input.appliedAt ?? todayIso();

    const payload = {
      user_id: userId,
      client_ref: clientRef,
      job_id: input.jobId ?? input.job_id ?? '',
      title: input.title ?? 'Untitled role',
      company: input.company ?? 'Unknown company',
      location: input.location ?? 'Remote',
      apply_url: input.applyUrl ?? input.apply_url ?? null,
      status,
      position: Number.isFinite(Number(input.position)) ? Number(input.position) : STEP,
      resume_id: input.resumeId ?? input.resume_id ?? null,
      resume_version: resumeVersion,
      notes: typeof input.notes === 'string' ? input.notes : '',
      follow_up_date: followUpRaw ? String(followUpRaw).slice(0, 10) : null,
      applied_at: appliedAt,
    };

    const { data, error } = await client
      .from('applications')
      .upsert(payload, { onConflict: 'user_id,client_ref', ignoreDuplicates: true })
      .select()
      .maybeSingle();

    if (error) throw error;
    if (data) return toClientApplication(data);

    const { data: existing, error: fetchError } = await client
      .from('applications')
      .select('*')
      .eq('user_id', userId)
      .eq('client_ref', clientRef)
      .maybeSingle();

    if (fetchError) throw fetchError;
    if (!existing) throw new Error('NOT_FOUND');
    return toClientApplication(existing);
  }

  async function update(id, updates = {}) {
    const patch = toDbPatch(updates);
    const { data, error } = await client
      .from('applications')
      .update(patch)
      .eq('user_id', userId)
      .eq('id', id)
      .select();

    if (error) throw error;
    if (!Array.isArray(data) || data.length === 0) {
      throw new Error('NOT_FOUND');
    }
    return toClientApplication(data[0]);
  }

  async function reorder(patches = []) {
    return Promise.all(
      patches.map((patch) =>
        update(patch.id, {
          ...(patch.status !== undefined ? { status: patch.status } : {}),
          position: patch.position,
        }),
      ),
    );
  }

  async function remove(id) {
    const { data, error } = await client
      .from('applications')
      .delete()
      .eq('user_id', userId)
      .eq('id', id)
      .select('id');

    if (error) throw error;
    if (!Array.isArray(data) || data.length === 0) {
      throw new Error('NOT_FOUND');
    }
  }

  return { list, create, update, reorder, remove };
}

export async function getApplications(userId) {
  return createSupabaseApplications(requireSupabase(), userId).list();
}

export async function createApplication(userId, job, overrides = {}) {
  return createSupabaseApplications(requireSupabase(), userId).create({
    jobId: job.id,
    title: job.title,
    company: job.company,
    location: job.location ?? 'Remote',
    applyUrl: job.applyUrl ?? null,
    ...overrides,
  });
}

export async function updateApplication(userId, appId, updates = {}) {
  return createSupabaseApplications(requireSupabase(), userId).update(appId, updates);
}

export async function deleteApplication(userId, appId) {
  return createSupabaseApplications(requireSupabase(), userId).remove(appId);
}
