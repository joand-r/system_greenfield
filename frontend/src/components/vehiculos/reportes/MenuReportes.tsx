import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { VscChevronDown, VscFilePdf } from 'react-icons/vsc';
import { REPORTES } from './catalogo';
import { Boton } from '../../ui/Boton';

/** Botón "Reporte": elige qué reporte abrir */
export const MenuReportes: React.FC = () => {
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

  return (
    <div ref={ref} className="relative">
      <Boton type="button" aria-haspopup="menu" aria-expanded={abierto} onClick={() => setAbierto((a) => !a)}>
        <VscFilePdf className="h-4 w-4" />
        Reporte
        <VscChevronDown className={`h-3.5 w-3.5 transition-transform ${abierto ? 'rotate-180' : ''}`} />
      </Boton>
      {abierto && (
        <div role="menu" className="absolute right-0 z-30 mt-2 w-64 overflow-hidden rounded-2xl border border-stroke bg-white p-1.5 shadow-two dark:border-stroke-dark dark:bg-dark">
          {REPORTES.map((r) => {
            const Icono = r.icono;
            return (
              <Link
                key={r.clave}
                role="menuitem"
                to={r.ruta}
                onClick={() => setAbierto(false)}
                className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold text-black transition-colors hover:bg-gray-light dark:text-white dark:hover:bg-white/5"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary dark:bg-white/10 dark:text-white">
                  <Icono className="h-4 w-4" />
                </span>
                {r.label}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
};
