import React from 'react';
import { ESTADO_DOCUMENTO } from './estados';
import type { EstadoDocumento } from './types';

/** Etiqueta de color con el estado del documento */
export const InsigniaEstadoDocumento: React.FC<{ estado: EstadoDocumento }> = ({ estado }) => (
  <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold ${ESTADO_DOCUMENTO[estado].clase}`}>{ESTADO_DOCUMENTO[estado].label}</span>
);
