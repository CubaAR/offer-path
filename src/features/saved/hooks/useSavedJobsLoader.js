import { useEffect, useRef, useState } from 'react';
import {
  databaseErrorMessage,
  migrationKey,
  parseLegacyJobs,
  storageKey,
} from '../savedJobsHelpers';

export function useSavedJobsLoader(ownerId, reloadVersion) {
  const activeOwnerId = useRef(ownerId);
  const [savedState, setSavedState] = useState(null);

  useEffect(() => {
    let active = true;
    activeOwnerId.current = ownerId;
    if (!ownerId) return () => { active = false; };

    void (async () => {
      let savedJobsService;
      let jobs;
      try {
        savedJobsService = await import('../../../services/supabase/savedJobsApi');
        if (!active) return;
        jobs = await savedJobsService.getSavedJobs(ownerId);
      } catch (error) {
        if (active) {
          setSavedState({ ownerId, jobs: [], loading: false, error: databaseErrorMessage(error) });
        }
        return;
      }
      if (!active) return;

      let legacyJobs = [];
      try {
        const migrated = localStorage.getItem(migrationKey(ownerId)) === '1';
        legacyJobs = migrated ? [] : parseLegacyJobs(localStorage.getItem(storageKey(ownerId)));
      } catch {
        if (active) {
          setSavedState({
            ownerId,
            jobs,
            loading: false,
            error: 'Existing browser-saved jobs could not be imported. They remain in this browser.',
          });
        }
        return;
      }

      if (legacyJobs.length === 0) {
        if (active) setSavedState({ ownerId, jobs, loading: false, error: null });
        return;
      }

      try {
        await savedJobsService.importLegacySavedJobs(ownerId, legacyJobs);
        if (!active) return;
        jobs = await savedJobsService.getSavedJobs(ownerId);
        if (!active) return;
        setSavedState({ ownerId, jobs, loading: false, error: null });
      } catch (error) {
        if (active) {
          setSavedState({
            ownerId,
            jobs,
            loading: false,
            error: `${databaseErrorMessage(error, 'update')} Existing browser-saved jobs remain in this browser.`,
          });
        }
        return;
      }

      try {
        localStorage.setItem(migrationKey(ownerId), '1');
      } catch {
        if (active) {
          setSavedState({
            ownerId,
            jobs,
            loading: false,
            error:
              'Saved jobs were synced, but this browser could not record the migration. Existing browser copies were retained.',
          });
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [ownerId, reloadVersion]);

  return { activeOwnerId, savedState, setSavedState };
}
