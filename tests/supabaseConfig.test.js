import { afterEach, describe, expect, it, vi } from 'vitest';
import { validateSupabaseConfig } from '../src/lib/supabaseConfig';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe('Supabase configuration', () => {
  it('accepts a project URL and publishable key', () => {
    expect(
      validateSupabaseConfig(
        'https://project-ref.supabase.co',
        'sb_publishable_test-key',
      ),
    ).toEqual({
      url: 'https://project-ref.supabase.co',
      publishableKey: 'sb_publishable_test-key',
      error: null,
    });
  });

  it('reports missing variables without exposing key values', () => {
    const config = validateSupabaseConfig(undefined, undefined);
    expect(config.error).toContain('VITE_SUPABASE_URL');
    expect(config.error).toContain('VITE_SUPABASE_PUBLISHABLE_KEY');
    expect(config.publishableKey).toBeNull();
  });

  it('rejects invalid project URLs and non-publishable secret keys', () => {
    expect(validateSupabaseConfig('https://example.com', 'sb_publishable_key').error).toContain(
      'HTTPS Supabase project URL',
    );
    expect(validateSupabaseConfig('https://project-ref.supabase.co', 'sb_secret_key').error).toContain(
      'public Supabase publishable key',
    );
  });

  it('initializes the shared client with valid Vite environment variables', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'https://project-ref.supabase.co');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_test-key');
    const { supabase, supabaseConfigError } = await import('../src/lib/supabaseClient');

    expect(supabase).not.toBeNull();
    expect(supabaseConfigError).toBeNull();
  });
});
