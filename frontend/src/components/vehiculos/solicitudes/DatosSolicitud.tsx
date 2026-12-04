import React from 'react';
import { formatFechaHoraTexto, formatFecha } from '../../../utils/fecha';
import { InsigniaEstadoSolicitud } from './InsigniaEstadoSolicitud';
import type { SolicitudMantenimiento } from './types';

const Dato: React.FC<{ etiqueta: string; valor?: React.ReactNode }> = ({ etiqueta, valor }) => (
  <div>
    <p className="text-[10px] font-bold uppercase text-gray-400">{etiqueta}</p>
    <p className="mt-0.5 text-sm font-semibold text-black dark:text-white">{valor || '—'}</p>
  </div>
);

/** Datos de solo lectura de una solicitud (los ve el comercial y el operador) */
export const DatosSolicitud: React.FC<{ s: SolicitudMantenimiento }> = ({ s }) => {
  const servicio = [s.es_rutinario && 'Mantenimiento rutinario', s.es_reparacion && 'Reparación'].filter(Boolean).join(' y ');
  const agenda = s.fecha_agenda ? `${formatFechaHoraTexto(s.fecha_agenda, s.hora_agenda_inicio)}${s.hora_agenda_fin ? ` – ${s.hora_agenda_fin}` : ''}` : undefined;
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-5 sm:grid-cols-3">
        <Dato etiqueta="Estado" valor={<InsigniaEstadoSolicitud estado={s.estado} />} />
        <Dato etiqueta="Vehículo" valor={`${s.placa} · ${s.vehiculo}`} />
        <Dato etiqueta="Colaborador" valor={s.comercial} />
        <Dato etiqueta="Kilometraje" valor={`${s.kilometraje.toLocaleString('es-BO')} km`} />
        <Dato etiqueta="Servicio requerido" valor={servicio} />
        <Dato etiqueta="Proveedor (taller)" valor={s.taller ? `${s.taller}${s.taller_direccion ? ` · ${s.taller_direccion}` : ''}` : undefined} />
        <Dato etiqueta="Solicitada el" valor={formatFecha(s.created_at)} />
        <Dato etiqueta="Fecha agendada" valor={agenda ?? 'Aún sin definir'} />
      </div>

      {s.detalles && s.detalles.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-bold text-black dark:text-white">Servicios a realizar</p>
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {s.detalles.map((d, i) => (
              <li key={d.id ?? i} className="rounded-xl border border-stroke px-3 py-2 text-xs dark:border-stroke-dark">
                <span className="font-semibold text-black dark:text-white">{d.nombre}</span>
                {d.nota && <span className="block text-body-color dark:text-body-color-dark">{d.nota}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}

      {s.observaciones && (
        <div className="rounded-xl border border-black/5 bg-gray-50 p-3 dark:border-white/5 dark:bg-white/[0.03]">
          <p className="text-[10px] font-bold uppercase text-gray-400">Observaciones</p>
          <p className="mt-0.5 whitespace-pre-line text-sm leading-relaxed text-black dark:text-white">{s.observaciones}</p>
        </div>
      )}

      {s.estado === 'RECHAZADA' && s.motivo_rechazo && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 dark:border-red-900/50 dark:bg-red-950/30">
          <p className="text-[10px] font-bold uppercase text-red-600 dark:text-red-400">Motivo del rechazo</p>
          <p className="mt-0.5 text-sm text-red-800 dark:text-red-300">{s.motivo_rechazo}</p>
        </div>
      )}

      {s.ultima && (
        <div className="rounded-xl border border-stroke p-3 text-xs dark:border-stroke-dark">
          <p className="text-[10px] font-bold uppercase text-gray-400">Última solicitud (último mantenimiento del vehículo)</p>
          <p className="mt-1 font-semibold text-black dark:text-white">
            {s.ultima.servicio} · {s.ultima.kilometraje.toLocaleString('es-BO')} km · {s.ultima.proveedor || '—'} · {formatFecha(s.ultima.fecha + 'T12:00:00')}
          </p>
        </div>
      )}
    </div>
  );
};
