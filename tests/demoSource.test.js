import { describe, expect, it } from 'vitest';
import { createDemoApplications, KEY, loadDemoJobs } from '../src/services/demo/demoSource';
import { applicationsContract } from './contract/applications';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, val) => map.set(key, String(val)),
    removeItem: (key) => map.delete(key),
  };
}

applicationsContract('demoSource', () => createDemoApplications(createMemoryStorage()));

describe('demoSource storage key & frozen seed', () => {
  it('stores applications under offerpath:demo:v1:applications', async () => {
    const storage = createMemoryStorage();
    const apps = createDemoApplications(storage);
    await apps.create({ jobId: 'job-1', title: 'Engineer', company: 'Acme' });
    expect(storage.getItem(KEY)).toContain('job-1');
  });

  it('lazy-loads 150 deterministic jobs from jobs.seed.json', async () => {
    const jobs = await loadDemoJobs();
    expect(jobs).toHaveLength(150);
    expect(jobs[0].id).toBeTruthy();
  });
});
