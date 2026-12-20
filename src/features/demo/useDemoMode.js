import { useContext } from 'react';
import { DemoContext } from './demoContextStore';

const fallbackDemoContext = {
  demoEnabled: false,
  isDemoMode: false,
  demoVersion: 0,
  toggleDemoMode: () => {},
  resetDemo: () => {},
};

export function useDemoMode() {
  return useContext(DemoContext) ?? fallbackDemoContext;
}
