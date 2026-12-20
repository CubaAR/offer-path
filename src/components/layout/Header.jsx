import { useState } from 'react';
import { BriefcaseBusiness, Menu, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../features/auth/useAuth';
import { HeaderAccountControls } from './HeaderAccountControls';
import { HeaderNavLinks } from './HeaderNavLinks';

export function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [logoutError, setLogoutError] = useState(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const { user, loading, logout } = useAuth();

  async function handleLogout() {
    setLogoutError(null);
    setLoggingOut(true);
    try {
      await logout();
      setMenuOpen(false);
    } catch {
      setLogoutError('Could not log out. Please try again.');
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <header className="relative z-20 border-b border-slate-200 bg-white">
      <div className="mx-auto flex min-h-14 w-[min(1440px,calc(100%-2rem))] flex-wrap items-center justify-between gap-3 py-2 sm:w-[min(1440px,calc(100%-3rem))] md:flex-nowrap md:gap-6">
        <Link
          className="inline-flex shrink-0 items-center gap-2 text-base font-bold tracking-tight text-slate-900"
          to="/jobs"
          aria-label="Pathway home"
          onClick={() => setMenuOpen(false)}
        >
          <span className="grid h-7 w-7 place-items-center rounded-lg bg-indigo-600 text-white">
            <BriefcaseBusiness size={16} strokeWidth={2.2} aria-hidden="true" />
          </span>
          <span>pathway</span>
        </Link>

        <button
          className="grid h-8 w-8 cursor-pointer place-items-center rounded-lg border border-slate-200 bg-white text-slate-900 md:hidden"
          type="button"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={menuOpen}
          aria-controls="primary-navigation"
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X size={18} /> : <Menu size={18} />}
        </button>

        <nav
          id="primary-navigation"
          aria-label="Primary navigation"
          className={`${
            menuOpen ? 'flex' : 'hidden'
          } w-full flex-col gap-2 border-t border-slate-100 pt-2.5 md:flex md:w-auto md:flex-1 md:flex-row md:items-center md:justify-between md:border-t-0 md:pt-0`}
        >
          <HeaderNavLinks onNavigate={() => setMenuOpen(false)} />
          <HeaderAccountControls
            user={user}
            loading={loading}
            loggingOut={loggingOut}
            logoutError={logoutError}
            onLogout={handleLogout}
            onNavigate={() => setMenuOpen(false)}
          />
        </nav>
      </div>
    </header>
  );
}
