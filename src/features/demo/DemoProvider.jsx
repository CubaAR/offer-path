import { useCallback, useMemo, useState } from 'react';
import { isDemoModeEnabled, resetDemoData, setDemoModeEnabled } from '../../services/demo/demoSource';
import { useAuth } from '../auth/useAuth';
import { DemoContext } from './demoContextStore';

export function DemoProvider({ children }) {
  const { user } = useAuth();
  const [demoEnabled, setDemoEnabled] = useState(() => isDemoModeEnabled());
  const [demoVersion, setDemoVersion] = useState(0);

  const toggleDemoMode = useCallback(() => {
    setDemoEnabled((prev) => {
      const next = !prev;
      setDemoModeEnabled(next);
      return next;
    });
  }, []);

  const resetDemo = useCallback(async () => {
    await resetDemoData();
    setDemoVersion((v) => v + 1);
  }, []);

  const isDemoMode = !user && demoEnabled;

  const value = useMemo(
    () => ({ demoEnabled, isDemoMode, demoVersion, toggleDemoMode, resetDemo }),
    [demoEnabled, isDemoMode, demoVersion, toggleDemoMode, resetDemo],
  );

  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>;
}
