import React from 'react';
import { EstadoPill, type TonoFila } from '../ui/TablaDatos';
import { ETIQUETA_TIPO, type TipoPersonal } from '../../utils/tipoPersonal';

const TONO: Record<TipoPersonal, TonoFila> = { GREENFIELD: 'primario', EXTERNO: 'info', FAMILIA: 'violeta' };

export const InsigniaTipoPersonal: React.FC<{ tipo?: TipoPersonal }> = ({ tipo = 'GREENFIELD' }) => (
  <EstadoPill tono={TONO[tipo]}>{ETIQUETA_TIPO[tipo]}</EstadoPill>
);
