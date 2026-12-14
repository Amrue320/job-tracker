import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Spinner from './Spinner';

// Only logged-in users get through; others are sent to /login.
export function ProtectedRoute() {
  const { user, checking } = useAuth();
  const location = useLocation();
  if (checking) return <Spinner label="Loading your account..." />;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  return <Outlet />;
}

// Login/signup pages: logged-in users go straight to the dashboard.
export function PublicOnlyRoute() {
  const { user, checking } = useAuth();
  if (checking) return <Spinner label="Loading..." />;
  if (user) return <Navigate to="/" replace />;
  return <Outlet />;
}
