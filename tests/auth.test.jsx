// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthPage } from '../src/features/auth/AuthPage';
import { AuthProvider } from '../src/features/auth/AuthContext';
import { useAuth } from '../src/features/auth/useAuth';
import { ProtectedRoute } from '../src/features/auth/ProtectedRoute';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

const authMocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  onAuthStateChange: vi.fn(),
  signOut: vi.fn(),
  signUp: vi.fn(),
  signInWithPassword: vi.fn(),
  unsubscribe: vi.fn(),
  configError: null,
}));

vi.mock('../src/lib/supabaseClient', () => ({
  get supabase() {
    return authMocks.configError ? null : { auth: authMocks };
  },
  get supabaseConfigError() {
    return authMocks.configError;
  },
}));

let authListener;

const testUser = {
  id: 'user-1',
  app_metadata: {},
  user_metadata: { full_name: 'Ada Lovelace' },
  aud: 'authenticated',
  created_at: '2026-01-01T00:00:00.000Z',
};

const testSession = {
  access_token: 'test-access-token',
  token_type: 'bearer',
  expires_in: 3600,
  refresh_token: 'test-refresh-token',
  user: testUser,
};

function configureAuth(session = null) {
  authListener = null;
  authMocks.configError = null;
  authMocks.getSession.mockResolvedValue({ data: { session }, error: null });
  authMocks.onAuthStateChange.mockImplementation((listener) => {
    authListener = listener;
    return {
      data: {
        subscription: { unsubscribe: authMocks.unsubscribe },
      },
    };
  });
  authMocks.signOut.mockImplementation(async () => {
    authListener?.('SIGNED_OUT', null);
    return { error: null };
  });
  authMocks.signUp.mockResolvedValue({
    data: { user: testUser, session: null },
    error: null,
  });
  authMocks.signInWithPassword.mockResolvedValue({
    data: { user: testUser, session: testSession },
    error: null,
  });
}

function renderRoutes(initialEntry = '/login') {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/signup" element={<AuthPage mode="signup" />} />
          <Route
            path="/applications"
            element={
              <ProtectedRoute>
                <p>Private applications</p>
              </ProtectedRoute>
            }
          />
          <Route path="/jobs" element={<p>Job listings</p>} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  );
}

function AuthStatus() {
  const { user, logout } = useAuth();
  return (
    <>
      <p>{user ? 'Signed in' : 'Signed out'}</p>
      <button type="button" onClick={() => void logout()}>
        Sign out
      </button>
    </>
  );
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

beforeEach(() => {
  configureAuth();
});

describe('account registration', () => {
  it('validates required fields, email, password length, and password confirmation', async () => {
    renderRoutes('/signup');
    await screen.findByRole('heading', { name: 'Create your account' });

    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'not-an-email' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'short' } });
    fireEvent.change(screen.getByLabelText('Confirm password'), {
      target: { value: 'different' },
    });
    fireEvent.submit(screen.getByLabelText('Email').closest('form'));

    expect(await screen.findByText('Enter your full name.')).toBeTruthy();
    expect(screen.getByText('Enter a valid email address.')).toBeTruthy();
    expect(screen.getByText('Use at least 8 characters.')).toBeTruthy();
    expect(screen.getByText('The passwords do not match.')).toBeTruthy();
    expect(authMocks.signUp).not.toHaveBeenCalled();
  });

  it('registers with the full name in user metadata and handles email confirmation', async () => {
    renderRoutes('/signup');
    await screen.findByRole('heading', { name: 'Create your account' });

    fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'Ada Lovelace' } });
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'ada@example.com' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'secure-pass-123' } });
    fireEvent.change(screen.getByLabelText('Confirm password'), {
      target: { value: 'secure-pass-123' },
    });
    fireEvent.submit(screen.getByLabelText('Email').closest('form'));

    expect((await screen.findByRole('status')).textContent).toContain(
      'Check your email for a confirmation link before logging in.',
    );
    expect(authMocks.signUp).toHaveBeenCalledWith({
      email: 'ada@example.com',
      password: 'secure-pass-123',
      options: { data: { full_name: 'Ada Lovelace' } },
    });
  });

  it('explains account-registration errors without exposing provider details', async () => {
    authMocks.signUp.mockRejectedValue(new Error('User already registered'));
    renderRoutes('/signup');
    await screen.findByRole('heading', { name: 'Create your account' });

    fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'Ada Lovelace' } });
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'ada@example.com' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'secure-pass-123' } });
    fireEvent.change(screen.getByLabelText('Confirm password'), {
      target: { value: 'secure-pass-123' },
    });
    fireEvent.submit(screen.getByLabelText('Email').closest('form'));

    expect((await screen.findByRole('alert')).textContent).toContain(
      'This email may already have an account.',
    );
  });
});

