// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { JobCard } from '../src/features/jobs/components/JobCard';
import { JobDetailsPage } from '../src/features/jobs/JobDetailsPage';
import { JobsPage } from '../src/features/jobs/JobsPage';
import { ApplicationsPage } from '../src/features/applications/ApplicationsPage';
import { SavedJobsPage } from '../src/features/saved/SavedJobsPage';

const mocks = vi.hoisted(() => ({
  user: { id: 'user-1' },
  isSaved: vi.fn(() => false),
  isPending: vi.fn(() => false),
  actionError: null,
  toggleSaved: vi.fn(),
  reload: vi.fn(),
  useJobs: vi.fn(),
}));

vi.mock('../src/features/auth/useAuth', () => ({
  useAuth: () => ({ user: mocks.user, loading: false }),
}));

vi.mock('../src/features/saved/useSavedJobs', () => ({
  useSavedJobs: () => ({
    jobs: [],
    loading: false,
    error: null,
    actionError: mocks.actionError,
    pendingJobIds: [],
    isSaved: mocks.isSaved,
    isPending: mocks.isPending,
    toggleSaved: mocks.toggleSaved,
    reload: mocks.reload,
  }),
}));

vi.mock('../src/features/jobs/hooks/useJobs', () => ({
  useJobs: mocks.useJobs,
}));

vi.mock('../src/services/supabase/applicationsApi', () => ({
  createSupabaseApplications: () => ({
    list: vi.fn(async () => []),
    create: vi.fn(),
    update: vi.fn(),
    reorder: vi.fn(),
    remove: vi.fn(),
  }),
  getApplications: vi.fn(async () => []),
  createApplication: vi.fn(),
  updateApplication: vi.fn(),
  deleteApplication: vi.fn(),
}));

vi.mock('../src/services/supabase/profileApi', () => ({
  getUserProfile: vi.fn(async (userId) => ({ user_id: userId, target_skills: ['React', 'JavaScript', 'Tailwind CSS', 'SQL', 'Node.js'] })),
  getTargetSkills: vi.fn(async () => ['React', 'JavaScript', 'Tailwind CSS', 'SQL', 'Node.js']),
  saveTargetSkills: vi.fn(),
}));

function createJob(index, jobType = 'Engineering') {
  return {
    id: `role-${index}`,
    title: `Software role ${index}`,
    company: `Company ${index}`,
    description: `Description for role ${index}. `.repeat(15),
    location: 'Berlin',
    remote: false,
    tags: ['TypeScript'],
    jobTypes: [jobType],
    createdAt: '2026-10-10T00:00:00.000Z',
    applyUrl: `https://example.com/jobs/${index}`,
  };
}

function apiResult(jobs, currentPage = 1, hasNextPage = false) {
  return { jobs, currentPage, hasNextPage, skippedRecords: 0 };
}

function LocationDisplay() {
  const location = useLocation();
  return <output aria-label="Current URL">{`${location.pathname}${location.search}`}</output>;
}

function LocationStateDisplay() {
  const location = useLocation();
  return <output aria-label="Navigation state">{JSON.stringify(location.state)}</output>;
}

function renderJobs(initialEntry = '/jobs') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route
          path="/jobs"
          element={
            <>
              <JobsPage />
              <LocationDisplay />
            </>
          }
        />
        <Route path="/jobs/:jobId" element={<JobDetailsPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  mocks.isSaved.mockReturnValue(false);
  mocks.user = { id: 'user-1' };
});

beforeEach(() => {
  mocks.useJobs.mockReturnValue({
    result: null,
    error: null,
    isLoading: false,
    retry: vi.fn(),
  });
});

