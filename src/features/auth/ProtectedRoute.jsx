import { Navigate, useLocation } from 'react-router-dom';
import { Loading } from '../../components/ui/Loading';
import { useDemoMode } from '../demo/useDemoMode';
import { useAuth } from './useAuth';

export function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  const { isDemoMode } = useDemoMode();
  const location = useLocation();

  if (loading) {
    return <Loading label="Checking your session…" />;
  }

  if (!user && !isDemoMode) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return children;
}
