import React from 'react';
import { ESTADO_ACTIVIDAD, ESTADO_VALIDACION, TIPO_DANIO, getTipoActividad } from '../tipos';
import { formatFechaHoraTexto } from '../../../utils/fecha';
import type { ActividadDetalle } from '../types';
import { MiniaturaArchivo } from '../MiniaturaArchivo';

const Dato: React.FC<{ etiqueta: string; valor?: React.ReactNode }> = ({ etiqueta, valor }) => (
  <div>
    <p className="text-[10px] font-bold uppercase text-gray-400">{etiqueta}</p>
    <p className="mt-0.5 text-sm font-semibold text-black dark:text-white">{valor || '—'}</p>
  </div>
);

/** Datos de solo lectura de una actividad vehicular */
export const DatosActividad: React.FC<{ a: ActividadDetalle }> = ({ a }) => {
  const tipo = getTipoActividad(a.tipo);
  const estado = ESTADO_ACTIVIDAD[a.estado];
  const esRevision = a.tipo === 'REVISION';
  const esSiniestro = a.tipo === 'SINIESTRO';
  const esIncidencia = a.tipo === 'INCIDENCIA';
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-5 sm:grid-cols-3">
        <Dato etiqueta="Actividad" valor={<span className={`rounded-md px-2 py-0.5 text-xs font-bold ${tipo.clase}`}>{tipo.label}</span>} />
        <Dato etiqueta="Estado" valor={<span className={`rounded-md px-2 py-0.5 text-xs font-bold ${estado.clase}`}>{estado.label}</span>} />
        <Dato etiqueta="Vehículo" valor={`${a.placa} · ${a.vehiculo}`} />
        <Dato etiqueta={a.tipo === 'TRASPASO' ? 'Comercial actual' : a.tipo === 'ENTREGA' ? 'Entregada a' : a.tipo === 'BAJA' ? 'Devuelta por' : 'Persona'} valor={a.comercial} />
        {a.tipo === 'TRASPASO' && <Dato etiqueta="Comercial nuevo" valor={a.comercial_nuevo} />}
        {a.tipo === 'ENTREGA' && <Dato etiqueta="C.I." valor={a.receptor_ci} />}
        {a.tipo === 'ENTREGA' && <Dato etiqueta="Cargo" valor={a.receptor_cargo} />}
        {a.tipo === 'ENTREGA' && <Dato etiqueta="Zona" valor={a.receptor_zona} />}
        {a.tipo === 'ENTREGA' && <Dato etiqueta="Capacidad de carga" valor={a.capacidad_carga_kg ? `${a.capacidad_carga_kg.toLocaleString('es-BO')} kg` : undefined} />}
        {a.tipo === 'ENTREGA' && <Dato etiqueta="Firma" valor={a.origen === 'CARGA_INICIAL' ? <span className="rounded-md bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800 dark:bg-amber-900/30 dark:text-amber-300">Sin acta (carga inicial)</span> : a.firmante_nombre ? `${a.firmante_nombre}${a.firmante_cargo ? ` · ${a.firmante_cargo}` : ''}` : undefined} />}
        {!esIncidencia && <Dato etiqueta="Kilometraje" valor={`${a.kilometraje.toLocaleString('es-BO')} km`} />}
        {a.km_devolucion != null && <Dato etiqueta="Km a la devolución" valor={`${a.km_devolucion.toLocaleString('es-BO')} km`} />}
        <Dato etiqueta={esRevision ? 'Fecha' : esSiniestro || esIncidencia ? 'Fecha y hora' : 'Inicio'} valor={formatFechaHoraTexto(a.fecha_inicio, esRevision ? null : a.hora_inicio)} />
        {!esRevision && !esSiniestro && !esIncidencia && a.tipo !== 'ENTREGA' && a.tipo !== 'BAJA' && <Dato etiqueta="Fin" valor={a.fecha_fin ? formatFechaHoraTexto(a.fecha_fin, a.hora_fin) : 'Abierto: aún no se devuelve'} />}
        {esSiniestro && <Dato etiqueta="Lugar" valor={a.lugar} />}
        {esSiniestro && <Dato etiqueta="Conductor" valor={a.conductor ? `${a.conductor}${a.conductor_es_comercial ? ' (persona asignada)' : ''}` : undefined} />}
        {esSiniestro && <Dato etiqueta="Licencia" valor={a.conductor_licencia} />}
        {a.tipo === 'MANTENIMIENTO' && <Dato etiqueta="Taller" valor={a.taller ? `${a.taller}${a.taller_direccion ? ` · ${a.taller_direccion}` : ''}` : undefined} />}
        {a.tipo === 'MANTENIMIENTO' && (
          <Dato etiqueta="Validación" valor={a.validacion && <span className={`rounded-md px-2 py-0.5 text-xs font-bold ${ESTADO_VALIDACION[a.validacion].clase}`}>{ESTADO_VALIDACION[a.validacion].label}</span>} />
        )}
      </div>

      {a.tipo === 'ENTREGA' && (
        <div className="flex flex-wrap gap-2 text-xs font-bold">
          {[[a.cond_funcionamiento, 'En condiciones adecuadas de funcionamiento'], [a.cond_sin_danos, 'Sin daños visibles'], [a.cond_fotos, 'Con registro fotográfico adjunto']].map(([v, t]) => (
            <span key={String(t)} className={`rounded-md px-2 py-1 ${v ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400' : 'bg-gray-100 text-gray-500 dark:bg-white/10 dark:text-gray-400'}`}>{v ? '✓' : '✗'} {t as string}</span>
          ))}
        </div>
      )}

      {a.tipo === 'ENTREGA' && a.observaciones && <Dato etiqueta="Observaciones" valor={a.observaciones} />}

      {(a.motivo || a.observacion) && a.tipo !== 'ENTREGA' && (
        <div className="rounded-xl border border-black/5 bg-gray-50 p-3 dark:border-white/5 dark:bg-white/[0.03]">
          <p className="text-[10px] font-bold uppercase text-gray-400">{a.tipo === 'MANTENIMIENTO' ? 'Observación' : esSiniestro ? 'Qué ocurrió' : a.tipo === 'BAJA' ? 'Motivo de la baja' : esIncidencia ? 'Descripción' : 'Motivo'}</p>
          <p className="mt-0.5 text-sm leading-relaxed text-black dark:text-white">{a.observacion || a.motivo}</p>
        </div>
      )}

      {esSiniestro && a.licencia_foto_url && (
        <div>
          <p className="mb-2 text-xs font-bold text-black dark:text-white">Foto de la licencia</p>
          <MiniaturaArchivo url={a.licencia_foto_url} alt="Licencia del conductor" className="block h-24 w-36 overflow-hidden rounded-xl border border-stroke dark:border-stroke-dark" />
        </div>
      )}

      {esSiniestro && (
        <div className="space-y-3 rounded-2xl border border-stroke p-4 dark:border-stroke-dark">
          <p className="text-sm font-bold text-black dark:text-white">Daño a tercero</p>
          {a.danio_tercero ? (
            <>
              <div className="grid grid-cols-2 gap-5 sm:grid-cols-3">
                <Dato etiqueta="Tipo de daño" valor={a.danio_tipo ? TIPO_DANIO[a.danio_tipo] : undefined} />
                <Dato etiqueta="Vehículos de terceros" valor={String(a.terceros?.length ?? 0)} />
              </div>
              <Dato etiqueta="Descripción" valor={a.danio_descripcion} />
              {a.terceros && a.terceros.length > 0 && (
                <ul className="grid grid-cols-1 gap-2">
                  {a.terceros.map((t, i) => (
                    <li key={i} className="grid grid-cols-3 gap-3 rounded-xl border border-stroke px-3 py-2 text-xs dark:border-stroke-dark">
                      <span><span className="block text-[10px] font-bold uppercase text-gray-400">Conductor</span><span className="font-semibold text-black dark:text-white">{t.conductor_nombre}</span></span>
                      <span><span className="block text-[10px] font-bold uppercase text-gray-400">Licencia</span><span className="font-semibold text-black dark:text-white">{t.licencia}</span></span>
                      <span><span className="block text-[10px] font-bold uppercase text-gray-400">Placa</span><span className="font-semibold text-black dark:text-white">{t.placa}</span></span>
                    </li>
                  ))}
                </ul>
              )}
            </>
          ) : (
            <p className="text-xs text-body-color dark:text-body-color-dark">Sin daño a terceros.</p>
          )}
        </div>
      )}

      {a.accesorios && a.accesorios.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-bold text-black dark:text-white">{a.tipo === 'ENTREGA' ? 'Herramientas, accesorios y documentos entregados' : a.tipo === 'BAJA' ? 'Accesorios devueltos' : 'Accesorios revisados'}</p>
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {a.accesorios.map((x) => (
              <li key={x.accesorio_id} className="flex items-center justify-between rounded-xl border border-stroke px-3 py-2 text-xs dark:border-stroke-dark">
                <span className="font-semibold text-black dark:text-white">{x.nombre}</span>
                <span className={`rounded-md px-2 py-0.5 font-bold ${x.tiene ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400' : 'bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-400'}`}>{x.tiene ? 'Tiene' : 'No tiene'}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {a.fotos.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-bold text-black dark:text-white">Fotos y documentos ({a.fotos.length})</p>
          <div className="flex flex-wrap gap-2.5">
            {a.fotos.map((f) => (
              <MiniaturaArchivo key={f.id} url={f.url} alt="Foto de la actividad" />
            ))}
          </div>
        </div>
      )}

      {esRevision && (
        <div className="rounded-xl border border-black/5 bg-gray-50 p-3 dark:border-white/5 dark:bg-white/[0.03]">
          <p className="text-[10px] font-bold uppercase text-gray-400">Detalle de la revisión</p>
          <p className="mt-0.5 whitespace-pre-line text-sm leading-relaxed text-black dark:text-white">{a.detalle_revision || 'Sin detalle (revisión registrada antes de pedirlo).'}</p>
        </div>
      )}
    </div>
  );
};
