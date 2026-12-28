// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { ApplicationsPage } from '../src/features/applications/ApplicationsPage';
import { DemoProvider } from '../src/features/demo/DemoProvider';
import { JobCard } from '../src/features/jobs/components/JobCard';
import { SavedJobsProvider } from '../src/features/saved/SavedJobsProvider';
import { addDaysIso, computePipelineMetrics, isFollowUpDue, todayIso } from '../src/utils/applicationHelpers';

const authMock = vi.hoisted(() => ({ user: null }));
const appServiceMocks = vi.hoisted(() => ({
  getApplications: vi.fn(),
  createApplication: vi.fn(),
  updateApplication: vi.fn(),
  deleteApplication: vi.fn(),
}));

vi.mock('recharts', () => ({
  ResponsiveContainer: ({ children }) => <div data-testid="recharts-container">{children}</div>,
  BarChart: ({ children }) => <div data-testid="recharts-barchart">{children}</div>,
  Bar: ({ children }) => <div>{children}</div>,
  Cell: () => null,
  XAxis: () => null,
  YAxis: () => null,
  Tooltip: () => null,
}));

vi.mock('../src/features/auth/useAuth', () => ({
  useAuth: () => ({ user: authMock.user, loading: false, logout: vi.fn() }),
}));

vi.mock('../src/services/supabase/applicationsApi', () => ({
  createSupabaseApplications: (_client, userId) => ({
    list: () => appServiceMocks.getApplications(userId),
    create: (input) => appServiceMocks.createApplication(userId, { id: input.jobId, ...input }, input),
    update: (appId, updates) => appServiceMocks.updateApplication(userId, appId, updates),
    reorder: vi.fn(async () => []),
    remove: (appId) => appServiceMocks.deleteApplication(userId, appId),
  }),
  getApplications: appServiceMocks.getApplications,
  createApplication: appServiceMocks.createApplication,
  updateApplication: appServiceMocks.updateApplication,
  deleteApplication: appServiceMocks.deleteApplication,
}));

vi.mock('../src/services/supabase/resumesApi', () => ({
  listResumes: vi.fn(async () => []),
  uploadResume: vi.fn(),
  getResumeDownloadUrl: vi.fn(),
  deleteResume: vi.fn(),
}));

vi.mock('../src/services/supabase/savedJobsApi', () => ({
  getSavedJobs: vi.fn(async () => []),
  saveJob: vi.fn(async () => {}),
  removeSavedJob: vi.fn(async () => {}),
  importLegacySavedJobs: vi.fn(async () => {}),
}));

vi.mock('../src/services/supabase/profileApi', () => ({
  getUserProfile: vi.fn(async (userId) => ({
    user_id: userId,
    target_skills: ['React', 'JavaScript', 'Tailwind CSS', 'SQL', 'Node.js'],
  })),
  getTargetSkills: vi.fn(async () => ['React', 'JavaScript', 'Tailwind CSS', 'SQL', 'Node.js']),
  saveTargetSkills: vi.fn(async (_id, skills) => skills),
}));

beforeEach(() => {
  localStorage.clear();
  authMock.user = null;
  vi.clearAllMocks();
});

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe('applicationHelpers metrics and follow-up detection', () => {
  it('flags applied and screening roles due today or overdue while ignoring others', () => {
    const today = todayIso();
    const yesterday = addDaysIso(-1);
    const tomorrow = addDaysIso(1);

    expect(isFollowUpDue({ status: 'applied', follow_up_date: today }, today)).toBe(true);
    expect(isFollowUpDue({ status: 'screening', follow_up_date: yesterday }, today)).toBe(true);
    expect(isFollowUpDue({ status: 'applied', follow_up_date: tomorrow }, today)).toBe(false);
    expect(isFollowUpDue({ status: 'offer', follow_up_date: yesterday }, today)).toBe(false);
    expect(isFollowUpDue({ status: 'saved', follow_up_date: yesterday }, today)).toBe(false);
  });

  it('computes KPI totals, response rate, and stage counts accurately', () => {
    const today = todayIso();
    const metrics = computePipelineMetrics(
      [
        { status: 'saved', follow_up_date: null },
        { status: 'applied', follow_up_date: today },
        { status: 'screening', follow_up_date: addDaysIso(2) },
        { status: 'technical', follow_up_date: null },
        { status: 'offer', follow_up_date: null },
      ],
      today,
    );

    expect(metrics.totalTracked).toBe(5);
    expect(metrics.activeInterviews).toBe(2);
    expect(metrics.responseRate).toBe(75);
    expect(metrics.dueFollowUps).toBe(1);
    expect(metrics.stageCounts).toHaveLength(6);
  });
});

