import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { loginWithEmail, registerWithEmail } from '../../services/authService';
import { authErrorMessage, validateAuthForm } from './authHelpers';

export function useAuthForm({ isSignup, configured, destination }) {
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = validateAuthForm({ isSignup, fullName, email, password, confirmPassword });
    setErrors(nextErrors);
    setMessage(null);
    if (Object.keys(nextErrors).length > 0 || !configured) return;

    setSubmitting(true);
    try {
      if (isSignup) {
        const result = await registerWithEmail(fullName.trim(), email.trim(), password);
        if (result.session) {
          navigate(destination, { replace: true });
        } else {
          setMessage({
            type: 'success',
            text: 'Check your email for a confirmation link before logging in.',
          });
          setPassword('');
          setConfirmPassword('');
        }
      } else {
        await loginWithEmail(email.trim(), password);
        navigate(destination, { replace: true });
      }
    } catch (error) {
      setMessage({ type: 'error', text: authErrorMessage(error) });
    } finally {
      setSubmitting(false);
    }
  }

  return {
    fullName,
    setFullName,
    email,
    setEmail,
    password,
    setPassword,
    confirmPassword,
    setConfirmPassword,
    errors,
    message,
    submitting,
    handleSubmit,
  };
}
