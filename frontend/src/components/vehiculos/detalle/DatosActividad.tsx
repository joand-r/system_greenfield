import React from 'react';
import type { IconType } from 'react-icons';
import {
  VscAccount,
  VscBriefcase,
  VscCalendar,
  VscCheck,
  VscClose,
  VscDashboard,
  VscHistory,
  VscLocation,
  VscPackage,
  VscShield,
  VscSymbolNumeric,
  VscTools,
  VscVerified,
  VscWarning,
} from 'react-icons/vsc';
import { FaCarSide, FaIdCard } from 'react-icons/fa';
import { ESTADO_VALIDACION, TIPO_DANIO } from '../tipos';
import { formatFechaHoraTexto } from '../../../utils/fecha';
import type { ActividadDetalle } from '../types';
import { MiniaturaArchivo } from '../MiniaturaArchivo';

const Dato: React.FC<{ icono: IconType; etiqueta: string; valor?: React.ReactNode; destacar?: boolean }> = ({
  icono: Icono,
  etiqueta,
  valor,
  destacar,
}) => (
  <div className="flex items-start gap-3 rounded-xl border border-stroke p-3 dark:border-stroke-dark">
    <span
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${destacar ? 'bg-primary text-white dark:bg-emerald-600' : 'bg-primary/10 text-primary dark:bg-white/10 dark:text-white'}`}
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

const Nota: React.FC<{ titulo: string; tono?: 'aviso' | 'peligro' | 'neutro'; children: React.ReactNode }> = ({
  titulo,
  tono = 'neutro',
  children,
}) => {
  const c = {
    aviso: { caja: 'border-amber-500 bg-amber-500/5', rotulo: 'text-amber-700 dark:text-amber-400' },
    peligro: { caja: 'border-red-500 bg-red-500/5', rotulo: 'text-red-600 dark:text-red-400' },
    neutro: {
      caja: 'border-primary bg-primary/5 dark:border-emerald-500 dark:bg-white/[0.04]',
      rotulo: 'text-primary dark:text-emerald-300',
    },
  }[tono];
  return (
    <div className={`rounded-xl border-l-4 p-3 ${c.caja}`}>
      <p className={`text-[10px] font-bold uppercase tracking-wide ${c.rotulo}`}>{titulo}</p>
      <div className="mt-0.5 whitespace-pre-line text-sm leading-relaxed text-black dark:text-white">{children}</div>
    </div>
  );
};

export const DatosActividad: React.FC<{ a: ActividadDetalle }> = ({ a }) => {
  const esRevision = a.tipo === 'REVISION';
  const esSiniestro = a.tipo === 'SINIESTRO';
  const esIncidencia = a.tipo === 'INCIDENCIA';
  const esEntrega = a.tipo === 'ENTREGA';
  const conFin = !esRevision && !esSiniestro && !esIncidencia && !esEntrega && a.tipo !== 'BAJA';
  const etiquetaPersona =
    a.tipo === 'TRASPASO'
      ? 'Comercial actual'
      : esEntrega
        ? 'Entregada a'
        : a.tipo === 'BAJA'
          ? 'Devuelta por'
          : 'Persona';
  const tituloTexto =
    a.tipo === 'MANTENIMIENTO'
      ? 'Observación'
      : esSiniestro
        ? 'Qué ocurrió'
        : a.tipo === 'BAJA'
          ? 'Motivo de la baja'
          : esIncidencia
            ? 'Descripción'
            : a.tipo === 'PRESTAMO'
              ? 'Nota'
              : 'Motivo';

  return (
    <div className="space-y-6">
      <div>
        <Titulo>Datos de la actividad</Titulo>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Dato icono={FaCarSide} etiqueta="Vehículo" valor={`${a.placa} · ${a.vehiculo}`} />
          {!esEntrega && <Dato icono={VscAccount} etiqueta={etiquetaPersona} valor={a.comercial} />}
          {a.tipo === 'TRASPASO' && <Dato icono={VscAccount} etiqueta="Comercial nuevo" valor={a.comercial_nuevo} />}
          {!esIncidencia && (
            <Dato icono={VscDashboard} etiqueta="Kilometraje" valor={`${a.kilometraje.toLocaleString('es-BO')} km`} />
          )}
          {a.km_devolucion != null && (
            <Dato
              icono={VscDashboard}
              etiqueta="Km a la devolución"
              valor={`${a.km_devolucion.toLocaleString('es-BO')} km`}
            />
          )}
          <Dato
            icono={VscCalendar}
            etiqueta={esRevision ? 'Fecha' : esSiniestro || esIncidencia ? 'Fecha y hora' : 'Inicio'}
            valor={formatFechaHoraTexto(a.fecha_inicio, esRevision ? null : a.hora_inicio)}
          />
          {conFin && (
            <Dato
              icono={VscHistory}
              etiqueta="Fin"
              valor={a.fecha_fin ? formatFechaHoraTexto(a.fecha_fin, a.hora_fin) : 'Abierto: aún no se devuelve'}
              destacar={!a.fecha_fin}
            />
          )}
          {esSiniestro && <Dato icono={VscLocation} etiqueta="Lugar" valor={a.lugar} />}
          {esSiniestro && (
            <Dato
              icono={VscAccount}
              etiqueta="Conductor"
              valor={a.conductor ? `${a.conductor}${a.conductor_es_comercial ? ' (persona asignada)' : ''}` : undefined}
            />
          )}
          {esSiniestro && <Dato icono={FaIdCard} etiqueta="Licencia" valor={a.conductor_licencia} />}
          {a.tipo === 'MANTENIMIENTO' && (
            <Dato
              icono={VscTools}
              etiqueta="Taller"
              valor={a.taller ? `${a.taller}${a.taller_direccion ? ` · ${a.taller_direccion}` : ''}` : undefined}
            />
          )}
          {a.tipo === 'MANTENIMIENTO' && (
            <Dato
              icono={VscShield}
              etiqueta="Validación"
              valor={
                a.validacion && (
                  <span className={`rounded-md px-2 py-0.5 text-xs font-bold ${ESTADO_VALIDACION[a.validacion].clase}`}>
                    {ESTADO_VALIDACION[a.validacion].label}
                  </span>
                )
              }
            />
          )}
        </div>
      </div>

      {esEntrega && (
        <div>
          <Titulo>Quién la recibe</Titulo>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Dato icono={VscAccount} etiqueta="Entregada a" valor={a.comercial} destacar />
            <Dato icono={VscSymbolNumeric} etiqueta="C.I." valor={a.receptor_ci} />
            <Dato icono={VscBriefcase} etiqueta="Cargo" valor={a.receptor_cargo} />
            <Dato icono={VscLocation} etiqueta="Zona" valor={a.receptor_zona} />
            <Dato
              icono={VscPackage}
              etiqueta="Capacidad de carga"
              valor={a.capacidad_carga_kg ? `${a.capacidad_carga_kg.toLocaleString('es-BO')} kg` : undefined}
            />
            <Dato
              icono={VscVerified}
              etiqueta="Firma"
              valor={
                a.origen === 'CARGA_INICIAL' ? (
                  <span className="rounded-md bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800 dark:bg-amber-900/30 dark:text-amber-300">
                    Sin acta (carga inicial)
                  </span>
                ) : a.firmante_nombre ? (
                  `${a.firmante_nombre}${a.firmante_cargo ? ` · ${a.firmante_cargo}` : ''}`
                ) : undefined
              }
            />
          </div>
          <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
            {[
              [a.cond_funcionamiento, 'En condiciones adecuadas de funcionamiento'],
              [a.cond_sin_danos, 'Sin daños visibles'],
              [a.cond_fotos, 'Con registro fotográfico adjunto'],
            ].map(([v, t]) => (
              <li
                key={String(t)}
                className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold ${v ? 'bg-emerald-600/10 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-200' : 'bg-gray-light text-body-color dark:bg-white/10 dark:text-gray-300'}`}
              >
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-white ${v ? 'bg-emerald-600 dark:bg-emerald-500' : 'bg-gray-400 dark:bg-gray-500'}`}
                >
                  {v ? <VscCheck className="h-3 w-3" /> : <VscClose className="h-3 w-3" />}
                </span>
                {t as string}
              </li>
            ))}
          </ul>
        </div>
      )}

      {esEntrega && a.observaciones && (
        <Nota titulo="Observaciones" tono="aviso">
          {a.observaciones}
        </Nota>
      )}

      {(a.motivo || a.observacion) && !esEntrega && (
        <Nota titulo={tituloTexto} tono={esSiniestro ? 'peligro' : a.tipo === 'MANTENIMIENTO' ? 'aviso' : 'neutro'}>
          {a.observacion || a.motivo}
        </Nota>
      )}

      {a.tipo === 'PRESTAMO' && a.observaciones_devolucion && (
        <Nota titulo="Observaciones al devolver" tono="aviso">
          {a.observaciones_devolucion}
        </Nota>
      )}

      {esRevision && (
        <Nota titulo="Detalle de la revisión">
          {a.detalle_revision || 'Sin detalle (revisión registrada antes de pedirlo).'}
        </Nota>
      )}

      {esSiniestro && a.licencia_foto_url && (
        <div>
          <Titulo>Foto de la licencia</Titulo>
          <MiniaturaArchivo
            url={a.licencia_foto_url}
            alt="Licencia del conductor"
            className="block h-24 w-36 overflow-hidden rounded-xl border border-stroke dark:border-stroke-dark"
          />
        </div>
      )}

      {esSiniestro && (
        <div>
          <Titulo>Daño a tercero</Titulo>
          {a.danio_tercero ? (
            <div className="space-y-3 rounded-2xl border border-red-300 bg-red-500/5 p-4 dark:border-red-400/40">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Dato
                  icono={VscWarning}
                  etiqueta="Tipo de daño"
                  valor={a.danio_tipo ? TIPO_DANIO[a.danio_tipo] : undefined}
                />
                <Dato icono={FaCarSide} etiqueta="Vehículos de terceros" valor={String(a.terceros?.length ?? 0)} />
              </div>
              {a.danio_descripcion && (
                <Nota titulo="Descripción del daño" tono="peligro">
                  {a.danio_descripcion}
                </Nota>
              )}
              {a.terceros && a.terceros.length > 0 && (
                <ul className="grid grid-cols-1 gap-2">
                  {a.terceros.map((t, i) => (
                    <li
                      key={i}
                      className="grid grid-cols-1 gap-2 rounded-xl border border-stroke bg-white px-3 py-2 text-xs dark:border-white/15 dark:bg-white/[0.06] sm:grid-cols-3"
                    >
                      <span>
                        <span className="block text-[10px] font-bold uppercase text-body-color dark:text-body-color-dark">
                          Conductor
                        </span>
                        <span className="font-bold text-black dark:text-white">{t.conductor_nombre}</span>
                      </span>
                      <span>
                        <span className="block text-[10px] font-bold uppercase text-body-color dark:text-body-color-dark">
                          Licencia
                        </span>
                        <span className="font-bold text-black dark:text-white">{t.licencia}</span>
                      </span>
                      <span>
                        <span className="block text-[10px] font-bold uppercase text-body-color dark:text-body-color-dark">
                          Placa
                        </span>
                        <span className="font-mono font-bold tracking-wider text-black dark:text-white">{t.placa}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : (
            <p className="flex items-center gap-2 rounded-xl bg-emerald-600/10 px-3 py-2 text-xs font-bold text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-200">
              <VscCheck className="h-4 w-4" />
              Sin daño a terceros
            </p>
          )}
        </div>
      )}

      {a.accesorios && a.accesorios.length > 0 && (
        <div>
          <Titulo>
            {esEntrega
              ? 'Herramientas, accesorios y documentos entregados'
              : a.tipo === 'BAJA'
                ? 'Accesorios devueltos'
                : 'Accesorios revisados'}
          </Titulo>
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {a.accesorios.map((x) => (
              <li
                key={x.accesorio_id}
                className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 text-xs ${x.tiene ? 'border-stroke dark:border-stroke-dark' : 'border-red-300 bg-red-500/5 dark:border-red-400/40'}`}
              >
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-white ${x.tiene ? 'bg-emerald-600 dark:bg-emerald-500' : 'bg-red-500'}`}
                >
                  {x.tiene ? <VscCheck className="h-3 w-3" /> : <VscClose className="h-3 w-3" />}
                </span>
                <span className="min-w-0 flex-1 font-bold text-black dark:text-white">{x.nombre}</span>
                <span
                  className={`font-bold ${x.tiene ? 'text-emerald-700 dark:text-emerald-300' : 'text-red-600 dark:text-red-300'}`}
                >
                  {x.tiene ? 'Tiene' : 'No tiene'}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {a.fotos.length > 0 && (
        <div>
          <Titulo>Fotos y documentos ({a.fotos.length})</Titulo>
          <div className="flex flex-wrap gap-2.5">
            {a.fotos.map((f) => (
              <MiniaturaArchivo key={f.id} url={f.url} alt="Foto de la actividad" grupo={a.fotos.map((x) => x.url)} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
