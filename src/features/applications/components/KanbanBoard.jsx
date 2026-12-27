import { closestCorners, DndContext, DragOverlay } from '@dnd-kit/core';
import { APPLICATION_STAGES } from '../../../utils/applicationHelpers';
import { useKanbanDnd } from '../hooks/useKanbanDnd';
import { ApplicationCard } from './ApplicationCard';
import { KanbanColumn } from './KanbanColumn';

export function KanbanBoard({
  applications,
  isAppPending,
  onStageChange,
  onMoveApplication,
  onEdit,
  onRemove,
}) {
  const dnd = useKanbanDnd({ applications, onMoveApplication });

  return (
    <DndContext
      sensors={dnd.sensors}
      collisionDetection={closestCorners}
      onDragStart={dnd.handleDragStart}
      onDragEnd={dnd.handleDragEnd}
      onDragCancel={dnd.handleDragCancel}
    >
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:flex xl:overflow-x-auto xl:pb-2">
        {APPLICATION_STAGES.map((stage) => {
          const items = applications
            .filter((app) => app.status === stage.id)
            .sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
          return (
            <KanbanColumn
              key={stage.id}
              stage={stage}
              items={items}
              isAppPending={isAppPending}
              onStageChange={onStageChange}
              onEdit={onEdit}
              onRemove={onRemove}
            />
          );
        })}
      </div>
      <DragOverlay>
        {dnd.activeApplication ? (
          <ApplicationCard
            application={dnd.activeApplication}
            pending={false}
            onStageChange={onStageChange}
            onEdit={onEdit}
            onRemove={onRemove}
            isOverlay
          />
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
