import React, { useEffect, useState } from 'react';
import { VscAdd, VscCheck, VscClose, VscRefresh, VscTools, VscWarning } from 'react-icons/vsc';
import { CampoFormulario } from '../../ui/CampoFormulario';
import { FotosActividad } from '../registro';
import type { FotoItem } from '../registro';
import { ESTADO_VALIDACION } from '../tipos';
import { formatFechaHoraTexto } from '../../../utils/fecha';
import type { ActividadDetalle, ValidarMantenimiento } from '../types';
import { CARPETAS_IMAGEN } from '../../../config';
import { MiniaturaArchivo } from '../MiniaturaArchivo';

import { Boton, BotonIcono } from '../../ui/Boton';
import { vehiculoService } from '../../../services/vehiculos/vehiculos.service';

interface Props {
  actividad: ActividadDetalle;
  puedeValidar: boolean;
  sinPermiso?: boolean;
  onValidar: (d: ValidarMantenimiento) => void;
}

const ArchivoValidacion: React.FC<{
  cerrada: boolean;
  archivos: FotoItem[];
  onChange: (f: FotoItem[]) => void;
  etiqueta: string;
  alt: string;
  vacio: string;
  carpeta: string;
}> = ({ cerrada, archivos, onChange, etiqueta, alt, vacio, carpeta }) =>
  cerrada ? (
    <div>
      <p className="mb-2 text-xs font-bold text-black dark:text-white">{etiqueta}</p>
      {archivos[0] ? (
        <MiniaturaArchivo
          url={archivos[0].url}
          alt={alt}
          className="block w-fit overflow-hidden rounded-xl"
          claseImagen="max-h-48 rounded-xl border border-stroke dark:border-stroke-dark"
        />
      ) : (
        <p className="text-xs text-body-color dark:text-body-color-dark">{vacio}</p>
      )}
    </div>
  ) : (
    <FotosActividad
      fotos={archivos}
      onChange={(f) => onChange(f.slice(-1))}
      max={1}
      etiqueta={etiqueta}
      carpeta={carpeta}
    />
  );

const reiniciaAceite = (nombre: string) => /^cambio de aceite( de motor)?$|preventivo|rutinari/i.test(nombre.trim());

interface Extra {
  tipoId: number;
  nombre: string;
  nota: string;
}