describe('JobCard', () => {
  it('shows a compact card, safe source URL, save action, and full details route', async () => {
    const job = createJob(1);
    render(
      <MemoryRouter initialEntries={['/jobs']}>
        <Routes>
          <Route path="/jobs" element={<JobCard job={job} />} />
          <Route path="/jobs/:jobId" element={<JobDetailsPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: job.title }).textContent).toBe(job.title);
    expect(screen.getByText(job.company)).toBeTruthy();
    expect(screen.getByText('Engineering')).toBeTruthy();
    expect(document.querySelector('.job-card__location')?.textContent).toContain('Berlin');
    expect(document.querySelector('.job-card__employment')?.textContent).toContain('Engineering');
    expect(
      document
        .querySelector('.job-card__company')
        ?.compareDocumentPosition(document.querySelector('.job-card__title')),
    ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(screen.getByRole('link', { name: 'Apply' }).getAttribute('rel')).toBe(
      'noopener noreferrer',
    );
    fireEvent.click(screen.getByRole('button', { name: `Save ${job.title}` }));
    expect(mocks.toggleSaved).toHaveBeenCalledWith(job);
    fireEvent.click(screen.getByRole('link', { name: 'View details' }));

    await waitFor(() =>
      expect(document.querySelector('.job-details__description')?.textContent).toContain(
        'Description for role 1.',
      ),
    );
    expect(screen.getByRole('link', { name: 'Apply on employer site' })).toBeTruthy();
  });

  it('gracefully omits missing optional fields and shows unavailable apply state', () => {
    const job = {
      ...createJob(2),
      description: '',
      tags: [],
      jobTypes: [],
      createdAt: null,
      applyUrl: null,
    };
    render(
      <MemoryRouter>
        <JobCard job={job} />
      </MemoryRouter>,
    );

    expect(screen.getByText('Date not listed')).toBeTruthy();
    expect(screen.queryByRole('list', { name: 'Job tags' })).toBeNull();
    expect(screen.getByText('Description not provided by the employer.')).toBeTruthy();
    expect(screen.getByText('Apply link unavailable')).toBeTruthy();
  });

  it('limits visible tag labels and reports the remaining count', () => {
    const job = {
      ...createJob(3),
      tags: ['React', 'TypeScript', 'Accessibility', 'Testing'],
    };
    render(
      <MemoryRouter>
        <JobCard job={job} />
      </MemoryRouter>,
    );

    expect(screen.getByText('Engineering')).toBeTruthy();
    expect(screen.getByText('React')).toBeTruthy();
    expect(screen.getByText('TypeScript')).toBeTruthy();
    expect(screen.getByText('Accessibility')).toBeTruthy();
    expect(screen.getByText('+1 more')).toBeTruthy();
    expect(screen.queryByText('Testing')).toBeNull();
  });

  it('shows an explicit remove action for saved-job cards', () => {
    const job = createJob(4);
    mocks.isSaved.mockReturnValue(true);
    render(
      <MemoryRouter>
        <JobCard job={job} showRemoveAction />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: `Remove ${job.title} from saved jobs` }));
    expect(mocks.toggleSaved).toHaveBeenCalledWith(job);
  });

  it('returns unauthenticated users to the job details page before saving', () => {
    mocks.user = null;
    const job = createJob(5);
    render(
      <MemoryRouter initialEntries={['/jobs']}>
        <Routes>
          <Route
            path="/jobs"
            element={
              <>
                <JobCard job={job} />
                <LocationStateDisplay />
              </>
            }
          />
          <Route path="/login" element={<LocationStateDisplay />} />
        </Routes>
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('link', { name: `Log in to save ${job.title}` }));
    expect(screen.getByLabelText('Navigation state').textContent).toContain(
      `/jobs/${job.id}?apiPage=1`,
    );
  });
});

describe('saved jobs and applications pages', () => {
  it('shows the saved-jobs empty state and a browse action', () => {
    render(
      <MemoryRouter>
        <SavedJobsPage />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: 'No saved jobs yet' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Explore jobs' })).toBeTruthy();
  });

  it('shows the unified applications empty state when no applications are tracked yet', async () => {
    render(
      <MemoryRouter>
        <ApplicationsPage />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: 'My applications' })).toBeTruthy();
    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'No tracked applications yet' })).toBeTruthy(),
    );
  });
});

