import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { VscArrowRight } from 'react-icons/vsc';
import { HistorialTimeline } from '../historial';
import type { HistorialItem } from '../historial';
import { ESTADO_ACTIVIDAD, ESTADO_VALIDACION, getTipoActividad } from './tipos';
import { formatFechaHoraTexto } from '../../utils/fecha';
import type { ActividadResumen } from './types';

const Dato: React.FC<{ etiqueta: string; valor?: React.ReactNode }> = ({ etiqueta, valor }) => (
  <div>
    <p className="text-[10px] font-bold uppercase text-gray-400">{etiqueta}</p>
    <p className="mt-0.5 font-bold text-black dark:text-white">{valor || '—'}</p>
  </div>
);

/** Convierte una actividad al formato común del historial (línea de tiempo / tabla) */
const aItem = (a: ActividadResumen, abrir: (id: string | number) => void): HistorialItem => {
  const tipo = getTipoActividad(a.tipo);
  const estado = ESTADO_ACTIVIDAD[a.estado];
  const resumenFin = a.tipo === 'REVISION' || a.tipo === 'SINIESTRO' || a.tipo === 'INCIDENCIA' ? '' : a.fecha_fin ? ` → ${formatFechaHoraTexto(a.fecha_fin, a.hora_fin)}` : ' → abierto';
  return {
    id: a.id,
    titulo: `${tipo.label} · ${a.placa}`,
    badge: tipo.label,
    badgeClase: tipo.clase,
    fecha: a.fecha_inicio ? `${a.fecha_inicio}T${a.hora_inicio || '12:00'}:00` : a.created_at,
    usuario: a.tipo === 'SINIESTRO' && a.conductor ? `Conducía: ${a.conductor}` : a.comercial_nuevo ? `${a.comercial} → ${a.comercial_nuevo}` : a.comercial || undefined,
    estado: a.estado === 'EN_CURSO' ? 'current' : undefined,
    resumen: `${a.vehiculo} · ${estado.label}${a.tipo === 'MANTENIMIENTO' && a.validacion ? ` · ${ESTADO_VALIDACION[a.validacion].label}` : ''}`,
    detalle: (
      <div className="grid grid-cols-2 gap-3 rounded-2xl border border-black/5 bg-gray-50 p-3 text-xs dark:border-white/5 dark:bg-white/[0.03] sm:grid-cols-4">
        <Dato etiqueta={a.tipo === 'SINIESTRO' || a.tipo === 'INCIDENCIA' ? 'Fecha y hora' : 'Periodo'} valor={`${formatFechaHoraTexto(a.fecha_inicio, a.hora_inicio)}${resumenFin}`} />
        {a.tipo !== 'INCIDENCIA' && <Dato etiqueta="Kilometraje" valor={`${a.kilometraje.toLocaleString('es-BO')} km`} />}
        <Dato etiqueta="Estado" valor={<span className={`rounded-md px-2 py-0.5 text-[11px] ${estado.clase}`}>{estado.label}</span>} />
        {a.tipo === 'MANTENIMIENTO' ? (
          <Dato etiqueta="Validación" valor={a.validacion && <span className={`rounded-md px-2 py-0.5 text-[11px] ${ESTADO_VALIDACION[a.validacion].clase}`}>{ESTADO_VALIDACION[a.validacion].label}</span>} />
        ) : null}
        {a.tipo === 'SINIESTRO' && a.lugar && <Dato etiqueta="Lugar" valor={a.lugar} />}
        {a.motivo && (
          <div className="rounded-xl border border-black/5 bg-white/60 p-2.5 dark:border-white/5 dark:bg-black/20 sm:col-span-4">
            <p className="text-[10px] font-bold uppercase text-gray-400">{a.tipo === 'INCIDENCIA' ? 'Descripción' : 'Motivo'}</p>
            <p className="mt-0.5 leading-relaxed text-black dark:text-white">{a.motivo}</p>
          </div>
        )}
        <button type="button" onClick={() => abrir(a.id)} className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline dark:text-white sm:col-span-4">
          Ver detalle completo <VscArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    ),
  };
};

interface Props {
  actividades: ActividadResumen[];
  vacio?: string;
  /** Cuántas se muestran antes de "Ver todas" */
  limite?: number;
}

/** Historial de actividades vehiculares (préstamos, traspasos, revisiones y mantenimientos) */
export const ActividadesVehiculares: React.FC<Props> = ({ actividades, vacio = 'No hay actividades para esta búsqueda.', limite = 8 }) => {
  const navigate = useNavigate();
  const [todas, setTodas] = useState(false);
  const visibles = todas ? actividades : actividades.slice(0, limite);
  const items = useMemo(
    () => visibles.map((a) => aItem(a, (id) => navigate(`/admin/panel/vehiculos/control/actividad/${id}`))),
    [visibles, navigate],
  );
  return (
    <>
      <HistorialTimeline items={items} vacio={vacio} vistaPorDefecto="tabla" />
      {actividades.length > limite && (
        <button type="button" onClick={() => setTodas((t) => !t)} className="mt-3 w-full rounded-xl py-2 text-xs font-bold text-primary hover:bg-primary/5 dark:text-white dark:hover:bg-white/5">
          {todas ? 'Ver menos' : `Ver todas (${actividades.length})`}
        </button>
      )}
    </>
  );
};
