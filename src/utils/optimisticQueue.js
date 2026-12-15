export function createOptimisticQueue() {
  const lanes = new Map();

  function getLane(key) {
    let lane = lanes.get(key);
    if (!lane) {
      lane = {
        tail: Promise.resolve(),
        confirmed: undefined,
        hasConfirmed: false,
        pending: 0,
      };
      lanes.set(key, lane);
    }
    return lane;
  }

  function enqueue(key, { snapshot, applyOptimistic, commit, rollback }) {
    const lane = getLane(key);
    if (!lane.hasConfirmed) {
      lane.confirmed = snapshot;
      lane.hasConfirmed = true;
    }
    lane.pending += 1;
    applyOptimistic?.();

    const run = lane.tail.then(async () => {
      try {
        const result = await commit();
        if (result !== undefined) {
          lane.confirmed = result;
        }
        return result;
      } catch (error) {
        if (lane.pending === 1) {
          rollback?.(lane.confirmed, error);
        }
        throw error;
      } finally {
        lane.pending -= 1;
        if (lane.pending === 0) {
          lane.hasConfirmed = false;
          lanes.delete(key);
        }
      }
    });

    lane.tail = run.catch(() => {});
    return run;
  }

  function isPending(key) {
    if (key !== undefined) {
      return (lanes.get(key)?.pending ?? 0) > 0;
    }
    for (const lane of lanes.values()) {
      if (lane.pending > 0) return true;
    }
    return false;
  }

  function flush(key) {
    if (key !== undefined) {
      return lanes.get(key)?.tail ?? Promise.resolve();
    }
    return Promise.all([...lanes.values()].map((lane) => lane.tail));
  }

  return { enqueue, isPending, flush };
}
