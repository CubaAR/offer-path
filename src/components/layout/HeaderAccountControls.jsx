import { Sparkles } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import { useDemoMode } from '../../features/demo/useDemoMode';
import { Button } from '../ui/Button';

export function HeaderAccountControls({
  user,
  loading,
  loggingOut,
  logoutError,
  onLogout,
  onNavigate,
}) {
  const { demoEnabled, toggleDemoMode } = useDemoMode();

  return (
    <div className="flex flex-wrap items-center gap-2">
      {!loading && !user && (
        <button
          type="button"
          role="switch"
          aria-checked={demoEnabled}
          aria-label="Toggle Demo Mode"
          onClick={toggleDemoMode}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold transition ${
            demoEnabled
              ? 'border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
              : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Sparkles size={12} aria-hidden="true" />
          <span>Demo Mode</span>
          <span
            className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold uppercase ${
              demoEnabled ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-600'
            }`}
          >
            {demoEnabled ? 'On' : 'Off'}
          </span>
        </button>
      )}
      {!loading &&
        (user ? (
          <Button variant="secondary" type="button" onClick={onLogout} disabled={loggingOut}>
            {loggingOut ? 'Logging out…' : 'Log out'}
          </Button>
        ) : (
          <>
            <NavLink
              to="/login"
              className={({ isActive }) =>
                `inline-flex items-center rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
              onClick={onNavigate}
            >
              Log in
            </NavLink>
            <Link
              className="inline-flex items-center justify-center rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
              to="/signup"
              onClick={onNavigate}
            >
              Create account
            </Link>
          </>
        ))}
      {logoutError && (
        <p
          className="absolute top-[calc(100%+6px)] right-6 z-10 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 shadow-sm"
          role="alert"
        >
          {logoutError}
        </p>
      )}
    </div>
  );
}
