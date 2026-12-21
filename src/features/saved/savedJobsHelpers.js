export function storageKey(ownerId) {
  return `pathway:saved-jobs:${ownerId}`;
}

export function migrationKey(ownerId) {
  return `pathway:saved-jobs-migrated:${ownerId}`;
}

function isSavedJob(value) {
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

export function parseLegacyJobs(value) {
  if (!value) return [];
  const parsed = JSON.parse(value);
  if (!Array.isArray(parsed)) throw new Error('Saved jobs have an invalid format.');
  const jobsById = new Map(parsed.filter(isSavedJob).map((job) => [job.id, job]));
  return [...jobsById.values()];
}

export function databaseErrorMessage(error, action = 'load') {
  const code =
    typeof error === 'object' && error !== null && 'code' in error && typeof error.code === 'string'
      ? error.code
      : '';
  const message = error instanceof Error ? error.message.toLowerCase() : '';

  if (code === '42P01' || code === 'PGRST205' || message.includes('saved_jobs')) {
    return 'Saved-job database setup is incomplete. Apply the saved_jobs migration in Supabase, then try again.';
  }
  if (code === '42501') {
    return 'Supabase denied access to saved jobs. Check the saved_jobs table grants and row-level security policies.';
  }
  if (message.includes('fetch') || message.includes('network')) {
    return 'Could not reach saved jobs in Supabase. Check your connection and try again.';
  }
  return action === 'load'
    ? 'Saved jobs could not be loaded. Please try again.'
    : 'That saved-job change could not be completed. Please try again.';
}
