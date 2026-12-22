import { useCallback, useEffect, useState } from 'react';
import { AuthContext } from './authContextStore';

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [configured, setConfigured] = useState(false);
  const [initializationError, setInitializationError] = useState(null);
  const user = session?.user ?? null;
  const userId = session?.user?.id ?? null;

  useEffect(() => {
    let active = true;
    let unsubscribe;
    void import('../../lib/supabaseClient')
      .then(({ supabase }) => {
        if (!active) return;
        setConfigured(Boolean(supabase));
        if (!supabase) {
          setLoading(false);
          return;
        }
        let authEventReceived = false;
        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
          authEventReceived = true;
          setSession(nextSession ?? null);
          setLoading(false);
          setInitializationError(null);
        });
        unsubscribe = () => subscription.unsubscribe();
        void supabase.auth.getSession()
          .then(({ data, error }) => {
            if (!active || authEventReceived) return;
            if (error) setInitializationError('Your session could not be restored. Please try again.');
            else setSession(data.session ?? null);
            setLoading(false);
          })
          .catch(() => {
            if (!active || authEventReceived) return;
            setInitializationError('Your session could not be restored. Please try again.');
            setLoading(false);
          });
      })
      .catch(() => {
        if (!active) return;
        setInitializationError('The authentication service could not be loaded.');
        setLoading(false);
      });
    return () => { active = false; unsubscribe?.(); };
  }, []);

  useEffect(() => {
    let active = true;
    if (!userId) return () => { active = false; };
    void import('../../services/supabase/profileApi')
      .then(({ getUserProfile }) => getUserProfile(userId))
      .then((nextProfile) => { if (active) setProfile(nextProfile); })
      .catch(() => { if (active) setProfile(null); });
    return () => { active = false; };
  }, [userId]);

  const logout = useCallback(async () => {
    const { supabase, supabaseConfigError } = await import('../../lib/supabaseClient');
    if (!supabase) throw new Error(supabaseConfigError ?? 'Authentication is not configured for this application.');
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    setProfile(null);
  }, []);

  return (
    <AuthContext.Provider value={{ session, user, profile: userId ? profile : null, loading, configured, initializationError, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
