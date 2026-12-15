function validSupabaseUrl(value) {
  try {
    const url = new URL(value);
    return (
      (url.protocol === 'https:' && url.hostname.endsWith('.supabase.co')) ||
      (url.protocol === 'http:' &&
        (url.hostname === 'localhost' || url.hostname === '127.0.0.1'))
    );
  } catch {
    return false;
  }
}

export function validateSupabaseConfig(urlValue, keyValue) {
  const url = urlValue?.trim() || null;
  const publishableKey = keyValue?.trim() || null;

  if (!url || !publishableKey) {
    return {
      url,
      publishableKey,
      error:
        'Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in your local .env file to enable authentication.',
    };
  }
  if (!validSupabaseUrl(url)) {
    return {
      url,
      publishableKey,
      error: 'VITE_SUPABASE_URL must be an HTTPS Supabase project URL.',
    };
  }
  if (
    !publishableKey.startsWith('sb_publishable_') ||
    publishableKey.toLowerCase().includes('service_role') ||
    publishableKey.toLowerCase().startsWith('sb_secret_')
  ) {
    return {
      url,
      publishableKey: null,
      error:
        'VITE_SUPABASE_PUBLISHABLE_KEY must contain the public Supabase publishable key, not a secret or service-role key.',
    };
  }

  return { url, publishableKey, error: null };
}
