import { safeRedirect } from './safeRedirect';

export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function validateAuthForm({ isSignup, fullName, email, password, confirmPassword }) {
  const nextErrors = {};
  if (isSignup && !fullName.trim()) nextErrors.fullName = 'Enter your full name.';
  if (!email.trim()) {
    nextErrors.email = 'Enter your email address.';
  } else if (!isValidEmail(email.trim())) {
    nextErrors.email = 'Enter a valid email address.';
  }
  if (!password) {
    nextErrors.password = 'Enter your password.';
  } else if (isSignup && password.length < 8) {
    nextErrors.password = 'Use at least 8 characters.';
  }
  if (isSignup && !confirmPassword) {
    nextErrors.confirmPassword = 'Confirm your password.';
  } else if (isSignup && password !== confirmPassword) {
    nextErrors.confirmPassword = 'The passwords do not match.';
  }
  return nextErrors;
}

export function authErrorMessage(error) {
  const message = error instanceof Error ? error.message.toLowerCase() : '';
  const status =
    typeof error === 'object' && error !== null && 'status' in error && typeof error.status === 'number'
      ? error.status
      : null;

  if (
    status === 401 ||
    message.includes('invalid api key') ||
    message.includes('api key not found') ||
    message.includes('invalid jwt')
  ) {
    return 'The authentication service rejected its project key. Check the Supabase URL and publishable key configuration.';
  }
  if (message.includes('supabase url') || message.includes('publishable key')) {
    return 'Authentication is not configured correctly. Check the Supabase URL and publishable key in your local .env file, then restart the development server.';
  }
  if (message.includes('invalid login credentials') || message.includes('invalid credentials')) {
    return 'The email or password is incorrect. Check your details and try again.';
  }
  if (message.includes('email not confirmed')) {
    return 'Please confirm your email using the link we sent before logging in.';
  }
  if (message.includes('already registered') || message.includes('already been registered')) {
    return 'This email may already have an account. Try logging in instead.';
  }
  if (message.includes('too many requests') || message.includes('rate limit')) {
    return 'There have been too many attempts. Please wait a moment and try again.';
  }
  if (message.includes('invalid email')) {
    return 'The authentication service rejected this email address. Check it and try again.';
  }
  if (message.includes('password') && (message.includes('weak') || message.includes('least'))) {
    return "This password doesn't meet the project's password requirements.";
  }
  if (
    message.includes('fetch') ||
    message.includes('network') ||
    message.includes('timed out') ||
    message.includes('enotfound') ||
    message.includes('econnrefused')
  ) {
    return 'Could not reach the authentication service. Check your connection and Supabase project URL, then try again.';
  }
  return 'Authentication could not be completed. Please try again.';
}

export function redirectPath(state, search = '') {
  if (state && typeof state === 'object' && 'from' in state && state.from && typeof state.from === 'object') {
    const from = state.from;
    const pathname = typeof from.pathname === 'string' ? from.pathname : '';
    const fromSearch = typeof from.search === 'string' ? from.search : '';
    const hash = typeof from.hash === 'string' ? from.hash : '';
    if (pathname) {
      return safeRedirect(`${pathname}${fromSearch}${hash}`, '/jobs');
    }
  }
  if (typeof search === 'string' && search) {
    const params = new URLSearchParams(search);
    const paramRedirect = params.get('redirect') ?? params.get('next');
    if (paramRedirect) return safeRedirect(paramRedirect, '/jobs');
  }
  return '/jobs';
}
