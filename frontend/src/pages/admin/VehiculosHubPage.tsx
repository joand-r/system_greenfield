import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { LiaTruckPickupSolid } from 'react-icons/lia';
import { VscArrowRight } from 'react-icons/vsc';
import { EncabezadoPagina } from '../../components/ui/EncabezadoPagina';
import { useAuth } from '../../contexts/AuthContext';
import { claveDeRuta } from '../../config/accesos';
import { modules } from '../../config/menu';

/** "Vehículos": elige entre sus submódulos (solo los que el usuario puede ver) */
export const VehiculosHubPage: React.FC = () => {
  const { tienePermiso } = useAuth();
  const modulo = modules.find((m) => m.key === 'vehiculos')!;
  const submodulos = (modulo.children || []).filter((c) => tienePermiso(claveDeRuta(c.path) || ''));

  useEffect(() => {
    document.title = 'Vehículos | Panel General';
  }, []);

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 font-fruitela">
      <EncabezadoPagina titulo={modulo.title} descripcion={modulo.description} icono={LiaTruckPickupSolid} regresarA="/admin/panel" />
      <ul className="grid gap-4 sm:grid-cols-2">
        {submodulos.map((s) => (
          <li key={s.path}>
            <Link to={s.path} className="tarjeta group flex h-full flex-col gap-4 p-6 transition-all hover:-translate-y-0.5 hover:shadow-lg">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-white">
                <s.icon className="h-6 w-6" />
              </span>
              <span className="flex-1">
                <span className="block font-titulo text-lg font-bold text-black dark:text-white">{s.title}</span>
                <span className="mt-1 block text-xs text-body-color dark:text-body-color-dark">{s.description}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-primary dark:text-white">
                Entrar <VscArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default VehiculosHubPage;
