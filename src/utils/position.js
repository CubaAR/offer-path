export const STEP = 1024;
export const MIN_GAP = 1e-6;

function itemId(item) {
  return typeof item === 'object' && item !== null ? item.id : item;
}

function renumberColumn(ordered) {
  const items = ordered.map((item, idx) => ({
    ...(typeof item === 'object' && item !== null ? item : { id: item }),
    position: (idx + 1) * STEP,
  }));
  return {
    items,
    patches: items.map((entry) => ({ id: entry.id, position: entry.position })),
  };
}

export function planMove(column = [], moved, index = 0) {
  const movedId = itemId(moved);
  const movedObj = typeof moved === 'object' && moved !== null ? moved : { id: movedId };
  const siblings = [...column]
    .filter((entry) => itemId(entry) !== movedId)
    .sort((a, b) => (a.position ?? 0) - (b.position ?? 0));

  const targetIndex = Math.max(0, Math.min(Number.isFinite(index) ? Math.trunc(index) : 0, siblings.length));
  const prev = targetIndex > 0 ? siblings[targetIndex - 1] : null;
  const next = targetIndex < siblings.length ? siblings[targetIndex] : null;

  let position = null;
  let needsRenumber = false;

  if (!prev && !next) {
    position = STEP;
  } else if (prev && !next) {
    if (!Number.isFinite(prev.position)) {
      needsRenumber = true;
    } else {
      position = prev.position + STEP;
    }
  } else if (!prev && next) {
    if (!Number.isFinite(next.position) || next.position <= MIN_GAP * 2) {
      needsRenumber = true;
    } else {
      position = next.position / 2;
      if (position <= MIN_GAP || next.position - position < MIN_GAP) {
        needsRenumber = true;
      }
    }
  } else {
    if (!Number.isFinite(prev.position) || !Number.isFinite(next.position)) {
      needsRenumber = true;
    } else {
      const gap = next.position - prev.position;
      if (gap <= MIN_GAP * 2) {
        needsRenumber = true;
      } else {
        position = prev.position + gap / 2;
        if (position - prev.position < MIN_GAP || next.position - position < MIN_GAP) {
          needsRenumber = true;
        }
      }
    }
  }

  if (needsRenumber) {
    const ordered = [
      ...siblings.slice(0, targetIndex),
      movedObj,
      ...siblings.slice(targetIndex),
    ];
    const { items, patches } = renumberColumn(ordered);
    return {
      position: items[targetIndex].position,
      renumbered: true,
      items,
      patches,
    };
  }

  const nextMoved = { ...movedObj, position };
  const items = [
    ...siblings.slice(0, targetIndex),
    nextMoved,
    ...siblings.slice(targetIndex),
  ];
  return {
    position,
    renumbered: false,
    items,
    patches: [{ id: movedId, position }],
  };
}
