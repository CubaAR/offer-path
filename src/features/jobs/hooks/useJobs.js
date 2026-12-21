import { useCallback, useEffect, useState } from 'react';
import { fetchDemoJobsPage } from '../../../services/demo/demoSource';
import { fetchJobs, JobsApiError } from '../../../services/jobsApi';
import { useDemoMode } from '../../demo/useDemoMode';

export function useJobs(apiPage, enabled = true) {
  const { isDemoMode } = useDemoMode();
  const [request, setRequest] = useState(null);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    let active = true;

    const loader = isDemoMode ? fetchDemoJobsPage() : fetchJobs(apiPage, controller.signal);

    loader
      .then((result) => {
        if (!active || controller.signal.aborted) return;
        setRequest({ mode: isDemoMode ? 'demo' : 'live', page: apiPage, retryCount, result, error: null });
      })
      .catch((requestError) => {
        if (!active || controller.signal.aborted) return;
        setRequest({
          mode: isDemoMode ? 'demo' : 'live',
          page: apiPage,
          retryCount,
          result: null,
          error:
            requestError instanceof JobsApiError
              ? requestError.message
              : 'We could not load jobs. Please try again.',
        });
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [apiPage, enabled, isDemoMode, retryCount]);

  const retry = useCallback(() => setRetryCount((count) => count + 1), []);

  const currentMode = isDemoMode ? 'demo' : 'live';
  const isCurrentRequest =
    request?.mode === currentMode &&
    (isDemoMode || request?.page === apiPage) &&
    request?.retryCount === retryCount;

  return {
    result: enabled && isCurrentRequest ? request.result : null,
    error: enabled && isCurrentRequest ? request.error : null,
    isLoading: enabled && !isCurrentRequest,
    retry,
  };
}
