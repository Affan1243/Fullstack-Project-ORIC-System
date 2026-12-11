import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { SessionLoading } from './SessionLoading';

export function GuestRoute() {
  const { user, loading } = useAuth();
  if (loading) return <SessionLoading />;
  return user ? <Navigate to="/dashboard" replace /> : <Outlet />;
}
