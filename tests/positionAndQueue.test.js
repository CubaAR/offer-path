import { describe, expect, it } from 'vitest';
import { safeRedirect } from '../src/features/auth/safeRedirect';
import { buildApplicationsJson, buildInterviewIcs } from '../src/utils/exportUtils';
import { createOptimisticQueue } from '../src/utils/optimisticQueue';
import { MIN_GAP, planMove, STEP } from '../src/utils/position';

describe('position utility', () => {
  it('inserts at midpoint and renumbers full column when precision narrows below MIN_GAP', () => {
    expect(STEP).toBe(1024);
    expect(MIN_GAP).toBe(1e-6);

    const first = planMove([], { id: 'a' }, 0);
    expect(first.position).toBe(1024);
    expect(first.renumbered).toBe(false);

    const mid = planMove(
      [
        { id: 'a', position: 1024 },
        { id: 'b', position: 2048 },
      ],
      { id: 'c' },
      1,
    );
    expect(mid.position).toBe(1536);
    expect(mid.renumbered).toBe(false);

    const tight = planMove(
      [
        { id: 'a', position: 100 },
        { id: 'b', position: 100 + 1e-6 },
      ],
      { id: 'c' },
      1,
    );
    expect(tight.renumbered).toBe(true);
    expect(tight.patches).toEqual([
      { id: 'a', position: 1024 },
      { id: 'c', position: 2048 },
      { id: 'b', position: 3072 },
    ]);
  });
});

describe('optimisticQueue', () => {
  it('serializes per-lane operations and rolls back only the failing lane to confirmed', async () => {
    const queue = createOptimisticQueue();
    const state = { status: 'applied', notes: 'initial' };

    const statusMove = queue.enqueue('app-1:status', {
      snapshot: state.status,
      applyOptimistic: () => { state.status = 'technical'; },
      commit: async () => 'technical',
      rollback: (confirmed) => { state.status = confirmed; },
    });

    const notesFirst = queue.enqueue('app-1:notes', {
      snapshot: state.notes,
      applyOptimistic: () => { state.notes = 'draft 1'; },
      commit: async () => 'draft 1',
      rollback: (confirmed) => { state.notes = confirmed; },
    });

    const notesFail = queue.enqueue('app-1:notes', {
      snapshot: state.notes,
      applyOptimistic: () => { state.notes = 'draft 2'; },
      commit: async () => { throw new Error('network error'); },
      rollback: (confirmed) => { state.notes = confirmed; },
    });

    await statusMove;
    await notesFirst;
    await expect(notesFail).rejects.toThrow('network error');

    expect(state.status).toBe('technical');
    expect(state.notes).toBe('draft 1');
  });
});

describe('safeRedirect', () => {
  it('allows relative paths and blocks protocol-relative or external redirects', () => {
    expect(safeRedirect('/applications?view=table#top')).toBe('/applications?view=table#top');
    expect(safeRedirect('//evil.com')).toBe('/jobs');
    expect(safeRedirect('https://evil.com/phish')).toBe('/jobs');
    expect(safeRedirect('/\\evil.com')).toBe('/jobs');
    expect(safeRedirect('', '/fallback')).toBe('/fallback');
  });
});

describe('exportUtils (.ics and JSON)', () => {
  it('builds valid RFC 5545 .ics calendar event and JSON payload', () => {
    const app = {
      id: 'app-1',
      title: 'Frontend Engineer',
      company: 'Acme',
      location: 'Remote',
      follow_up_date: '2026-12-20',
      notes: 'Meet hiring manager',
    };
    const ics = buildInterviewIcs(app);
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('BEGIN:VEVENT');
    expect(ics).toContain('DTSTART:20261220T090000Z');
    expect(ics).toContain('END:VCALENDAR');

    const json = JSON.parse(buildApplicationsJson([app]));
    expect(json).toHaveLength(1);
    expect(json[0].company).toBe('Acme');
  });
});
