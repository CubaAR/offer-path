import { supabase, supabaseConfigError } from '../../lib/supabaseClient';
import { DEFAULT_TARGET_SKILLS } from '../../utils/applicationHelpers';
import { normalizeSkills } from '../../utils/scoreMatch';

function requireSupabase() {
  if (!supabase) {
    throw new Error(
      supabaseConfigError ?? 'User profiles are not available because Supabase is not configured.',
    );
  }
  return supabase;
}

export async function getUserProfile(userId) {
  const { data, error } = await requireSupabase()
    .from('user_profiles')
    .select('user_id, target_skills, updated_at')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw error;

  const targetSkills =
    data && Array.isArray(data.target_skills)
      ? normalizeSkills(data.target_skills)
      : [...DEFAULT_TARGET_SKILLS];

  return {
    user_id: userId,
    target_skills: targetSkills,
    updated_at: data?.updated_at ?? null,
  };
}

export async function getTargetSkills(userId) {
  const profile = await getUserProfile(userId);
  return profile.target_skills;
}

export async function saveTargetSkills(userId, targetSkills) {
  const normalized = normalizeSkills(targetSkills);
  const { data, error } = await requireSupabase()
    .from('user_profiles')
    .upsert(
      {
        user_id: userId,
        target_skills: normalized,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' },
    )
    .select('user_id, target_skills, updated_at')
    .single();

  if (error) throw error;

  return data && Array.isArray(data.target_skills)
    ? normalizeSkills(data.target_skills)
    : normalized;
}
