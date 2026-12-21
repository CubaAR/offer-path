import { CheckCircle2, PlusCircle } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { addDaysIso, DEFAULT_RESUME_VERSION } from '../../../utils/applicationHelpers';
import { useApplications } from '../../applications/hooks/useApplications';

export function TrackApplicationButton({ job, compact = false }) {
  const { canTrack, isTracked, isTrackingPending, trackJob } = useApplications();

  if (!canTrack) return null;

  const tracked = isTracked(job.id);
  const pending = isTrackingPending(job.id);
  const label = pending ? 'Tracking…' : tracked ? 'Tracked' : compact ? 'Apply & Track' : 'Apply & Track';
  const stateClass = tracked ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : '';

  return (
    <Button
      variant="secondary"
      type="button"
      className={stateClass}
      disabled={tracked || pending}
      aria-busy={pending}
      aria-label={tracked ? `${job.title} tracked in applications` : `Apply and track ${job.title}`}
      onClick={() =>
        void trackJob(job, {
          status: 'applied',
          resume_version: DEFAULT_RESUME_VERSION,
          follow_up_date: addDaysIso(7),
        })
      }
    >
      {tracked ? <CheckCircle2 size={13} aria-hidden="true" /> : <PlusCircle size={13} aria-hidden="true" />}
      {label}
    </Button>
  );
}
