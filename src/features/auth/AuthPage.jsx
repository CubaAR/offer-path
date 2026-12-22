import { ArrowRight } from 'lucide-react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { Loading } from '../../components/ui/Loading';
import { AuthForm } from './AuthForm';
import { redirectPath } from './authHelpers';
import { useAuth } from './useAuth';

export function AuthPage({ mode }) {
  const isSignup = mode === 'signup';
  const { user, loading, configured, initializationError } = useAuth();
  const location = useLocation();
  const destination = redirectPath(location.state, location.search);

  if (loading) return <Loading label="Checking your session…" />;
  if (user) return <Navigate to={destination} replace />;

  return (
    <div className="mx-auto grid w-[min(1000px,calc(100%-3rem))] items-center gap-10 py-10 md:grid-cols-[1fr_420px] md:py-16">
      <div>
        <p className="text-xs font-bold tracking-wider text-[#3157d5] uppercase">
          A clearer path forward
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          {isSignup ? 'Make your next move.' : 'Welcome back.'}
        </h1>
        <p className="mt-3 max-w-md text-base leading-relaxed text-slate-600">
          {isSignup
            ? 'Create your space to discover roles and keep your search organized.'
            : 'Your career search, all in one thoughtful place.'}
        </p>
      </div>
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
        <AuthForm
          isSignup={isSignup}
          configured={configured}
          initializationError={initializationError}
          destination={destination}
        />
        <div className="mt-5 border-t border-slate-100 pt-4 text-center text-sm text-slate-600">
          {isSignup ? 'Already have an account?' : 'New to Pathway?'}{' '}
          <Link
            className="inline-flex items-center gap-1 font-semibold text-[#3157d5] hover:underline"
            to={isSignup ? '/login' : '/signup'}
          >
            {isSignup ? 'Log in' : 'Create an account'}
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
