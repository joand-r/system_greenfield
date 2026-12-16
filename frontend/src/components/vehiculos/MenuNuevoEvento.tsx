import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { VscAdd, VscChevronDown } from 'react-icons/vsc';
import { TIPOS_NUEVO_EVENTO } from './tipos';
import { useAuth } from '../../contexts/AuthContext';
import { Boton } from '../ui/Boton';

interface Props {
  /** Si hay un vehículo elegido, el formulario ya viene con él */
  vehiculoId?: string | null;
}

/** Botón "Nuevo evento": entrega (acta), baja, préstamo, revisión, mantenimiento y siniestro */
export const MenuNuevoEvento: React.FC<Props> = ({ vehiculoId }) => {
  const { tienePermiso } = useAuth();
  const [abierto, setAbierto] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setAbierto(false);
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && setAbierto(false);
    document.addEventListener('mousedown', fuera);
    document.addEventListener('keydown', tecla);
    return () => {
      document.removeEventListener('mousedown', fuera);
      document.removeEventListener('keydown', tecla);
    };
  }, [abierto]);

  // La baja pide el permiso de anular; todo lo demás, el de registrar
  const tipos = TIPOS_NUEVO_EVENTO.filter((t) => tienePermiso(t.value === 'BAJA' ? 'vehiculos_anular' : 'vehiculos_registrar'));
  if (tipos.length === 0) return null;

  return (
    <div ref={ref} className="relative">
      <Boton type="button" aria-haspopup="menu" aria-expanded={abierto} onClick={() => setAbierto((a) => !a)}>
        <VscAdd className="h-4 w-4" />
        Nuevo evento
        <VscChevronDown className={`h-3.5 w-3.5 transition-transform ${abierto ? 'rotate-180' : ''}`} />
      </Boton>
      {abierto && (
        <div role="menu" className="absolute right-0 z-30 mt-2 w-64 overflow-hidden rounded-2xl border border-stroke bg-white p-1.5 shadow-two dark:border-stroke-dark dark:bg-dark">
          {tipos.map((t) => {
            const Icono = t.icono;
            return (
              <Link
                key={t.value}
                role="menuitem"
                to={t.rutaRegistro ? `${t.rutaRegistro}${vehiculoId ? `?vehiculo=${vehiculoId}` : ''}` : `/admin/panel/vehiculos/control/registrar?tipo=${t.value}${vehiculoId ? `&vehiculo=${vehiculoId}` : ''}`}
                onClick={() => setAbierto(false)}
                className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold text-black transition-colors hover:bg-gray-light dark:text-white dark:hover:bg-white/5"
              >
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${t.clase}`}>
                  <Icono className="h-4 w-4" />
                </span>
                {t.label}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
};
