import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { ApplicationCard } from './ApplicationCard';

export function KanbanColumn({ stage, items, isAppPending, onStageChange, onEdit, onRemove }) {
  const { setNodeRef, isOver } = useDroppable({ id: stage.id });

  return (
    <section
      ref={setNodeRef}
      aria-label={`${stage.label} column`}
      className={`flex flex-col gap-2.5 rounded-2xl border p-3 transition xl:w-[240px] xl:shrink-0 ${
        isOver ? 'border-indigo-400 bg-indigo-50/40' : 'border-slate-200 bg-slate-50/70'
      }`}
    >
      <header className="flex items-center justify-between px-1">
        <h2 className="text-xs font-bold tracking-wide text-slate-700 uppercase">
          {stage.label}
        </h2>
        <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600 shadow-xs">
          {items.length}
        </span>
      </header>
      <SortableContext items={items.map((item) => item.id)} strategy={verticalListSortingStrategy}>
        <div className="flex min-h-[48px] flex-col gap-2.5">
          {items.length > 0 ? (
            items.map((app) => (
              <ApplicationCard
                key={app.id}
                application={app}
                pending={isAppPending(app.id)}
                onStageChange={onStageChange}
                onEdit={onEdit}
                onRemove={onRemove}
              />
            ))
          ) : (
            <p className="rounded-xl border border-dashed border-slate-200 px-3 py-5 text-center text-xs text-slate-400">
              No roles
            </p>
          )}
        </div>
      </SortableContext>
    </section>
  );
}
