import { afterEach, describe, expect, it, vi } from 'vitest';

const supabaseMocks = vi.hoisted(() => ({
  from: vi.fn(),
  select: vi.fn(),
  upsert: vi.fn(),
  delete: vi.fn(),
  eq: vi.fn(),
  order: vi.fn(),
}));

vi.mock('../src/lib/supabaseClient', () => ({
  supabase: { from: supabaseMocks.from },
  supabaseConfigError: null,
}));

const job = {
  id: 'arbeitnow/role-1',
  apiPage: 3,
  title: 'Product designer',
  company: 'Example company',
  description: 'Design useful products.',
  location: 'Remote',
  remote: true,
  tags: ['Design'],
  jobTypes: ['Full-time'],
  createdAt: null,
  applyUrl: 'https://example.com/jobs/role-1',
};

afterEach(() => vi.clearAllMocks());

describe('saved jobs Supabase service', () => {
  it('loads snapshots scoped to the requested user and rejects malformed rows', async () => {
    supabaseMocks.from.mockReturnValue({ select: supabaseMocks.select });
    supabaseMocks.select.mockReturnValue({ eq: supabaseMocks.eq });
    supabaseMocks.eq.mockReturnValue({ order: supabaseMocks.order });
    supabaseMocks.order.mockResolvedValue({
      data: [{ job_id: job.id, job_snapshot: job }],
      error: null,
    });

    const { getSavedJobs } = await import('../src/services/supabase/savedJobsApi');
    await expect(getSavedJobs('user-1')).resolves.toEqual([job]);
    expect(supabaseMocks.from).toHaveBeenCalledWith('saved_jobs');
    expect(supabaseMocks.select).toHaveBeenCalledWith('job_id, job_snapshot');
    expect(supabaseMocks.eq).toHaveBeenCalledWith('user_id', 'user-1');
    expect(supabaseMocks.order).toHaveBeenCalledWith('created_at', { ascending: false });

    supabaseMocks.order.mockResolvedValueOnce({
      data: [{ job_id: job.id, job_snapshot: { ...job, id: 'different-id' } }],
      error: null,
    });
    await expect(getSavedJobs('user-1')).rejects.toThrow('invalid job data');
  });

  it('uses an idempotent unique-key upsert for a user and job pair', async () => {
    supabaseMocks.from.mockReturnValue({ upsert: supabaseMocks.upsert });
    supabaseMocks.upsert.mockResolvedValue({ error: null });

    const { saveJob } = await import('../src/services/supabase/savedJobsApi');
    await saveJob('user-1', job);

    expect(supabaseMocks.from).toHaveBeenCalledWith('saved_jobs');
    expect(supabaseMocks.upsert).toHaveBeenCalledWith(
      { user_id: 'user-1', job_id: job.id, job_snapshot: job },
      { onConflict: 'user_id,job_id', ignoreDuplicates: true },
    );
  });

  it('filters delete by both authenticated user id and string job id', async () => {
    const resolveDelete = vi.fn().mockResolvedValue({ error: null });
    supabaseMocks.from.mockReturnValue({ delete: supabaseMocks.delete });
    supabaseMocks.delete.mockReturnValue({ eq: supabaseMocks.eq });
    supabaseMocks.eq.mockReturnValueOnce({ eq: supabaseMocks.eq }).mockReturnValueOnce(resolveDelete());

    const { removeSavedJob } = await import('../src/services/supabase/savedJobsApi');
    await removeSavedJob('user-1', job.id);

    expect(supabaseMocks.delete).toHaveBeenCalledOnce();
    expect(supabaseMocks.eq).toHaveBeenNthCalledWith(1, 'user_id', 'user-1');
    expect(supabaseMocks.eq).toHaveBeenNthCalledWith(2, 'job_id', job.id);
  });

  it('propagates Supabase write errors instead of reporting success', async () => {
    supabaseMocks.from.mockReturnValue({ upsert: supabaseMocks.upsert });
    supabaseMocks.upsert.mockResolvedValue({ error: new Error('permission denied') });

    const { saveJob } = await import('../src/services/supabase/savedJobsApi');
    await expect(saveJob('user-1', job)).rejects.toThrow('permission denied');
  });
});
