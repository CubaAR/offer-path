// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SavedJobsProvider } from '../src/features/saved/SavedJobsProvider';
import { useSavedJobs } from '../src/features/saved/useSavedJobs';

const auth = vi.hoisted(() => ({ userId: 'user-1' }));
const savedService = vi.hoisted(() => ({
  getSavedJobs: vi.fn(),
  importLegacySavedJobs: vi.fn(),
  removeSavedJob: vi.fn(),
  saveJob: vi.fn(),
}));

vi.mock('../src/features/auth/useAuth', () => ({
  useAuth: () => ({ user: auth.userId ? { id: auth.userId } : null }),
}));

vi.mock('../src/services/supabase/savedJobsApi', () => savedService);

const job = {
  id: 'saved-role',
  apiPage: 1,
  title: 'Product designer',
  company: 'Example company',
  description: 'Design useful products.',
  location: 'Remote',
  remote: true,
  tags: ['Design'],
  jobTypes: ['Full-time'],
  createdAt: '2026-10-01T00:00:00.000Z',
  applyUrl: 'https://example.com/jobs/saved-role',
};

const secondJob = { ...job, id: 'another-role', title: 'Another role' };
const savedByUser = {};

function SavedJobsControls({ children }) {
  const { jobs, loading, error, actionError, isSaved, isPending, toggleSaved, reload } =
    useSavedJobs();
  return (
    <>
      <output aria-label="Saved status">{isSaved(job.id) ? 'Saved' : 'Not saved'}</output>
      <output aria-label="Saved count">{jobs.length}</output>
      <output aria-label="Saved jobs loading">{loading ? 'Loading' : 'Loaded'}</output>
      {error && <p role="alert">{error}</p>}
      {actionError && <p role="alert">{actionError.message}</p>}
      <button type="button" disabled={isPending(job.id)} onClick={() => void toggleSaved(job)}>
        {isPending(job.id) ? 'Saving…' : 'Toggle saved job'}
      </button>
      <button type="button" onClick={() => void toggleSaved(secondJob)}>
        Toggle second job
      </button>
      <button type="button" onClick={reload}>
        Reload saved jobs
      </button>
      {children}
    </>
  );
}

function renderProvider() {
  return render(
    <SavedJobsProvider>
      <SavedJobsControls />
    </SavedJobsProvider>,
  );
}

beforeEach(() => {
  localStorage.clear();
  auth.userId = 'user-1';
  Object.keys(savedByUser).forEach((key) => delete savedByUser[key]);
  savedService.getSavedJobs.mockImplementation(async (userId) => [
    ...(savedByUser[userId] ?? []),
  ]);
  savedService.importLegacySavedJobs.mockImplementation(async (userId, jobs) => {
    const current = savedByUser[userId] ?? [];
    for (const importedJob of jobs) {
      if (!current.some(({ id }) => id === importedJob.id)) current.push(importedJob);
    }
    savedByUser[userId] = current;
  });
  savedService.saveJob.mockImplementation(async (userId, newJob) => {
    const current = savedByUser[userId] ?? [];
    if (!current.some(({ id }) => id === newJob.id)) current.unshift(newJob);
    savedByUser[userId] = current;
  });
  savedService.removeSavedJob.mockImplementation(async (userId, jobId) => {
    savedByUser[userId] = (savedByUser[userId] ?? []).filter(({ id }) => id !== jobId);
  });
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.clearAllMocks();
});

