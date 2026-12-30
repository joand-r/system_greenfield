import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { HistorialTimeline } from '../historial';
import type { HistorialItem } from '../historial';
import { ESTADO_ACTIVIDAD, ESTADO_VALIDACION, getTipoActividad } from './tipos';
import type { ActividadResumen } from './types';

const aItem = (a: ActividadResumen, abrir: (id: string | number) => void): HistorialItem => {
  const tipo = getTipoActividad(a.tipo);
  const estado = ESTADO_ACTIVIDAD[a.estado];
  return {
    id: a.id,
    titulo: `${tipo.label} · ${a.placa}`,
    badge: tipo.label,
    badgeClase: tipo.clase,
    fecha: a.fecha_inicio ? `${a.fecha_inicio}T${a.hora_inicio || '12:00'}:00` : a.created_at,
    usuario:
      a.tipo === 'SINIESTRO' && a.conductor
        ? `Conducía: ${a.conductor}`
        : a.comercial_nuevo
          ? `${a.comercial} → ${a.comercial_nuevo}`
          : a.comercial || undefined,
    estado: a.estado === 'EN_CURSO' ? 'current' : undefined,
    resumen: `${a.vehiculo} · ${estado.label}${a.tipo === 'MANTENIMIENTO' && a.validacion ? ` · ${ESTADO_VALIDACION[a.validacion].label}` : ''}`,
    onDetalle: () => abrir(a.id),
  };
};

interface Props {
  actividades: ActividadResumen[];
  vacio?: string;
}

export const ActividadesVehiculares: React.FC<Props> = ({
  actividades,
  vacio = 'No hay actividades para esta búsqueda.',
}) => {
  const navigate = useNavigate();
  const items = useMemo(
    () => actividades.map((a) => aItem(a, (id) => navigate(`/admin/panel/vehiculos/control/actividad/${id}`))),
    [actividades, navigate],
  );
  return <HistorialTimeline items={items} vacio={vacio} vistaPorDefecto="tabla" />;
};
