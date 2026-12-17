import React from 'react';
import { Link } from 'react-router-dom';
import { VscWarning, VscDashboard } from 'react-icons/vsc';
import { SinDatos } from './GraficoBarras';
import type { AlertaDashboard } from './types';

interface Props {
  alertas: AlertaDashboard[];
  /** Cada fila lleva a la camioneta (solo si el usuario puede entrar a Control Vehicular) */
  enlazar?: boolean;
}

const Fila: React.FC<{ enlazar: boolean; a: AlertaDashboard; children: React.ReactNode }> = ({ enlazar, a, children }) =>
  enlazar ? (
    <Link to={`/admin/panel/vehiculos/control/${a.activo_id}`} className="flex items-start gap-3 rounded-lg px-1 py-2.5 transition-colors hover:bg-gray-light dark:hover:bg-white/5">{children}</Link>
  ) : (
    <div className="flex items-start gap-3 px-1 py-2.5">{children}</div>
  );

/** Lo que está mal o por vencer: cada fila lleva a la camioneta (si el usuario puede entrar a ella) */
export const ListaAlertas: React.FC<Props> = ({ alertas, enlazar = true }) => {
  if (!alertas.length) return <SinDatos texto="Todo en orden: no hay alertas vigentes" />;
  return (
    <ul className="divide-y divide-black/5 dark:divide-white/10">
      {alertas.map((a, i) => {
        const Icono = a.tipo === 'KILOMETRAJE' ? VscDashboard : VscWarning;
        return (
          <li key={`${a.activo_id}-${a.titulo}-${i}`}>
            <Fila enlazar={enlazar} a={a}>
              <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${a.tipo === 'KILOMETRAJE' ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400' : 'bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-400'}`}>
                <Icono className="h-4 w-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-bold text-black dark:text-white">{a.titulo}</span>
                <span className="block text-[11px] text-body-color dark:text-body-color-dark">{a.detalle}</span>
              </span>
              <span className="shrink-0 rounded-md bg-black px-2 py-0.5 text-[11px] font-bold text-white dark:bg-white/15">{a.placa ?? a.vehiculo}</span>
            </Fila>
          </li>
        );
      })}
    </ul>
  );
};
