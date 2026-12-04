import { Navigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { SkeletonAplicacion } from './Skeleton';
import { CambiarClavePage } from '../../pages/auth/CambiarClavePage';

interface ProtectedRouteProps {
  children: JSX.Element;
  adminOnly?: boolean;
}

export const ProtectedRoute = ({ children, adminOnly = false }: ProtectedRouteProps) => {
  const { loading, isAuthenticated, isSuperAdmin, user } = useAuth();

  if (loading) return <SkeletonAplicacion />;

  if (!isAuthenticated) {
    return <Navigate to="/signin" replace />;
  }

  // Clave temporal: antes de usar el sistema debe elegir la suya
  if (user?.debe_cambiar_clave) return <CambiarClavePage />;

  if (adminOnly && !isSuperAdmin) {
    return <Navigate to="/admin/activos" replace />;
  }

  return children;
};
