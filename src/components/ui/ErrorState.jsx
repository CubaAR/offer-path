import { CircleAlert } from 'lucide-react';

export function ErrorState({ title = 'Something went wrong', message }) {
  return (
    <section
      className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-800"
      role="alert"
    >
      <CircleAlert size={21} className="mt-0.5 shrink-0" aria-hidden="true" />
      <div>
        <h2 className="text-sm font-semibold">{title}</h2>
        <p className="mt-1 text-sm text-red-700">{message}</p>
      </div>
    </section>
  );
}
