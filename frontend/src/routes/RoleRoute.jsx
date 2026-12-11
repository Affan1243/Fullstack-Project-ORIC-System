import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export function RoleRoute({ roles }) {
  const { role } = useAuth();
  return roles.includes(role) ? <Outlet /> : <Navigate to="/403" replace />;
}
