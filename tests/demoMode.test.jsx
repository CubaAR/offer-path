// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AppShell } from '../src/components/layout/AppShell';
import { ApplicationsPage } from '../src/features/applications/ApplicationsPage';
import { ProtectedRoute } from '../src/features/auth/ProtectedRoute';
import { DemoProvider } from '../src/features/demo/DemoProvider';
import { JobsPage } from '../src/features/jobs/JobsPage';
import { SavedJobsPage } from '../src/features/saved/SavedJobsPage';
import { SavedJobsProvider } from '../src/features/saved/SavedJobsProvider';
import seedJobs from '../src/data/jobs.seed.json';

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
  useAuth: () => ({ user: null, loading: false, logout: vi.fn() }),
}));

function renderWithDemo(initialEntry = '/jobs') {
  return render(
    <DemoProvider>
      <SavedJobsProvider>
        <MemoryRouter initialEntries={[initialEntry]}>
          <Routes>
            <Route path="/" element={<AppShell />}>
              <Route path="jobs" element={<JobsPage />} />
              <Route
                path="saved-jobs"
                element={
                  <ProtectedRoute>
                    <SavedJobsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="applications"
                element={
                  <ProtectedRoute>
                    <ApplicationsPage />
                  </ProtectedRoute>
                }
              />
              <Route path="login" element={<h1>Log in page</h1>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </SavedJobsProvider>
    </DemoProvider>,
  );
}

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe('Demo Mode zero-login experience', () => {
  it('seeds 150 tech jobs across 10 pages and enables Demo Mode by default in Header when logged out', async () => {
    expect(seedJobs).toHaveLength(150);
    renderWithDemo('/jobs');

    const toggle = screen.getByRole('switch', { name: 'Toggle Demo Mode' });
    expect(toggle.getAttribute('aria-checked')).toBe('true');
    expect(await screen.findAllByRole('article')).toHaveLength(15);
    expect(screen.getByText(/Showing 1–15 of 150 matching jobs/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Page 10' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Page 10' }));
    expect(screen.getByText(/Showing 136–150 of 150 matching jobs/)).toBeTruthy();
  });

  it('supports sidebar filtering, sorting, and live split-pane preview in Demo Mode', async () => {
    renderWithDemo('/jobs');
    await screen.findAllByRole('article');

    const sidebar = screen.getByRole('complementary', { name: 'Job filters' });
    fireEvent.click(within(sidebar).getByRole('checkbox', { name: /Chennai/i }));
    fireEvent.click(within(sidebar).getByRole('button', { name: /₹12\+ LPA/i }));
    fireEvent.change(screen.getByRole('combobox', { name: 'Sort jobs' }), {
      target: { value: 'salary' },
    });

    const cards = screen.getAllByRole('article');
    expect(cards.length).toBeGreaterThan(0);
    expect(cards.length).toBeLessThanOrEqual(15);

    const preview = screen.getByRole('complementary', { name: 'Job preview' });
    expect(within(preview).getByText('Responsibilities')).toBeTruthy();
    expect(within(preview).getByText('Requirements')).toBeTruthy();
    expect(within(preview).getByText('Skill Match Breakdown')).toBeTruthy();
  });

  it('allows browsing /saved-jobs and /applications without login when Demo Mode is active', async () => {
    renderWithDemo('/saved-jobs');
    expect(screen.getByRole('heading', { name: 'Saved jobs' })).toBeTruthy();
    expect((await screen.findAllByRole('article')).length).toBeGreaterThan(0);

    cleanup();
    renderWithDemo('/applications');
    expect(screen.getByRole('heading', { name: 'My applications' })).toBeTruthy();
    expect((await screen.findAllByRole('article')).length).toBeGreaterThan(0);
  });

  it('redirects protected routes to /login when Demo Mode is toggled off', async () => {
    renderWithDemo('/applications');
    await screen.findAllByRole('article');
    const toggle = screen.getByRole('switch', { name: 'Toggle Demo Mode' });
    fireEvent.click(toggle);

    expect(screen.getByRole('heading', { name: 'Log in page' })).toBeTruthy();
  });
});
