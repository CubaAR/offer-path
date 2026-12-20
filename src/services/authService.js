import { supabase, supabaseConfigError } from '../lib/supabaseClient';

function requireSupabase() {
  if (!supabase) {
    throw new Error(
      supabaseConfigError ?? 'Authentication is not configured for this application.',
    );
  }
  return supabase;
}

export async function registerWithEmail(fullName, email, password) {
  const { data, error } = await requireSupabase().auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName },
    },
  });
  if (error) throw error;
  return data;
}

export async function loginWithEmail(email, password) {
  const { data, error } = await requireSupabase().auth.signInWithPassword({
    email,
    password,
  });
  if (error) throw error;
  return data;
}
