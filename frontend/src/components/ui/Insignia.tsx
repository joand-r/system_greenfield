import React from 'react';

export type TonoInsignia = 'ok' | 'aviso' | 'error' | 'info' | 'neutro';

const CLASES: Record<TonoInsignia, string> = {
  ok: 'bg-primary/10 text-primary dark:bg-white/10 dark:text-white',
  aviso: 'bg-amber-500/10 text-amber-700 dark:text-amber-400',
  error: 'bg-red-500/10 text-red-600 dark:text-red-400',
  info: 'bg-sky-500/10 text-sky-700 dark:text-sky-300',
  neutro: 'bg-gray-light text-body-color dark:bg-white/10 dark:text-white',
};

/** Etiqueta redonda de estado (Activo, Pendiente, Bajo mínimo...). */
export const Insignia: React.FC<{ tono?: TonoInsignia; children: React.ReactNode }> = ({ tono = 'neutro', children }) => (
  <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold ${CLASES[tono]}`}>{children}</span>
);
