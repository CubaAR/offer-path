import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchJobs } from '../src/services/jobsApi';
import {
  filterJobs,
  paginateJobs,
  sortJobs,
} from '../src/features/jobs/utils/filterJobs';

function apiResponse(data, currentPage = 1, next = null) {
  return {
    data,
    links: { next },
    meta: { current_page: currentPage },
  };
}

function jsonFetchResponse(data, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => data,
  };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('fetchJobs', () => {
  it('normalizes a successful API response and requests the selected page', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonFetchResponse(
        apiResponse(
          [
            {
              slug: 'frontend-engineer-berlin-1',
              title: 'Frontend Engineer',
              company_name: 'Example GmbH',
              description: '<p>Build <strong>useful</strong> tools.</p><script>unsafe()</script>',
              remote: true,
              url: 'https://example.com/jobs/1',
              tags: ['React'],
              job_types: ['Full-time'],
              location: 'Berlin',
              created_at: 1_791_811_210,
            },
          ],
          2,
          'https://www.arbeitnow.com/api/job-board-api?page=3',
        ),
      ),
    );

    await expect(fetchJobs(2)).resolves.toEqual({
      jobs: [
        {
          id: 'frontend-engineer-berlin-1',
          apiPage: 2,
          title: 'Frontend Engineer',
          company: 'Example GmbH',
          description: 'Build useful tools.',
          location: 'Berlin',
          remote: true,
          tags: ['React'],
          jobTypes: ['Full-time'],
          createdAt: '2026-10-12T13:20:10.000Z',
          applyUrl: 'https://example.com/jobs/1',
        },
      ],
      currentPage: 2,
      hasNextPage: true,
      skippedRecords: 0,
    });
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining('page=2'),
      expect.objectContaining({ method: 'GET' }),
    );
  });

  it('normalizes descriptions that arrive as escaped HTML', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonFetchResponse(
        apiResponse([
          {
            slug: 'escaped-html-role',
            title: 'Escaped HTML role',
            description: '&lt;p&gt;Useful &amp; thoughtful work&lt;/p&gt;',
          },
        ]),
      ),
    );

    await expect(fetchJobs(1)).resolves.toMatchObject({
      jobs: [{ description: 'Useful & thoughtful work' }],
    });
  });

  it('normalizes both second-based and millisecond-based posting timestamps', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonFetchResponse(
        apiResponse([
          {
            slug: 'seconds-role',
            title: 'Seconds role',
            created_at: 1_791_811_210,
          },
          {
            slug: 'milliseconds-role',
            title: 'Milliseconds role',
            created_at: 1_791_811_210_000,
          },
        ]),
      ),
    );

    await expect(fetchJobs(1)).resolves.toMatchObject({
      jobs: [
        { id: 'seconds-role', createdAt: '2026-10-12T13:20:10.000Z' },
        { id: 'milliseconds-role', createdAt: '2026-10-12T13:20:10.000Z' },
      ],
    });
  });

  it('keeps source paragraph breaks readable in job details', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonFetchResponse(
        apiResponse([
          {
            slug: 'structured-description',
            title: 'Structured role',
            description: '<p>First paragraph.</p><p>Second paragraph<br>with a line break.</p>',
          },
        ]),
      ),
    );

    await expect(fetchJobs(1)).resolves.toMatchObject({
      jobs: [{ description: 'First paragraph.\n\nSecond paragraph\nwith a line break.' }],
    });
  });

  it('converts source HTML lists to readable plain text without rendering HTML', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonFetchResponse(
        apiResponse([
          {
            slug: 'list-description',
            title: 'List role',
            description: '<ul><li>First requirement</li><li>Second requirement</li></ul><script>unsafe()</script>',
          },
        ]),
      ),
    );

    await expect(fetchJobs(1)).resolves.toMatchObject({
      jobs: [{ description: '- First requirement\n\n- Second requirement' }],
    });
  });

  it('returns an explicit empty result when the API has no jobs', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonFetchResponse(apiResponse([])));

    await expect(fetchJobs(1)).resolves.toEqual({
      jobs: [],
      currentPage: 1,
      hasNextPage: false,
      skippedRecords: 0,
    });
  });

  describe('filterJobs', () => {
    const jobs = [
      {
        id: 'react-role',
        title: 'Frontend Engineer',
        company: 'Northstar',
        description: 'Build accessible products',
        location: 'Berlin',
        remote: true,
        tags: ['React', 'TypeScript'],
        jobTypes: ['Full-time'],
        createdAt: null,
        applyUrl: null,
      },
      {
        id: 'design-role',
        title: 'Product Designer',
        company: 'Studio One',
        description: 'Shape useful experiences',
        location: 'London',
        remote: false,
        tags: ['Figma'],
        jobTypes: ['Contract'],
        createdAt: null,
        applyUrl: null,
      },
    ];

    it('filters by title and location, including remote roles', () => {
      expect(filterJobs(jobs, 'frontend', 'Berlin').map((job) => job.id)).toEqual(['react-role']);
      expect(filterJobs(jobs, 'typeScript', '').map((job) => job.id)).toEqual(['react-role']);
      expect(filterJobs(jobs, '', 'remote').map((job) => job.id)).toEqual(['react-role']);
      expect(filterJobs(jobs, '', 'new york')).toEqual([]);
    });

    it('filters by job type and tag and sorts without mutating the input', () => {
      const typed = { ...jobs[0], createdAt: '2026-10-01T00:00:00.000Z' };
      const newer = { ...jobs[1], createdAt: '2026-10-15T00:00:00.000Z' };
      const input = [typed, newer];

      expect(filterJobs(input, '', '', 'full-time', 'react')).toEqual([typed]);
      expect(sortJobs(input, 'newest').map((job) => job.id)).toEqual(['design-role', 'react-role']);
      expect(input.map((job) => job.id)).toEqual(['react-role', 'design-role']);
    });

    it('paginates filtered items into disjoint 25-item pages and clamps page bounds', () => {
      const pagedJobs = Array.from({ length: 60 }, (_, index) => index + 1);

      const first = paginateJobs(pagedJobs, 1, 25);
      const second = paginateJobs(pagedJobs, 2, 25);
      const third = paginateJobs(pagedJobs, 3, 25);

      expect(first.items).toEqual(pagedJobs.slice(0, 25));
      expect(second.items).toEqual(pagedJobs.slice(25, 50));
      expect(third.items).toEqual(pagedJobs.slice(50));
      expect(new Set([...first.items, ...second.items, ...third.items]).size).toBe(60);
      expect(paginateJobs(pagedJobs, 30, 25).page).toBe(3);
      expect(paginateJobs([], 1, 25).pageCount).toBe(0);
    });
  });

  it('surfaces service failures with a retryable message instead of returning an empty list', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonFetchResponse({}, 429));

    await expect(fetchJobs(1)).rejects.toMatchObject({
      name: 'JobsApiError',
      kind: 'http',
      status: 429,
      message: 'Job listings are temporarily busy. Please wait a moment and try again.',
    });
  });

  it('surfaces connection failures with a retryable message', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(
      Object.assign(new Error('timeout'), { name: 'TimeoutError' }),
    );

    await expect(fetchJobs(1)).rejects.toMatchObject({
      name: 'JobsApiError',
      kind: 'network',
      message: expect.stringContaining('took too long'),
    });
  });

  it('skips malformed records and uses explicit values for missing optional fields', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonFetchResponse(
        apiResponse([
          { slug: 'usable-job', title: 'Usable role', url: 'javascript:alert(1)' },
          { title: 'Missing stable ID' },
          { slug: 'missing-title' },
        ]),
      ),
    );

    await expect(fetchJobs(1)).resolves.toMatchObject({
      jobs: [
        {
          id: 'usable-job',
          company: 'Company not listed',
          location: 'Location not specified',
          remote: null,
          applyUrl: null,
        },
      ],
      skippedRecords: 2,
    });
  });

  it('rejects unexpected response shapes and invalid page numbers', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonFetchResponse({ data: null }));

    await expect(fetchJobs(1)).rejects.toMatchObject({ kind: 'invalid-response' });
    await expect(fetchJobs(0)).rejects.toMatchObject({ kind: 'invalid-response' });
  });
});
