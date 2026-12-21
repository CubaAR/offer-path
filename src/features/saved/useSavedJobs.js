import { useContext } from 'react';
import { SavedJobsContext } from './SavedJobsContextStore';

export function useSavedJobs() {
  const context = useContext(SavedJobsContext);
  if (!context) {
    throw new Error('useSavedJobs must be used within a SavedJobsProvider.');
  }
  return context;
}
