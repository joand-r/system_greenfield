import React from 'react';

interface Props {
  etiqueta: string;
  requerido?: boolean;
  error?: string;
  ayuda?: string;
  children: React.ReactNode;
  className?: string;
}

/** Etiqueta + campo + error/ayuda: el bloque estándar de los formularios */
export const CampoFormulario: React.FC<Props> = ({ etiqueta, requerido, error, ayuda, children, className = '' }) => (
  <div className={className}>
    <label className="mb-1.5 block text-xs font-bold text-black dark:text-white">
      {etiqueta} {requerido && <span className="text-red-500">*</span>}
    </label>
    {children}
    {error ? (
      <p className="mt-1 text-[11px] font-semibold text-red-600 dark:text-red-400">{error}</p>
    ) : (
      ayuda && <p className="mt-1 text-[11px] text-body-color dark:text-body-color-dark">{ayuda}</p>
    )}
  </div>
);
