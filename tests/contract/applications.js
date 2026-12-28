import { describe, expect, it } from 'vitest';

export function applicationsContract(name, makeSource) {
  describe(`${name} applications contract`, () => {
    it('starts empty on a fresh store', async () => {
      const source = await makeSource();
      await expect(source.list()).resolves.toEqual([]);
    });

    it('creates an application with id and clientRef and lists it', async () => {
      const source = await makeSource();
      const created = await source.create({
        jobId: 'job-101',
        title: 'Senior Frontend Engineer',
        company: 'Acme',
        location: 'Remote',
        status: 'applied',
        clientRef: '11111111-1111-4111-8111-111111111111',
      });

      expect(created.id).toBeTruthy();
      expect(created.clientRef).toBe('11111111-1111-4111-8111-111111111111');
      expect(created.jobId).toBe('job-101');
      expect(created.status).toBe('applied');

      const items = await source.list();
      expect(items).toHaveLength(1);
      expect(items[0].id).toBe(created.id);
    });

    it('treats create with the same clientRef idempotently', async () => {
      const source = await makeSource();
      const clientRef = '22222222-2222-4222-8222-222222222222';
      const first = await source.create({
        jobId: 'job-202',
        title: 'Full Stack Engineer',
        company: 'Beta',
        clientRef,
      });
      const second = await source.create({
        jobId: 'job-202',
        title: 'Full Stack Engineer',
        company: 'Beta',
        clientRef,
      });

      expect(second.id).toBe(first.id);
      await expect(source.list()).resolves.toHaveLength(1);
    });

    it('updates fields and throws NOT_FOUND when id is missing', async () => {
      const source = await makeSource();
      const created = await source.create({
        jobId: 'job-303',
        title: 'Backend Engineer',
        company: 'Gamma',
        status: 'applied',
      });

      const updated = await source.update(created.id, {
        status: 'technical',
        notes: 'System design round',
        position: 512,
      });
      expect(updated.status).toBe('technical');
      expect(updated.notes).toBe('System design round');
      expect(updated.position).toBe(512);

      await expect(source.update('missing-id-999', { status: 'offer' })).rejects.toThrow('NOT_FOUND');
    });

    it('removes an application and throws NOT_FOUND on missing id', async () => {
      const source = await makeSource();
      const created = await source.create({
        jobId: 'job-404',
        title: 'Platform Engineer',
        company: 'Delta',
      });

      await source.remove(created.id);
      await expect(source.list()).resolves.toEqual([]);
      await expect(source.remove('missing-id-999')).rejects.toThrow('NOT_FOUND');
    });
  });
}
