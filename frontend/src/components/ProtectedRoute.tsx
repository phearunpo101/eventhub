import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { LoadingSpinner } from './LoadingSpinner';

interface ProtectedRouteProps {
  requireOrganizer?: boolean;
}

export function ProtectedRoute({ requireOrganizer = false }: ProtectedRouteProps) {
  const { isAuthenticated, isOrganizer, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <LoadingSpinner label="Verifying session..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (requireOrganizer && !isOrganizer) {
    return <Navigate to="/access-denied" state={{ from: location.pathname }} replace />;
  }

  return <Outlet />;
}
