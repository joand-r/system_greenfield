import { Navigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { SkeletonAplicacion } from './Skeleton';

interface ProtectedRouteProps {
  children: JSX.Element;
  adminOnly?: boolean;
}

export const ProtectedRoute = ({ children, adminOnly = false }: ProtectedRouteProps) => {
  const { loading, isAuthenticated, isSuperAdmin } = useAuth();

  if (loading) return <SkeletonAplicacion />;

  if (!isAuthenticated) {
    return <Navigate to="/signin" replace />;
  }

  if (adminOnly && !isSuperAdmin) {
    return <Navigate to="/admin/activos" replace />;
  }

  return children;
};
