import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { supabaseConfigError } from '../../lib/supabaseClient';
import { PasswordField } from './PasswordField';
import { useAuthForm } from './useAuthForm';

export function AuthForm({ isSignup, configured, initializationError, destination }) {
  const form = useAuthForm({ isSignup, configured, destination });

  return (
    <form className="flex flex-col gap-4" onSubmit={form.handleSubmit} noValidate>
      <div>
        <h2 className="text-xl font-bold text-slate-900">
          {isSignup ? 'Create your account' : 'Log in to Pathway'}
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          {isSignup ? 'Use your email to create a secure Pathway account.' : 'Enter your email and password to continue.'}
        </p>
      </div>
      {!configured && (
        <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs leading-relaxed text-red-700" role="alert">
          {supabaseConfigError ?? 'Authentication is not configured.'} Copy the placeholders from{' '}
          <code className="font-mono">.env.example</code> into <code className="font-mono">.env</code>, add your
          Supabase project URL and publishable key, then restart the development server.
        </p>
      )}
      {initializationError && (
        <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700" role="alert">
          {initializationError}
        </p>
      )}
      {form.message && (
        <p
          className={`rounded-lg border p-3 text-xs font-medium ${
            form.message.type === 'error' ? 'border-red-200 bg-red-50 text-red-700' : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
          role={form.message.type === 'error' ? 'alert' : 'status'}
        >
          {form.message.text}
        </p>
      )}
      <div className="flex flex-col gap-3.5">
        {isSignup && (
          <Input id="fullName" name="fullName" label="Full name" type="text" autoComplete="name"
            value={form.fullName} onChange={(e) => form.setFullName(e.target.value)} error={form.errors.fullName} required />
        )}
        <Input id="email" name="email" label="Email" type="email" autoComplete="email"
          value={form.email} onChange={(e) => form.setEmail(e.target.value)} error={form.errors.email} required />
        <PasswordField id="password" name="password" label="Password" value={form.password}
          onChange={(e) => form.setPassword(e.target.value)} error={form.errors.password}
          autoComplete={isSignup ? 'new-password' : 'current-password'} minLength={isSignup ? 8 : undefined}
          showLabel="Show password" hideLabel="Hide password" />
        {isSignup && (
          <PasswordField id="confirmPassword" name="confirmPassword" label="Confirm password" value={form.confirmPassword}
            onChange={(e) => form.setConfirmPassword(e.target.value)} error={form.errors.confirmPassword}
            autoComplete="new-password" showLabel="Show confirmation password" hideLabel="Hide confirmation password" />
        )}
      </div>
      <Button className="mt-1 w-full" type="submit" disabled={!configured || form.submitting}>
        {form.submitting ? (isSignup ? 'Creating account…' : 'Logging in…') : isSignup ? 'Create account' : 'Log in'}
      </Button>
    </form>
  );
}