const Etiqueta: React.FC<{ children: React.ReactNode; tono?: 'extra' | 'ok' }> = ({ children, tono = 'extra' }) => (
  <span
    className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-bold ${tono === 'ok' ? 'bg-emerald-600/15 text-emerald-800 dark:bg-emerald-400/20 dark:text-emerald-200' : 'bg-sky-500/15 text-sky-800 dark:bg-sky-400/20 dark:text-sky-200'}`}
  >
    {children}
  </span>
);

export const PanelValidacion: React.FC<Props> = ({ actividad, puedeValidar, sinPermiso, onValidar }) => {
  const detalles = actividad.detalles || [];
  const planificados = detalles.filter((d) => !d.extra);
  const guardados = detalles.filter((d) => d.extra);
  const [realizados, setRealizados] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(detalles.map((d) => [String(d.id), d.realizado ?? true])),
  );
  const [extras, setExtras] = useState<Extra[]>([]);
  const [tipos, setTipos] = useState<{ id: number; nombre: string }[]>([]);
  const [tipoSel, setTipoSel] = useState('');
  const [notaSel, setNotaSel] = useState('');
  const [factura, setFactura] = useState<FotoItem[]>(
    actividad.factura_url ? [{ id: 'f', url: actividad.factura_url }] : [],
  );
  const [detalle, setDetalle] = useState<FotoItem[]>(
    actividad.detalle_url ? [{ id: 'd', url: actividad.detalle_url }] : [],
  );
  const [monto, setMonto] = useState(actividad.factura_monto != null ? String(actividad.factura_monto) : '');
  const [nota, setNota] = useState(actividad.validacion_nota || '');
  const [error, setError] = useState('');

  const val = actividad.validacion || 'PENDIENTE';
  const info = ESTADO_VALIDACION[val];
  const cerrada = val !== 'PENDIENTE';
  const faltantes = planificados.filter((d) => !realizados[String(d.id)]).length;
  const editable = !cerrada && puedeValidar && !sinPermiso;
  const hechos = cerrada
    ? guardados.map((d) => ({ clave: String(d.id), nombre: d.nombre, nota: d.nota || '' }))
    : extras.map((x) => ({ clave: String(x.tipoId), nombre: x.nombre, nota: x.nota }));
  const disponibles = tipos.filter(
    (t) => !detalles.some((d) => d.tipo_mantenimiento_id === t.id) && !extras.some((x) => x.tipoId === t.id),
  );

  useEffect(() => {
    if (!editable) return;
    let vivo = true;
    vehiculoService
      .opciones()
      .then((o) => vivo && setTipos(o.tipos_mantenimiento.map((t) => ({ id: Number(t.id), nombre: t.nombre }))))
      .catch(() => undefined);
    return () => {
      vivo = false;
    };
  }, [editable]);

  const agregar = () => {
    const t = tipos.find((x) => String(x.id) === tipoSel);
    if (!t) return setError('Elige el tipo de trabajo que se hizo.');
    setExtras((e) => [...e, { tipoId: t.id, nombre: t.nombre, nota: notaSel.trim() }]);
    setTipoSel('');
    setNotaSel('');
    setError('');
  };

  const enviar = (resultado: 'VALIDADO' | 'OBSERVADO') => {
    if (resultado === 'VALIDADO' && faltantes > 0)
      return setError('Hay trabajos sin realizar: márcalos como observado o corrige el check.');
    if (resultado === 'OBSERVADO' && !nota.trim()) return setError('Escribe la nota explicando la observación.');
    onValidar({
      resultado,
      nota: nota.trim() || undefined,
      factura_url: factura[0]?.url,
      detalle_url: detalle[0]?.url,
      factura_monto: monto !== '' ? Number(monto) : undefined,
      detalles: planificados.map((d) => ({ id: d.id, realizado: !!realizados[String(d.id)] })),
      extras: extras.length
        ? extras.map((x) => ({ tipo_mantenimiento_id: x.tipoId, nota: x.nota || undefined }))
        : undefined,
    });
  };

  return (
    <section className="tarjeta p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-titulo text-lg font-bold text-black dark:text-white">Validación del mantenimiento</h2>
          <p className="text-xs text-body-color dark:text-body-color-dark">
            Compara lo planificado con la factura y el detalle del taller.
          </p>
        </div>
        <span className={`rounded-md px-2.5 py-1 text-xs font-bold ${info.clase}`}>{info.label}</span>
      </div>

      {sinPermiso && !cerrada ? (
        <p className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-950/30 dark:text-amber-300">
          <VscWarning className="mt-0.5 h-4 w-4 shrink-0" />
          Este mantenimiento está por validar. Lo valida quien tenga el permiso "Validar y aprobar".
        </p>
      ) : !puedeValidar && !cerrada ? (
        <p className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-950/30 dark:text-amber-300">
          <VscWarning className="mt-0.5 h-4 w-4 shrink-0" />
          Se podrá validar cuando el vehículo vuelva del taller. Registra el retorno primero.
        </p>
      ) : (
        <div className="space-y-5">
          <div>
            <p className="mb-2 text-xs font-bold text-black dark:text-white">Planificados vs. factura</p>
            <ul className="space-y-2">
              {planificados.map((d) => {
                const ok = !!realizados[String(d.id)];
                return (
                  <li
                    key={d.id}
                    className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 ${ok ? 'border-stroke bg-white dark:border-white/15 dark:bg-white/[0.06]' : 'border-amber-300 bg-amber-50 dark:border-amber-400/40 dark:bg-amber-400/10'}`}
                  >
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${ok ? 'bg-emerald-600/15 text-emerald-700 dark:bg-emerald-400/20 dark:text-emerald-300' : 'bg-amber-500/20 text-amber-700 dark:text-amber-300'}`}
                    >
                      {ok ? <VscCheck className="h-4 w-4" /> : <VscWarning className="h-4 w-4" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-bold text-black dark:text-white">{d.nombre}</span>
                      {d.nota && <span className="block text-[11px] text-body-color dark:text-gray-300">{d.nota}</span>}
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={ok}
                      disabled={cerrada}
                      onClick={() => {
                        setRealizados((r) => ({ ...r, [String(d.id)]: !ok }));
                        setError('');
                      }}
                      className={`flex shrink-0 items-center gap-2 rounded-full border py-1 pl-1 pr-3 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-default ${ok ? 'border-emerald-600/30 bg-emerald-600/10 text-emerald-800 hover:bg-emerald-600/20 dark:border-emerald-400/40 dark:bg-emerald-400/15 dark:text-emerald-200' : 'border-amber-500/40 bg-amber-500/10 text-amber-800 hover:bg-amber-500/20 dark:border-amber-400/40 dark:bg-amber-400/15 dark:text-amber-200'}`}
                    >
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-full text-white ${ok ? 'bg-emerald-600 dark:bg-emerald-500' : 'bg-amber-500'}`}
                      >
                        {ok ? <VscCheck className="h-3.5 w-3.5" /> : <VscClose className="h-3.5 w-3.5" />}
                      </span>
                      {ok ? 'En la factura' : 'No está en la factura'}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {(hechos.length > 0 || editable) && (
            <div>
              <p className="mb-2 text-xs font-bold text-black dark:text-white">Hecho en el taller, no planificado</p>
              {hechos.length > 0 && (
                <ul className="mb-2 space-y-2">
                  {hechos.map((x) => {
                    const reinicia = reiniciaAceite(x.nombre);
                    return (
                      <li
                        key={x.clave}
                        className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 ${reinicia ? 'border-emerald-300 bg-emerald-50 dark:border-emerald-400/40 dark:bg-emerald-400/10' : 'border-sky-200 bg-sky-50/60 dark:border-sky-400/30 dark:bg-sky-400/10'}`}
                      >
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sky-500/15 text-sky-700 dark:bg-sky-400/20 dark:text-sky-200">
                          <VscTools className="h-4 w-4" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-center gap-1.5 text-sm font-bold text-black dark:text-white">
                            {x.nombre} <Etiqueta>Extra</Etiqueta>
                            {reinicia && (
                              <Etiqueta tono="ok">
                                <VscRefresh className="h-3 w-3" /> Reinicia la alerta de aceite
                              </Etiqueta>
                            )}
                          </span>
                          {x.nota && (
                            <span className="block text-[11px] text-body-color dark:text-gray-300">{x.nota}</span>
                          )}
                        </span>
                        {editable && (
                          <BotonIcono
                            etiqueta="Quitar trabajo"
                            icono={VscClose}
                            tono="peligro"
                            tamano="sm"
                            onClick={() => setExtras((e) => e.filter((y) => String(y.tipoId) !== x.clave))}
                          />
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
              {editable && (
                <div className="rounded-xl border border-dashed border-stroke p-3 dark:border-white/25">
                  <div className="flex flex-wrap items-end gap-2">
                    <CampoFormulario etiqueta="¿Qué más se hizo?" className="min-w-[12rem] flex-1">
                      <select
                        className="campo"
                        value={tipoSel}
                        onChange={(e) => {
                          setTipoSel(e.target.value);
                          setError('');
                        }}
                      >
                        <option value="">Elige el tipo de trabajo…</option>
                        {disponibles.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.nombre}
                          </option>
                        ))}
                      </select>
                    </CampoFormulario>
                    <CampoFormulario etiqueta="Nota (opcional)" className="min-w-[12rem] flex-[1.4]">
                      <input
                        type="text"
                        className="campo"
                        value={notaSel}
                        onChange={(e) => setNotaSel(e.target.value)}
                        placeholder="Ej. aceite 15W-40 y filtro"
                        maxLength={300}
                      />
                    </CampoFormulario>
                    <Boton type="button" variante="secondary" icono={VscAdd} onClick={agregar}>
                      Agregar trabajo
                    </Boton>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <ArchivoValidacion
              cerrada={cerrada}
              archivos={factura}
              onChange={setFactura}
              etiqueta="Factura (foto o PDF)"
              alt="Factura"
              vacio="Sin factura adjunta."
              carpeta={CARPETAS_IMAGEN.ACTIVIDAD_VEHICULAR_FACTURAS}
            />
            <ArchivoValidacion
              cerrada={cerrada}
              archivos={detalle}
              onChange={setDetalle}
              etiqueta="Detalle del mantenimiento (foto o PDF)"
              alt="Detalle del mantenimiento"
              vacio="Sin detalle adjunto."
              carpeta={CARPETAS_IMAGEN.ACTIVIDAD_VEHICULAR}
            />
          </div>

          <div className="max-w-[240px]">
            <CampoFormulario etiqueta="Monto de la factura (Bs)">
              <input
                type="number"
                min={0}
                step="0.01"
                disabled={cerrada}
                className="campo"
                value={monto}
                onChange={(e) => setMonto(e.target.value)}
                placeholder="0.00"
              />
            </CampoFormulario>
          </div>

          <CampoFormulario etiqueta="Nota de validación">
            <textarea
              rows={2}
              disabled={cerrada}
              className="campo resize-none"
              value={nota}
              onChange={(e) => {
                setNota(e.target.value);
                setError('');
              }}
              placeholder="Diferencias encontradas, comentarios..."
            />
          </CampoFormulario>

          {error && <p className="text-[11px] font-semibold text-red-600 dark:text-red-400">{error}</p>}

          {cerrada ? (
            <p className="text-xs text-body-color dark:text-body-color-dark">
              {actividad.validado_por_nombre ? `Por ${actividad.validado_por_nombre}` : ''}
              {actividad.validado_at
                ? ` · ${formatFechaHoraTexto(actividad.validado_at.slice(0, 10), actividad.validado_at.slice(11, 16))}`
                : ''}
            </p>
          ) : (
            <div className="flex flex-wrap justify-end gap-2">
              <Boton type="button" onClick={() => enviar('OBSERVADO')} variante="secondary" icono={VscWarning}>
                Marcar observado
              </Boton>
              <Boton type="button" onClick={() => enviar('VALIDADO')} icono={VscCheck}>
                Validar mantenimiento
              </Boton>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
