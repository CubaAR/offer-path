export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <section
      className="mx-auto flex max-w-lg flex-col items-center rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center shadow-xs"
      aria-labelledby="empty-state-title"
    >
      <span className="mb-4 grid h-12 w-12 place-items-center rounded-xl bg-[#eff3ff] text-[#3157d5]">
        <Icon size={23} strokeWidth={1.8} aria-hidden="true" />
      </span>
      <h2 className="text-lg font-semibold text-slate-900" id="empty-state-title">
        {title}
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-slate-600">{description}</p>
      {action && <div className="mt-6">{action}</div>}
    </section>
  );
}
