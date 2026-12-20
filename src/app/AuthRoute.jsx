import { lazy, Suspense } from 'react';
import { Loading } from '../components/ui/Loading';

const AuthPage = lazy(() =>
  import('../features/auth/AuthPage').then((module) => ({ default: module.AuthPage })),
);

export function LoginRoute() {
  return (
    <Suspense fallback={<Loading label="Loading sign-in…" />}>
      <AuthPage mode="login" />
    </Suspense>
  );
}

export function SignupRoute() {
  return (
    <Suspense fallback={<Loading label="Loading sign-up…" />}>
      <AuthPage mode="signup" />
    </Suspense>
  );
}
