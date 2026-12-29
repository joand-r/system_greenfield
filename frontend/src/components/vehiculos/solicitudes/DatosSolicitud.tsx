import React from 'react';
import type { IconType } from 'react-icons';
import { VscAccount, VscCalendar, VscDashboard, VscHistory, VscLocation, VscTools } from 'react-icons/vsc';
import { FaCarSide } from 'react-icons/fa';
import { formatFechaHoraTexto, formatFecha } from '../../../utils/fecha';
import { InsigniaEstadoSolicitud } from './InsigniaEstadoSolicitud';
import type { SolicitudMantenimiento } from './types';

const Dato: React.FC<{ icono: IconType; etiqueta: string; valor?: React.ReactNode; destacar?: boolean }> = ({
  icono: Icono,
  etiqueta,
  valor,
  destacar,
}) => (
  <div className="flex items-start gap-3 rounded-xl border border-stroke p-3 dark:border-stroke-dark">
    <span
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${destacar ? 'bg-primary text-white' : 'bg-primary/10 text-primary dark:bg-white/10 dark:text-white'}`}
    >
      <Icono className="h-4 w-4" />
    </span>
    <div className="min-w-0">
      <p className="text-[10px] font-bold uppercase tracking-wide text-body-color dark:text-body-color-dark">
        {etiqueta}
      </p>
      <p className="mt-0.5 break-words text-sm font-bold text-black dark:text-white">{valor || '—'}</p>
    </div>
  </div>
);

const Titulo: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-body-color dark:text-body-color-dark">
    {children}
  </h3>
);

export const DatosSolicitud: React.FC<{ s: SolicitudMantenimiento; sinEstado?: boolean }> = ({
  s,
  sinEstado = false,
}) => {
  const servicio =
    [s.es_rutinario && 'Mantenimiento rutinario', s.es_reparacion && 'Reparación'].filter(Boolean).join(' y ') ||
    (s.es_menor ? 'Servicio menor' : '');
  const agenda = s.fecha_agenda
    ? `${formatFechaHoraTexto(s.fecha_agenda, s.hora_agenda_inicio)}${s.hora_agenda_fin ? ` – ${s.hora_agenda_fin}` : ''}`
    : undefined;
  return (
    <div className="space-y-6">
      <div>
        <Titulo>Datos de la solicitud</Titulo>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {!sinEstado && (
            <Dato icono={VscHistory} etiqueta="Estado" valor={<InsigniaEstadoSolicitud estado={s.estado} />} />
          )}
          <Dato icono={FaCarSide} etiqueta="Vehículo" valor={`${s.placa} · ${s.vehiculo}`} />
          <Dato icono={VscAccount} etiqueta="Colaborador" valor={s.comercial} />
          <Dato icono={VscDashboard} etiqueta="Kilometraje" valor={`${s.kilometraje.toLocaleString('es-BO')} km`} />
          <Dato icono={VscTools} etiqueta="Servicio requerido" valor={servicio} />
          <Dato
            icono={VscLocation}
            etiqueta="Proveedor (taller)"
            valor={s.taller ? `${s.taller}${s.taller_direccion ? ` · ${s.taller_direccion}` : ''}` : undefined}
          />
          <Dato
            icono={VscCalendar}
            etiqueta="Solicitada el"
            valor={
              s.creada_offline_en
                ? `${formatFecha(s.creada_offline_en)} (guardada sin conexión)`
                : formatFecha(s.created_at)
            }
          />
          <Dato
            icono={VscCalendar}
            etiqueta="Fecha agendada"
            valor={agenda ?? (s.es_menor ? 'No lleva fecha: va directo al taller' : 'Aún sin definir')}
            destacar={!!agenda}
          />
        </div>
      </div>

      {s.detalles && s.detalles.length > 0 && (
        <div>
          <Titulo>Servicios a realizar</Titulo>
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {s.detalles.map((d, i) => (
              <li
                key={d.id ?? i}
                className="flex items-start gap-2.5 rounded-xl bg-gray-light/50 px-3 py-2.5 text-xs dark:bg-white/[0.04]"
              >
                <span aria-hidden className="mt-1 h-2 w-2 shrink-0 rounded-full bg-primary dark:bg-white" />
                <span className="min-w-0">
                  <span className="block font-bold text-black dark:text-white">{d.nombre}</span>
                  {d.nota && <span className="block text-body-color dark:text-body-color-dark">{d.nota}</span>}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {s.observaciones && (
        <div className="rounded-xl border-l-4 border-amber-500 bg-amber-500/5 p-3">
          <p className="text-[10px] font-bold uppercase tracking-wide text-amber-700 dark:text-amber-400">
            Observaciones
          </p>
          <p className="mt-0.5 whitespace-pre-line text-sm leading-relaxed text-black dark:text-white">
            {s.observaciones}
          </p>
        </div>
      )}

      {s.estado === 'RECHAZADA' && s.motivo_rechazo && (
        <div className="rounded-xl border-l-4 border-red-500 bg-red-500/5 p-3">
          <p className="text-[10px] font-bold uppercase tracking-wide text-red-600 dark:text-red-400">
            Motivo del rechazo
          </p>
          <p className="mt-0.5 text-sm text-red-800 dark:text-red-300">{s.motivo_rechazo}</p>
        </div>
      )}

      {s.ultima && (
        <div className="flex items-start gap-3 rounded-xl border border-dashed border-stroke p-3 text-xs dark:border-stroke-dark">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gray-light text-body-color dark:bg-white/10 dark:text-body-color-dark">
            <VscHistory className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wide text-body-color dark:text-body-color-dark">
              Último mantenimiento del vehículo
            </p>
            <p className="mt-0.5 font-semibold text-black dark:text-white">
              {s.ultima.servicio} · {s.ultima.kilometraje.toLocaleString('es-BO')} km · {s.ultima.proveedor || '—'} ·{' '}
              {formatFecha(s.ultima.fecha + 'T12:00:00')}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
