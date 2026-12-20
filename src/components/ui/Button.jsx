const VARIANT_CLASSES = {
  primary:
    'bg-indigo-600 text-white border-transparent hover:bg-indigo-700 shadow-xs',
  secondary:
    'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 hover:border-slate-300',
  ghost:
    'bg-transparent text-slate-600 border-transparent hover:bg-slate-100 hover:text-slate-900',
};

export function Button({ className = '', variant = 'primary', ...props }) {
  return (
    <button
      className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:opacity-55 ${VARIANT_CLASSES[variant] ?? VARIANT_CLASSES.primary} ${className}`.trim()}
      {...props}
    />
  );
}
