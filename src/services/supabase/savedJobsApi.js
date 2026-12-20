import { supabase, supabaseConfigError } from '../../lib/supabaseClient';

function requireSupabase() {
  if (!supabase) {
    throw new Error(
      supabaseConfigError ?? 'Saved jobs are not available because Supabase is not configured.',
    );
  }
  return supabase;
}

function isJob(value) {
  if (typeof value !== 'object' || value === null) return false;
  return (
    'id' in value &&
    typeof value.id === 'string' &&
    value.id.length > 0 &&
    'title' in value &&
    typeof value.title === 'string' &&
    'company' in value &&
    typeof value.company === 'string' &&
    'description' in value &&
    typeof value.description === 'string' &&
    'location' in value &&
    typeof value.location === 'string' &&
    'remote' in value &&
    (typeof value.remote === 'boolean' || value.remote === null) &&
    'tags' in value &&
    Array.isArray(value.tags) &&
    value.tags.every((tag) => typeof tag === 'string') &&
    'jobTypes' in value &&
    Array.isArray(value.jobTypes) &&
    value.jobTypes.every((jobType) => typeof jobType === 'string') &&
    'createdAt' in value &&
    (typeof value.createdAt === 'string' || value.createdAt === null) &&
    'applyUrl' in value &&
    (value.applyUrl === null ||
      (typeof value.applyUrl === 'string' && /^https?:\/\//i.test(value.applyUrl))) &&
    (!('apiPage' in value) ||
      typeof value.apiPage === 'undefined' ||
      (typeof value.apiPage === 'number' && Number.isSafeInteger(value.apiPage)))
  );
}

export async function getSavedJobs(userId) {
  const { data, error } = await requireSupabase()
    .from('saved_jobs')
    .select('job_id, job_snapshot')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;

  return data.map(({ job_id, job_snapshot }) => {
    if (!isJob(job_snapshot) || job_snapshot.id !== job_id) {
      throw new Error('A saved job record has invalid job data.');
    }
    return job_snapshot;
  });
}

export async function saveJob(userId, job) {
  const { error } = await requireSupabase()
    .from('saved_jobs')
    .upsert(
      {
        user_id: userId,
        job_id: job.id,
        job_snapshot: job,
      },
      { onConflict: 'user_id,job_id', ignoreDuplicates: true },
    );

  if (error) throw error;
}

export async function removeSavedJob(userId, jobId) {
  const { error } = await requireSupabase()
    .from('saved_jobs')
    .delete()
    .eq('user_id', userId)
    .eq('job_id', jobId);

  if (error) throw error;
}

export async function importLegacySavedJobs(userId, jobs) {
  if (jobs.length === 0) return;

  const { error } = await requireSupabase()
    .from('saved_jobs')
    .upsert(
      jobs.map((job) => ({
        user_id: userId,
        job_id: job.id,
        job_snapshot: job,
      })),
      { onConflict: 'user_id,job_id', ignoreDuplicates: true },
    );

  if (error) throw error;
}
