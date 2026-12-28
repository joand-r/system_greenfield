import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { VscLock } from 'react-icons/vsc';
import { useAuth } from '../contexts/AuthContext';
import { claveDeRuta, primeraRutaPermitida, tieneAcceso } from '../config/accesos';
import { EncabezadoPagina } from '../components/ui/EncabezadoPagina';

export const ModuloRoute = () => {
  const { pathname } = useLocation();
  const { tienePermiso, isSuperAdmin } = useAuth();

  const clave = claveDeRuta(pathname);
  if (!clave || tieneAcceso(tienePermiso, clave)) return <Outlet />;

  const destino = primeraRutaPermitida(tienePermiso, isSuperAdmin);
  if (destino) return <Navigate to={destino} replace />;

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 font-fruitela">
      <EncabezadoPagina
        icono={VscLock}
        titulo="Sin acceso"
        descripcion="Tu usuario todavía no tiene módulos habilitados. Pide al administrador que te asigne permisos."
        regresarA={false}
      />
    </div>
  );
};

export const InicioAdmin = () => {
  const { tienePermiso, isSuperAdmin } = useAuth();
  const destino = primeraRutaPermitida(tienePermiso, isSuperAdmin);
  return destino ? <Navigate to={destino} replace /> : <ModuloRoute />;
};
