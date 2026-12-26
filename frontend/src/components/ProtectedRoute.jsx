import { Navigate, Outlet } from 'react-router-dom';
import { useAdminAuth } from '../context/AdminAuth';
import { ADMIN_LOGIN_PATH } from '../authPaths';

export default function ProtectedRoute() {
  const { isAuthenticated, checking } = useAdminAuth();
  if (checking) {
    return <div className="min-h-screen bg-mist" aria-hidden="true" />;
  }
  if (!isAuthenticated) return <Navigate to={ADMIN_LOGIN_PATH} replace />;
  return <Outlet />;
}
