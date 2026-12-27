import { useCallback, useEffect, useRef, useState } from 'react';

const DEBOUNCE_MS = 400;

export function ApplicationNotesEditor({
  applicationId,
  initialNotes = '',
  onChangeNotes,
  onCommitNotes,
  registerControl,
}) {
  const [value, setValue] = useState(initialNotes);
  const latestRef = useRef(initialNotes);
  const committedRef = useRef(initialNotes);
  const timerRef = useRef(null);
  const commitFnRef = useRef(onCommitNotes);
  useEffect(() => {
    commitFnRef.current = onCommitNotes;
  });

  const cancelPending = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const flush = useCallback(() => {
    cancelPending();
    if (latestRef.current !== committedRef.current) {
      const nextValue = latestRef.current;
      committedRef.current = nextValue;
      void commitFnRef.current?.(applicationId, nextValue);
    }
  }, [applicationId, cancelPending]);

  useEffect(() => {
    registerControl?.({
      flush,
      cancelPending,
      markCommitted: (val) => {
        cancelPending();
        committedRef.current = val;
      },
      getValue: () => latestRef.current,
    });
  }, [cancelPending, flush, registerControl]);

  useEffect(() => () => flush(), [flush]);

  function handleChange(event) {
    const next = event.target.value;
    setValue(next);
    latestRef.current = next;
    onChangeNotes?.(next);
    cancelPending();
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      if (latestRef.current !== committedRef.current) {
        const toCommit = latestRef.current;
        committedRef.current = toCommit;
        void commitFnRef.current?.(applicationId, toCommit);
      }
    }, DEBOUNCE_MS);
  }

  return (
    <label className="flex flex-col gap-1.5 text-xs font-semibold text-slate-700">
      Notes
      <textarea
        rows={3}
        value={value}
        onChange={handleChange}
        onBlur={flush}
        placeholder="Interview details, recruiter contact, or prep notes…"
        className="rounded-lg border border-slate-200 bg-white p-3 text-sm font-normal text-slate-900 focus:border-[#3157d5] focus:outline-none"
      />
    </label>
  );
}
