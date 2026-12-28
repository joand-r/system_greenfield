import React from 'react';
import { HistorialLinea } from '../../services/telefonia/linea.service';

const Etiqueta: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="text-[10px] font-bold uppercase text-gray-500">{children}</p>
);

const Cambio: React.FC<{ antes?: React.ReactNode; despues: React.ReactNode; claseDespues: string }> = ({
  antes,
  despues,
  claseDespues,
}) => (
  <p className="mt-0.5 font-semibold text-black dark:text-white">
    <span className="mr-1 text-red-500 line-through">{antes}</span>➜{' '}
    <span className={`font-bold ${claseDespues}`}>{despues}</span>
  </p>
);

export const DetalleEventoLinea: React.FC<{ evento: HistorialLinea }> = ({ evento: e }) => {
  const hayEquipo = e.activo_nuevo_codigo || e.activo_anterior_codigo;
  const cambioEquipo =
    e.activo_anterior_codigo && e.activo_nuevo_codigo && e.activo_anterior_codigo !== e.activo_nuevo_codigo;
  const equipoAnterior = `[${e.activo_anterior_codigo}] ${e.activo_anterior_modelo ?? ''}`;
  const equipoNuevo = `[${e.activo_nuevo_codigo}] ${e.activo_nuevo_modelo ?? ''}`;

  return (
    <div className="grid grid-cols-1 gap-3 rounded-2xl border border-black/5 bg-gray-50 p-3 text-xs dark:border-white/5 dark:bg-white/[0.03] sm:grid-cols-2">
      {(e.personal_nuevo_nombre || e.personal_anterior_nombre) && (
        <div>
          <Etiqueta>Colaborador</Etiqueta>
          {e.tipo_evento === 'TRANSFERENCIA' ? (
            <Cambio
              antes={e.personal_anterior_nombre || 'Sin asignar'}
              despues={e.personal_nuevo_nombre}
              claseDespues="text-emerald-600"
            />
          ) : (
            <p className="mt-0.5 font-bold text-black dark:text-white">
              {e.personal_nuevo_nombre || e.personal_anterior_nombre}
            </p>
          )}
        </div>
      )}

      {(e.plan_nuevo_nombre || e.plan_anterior_nombre) && (
        <div>
          <Etiqueta>Plan tarifario</Etiqueta>
          {e.tipo_evento === 'CAMBIO_PLAN' ? (
            <Cambio antes={e.plan_anterior_nombre} despues={e.plan_nuevo_nombre} claseDespues="text-teal-600" />
          ) : (
            <p className="mt-0.5 font-bold text-black dark:text-white">
              {e.plan_nuevo_nombre || e.plan_anterior_nombre}
            </p>
          )}
        </div>
      )}

      {hayEquipo && (
        <div className="sm:col-span-2">
          <Etiqueta>Equipo celular</Etiqueta>
          {cambioEquipo ? (
            <Cambio antes={equipoAnterior} despues={equipoNuevo} claseDespues="text-indigo-600 dark:text-indigo-400" />
          ) : e.activo_anterior_codigo && !e.activo_nuevo_codigo ? (
            <Cambio antes={equipoAnterior} despues={<em>Sin celular (solo chip)</em>} claseDespues="text-amber-600" />
          ) : !e.activo_anterior_codigo && e.activo_nuevo_codigo ? (
            <Cambio
              antes={<em className="text-gray-500">Sin celular</em>}
              despues={equipoNuevo}
              claseDespues="text-indigo-600 dark:text-indigo-400"
            />
          ) : (
            <p className="mt-0.5 font-bold text-black dark:text-white">
              [{e.activo_nuevo_codigo || e.activo_anterior_codigo}] {e.activo_nuevo_modelo || e.activo_anterior_modelo}
            </p>
          )}
        </div>
      )}

      {e.motivo && (
        <div className="rounded-xl border border-black/5 bg-white/60 p-2.5 dark:border-white/5 dark:bg-black/20 sm:col-span-2">
          <Etiqueta>Motivo / observación</Etiqueta>
          <p className="mt-0.5 leading-relaxed text-black dark:text-white">{e.motivo}</p>
        </div>
      )}
    </div>
  );
};
