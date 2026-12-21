export function FacetGroup({ title, options, selected, onToggle, counts }) {
  return (
    <div className="border-t border-slate-100 pt-3">
      <p className="mb-2 text-[11px] font-bold tracking-wide text-slate-500 uppercase">{title}</p>
      <div className="flex flex-col gap-1.5">
        {options.map(({ value, label }) => {
          const checked = selected.some((item) => item.toLowerCase() === value.toLowerCase());
          const count = counts?.[value] ?? 0;
          return (
            <label
              key={value}
              className="flex cursor-pointer items-center justify-between gap-2 rounded-md px-1.5 py-1 text-xs text-slate-700 transition hover:bg-slate-50"
            >
              <span className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggle(value)}
                  className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span className={checked ? 'font-semibold text-slate-900' : ''}>{label}</span>
              </span>
              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 tabular-nums">
                {count}
              </span>
            </label>
          );
        })}
      </div>
    </div>
  );
}
