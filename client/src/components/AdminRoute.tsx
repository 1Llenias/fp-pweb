import { Navigate, Outlet, useLocation } from 'react-router';
import { LoadingState } from '@/components/molecules';
import { useAuth } from '@/context/AuthContext';

export function AdminRoute() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-950">
        <LoadingState label="Memeriksa sesi..." className="min-h-screen" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (user?.role !== 'ADMIN') {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
