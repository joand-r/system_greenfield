import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { HistorialTimeline } from '../historial';
import type { HistorialItem } from '../historial';
import { ESTADO_ACTIVIDAD, ESTADO_VALIDACION, getTipoActividad } from './tipos';
import type { ActividadResumen } from './types';

/** Convierte una actividad al formato común del historial (línea de tiempo / tabla) */
const aItem = (a: ActividadResumen, abrir: (id: string | number) => void): HistorialItem => {
  const tipo = getTipoActividad(a.tipo);
  const estado = ESTADO_ACTIVIDAD[a.estado];
  return {
    id: a.id,
    titulo: `${tipo.label} · ${a.placa}`,
    badge: tipo.label,
    badgeClase: tipo.clase,
    fecha: a.fecha_inicio ? `${a.fecha_inicio}T${a.hora_inicio || '12:00'}:00` : a.created_at,
    usuario: a.tipo === 'SINIESTRO' && a.conductor ? `Conducía: ${a.conductor}` : a.comercial_nuevo ? `${a.comercial} → ${a.comercial_nuevo}` : a.comercial || undefined,
    estado: a.estado === 'EN_CURSO' ? 'current' : undefined,
    resumen: `${a.vehiculo} · ${estado.label}${a.tipo === 'MANTENIMIENTO' && a.validacion ? ` · ${ESTADO_VALIDACION[a.validacion].label}` : ''}`,
    onDetalle: () => abrir(a.id),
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
