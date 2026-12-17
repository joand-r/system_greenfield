import React from 'react';
import { diasPara, fechaCorta, textoDias } from './datos';

/** Celda "Caduca" de las tablas: la fecha, los días que faltan y una barrita (verde, ámbar o roja) */
export const CeldaCaducidad: React.FC<{ vence: string | null; aviso: number }> = ({ vence, aviso }) => {
  const d = diasPara(vence);
  if (d === null) return <span className="text-xs text-body-color dark:text-body-color-dark">—</span>;
  const tono = d < 0 ? 'peligro' : d <= aviso ? 'aviso' : 'ok';
  const barra = tono === 'peligro' ? 'bg-red-500' : tono === 'aviso' ? 'bg-amber-500' : 'bg-emerald-500';
  const texto = tono === 'peligro' ? 'text-red-600 dark:text-red-400' : tono === 'aviso' ? 'text-amber-600 dark:text-amber-400' : 'text-body-color dark:text-body-color-dark';
  const ancho = d < 0 ? 100 : Math.max(6, Math.min(100, (d / 365) * 100));
  return (
    <div className="min-w-[150px] max-w-[220px]">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-xs font-semibold text-black dark:text-white">{fechaCorta(vence)}</p>
        <p className={`text-[11px] font-bold ${texto}`}>{textoDias(d)}</p>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-gray-200 dark:bg-white/10" aria-hidden="true"><div className={`h-full rounded-full ${barra}`} style={{ width: `${ancho}%` }} /></div>
    </div>
  );
};
