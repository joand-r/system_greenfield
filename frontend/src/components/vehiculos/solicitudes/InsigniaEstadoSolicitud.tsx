import React from 'react';
import { ESTADO_SOLICITUD } from './estados';
import type { EstadoSolicitud } from './types';

/** Etiqueta de color con el estado de la solicitud */
export const InsigniaEstadoSolicitud: React.FC<{ estado: EstadoSolicitud; className?: string }> = ({ estado, className = '' }) => (
  <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold ${ESTADO_SOLICITUD[estado].clase} ${className}`}>
    <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-current" />
    {ESTADO_SOLICITUD[estado].label}
  </span>
);
