import { describe, expect, it } from 'vitest';
import { createSupabaseApplications, toClientApplication } from '../src/services/supabase/applicationsApi';
import { applicationsContract } from './contract/applications';

function createInMemorySupabaseClient() {
  const rows = [];

  function matchFilters(row, filters) {
    return filters.every(([col, val]) => row[col] === val);
  }

  return {
    from(table) {
      if (table !== 'applications') throw new Error(`Unexpected table ${table}`);

      return {
        select() {
          const filters = [];
          const orders = [];
          const query = {
            eq(col, val) {
              filters.push([col, val]);
              return query;
            },
            order(col, { ascending = true } = {}) {
              orders.push([col, ascending]);
              return query;
            },
            async maybeSingle() {
              const matched = rows.filter((r) => matchFilters(r, filters));
              return { data: matched[0] ? { ...matched[0] } : null, error: null };
            },
            then(resolve) {
              let result = rows.filter((r) => matchFilters(r, filters)).map((r) => ({ ...r }));
              for (const [col, ascending] of [...orders].reverse()) {
                result.sort((a, b) => {
                  const av = a[col] ?? '';
                  const bv = b[col] ?? '';
                  const cmp = typeof av === 'number' && typeof bv === 'number'
                    ? av - bv
                    : String(av).localeCompare(String(bv));
                  return ascending ? cmp : -cmp;
                });
              }
              return Promise.resolve({ data: result, error: null }).then(resolve);
            },
          };
          return query;
        },

        upsert(payload, { onConflict } = {}) {
          const cols = String(onConflict || '').split(',').map((c) => c.trim()).filter(Boolean);
          const duplicate = cols.length > 0 && rows.find((r) => cols.every((c) => r[c] === payload[c]));
          let inserted = null;
          if (!duplicate) {
            inserted = {
              id: crypto.randomUUID(),
              created_at: new Date().toISOString(),
              last_activity_at: new Date().toISOString(),
              ...payload,
            };
            rows.push(inserted);
          }
          return {
            select() {
              return {
                async maybeSingle() {
                  return { data: inserted ? { ...inserted } : null, error: null };
                },
              };
            },
          };
        },

        update(patch) {
          const filters = [];
          const query = {
            eq(col, val) {
              filters.push([col, val]);
              return query;
            },
            select() {
              const updated = [];
              for (let i = 0; i < rows.length; i += 1) {
                if (matchFilters(rows[i], filters)) {
                  rows[i] = { ...rows[i], ...patch };
                  updated.push({ ...rows[i] });
                }
              }
              return Promise.resolve({ data: updated, error: null });
            },
          };
          return query;
        },

        delete() {
          const filters = [];
          const query = {
            eq(col, val) {
              filters.push([col, val]);
              return query;
            },
            select() {
              const removed = [];
              for (let i = rows.length - 1; i >= 0; i -= 1) {
                if (matchFilters(rows[i], filters)) {
                  removed.push({ id: rows[i].id });
                  rows.splice(i, 1);
                }
              }
              return Promise.resolve({ data: removed, error: null });
            },
          };
          return query;
        },
      };
    },
  };
}

applicationsContract('supabaseSource', () =>
  createSupabaseApplications(createInMemorySupabaseClient(), 'user-1'),
);

describe('supabase applicationsApi mapping', () => {
  it('maps client_ref <-> clientRef accurately', () => {
    const mapped = toClientApplication({
      id: 'app-1',
      client_ref: 'ref-123',
      job_id: 'job-1',
      title: 'Engineer',
      company: 'Acme',
      status: 'applied',
      position: 1024,
    });
    expect(mapped.clientRef).toBe('ref-123');
    expect(mapped.jobId).toBe('job-1');
  });
});