describe('Supabase saved jobs', () => {
  it('loads a user’s saved jobs and saves or removes without duplicates', async () => {
    const view = renderProvider();
    await waitFor(() => expect(savedService.getSavedJobs).toHaveBeenCalledWith('user-1'));

    fireEvent.click(screen.getByRole('button', { name: 'Toggle saved job' }));
    await waitFor(() => expect(screen.getByLabelText('Saved status').textContent).toBe('Saved'));
    expect(savedByUser['user-1']).toHaveLength(1);
    expect(savedService.saveJob).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Toggle saved job' }));
    await waitFor(() =>
      expect(screen.getByLabelText('Saved status').textContent).toBe('Not saved'),
    );
    expect(savedService.removeSavedJob).toHaveBeenCalledWith('user-1', job.id);
    view.unmount();
  });

  it('restores cloud-saved records after the provider remounts without localStorage', async () => {
    const firstMount = renderProvider();
    await waitFor(() =>
      expect(screen.getByLabelText('Saved jobs loading').textContent).toBe('Loaded'),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Toggle saved job' }));
    await waitFor(() => expect(screen.getByLabelText('Saved status').textContent).toBe('Saved'));
    firstMount.unmount();

    renderProvider();
    await waitFor(() => expect(screen.getByLabelText('Saved status').textContent).toBe('Saved'));
    expect(localStorage.getItem('pathway:saved-jobs:user-1')).toBeNull();
  });

  it('prevents duplicate saves and disables the control while a save is pending', async () => {
    let completeSave;
    savedService.saveJob.mockImplementation(
      (userId, newJob) =>
        new Promise((resolve) => {
          completeSave = () => {
            savedByUser[userId] = [newJob];
            resolve();
          };
        }),
    );
    renderProvider();
    await waitFor(() => expect(screen.getByLabelText('Saved jobs loading').textContent).toBe('Loaded'));

    const button = screen.getByRole('button', { name: 'Toggle saved job' });
    fireEvent.click(button);
    fireEvent.click(button);

    expect(screen.getByRole('button', { name: 'Saving…' }).hasAttribute('disabled')).toBe(true);
    await waitFor(() => expect(savedService.saveJob).toHaveBeenCalledTimes(1));
    await act(async () => completeSave?.());
    await waitFor(() => expect(screen.getByLabelText('Saved status').textContent).toBe('Saved'));
  });

  it('loads no records as a valid empty saved-job list', async () => {
    renderProvider();
    await waitFor(() => expect(screen.getByLabelText('Saved jobs loading').textContent).toBe('Loaded'));

    expect(screen.getByLabelText('Saved count').textContent).toBe('0');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('shows a load failure and retries instead of presenting it as an empty list', async () => {
    savedService.getSavedJobs.mockRejectedValueOnce(new Error('Database unavailable'));
    renderProvider();
    expect((await screen.findByRole('alert')).textContent).toContain(
      'Saved jobs could not be loaded.',
    );

    fireEvent.click(screen.getByRole('button', { name: 'Reload saved jobs' }));
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
    expect(savedService.getSavedJobs).toHaveBeenCalledTimes(2);
  });

  it('explains when the saved-jobs migration has not been applied', async () => {
    savedService.getSavedJobs.mockRejectedValue(
      Object.assign(new Error('Could not find the table in schema cache'), { code: 'PGRST205' }),
    );
    renderProvider();

    expect((await screen.findByRole('alert')).textContent).toContain(
      'Apply the saved_jobs migration in Supabase',
    );
  });

  it('shows mutation errors and leaves the job unsaved', async () => {
    savedService.saveJob.mockRejectedValue(new Error('Insert rejected'));
    renderProvider();
    await waitFor(() => expect(screen.getByLabelText('Saved jobs loading').textContent).toBe('Loaded'));

    fireEvent.click(screen.getByRole('button', { name: 'Toggle saved job' }));
    expect((await screen.findByRole('alert')).textContent).toContain(
      'That saved-job change could not be completed.',
    );
    expect(screen.getByLabelText('Saved status').textContent).toBe('Not saved');
  });

  it('does not request saved rows for unauthenticated users', async () => {
    auth.userId = null;
    renderProvider();
    expect(screen.getByLabelText('Saved count').textContent).toBe('0');
    expect(screen.getByLabelText('Saved jobs loading').textContent).toBe('Loaded');
    expect(savedService.getSavedJobs).not.toHaveBeenCalled();
  });

  it('isolates saved jobs by user and clears the previous user’s data on logout', async () => {
    savedByUser['user-1'] = [job];
    savedByUser['user-2'] = [secondJob];
    const view = renderProvider();
    await waitFor(() => expect(screen.getByLabelText('Saved status').textContent).toBe('Saved'));

    auth.userId = 'user-2';
    view.rerender(
      <SavedJobsProvider>
        <SavedJobsControls />
      </SavedJobsProvider>,
    );
    await waitFor(() => expect(screen.getByLabelText('Saved count').textContent).toBe('1'));
    expect(screen.getByLabelText('Saved status').textContent).toBe('Not saved');
    expect(savedService.getSavedJobs).toHaveBeenCalledWith('user-2');

    auth.userId = null;
    view.rerender(
      <SavedJobsProvider>
        <SavedJobsControls />
      </SavedJobsProvider>,
    );
    expect(screen.getByLabelText('Saved count').textContent).toBe('0');
    expect(savedService.getSavedJobs).toHaveBeenCalledTimes(2);
  });

  it('ignores a late load result after switching to another account', async () => {
    let finishUserOneLoad;
    savedService.getSavedJobs.mockImplementation((userId) => {
      if (userId === 'user-1') {
        return new Promise((resolve) => {
          finishUserOneLoad = resolve;
        });
      }
      return Promise.resolve([secondJob]);
    });
    const view = renderProvider();
    await waitFor(() => expect(savedService.getSavedJobs).toHaveBeenCalledWith('user-1'));
    auth.userId = 'user-2';
    view.rerender(
      <SavedJobsProvider>
        <SavedJobsControls />
      </SavedJobsProvider>,
    );
    await waitFor(() => expect(savedService.getSavedJobs).toHaveBeenCalledWith('user-2'));
    await waitFor(() => expect(screen.getByLabelText('Saved count').textContent).toBe('1'));

    await act(async () => finishUserOneLoad?.([job]));
    expect(screen.getByLabelText('Saved status').textContent).toBe('Not saved');
    expect(screen.getByLabelText('Saved count').textContent).toBe('1');
  });

  it('keeps legacy local saves when importing them to Supabase fails', async () => {
    localStorage.setItem('pathway:saved-jobs:user-1', JSON.stringify([job]));
    savedService.importLegacySavedJobs.mockRejectedValue(new Error('Insert denied'));
    renderProvider();

    expect((await screen.findByRole('alert')).textContent).toContain(
      'Existing browser-saved jobs remain in this browser.',
    );
    expect(localStorage.getItem('pathway:saved-jobs:user-1')).toContain('"saved-role"');
    expect(screen.getByLabelText('Saved count').textContent).toBe('0');
  });

  it('imports existing browser saves idempotently without deleting local data', async () => {
    localStorage.setItem('pathway:saved-jobs:user-1', JSON.stringify([job]));
    renderProvider();

    await waitFor(() => expect(savedService.importLegacySavedJobs).toHaveBeenCalledWith('user-1', [job]));
    expect((await screen.findByLabelText('Saved status')).textContent).toBe('Saved');
    expect(localStorage.getItem('pathway:saved-jobs:user-1')).toContain('"saved-role"');
  });

  it('does not re-import a legacy save after it was removed from Supabase', async () => {
    localStorage.setItem('pathway:saved-jobs:user-1', JSON.stringify([job]));
    const firstMount = renderProvider();
    await waitFor(() => expect(screen.getByLabelText('Saved status').textContent).toBe('Saved'));
    fireEvent.click(screen.getByRole('button', { name: 'Toggle saved job' }));
    await waitFor(() =>
      expect(screen.getByLabelText('Saved status').textContent).toBe('Not saved'),
    );
    expect(localStorage.getItem('pathway:saved-jobs-migrated:user-1')).toBe('1');
    firstMount.unmount();

    renderProvider();
    await waitFor(() => expect(screen.getByLabelText('Saved jobs loading').textContent).toBe('Loaded'));
    expect(screen.getByLabelText('Saved status').textContent).toBe('Not saved');
    expect(savedService.importLegacySavedJobs).toHaveBeenCalledTimes(1);
  });
});
