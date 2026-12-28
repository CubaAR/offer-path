import { afterEach, describe, expect, it, vi } from 'vitest';

const supabaseMocks = vi.hoisted(() => ({
  from: vi.fn(),
  select: vi.fn(),
  upsert: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
  eq: vi.fn(),
  order: vi.fn(),
  single: vi.fn(),
  maybeSingle: vi.fn(),
}));

vi.mock('../src/lib/supabaseClient', () => ({
  supabase: { from: supabaseMocks.from },
  supabaseConfigError: null,
}));

afterEach(() => vi.clearAllMocks());

describe('profileService', () => {
  it('returns default target skills when user_profiles row does not exist', async () => {
    supabaseMocks.from.mockReturnValue({ select: supabaseMocks.select });
    supabaseMocks.select.mockReturnValue({ eq: supabaseMocks.eq });
    supabaseMocks.eq.mockReturnValue({ maybeSingle: supabaseMocks.maybeSingle });
    supabaseMocks.maybeSingle.mockResolvedValue({ data: null, error: null });

    const { getTargetSkills } = await import('../src/services/supabase/profileApi');
    await expect(getTargetSkills('user-1')).resolves.toEqual([
      'React',
      'JavaScript',
      'Tailwind CSS',
      'SQL',
      'Node.js',
    ]);
    expect(supabaseMocks.from).toHaveBeenCalledWith('user_profiles');
  });

  it('upserts normalized target skills into user_profiles', async () => {
    supabaseMocks.from.mockReturnValue({ upsert: supabaseMocks.upsert });
    supabaseMocks.upsert.mockReturnValue({ select: supabaseMocks.select });
    supabaseMocks.select.mockReturnValue({ single: supabaseMocks.single });
    supabaseMocks.single.mockResolvedValue({
      data: { user_id: 'user-1', target_skills: ['React', 'TypeScript'] },
      error: null,
    });

    const { saveTargetSkills } = await import('../src/services/supabase/profileApi');
    await expect(saveTargetSkills('user-1', [' React ', 'react', 'TypeScript'])).resolves.toEqual([
      'React',
      'TypeScript',
    ]);
  });
});

describe('applicationsService', () => {
  it('loads and normalizes applications ordered by created_at desc', async () => {
    supabaseMocks.from.mockReturnValue({ select: supabaseMocks.select });
    supabaseMocks.select.mockReturnValue({ eq: supabaseMocks.eq });
    supabaseMocks.eq.mockReturnValue({ order: supabaseMocks.order });
    supabaseMocks.order
      .mockReturnValueOnce({ order: supabaseMocks.order })
      .mockResolvedValueOnce({
      data: [
        {
          id: 'app-1',
          job_id: 'job-1',
          title: 'Frontend Dev',
          company: 'Acme',
          location: 'Berlin',
          status: 'applied',
          resume_version: 'Frontend_v1.pdf',
          notes: 'Sent',
          follow_up_date: '2026-12-15',
          applied_at: '2026-12-08',
        },
      ],
      error: null,
    });

    const { getApplications } = await import('../src/services/supabase/applicationsApi');
    const apps = await getApplications('user-1');
    expect(apps).toHaveLength(1);
    expect(apps[0]).toMatchObject({
      id: 'app-1',
      jobId: 'job-1',
      status: 'applied',
      resume_version: 'Frontend_v1.pdf',
      follow_up_date: '2026-12-15',
    });
  });

  it('updates application fields scoped to user_id and app id', async () => {
    supabaseMocks.from.mockReturnValue({ update: supabaseMocks.update });
    supabaseMocks.update.mockReturnValue({ eq: supabaseMocks.eq });
    supabaseMocks.eq
      .mockReturnValueOnce({ eq: supabaseMocks.eq })
      .mockReturnValueOnce({ select: supabaseMocks.select });
    supabaseMocks.select.mockResolvedValue({
      data: [{
        id: 'app-1',
        job_id: 'job-1',
        title: 'Frontend Dev',
        company: 'Acme',
        status: 'technical',
        resume_version: 'React_Specialist.pdf',
        notes: 'Round 2',
        follow_up_date: '2026-12-12',
      }],
      error: null,
    });

    const { updateApplication } = await import('../src/services/supabase/applicationsApi');
    const updated = await updateApplication('user-1', 'app-1', {
      status: 'technical',
      resume_version: 'React_Specialist.pdf',
      notes: 'Round 2',
      follow_up_date: '2026-12-12',
    });
    expect(updated.status).toBe('technical');
    expect(updated.resume_version).toBe('React_Specialist.pdf');
  });
});
