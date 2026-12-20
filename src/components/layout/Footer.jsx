import { Link } from 'react-router-dom';
import { useAuth } from '../../features/auth/useAuth';
import { useDemoMode } from '../../features/demo/useDemoMode';

export function Footer() {
  const { user, loading } = useAuth();
  const { isDemoMode } = useDemoMode();

  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex w-[min(1440px,calc(100%-2rem))] flex-wrap items-center justify-between gap-4 py-5 text-xs text-slate-500 sm:w-[min(1440px,calc(100%-3rem))]">
        <p>Find work that moves you forward.</p>
        <div className="flex items-center gap-5 font-medium text-slate-600">
          <Link className="transition hover:text-indigo-600" to="/jobs">
            Explore jobs
          </Link>
          {!loading &&
            (user || isDemoMode ? (
              <Link className="transition hover:text-indigo-600" to="/saved-jobs">
                Saved jobs
              </Link>
            ) : (
              <Link className="transition hover:text-indigo-600" to="/signup">
                Create an account
              </Link>
            ))}
        </div>
        <span>© Pathway</span>
      </div>
    </footer>
  );
}
