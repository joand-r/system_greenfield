import React from 'react';
import { ESTADO_SOLICITUD } from './estados';
import type { EstadoSolicitud } from './types';

/** Etiqueta de color con el estado de la solicitud */
export const InsigniaEstadoSolicitud: React.FC<{ estado: EstadoSolicitud; className?: string }> = ({ estado, className = '' }) => (
  <span className={`inline-block rounded-md px-2 py-0.5 text-xs font-bold ${ESTADO_SOLICITUD[estado].clase} ${className}`}>{ESTADO_SOLICITUD[estado].label}</span>
);
