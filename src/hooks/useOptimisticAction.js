import { useCallback, useState } from 'react';
import { createOptimisticQueue } from '../utils/optimisticQueue';

export function useOptimisticAction() {
  const [queue] = useState(createOptimisticQueue);
  const [pendingKeys, setPendingKeys] = useState([]);

  const runOptimistic = useCallback(
    (key, { snapshot, applyOptimistic, commit, rollback }) => {
      setPendingKeys((prev) => (prev.includes(key) ? prev : [...prev, key]));
      return queue
        .enqueue(key, { snapshot, applyOptimistic, commit, rollback })
        .finally(() => {
          if (!queue.isPending(key)) {
            setPendingKeys((prev) => prev.filter((item) => item !== key));
          }
        });
    },
    [queue],
  );

  const isPending = useCallback(
    (key) => (key === undefined ? pendingKeys.length > 0 : pendingKeys.includes(key)),
    [pendingKeys],
  );

  const flush = useCallback((key) => queue.flush(key), [queue]);

  return { runOptimistic, isPending, flush, pendingKeys };
}