describe('JobsPage client pagination, filters, and split-pane preview', () => {
  it('shows listing skeletons while loading and never renders fabricated jobs', () => {
    mocks.useJobs.mockReturnValue({
      result: null,
      error: null,
      isLoading: true,
      retry: vi.fn(),
    });
    renderJobs();

    expect(screen.getByRole('status', { name: 'Loading jobs' })).toBeTruthy();
    expect(document.querySelectorAll('.job-card-skeleton')).toHaveLength(6);
    expect(screen.queryByRole('article')).toBeNull();
  });

  it('shows a retry action and no fabricated listings when loading fails', () => {
    const retry = vi.fn();
    mocks.useJobs.mockReturnValue({
      result: null,
      error: 'Could not connect to load jobs. Check your connection and try again.',
      isLoading: false,
      retry,
    });
    renderJobs();

    expect(screen.getByRole('alert').textContent).toContain('Could not connect');
    expect(screen.queryByRole('article')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(retry).toHaveBeenCalledOnce();
  });

  it('uses candidate-facing copy without exposing provider page terminology', async () => {
    mocks.useJobs.mockReturnValue({
      result: apiResult([createJob(1)], 1, true),
      error: null,
      isLoading: false,
      retry: vi.fn(),
    });
    const { container } = renderJobs();

    await screen.findByRole('article');
    expect(container.textContent).not.toMatch(/API page|API results|API limitation/i);
    expect(screen.getByText(/Search and filters cover these 1 listings/)).toBeTruthy();
    expect(screen.getByText(/Showing 1–1 of 1 matching job/)).toBeTruthy();
  });

  it('shows 15 records per UI page and updates preview when selecting another card', async () => {
    const apiPageOne = Array.from({ length: 30 }, (_, index) => createJob(index + 1));
    const apiPageTwo = Array.from({ length: 10 }, (_, index) => createJob(index + 31));
    mocks.useJobs.mockImplementation((apiPage) => ({
      result: apiPage === 1 ? apiResult(apiPageOne, 1, true) : apiResult(apiPageTwo, 2, false),
      error: null,
      isLoading: false,
      retry: vi.fn(),
    }));
    renderJobs();

    await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(15));
    expect(screen.getByText(/Showing 1–15 of 30 matching jobs/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Previous' }).hasAttribute('disabled')).toBe(true);

    const cards = screen.getAllByRole('article');
    fireEvent.click(cards[1]);
    const preview = screen.getByRole('complementary', { name: 'Job preview' });
    expect(within(preview).getByRole('heading', { name: 'Software role 2' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Page 2' }));

    await waitFor(() =>
      expect(screen.getAllByRole('heading', { name: 'Software role 16' }).length).toBeGreaterThan(0),
    );
    expect(screen.getAllByRole('article')).toHaveLength(15);
    expect(mocks.useJobs.mock.calls.every(([apiPage]) => apiPage === 1)).toBe(true);
    expect(screen.getByLabelText('Current URL').textContent).toContain('page=2');

    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    await waitFor(() =>
      expect(screen.getAllByRole('heading', { name: 'Software role 31' }).length).toBeGreaterThan(0),
    );
    expect(mocks.useJobs).toHaveBeenLastCalledWith(2);
    expect(screen.getAllByRole('article')).toHaveLength(10);
    expect(screen.getByRole('button', { name: 'Previous' }).hasAttribute('disabled')).toBe(false);
    expect(screen.getByRole('button', { name: 'Next' }).hasAttribute('disabled')).toBe(true);
  });

  it('resets the UI page but keeps the loaded API page when filters change', async () => {
    const jobs = Array.from({ length: 30 }, (_, index) =>
      createJob(index + 1, index % 2 === 0 ? 'Engineering' : 'Design'),
    );
    mocks.useJobs.mockReturnValue({
      result: apiResult(jobs, 1, true),
      error: null,
      isLoading: false,
      retry: vi.fn(),
    });
    renderJobs('/jobs?page=2&apiPage=2');

    await screen.findByRole('button', { name: 'Page 2' });
    fireEvent.change(screen.getByRole('combobox', { name: 'Filter by employment type' }), {
      target: { value: 'Design' },
    });

    await waitFor(() =>
      expect(screen.getAllByRole('heading', { name: 'Software role 2' }).length).toBeGreaterThan(0),
    );
    expect(screen.getAllByRole('article')).toHaveLength(15);
    expect(screen.getByLabelText('Current URL').textContent).not.toContain('page=2');
    expect(screen.getByLabelText('Current URL').textContent).toContain('apiPage=2');
    expect(mocks.useJobs).toHaveBeenLastCalledWith(2);
  });

  it('clears filters without refetching a different provider page', async () => {
    const jobs = Array.from({ length: 30 }, (_, index) => createJob(index + 1));
    mocks.useJobs.mockImplementation((apiPage) => ({
      result: apiResult(jobs, apiPage, true),
      error: null,
      isLoading: false,
      retry: vi.fn(),
    }));
    renderJobs('/jobs?q=software&type=Engineering&sort=salary&apiPage=2&page=2');

    await screen.findByRole('button', { name: 'Page 2' });
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));

    expect(screen.getByLabelText('Current URL').textContent).toContain('apiPage=2');
    expect(screen.getByLabelText('Current URL').textContent).not.toMatch(/[?&](q|type|sort|page)=/);
    expect(mocks.useJobs).toHaveBeenLastCalledWith(2);
  });

  it('loads a direct details URL from its API page parameter', async () => {
    const job = { ...createJob(45), apiPage: 2 };
    mocks.useJobs.mockReturnValue({
      result: apiResult([job], 2, false),
      error: null,
      isLoading: false,
      retry: vi.fn(),
    });
    render(
      <MemoryRouter initialEntries={[`/jobs/${job.id}?apiPage=2`]}>
        <Routes>
          <Route path="/jobs/:jobId" element={<JobDetailsPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByRole('heading', { name: job.title })).toBeTruthy();
    expect(mocks.useJobs).toHaveBeenCalledWith(2, true);
  });
});
