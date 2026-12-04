import React, { useEffect } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { VscGraph } from 'react-icons/vsc';
import { EncabezadoPagina } from '../../components/ui/EncabezadoPagina';
import { useAuth } from '../../contexts/AuthContext';
import { DASHBOARDS } from '../../config/dashboards';

/** Dashboard: si la persona solo tiene uno entra directo; con varios, elige cuál ver */
export const DashboardPage: React.FC = () => {
  const { tienePermiso } = useAuth();
  const permitidos = DASHBOARDS.filter((d) => tienePermiso(d.clave));

  useEffect(() => {
    document.title = 'Dashboard';
  }, []);

  if (permitidos.length === 1) return <Navigate to={permitidos[0].ruta} replace />;

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 font-fruitela">
      <EncabezadoPagina titulo="Dashboard" descripcion="Elige qué quieres ver" icono={VscGraph} regresarA={false} />
      {permitidos.length === 0 ? (
        <p className="tarjeta p-8 text-center text-sm font-semibold text-body-color dark:text-body-color-dark">No tienes dashboards asignados.</p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {permitidos.map((d) => {
            const Icono = d.icon;
            return (
              <Link key={d.clave} to={d.ruta} className="tarjeta flex flex-col gap-3 p-5 transition-shadow hover:shadow-two">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-white">
                  <Icono className="h-6 w-6" />
                </span>
                <span>
                  <span className="block text-base font-bold text-black dark:text-white">{d.titulo}</span>
                  <span className="block text-xs text-body-color dark:text-body-color-dark">{d.descripcion}</span>
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
};
