import { Compass } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../../components/ui/EmptyState';

export function NotFoundPage() {
  return (
    <div className="mx-auto w-[min(1200px,calc(100%-3rem))] py-16">
      <EmptyState
        icon={Compass}
        title="We couldn't find that page"
        description="The link may be outdated, or the page may have moved."
        action={
          <Link
            className="inline-flex min-h-10 items-center justify-center rounded-lg bg-[#3157d5] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#2544b2]"
            to="/jobs"
          >
            Back to jobs
          </Link>
        }
      />
    </div>
  );
}
