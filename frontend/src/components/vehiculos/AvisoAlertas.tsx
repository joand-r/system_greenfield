import React from 'react';
import { VscWarning } from 'react-icons/vsc';
import { textoAlerta, tituloAlerta } from './alertas';
import type { AlertaVehiculo } from './types';

interface Props {
  alertas?: AlertaVehiculo[];
  /** Compacto: una línea por alerta, sin título (dentro de una tarjeta) */
  compacto?: boolean;
}

/** Franja ámbar con las alertas vigentes de un vehículo (no se muestra si no hay) */
export const AvisoAlertas: React.FC<Props> = ({ alertas, compacto }) => {
  if (!alertas?.length) return null;

  if (compacto) {
    return (
      <ul className="mt-3 space-y-1.5">
        {alertas.map((a, i) => (
          <li key={i} className="flex items-start gap-1.5 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-950/30 dark:text-amber-300">
            <VscWarning className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{textoAlerta(a)}</span>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div className="space-y-2" role="status">
      {alertas.map((a, i) => (
        <div key={i} className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900/50 dark:bg-amber-950/30">
          <VscWarning className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
          <span>
            <span className="block text-sm font-bold text-amber-800 dark:text-amber-300">{tituloAlerta(a)}</span>
            <span className="block text-xs text-amber-800/90 dark:text-amber-300/90">{textoAlerta(a)}</span>
          </span>
        </div>
      ))}
    </div>
  );
};
