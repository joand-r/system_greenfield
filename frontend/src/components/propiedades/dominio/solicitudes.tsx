import React from 'react';
import type { IconType } from 'react-icons';
import { VscCheckAll, VscCircleSlash, VscComment, VscError, VscPass, VscSend } from 'react-icons/vsc';
import { EstadoPill, type TonoFila } from '../../ui/TablaDatos';
import type { EstadoSolicitud, SolicitudMant } from '../types';

export const ESTADOS_SOLICITUD: Record<EstadoSolicitud, { etiqueta: string; tono: TonoFila; icono: IconType }> = {
  enviada: { etiqueta: 'Enviada', tono: 'info', icono: VscSend },
  observada: { etiqueta: 'Observada', tono: 'aviso', icono: VscComment },
  aprobada: { etiqueta: 'Aprobada', tono: 'ok', icono: VscPass },
  rechazada: { etiqueta: 'Rechazada', tono: 'peligro', icono: VscError },
  ejecutada: { etiqueta: 'Ejecutada', tono: 'violeta', icono: VscCheckAll },
  cancelada: { etiqueta: 'Cancelada', tono: 'neutro', icono: VscCircleSlash },
};

export const InsigniaSolicitud: React.FC<{ estado: EstadoSolicitud }> = ({ estado }) => (
  <EstadoPill tono={ESTADOS_SOLICITUD[estado].tono}>{ESTADOS_SOLICITUD[estado].etiqueta}</EstadoPill>
);

export const EtiquetasSolicitud: React.FC<{ s: Pick<SolicitudMant, 'tipo' | 'urgencia' | 'sinAprobacionPrevia'> }> = ({
  s,
}) => (
  <>
    <EstadoPill tono={s.tipo === 'correctivo' ? 'peligro' : 'ok'}>
      {s.tipo === 'correctivo' ? 'Correctivo' : 'Preventivo'}
    </EstadoPill>
    {s.urgencia === 'urgente' && <EstadoPill tono="aviso">Urgente</EstadoPill>}
    {s.sinAprobacionPrevia && <EstadoPill tono="neutro">Sin aprobación previa</EstadoPill>}
  </>
);
