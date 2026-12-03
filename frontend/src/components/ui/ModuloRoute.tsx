import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { VscLock } from 'react-icons/vsc';
import { useAuth } from '../../contexts/AuthContext';
import { claveDeRuta, primeraRutaPermitida, tieneAcceso } from '../../config/accesos';
import { EncabezadoPagina } from './EncabezadoPagina';

/**
 * Ruta de diseño: deja pasar solo si el usuario tiene permiso del módulo al que pertenece la ruta
 * (se deduce del path). Si no, lo manda al primer módulo que sí puede ver.
 */
export const ModuloRoute = () => {
  const { pathname } = useLocation();
  const { tienePermiso, isSuperAdmin } = useAuth();

  const clave = claveDeRuta(pathname);
  if (!clave || tieneAcceso(tienePermiso, clave)) return <Outlet />;

  const destino = primeraRutaPermitida(tienePermiso, isSuperAdmin);
  if (destino) return <Navigate to={destino} replace />;

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 font-fruitela">
      <EncabezadoPagina icono={VscLock} titulo="Sin acceso" descripcion="Tu usuario todavía no tiene módulos habilitados. Pide al administrador que te asigne permisos." regresarA={false} />
    </div>
  );
};

/** Entrada de /admin: va al primer módulo permitido */
export const InicioAdmin = () => {
  const { tienePermiso, isSuperAdmin } = useAuth();
  const destino = primeraRutaPermitida(tienePermiso, isSuperAdmin);
  return destino ? <Navigate to={destino} replace /> : <ModuloRoute />;
};
