import {
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { useState } from 'react';
import { APPLICATION_STAGES } from '../../../utils/applicationHelpers';
import { planMove } from '../../../utils/position';

const STAGE_IDS = new Set(APPLICATION_STAGES.map((stage) => stage.id));

export function useKanbanDnd({ applications, onMoveApplication }) {
  const [activeId, setActiveId] = useState(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function handleDragStart(event) {
    setActiveId(event.active?.id ?? null);
  }

  function handleDragEnd(event) {
    setActiveId(null);
    const { active, over } = event;
    if (!active || !over || active.id === over.id) return;

    const moved = applications.find((app) => app.id === active.id);
    if (!moved) return;

    let targetStatus = null;
    let targetIndex = 0;

    if (STAGE_IDS.has(String(over.id))) {
      targetStatus = String(over.id);
      const col = applications.filter((app) => app.status === targetStatus && app.id !== moved.id);
      targetIndex = col.length;
    } else {
      const overApp = applications.find((app) => app.id === over.id);
      if (!overApp) return;
      targetStatus = overApp.status;
      const col = applications
        .filter((app) => app.status === targetStatus && app.id !== moved.id)
        .sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
      const idx = col.findIndex((app) => app.id === overApp.id);
      targetIndex = idx === -1 ? col.length : idx;
    }

    const columnItems = applications
      .filter((app) => app.status === targetStatus)
      .sort((a, b) => (a.position ?? 0) - (b.position ?? 0));

    const plan = planMove(columnItems, moved, targetIndex);
    void onMoveApplication?.(moved.id, targetStatus, plan);
  }

  function handleDragCancel() {
    setActiveId(null);
  }

  const activeApplication = activeId
    ? applications.find((app) => app.id === activeId) ?? null
    : null;

  return {
    sensors,
    activeApplication,
    handleDragStart,
    handleDragEnd,
    handleDragCancel,
  };
}