describe('Unified Applications Pipeline in Demo Mode', () => {
  function renderDemoPipeline() {
    return render(
      <DemoProvider>
        <MemoryRouter>
          <ApplicationsPage />
        </MemoryRouter>
      </DemoProvider>,
    );
  }

  it('renders KPI strip, 6 Kanban columns, Needs Follow-Up badges, Table toggle, and Edit modal', async () => {
    renderDemoPipeline();

    expect(await screen.findByText('Total Tracked', {}, { timeout: 5000 })).toBeTruthy();
    expect(screen.getByText('Active Interviews')).toBeTruthy();
    expect(screen.getByText('Response Rate %')).toBeTruthy();
    expect(screen.getByText('Due Follow-Ups')).toBeTruthy();

    for (const stage of ['Saved', 'Applied', 'Screening', 'Technical', 'Offer', 'Rejected']) {
      expect(screen.getByRole('region', { name: `${stage} column` })).toBeTruthy();
    }

    expect(screen.getAllByText('Needs Follow-Up').length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: 'Edit Senior Frontend Engineer' }));
    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeTruthy();

    fireEvent.change(within(dialog).getByLabelText('Resume version'), {
      target: { value: 'res-fullstack-v1' },
    });
    fireEvent.change(within(dialog).getByLabelText('Notes'), {
      target: { value: 'Updated prep notes.' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save changes' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(screen.getByText('Updated prep notes.')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Table' }));
    expect(screen.getByRole('table')).toBeTruthy();
    expect(screen.getAllByText('FullStack_v1.pdf').length).toBeGreaterThan(0);
  });

  it('flushes pending debounced notes on modal close and supports dismissing the Try this card', async () => {
    renderDemoPipeline();
    expect(await screen.findByText('Stage funnel', {}, { timeout: 5000 })).toBeTruthy();
    expect(screen.getByText('Applications per week')).toBeTruthy();

    fireEvent.click(screen.getByLabelText('Dismiss tip'));
    expect(screen.queryByText('Try this')).toBeNull();

    fireEvent.click(screen.getByLabelText('Edit Senior Frontend Engineer'));
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText('Notes'), {
      target: { value: 'Flushed on close note.' },
    });
    fireEvent.click(within(dialog).getByLabelText('Close modal'));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(screen.getByText('Flushed on close note.')).toBeTruthy());
  }, 15000);
});

describe('Unified Applications Pipeline & Track action in Authenticated Mode', () => {
  it('loads and updates Supabase applications and tracks new jobs with default metadata', async () => {
    authMock.user = { id: 'user-99' };
    const sampleApp = {
      id: 'db-app-1',
      jobId: 'role-1',
      title: 'Frontend Engineer',
      company: 'Acme Corp',
      location: 'Remote',
      applyUrl: 'https://example.com/1',
      status: 'applied',
      resume_version: 'Frontend_v1.pdf',
      notes: 'Initial note',
      follow_up_date: todayIso(),
      appliedAt: todayIso(),
      createdAt: null,
    };
    appServiceMocks.getApplications.mockResolvedValue([sampleApp]);
    appServiceMocks.updateApplication.mockResolvedValue({
      ...sampleApp,
      status: 'technical',
      resume_version: 'React_Specialist.pdf',
    });

    render(
      <DemoProvider>
        <MemoryRouter>
          <ApplicationsPage />
        </MemoryRouter>
      </DemoProvider>,
    );

    expect(await screen.findByText('Frontend Engineer')).toBeTruthy();
    expect(appServiceMocks.getApplications).toHaveBeenCalledWith('user-99');

    fireEvent.click(screen.getByRole('button', { name: 'Edit Frontend Engineer' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText('Stage'), { target: { value: 'technical' } });
    fireEvent.change(within(dialog).getByLabelText('Resume version'), {
      target: { value: 'React_Specialist.pdf' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save changes' }));

    await waitFor(() =>
      expect(appServiceMocks.updateApplication).toHaveBeenCalledWith('user-99', 'db-app-1', {
        status: 'technical',
        resume_version: 'React_Specialist.pdf',
        follow_up_date: todayIso(),
        notes: 'Initial note',
      }),
    );

    cleanup();

    const newJob = {
      id: 'role-2',
      apiPage: 1,
      title: 'React Developer',
      company: 'Beta Labs',
      description: 'React, JavaScript, Tailwind CSS, SQL, Node.js',
      location: 'Remote',
      remote: true,
      tags: ['React', 'JavaScript', 'Tailwind CSS', 'SQL', 'Node.js'],
      jobTypes: ['Full-time'],
      createdAt: '2026-12-01T00:00:00.000Z',
      applyUrl: 'https://example.com/2',
    };
    appServiceMocks.getApplications.mockResolvedValue([]);
    appServiceMocks.createApplication.mockResolvedValue({
      ...sampleApp,
      id: 'db-app-2',
      jobId: 'role-2',
      title: 'React Developer',
      company: 'Beta Labs',
      follow_up_date: addDaysIso(7),
    });

    render(
      <DemoProvider>
        <SavedJobsProvider>
          <MemoryRouter>
            <JobCard job={newJob} />
          </MemoryRouter>
        </SavedJobsProvider>
      </DemoProvider>,
    );

    expect(screen.getByText('100% match')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Apply and track React Developer' }));

    await waitFor(() =>
      expect(appServiceMocks.createApplication).toHaveBeenCalledWith(
        'user-99',
        expect.objectContaining({ id: 'role-2' }),
        expect.objectContaining({
          status: 'applied',
          resume_version: 'Frontend_v1.pdf',
          follow_up_date: addDaysIso(7),
          appliedAt: todayIso(),
          notes: '',
        }),
      ),
    );
  });
});
