import { createClient } from '@supabase/supabase-js';
import { validateSupabaseConfig } from './supabaseConfig';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const config = validateSupabaseConfig(supabaseUrl, supabasePublishableKey);

export const supabase =
  config.error === null && config.url && config.publishableKey
    ? createClient(config.url, config.publishableKey, {
        auth: {
          flowType: 'pkce',
          detectSessionInUrl: true,
        },
      })
    : null;

export const supabaseConfigError = config.error;