describe('login', () => {
  it('shows the missing Supabase configuration warning instead of faking authentication', async () => {
    authMocks.configError =
      'Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in your local .env file.';
    renderRoutes('/login');

    expect((await screen.findByRole('alert')).textContent).toContain(
      'VITE_SUPABASE_PUBLISHABLE_KEY',
    );
  });

  it('shows a clear error for invalid credentials', async () => {
    authMocks.signInWithPassword.mockResolvedValue({
      data: { user: null, session: null },
      error: new Error('Invalid login credentials'),
    });
    renderRoutes('/login');
    await screen.findByRole('heading', { name: 'Log in to Pathway' });

    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'ada@example.com' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'incorrect' } });
    fireEvent.submit(screen.getByLabelText('Email').closest('form'));

    expect((await screen.findByRole('alert')).textContent).toContain(
      'The email or password is incorrect.',
    );
  });

  it('explains when Supabase rejects the configured publishable key', async () => {
    authMocks.signInWithPassword.mockResolvedValue({
      data: { user: null, session: null },
      error: Object.assign(new Error('Invalid API key'), { status: 401 }),
    });
    renderRoutes('/login');
    await screen.findByRole('heading', { name: 'Log in to Pathway' });

    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'ada@example.com' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'password123' } });
    fireEvent.submit(screen.getByLabelText('Email').closest('form'));

    expect((await screen.findByRole('alert')).textContent).toContain(
      'authentication service rejected its project key',
    );
  });

  it('identifies connectivity failures without mislabeling them as invalid credentials', async () => {
    authMocks.signInWithPassword.mockRejectedValue(new TypeError('Failed to fetch'));
    renderRoutes('/login');
    await screen.findByRole('heading', { name: 'Log in to Pathway' });

    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'ada@example.com' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'password123' } });
    fireEvent.submit(screen.getByLabelText('Email').closest('form'));

    expect((await screen.findByRole('alert')).textContent).toContain(
      'Could not reach the authentication service',
    );
  });

  it('disables the login submit button while authentication is pending', async () => {
    let resolveSignIn;
    authMocks.signInWithPassword.mockReturnValue(
      new Promise((resolve) => {
        resolveSignIn = resolve;
      }),
    );
    renderRoutes('/login');
    await screen.findByRole('heading', { name: 'Log in to Pathway' });

    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'ada@example.com' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'secure-pass-123' } });
    fireEvent.submit(screen.getByLabelText('Email').closest('form'));

    const submitButton = await screen.findByRole('button', { name: 'Logging in…' });
    expect(submitButton.disabled).toBe(true);

    await act(async () => {
      resolveSignIn?.({ data: { user: testUser, session: testSession }, error: null });
    });
  });

  it('logs in and returns to the intended protected page', async () => {
    authMocks.signInWithPassword.mockImplementation(async () => {
      authListener?.('SIGNED_IN', testSession);
      return { data: { user: testUser, session: testSession }, error: null };
    });
    renderRoutes({
      pathname: '/login',
      state: { from: { pathname: '/applications', search: '?view=active' } },
    });
    await screen.findByRole('heading', { name: 'Log in to Pathway' });

    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'ada@example.com' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'secure-pass-123' } });
    fireEvent.submit(screen.getByLabelText('Email').closest('form'));

    expect(await screen.findByText('Private applications')).toBeTruthy();
    expect(authMocks.signInWithPassword).toHaveBeenCalledWith({
      email: 'ada@example.com',
      password: 'secure-pass-123',
    });
  });

  it('toggles password visibility accessibly', async () => {
    renderRoutes('/login');
    await screen.findByRole('heading', { name: 'Log in to Pathway' });
    const password = screen.getByLabelText('Password');
    expect(password.getAttribute('type')).toBe('password');
    fireEvent.click(screen.getByRole('button', { name: 'Show password' }));
    expect(password.getAttribute('type')).toBe('text');
    expect(screen.getByRole('button', { name: 'Hide password' }).getAttribute('aria-pressed')).toBe(
      'true',
    );
  });
});

describe('authentication state and protected routes', () => {
  it('restores the persisted session when the auth provider mounts again', async () => {
    configureAuth(testSession);
    const firstMount = render(
      <AuthProvider>
        <AuthStatus />
      </AuthProvider>,
    );

    expect(await screen.findByText('Signed in')).toBeTruthy();
    firstMount.unmount();

    render(
      <AuthProvider>
        <AuthStatus />
      </AuthProvider>,
    );

    expect(await screen.findByText('Signed in')).toBeTruthy();
    expect(authMocks.getSession).toHaveBeenCalledTimes(2);
  });

  it('restores the session and signs out without leaking the protected page', async () => {
    configureAuth(testSession);
    render(
      <AuthProvider>
        <AuthStatus />
      </AuthProvider>,
    );

    expect(await screen.findByText('Signed in')).toBeTruthy();
    expect(authMocks.getSession).toHaveBeenCalledOnce();
    expect(authMocks.onAuthStateChange).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(await screen.findByText('Signed out')).toBeTruthy();
    expect(authMocks.signOut).toHaveBeenCalledOnce();
  });

  it('redirects logged-out visitors from protected routes to login', async () => {
    renderRoutes('/applications');

    expect(await screen.findByRole('heading', { name: 'Log in to Pathway' })).toBeTruthy();
    expect(screen.queryByText('Private applications')).toBeNull();
  });

  it('waits for session initialization before rendering a protected page', async () => {
    let resolveSession;
    configureAuth(null);
    authMocks.getSession.mockReturnValue(
      new Promise((resolve) => {
        resolveSession = resolve;
      }),
    );
    renderRoutes('/applications');

    expect(screen.getByRole('status').textContent).toContain('Checking your session');
    expect(screen.queryByText('Private applications')).toBeNull();
    await act(async () => {
      resolveSession?.({ data: { session: testSession }, error: null });
    });
    expect(await screen.findByText('Private applications')).toBeTruthy();
  });

  it('unsubscribes from authentication changes when the provider unmounts', async () => {
    const { unmount } = render(
      <AuthProvider>
        <AuthStatus />
      </AuthProvider>,
    );
    await waitFor(() => expect(authMocks.onAuthStateChange).toHaveBeenCalledOnce());

    unmount();
    expect(authMocks.unsubscribe).toHaveBeenCalledOnce();
  });
});
