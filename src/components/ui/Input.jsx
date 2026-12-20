export function Input({ id, label, error, startIcon, endAdornment, ...props }) {
  const inputId = id ?? props.name;

  return (
    <div className="flex flex-col gap-1.5 text-left">
      <label className="text-xs font-semibold text-slate-700" htmlFor={inputId}>
        {label}
      </label>
      <div className="relative flex items-center">
        {startIcon && (
          <span className="pointer-events-none absolute left-3 text-slate-400">
            {startIcon}
          </span>
        )}
        <input
          id={inputId}
          className={`h-10 w-full rounded-lg border bg-white text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-[#3157d5] focus:outline-2 focus:outline-offset-0 focus:outline-[#3157d5]/25 ${
            startIcon ? 'pl-9' : 'pl-3'
          } ${endAdornment ? 'pr-10' : 'pr-3'} ${
            error ? 'border-red-400' : 'border-slate-200 hover:border-slate-300'
          }`}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${inputId}-error` : undefined}
          {...props}
        />
        {endAdornment && <span className="absolute right-2.5 flex items-center">{endAdornment}</span>}
      </div>
      {error && (
        <p className="text-xs font-medium text-red-700" id={`${inputId}-error`}>
          {error}
        </p>
      )}
    </div>
  );
}
