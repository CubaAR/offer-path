import { Lightbulb, X } from 'lucide-react';
import { useState } from 'react';

const DISMISS_KEY = 'offerpath:try-this-dismissed';

function readDismissed() {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(DISMISS_KEY) === '1';
  } catch {
    return false;
  }
}

export function TryThisCard() {
  const [dismissed, setDismissed] = useState(readDismissed);

  if (dismissed) return null;

  function handleDismiss() {
    setDismissed(true);
    try {
      if (typeof localStorage !== 'undefined') localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // Ignore storage errors
    }
  }

  return (
    <div className="flex items-start justify-between gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/60 px-4 py-3 text-xs text-slate-700">
      <div className="flex items-start gap-2.5">
        <Lightbulb size={16} className="mt-0.5 shrink-0 text-indigo-600" aria-hidden="true" />
        <div>
          <p className="font-semibold text-slate-900">Try this</p>
          <p className="mt-0.5 text-slate-600">
            Drag any card across columns (or press Space on the grip handle) to reorder stages, attach a resume version, or export an interview to your calendar (.ics).
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={handleDismiss}
        aria-label="Dismiss tip"
        className="grid h-7 w-7 shrink-0 cursor-pointer place-items-center rounded-lg text-slate-500 transition hover:bg-indigo-100 hover:text-slate-900"
      >
        <X size={14} aria-hidden="true" />
      </button>
    </div>
  );
}
