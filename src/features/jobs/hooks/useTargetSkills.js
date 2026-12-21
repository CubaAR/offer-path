import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../../lib/supabaseClient';
import { getDemoTargetSkills, saveDemoTargetSkills } from '../../../services/demo/demoSource';
import { DEFAULT_TARGET_SKILLS } from '../../../utils/applicationHelpers';
import { normalizeSkills } from '../../../utils/scoreMatch';
import { useAuth } from '../../auth/useAuth';
import { useDemoMode } from '../../demo/useDemoMode';

const listeners = new Set();
const inFlight = new Map();
let cachedState = { key: '', skills: [...DEFAULT_TARGET_SKILLS] };

function notify(nextState) {
  cachedState = nextState;
  for (const listener of listeners) listener(nextState);
}

async function loadUserSkills(key, userId) {
  if (inFlight.has(key)) return inFlight.get(key);
  const promise = (async () => {
    try {
      const { getTargetSkills } = await import('../../../services/supabase/profileApi');
      const skills = await getTargetSkills(userId);
      if (listeners.size > 0) notify({ key, skills });
      return skills;
    } catch {
      const fallback = [...DEFAULT_TARGET_SKILLS];
      if (listeners.size > 0) notify({ key, skills: fallback });
      return fallback;
    } finally {
      inFlight.delete(key);
    }
  })();
  inFlight.set(key, promise);
  return promise;
}

export function useTargetSkills() {
  const { user } = useAuth();
  const { isDemoMode, demoVersion } = useDemoMode();
  const modeKey = isDemoMode ? `demo:${demoVersion}` : user ? `user:${user.id}` : 'guest';
  const [state, setState] = useState(() => cachedState);

  useEffect(() => {
    const listener = (next) => setState(next);
    listeners.add(listener);

    if (user && !isDemoMode && supabase && cachedState.key !== modeKey) {
      void loadUserSkills(modeKey, user.id);
    }

    return () => {
      listeners.delete(listener);
      if (listeners.size === 0) {
        cachedState = { key: '', skills: [...DEFAULT_TARGET_SKILLS] };
        inFlight.clear();
      }
    };
  }, [isDemoMode, modeKey, user]);

  const updateTargetSkills = useCallback(
    async (nextSkills) => {
      const normalized = normalizeSkills(nextSkills);
      if (isDemoMode) {
        const saved = saveDemoTargetSkills(normalized);
        notify({ key: modeKey, skills: saved });
        return saved;
      }
      if (!user) return normalized;
      const { saveTargetSkills } = await import('../../../services/supabase/profileApi');
      const saved = await saveTargetSkills(user.id, normalized);
      notify({ key: modeKey, skills: saved });
      return saved;
    },
    [isDemoMode, modeKey, user],
  );

  const targetSkills = isDemoMode
    ? state.key === modeKey ? state.skills : getDemoTargetSkills()
    : user && supabase && state.key === modeKey
      ? state.skills
      : DEFAULT_TARGET_SKILLS;

  return { targetSkills, updateTargetSkills };
}
