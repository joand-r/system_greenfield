import React, { useState } from 'react';
import { VscCheck, VscWarning } from 'react-icons/vsc';
import { CampoFormulario } from '../../ui/CampoFormulario';
import { FotosActividad } from '../registro';
import type { FotoItem } from '../registro';
import { ESTADO_VALIDACION } from '../tipos';
import { formatFechaHoraTexto } from '../../../utils/fecha';
import type { ActividadDetalle, ValidarMantenimiento } from '../types';
import { CARPETAS_IMAGEN } from '../../../config';
import { MiniaturaArchivo } from '../MiniaturaArchivo';
import { Boton } from '../../ui/Boton';

interface Props {
  actividad: ActividadDetalle;
  puedeValidar: boolean;
  /** Sin el permiso "Validar y aprobar" se ve el estado pero no se puede validar */
  sinPermiso?: boolean;
  onValidar: (d: ValidarMantenimiento) => void;
}

/** Un adjunto de la validación: se sube mientras está por validar y se muestra cuando ya se cerró */
const ArchivoValidacion: React.FC<{
  cerrada: boolean; archivos: FotoItem[]; onChange: (f: FotoItem[]) => void;
  etiqueta: string; alt: string; vacio: string; carpeta: string;
}> = ({ cerrada, archivos, onChange, etiqueta, alt, vacio, carpeta }) =>
  cerrada ? (
    <div>
      <p className="mb-2 text-xs font-bold text-black dark:text-white">{etiqueta}</p>
      {archivos[0] ? (
        <MiniaturaArchivo url={archivos[0].url} alt={alt} className="block w-fit overflow-hidden rounded-xl" claseImagen="max-h-48 rounded-xl border border-stroke dark:border-stroke-dark" />
      ) : (
        <p className="text-xs text-body-color dark:text-body-color-dark">{vacio}</p>
      )}
    </div>
  ) : (
    <FotosActividad fotos={archivos} onChange={(f) => onChange(f.slice(-1))} max={1} etiqueta={etiqueta} carpeta={carpeta} />
  );

/**
 * Validación del mantenimiento: compara lo planificado (formulario) con la factura.
 * Se habilita cuando el vehículo ya volvió del taller.
 */
export const PanelValidacion: React.FC<Props> = ({ actividad, puedeValidar, sinPermiso, onValidar }) => {
  const detalles = actividad.detalles || [];
  const [realizados, setRealizados] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(detalles.map((d) => [String(d.id), d.realizado ?? true])),
  );
  const [factura, setFactura] = useState<FotoItem[]>(actividad.factura_url ? [{ id: 'f', url: actividad.factura_url }] : []);
  const [detalle, setDetalle] = useState<FotoItem[]>(actividad.detalle_url ? [{ id: 'd', url: actividad.detalle_url }] : []);
  const [monto, setMonto] = useState(actividad.factura_monto != null ? String(actividad.factura_monto) : '');
  const [nota, setNota] = useState(actividad.validacion_nota || '');
  const [error, setError] = useState('');

  const val = actividad.validacion || 'PENDIENTE';
  const info = ESTADO_VALIDACION[val];
  const cerrada = val !== 'PENDIENTE';
  const faltantes = detalles.filter((d) => !realizados[String(d.id)]).length;

  const enviar = (resultado: 'VALIDADO' | 'OBSERVADO') => {
    if (resultado === 'VALIDADO' && faltantes > 0) return setError('Hay trabajos sin realizar: márcalos como observado o corrige el check.');
    if (resultado === 'OBSERVADO' && !nota.trim()) return setError('Escribe la nota explicando la observación.');
    onValidar({
      resultado,
      nota: nota.trim() || undefined,
      factura_url: factura[0]?.url,
      detalle_url: detalle[0]?.url,
      factura_monto: monto !== '' ? Number(monto) : undefined,
      detalles: detalles.map((d) => ({ id: d.id, realizado: !!realizados[String(d.id)] })),
    });
  };

  return (
    <section className="tarjeta p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-titulo text-lg font-bold text-black dark:text-white">Validación del mantenimiento</h2>
          <p className="text-xs text-body-color dark:text-body-color-dark">Compara lo planificado con la factura y el detalle del taller.</p>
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
            <p className="mb-2 text-xs font-bold text-black dark:text-white">Trabajos planificados vs. factura</p>
            <ul className="divide-y divide-stroke overflow-hidden rounded-2xl border border-stroke dark:divide-stroke-dark dark:border-stroke-dark">
              {detalles.map((d) => (
                <li key={d.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-black dark:text-white">{d.nombre}</p>
                    {d.nota && <p className="text-[11px] text-body-color dark:text-body-color-dark">{d.nota}</p>}
                  </div>
                  <label className="flex shrink-0 cursor-pointer items-center gap-2 text-xs font-bold text-black dark:text-white">
                    <input type="checkbox" disabled={cerrada} checked={!!realizados[String(d.id)]} onChange={(e) => { setRealizados((r) => ({ ...r, [String(d.id)]: e.target.checked })); setError(''); }} className="h-4 w-4 accent-primary" />
                    En la factura
                  </label>
                </li>
              ))}
            </ul>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <ArchivoValidacion cerrada={cerrada} archivos={factura} onChange={setFactura} etiqueta="Factura (foto o PDF)" alt="Factura" vacio="Sin factura adjunta." carpeta={CARPETAS_IMAGEN.ACTIVIDAD_VEHICULAR_FACTURAS} />
            <ArchivoValidacion cerrada={cerrada} archivos={detalle} onChange={setDetalle} etiqueta="Detalle del mantenimiento (foto o PDF)" alt="Detalle del mantenimiento" vacio="Sin detalle adjunto." carpeta={CARPETAS_IMAGEN.ACTIVIDAD_VEHICULAR} />
          </div>

          <div className="max-w-[240px]">
            <CampoFormulario etiqueta="Monto de la factura (Bs)">
              <input type="number" min={0} step="0.01" disabled={cerrada} className="campo" value={monto} onChange={(e) => setMonto(e.target.value)} placeholder="0.00" />
            </CampoFormulario>
          </div>

          <CampoFormulario etiqueta="Nota de validación" ayuda="Obligatoria si marcas como observado.">
            <textarea rows={2} disabled={cerrada} className="campo resize-none" value={nota} onChange={(e) => { setNota(e.target.value); setError(''); }} placeholder="Diferencias encontradas, comentarios..." />
          </CampoFormulario>

          {error && <p className="text-[11px] font-semibold text-red-600 dark:text-red-400">{error}</p>}

          {cerrada ? (
            <p className="text-xs text-body-color dark:text-body-color-dark">
              {actividad.validado_por_nombre ? `Por ${actividad.validado_por_nombre}` : ''}{actividad.validado_at ? ` · ${formatFechaHoraTexto(actividad.validado_at.slice(0, 10), actividad.validado_at.slice(11, 16))}` : ''}
            </p>
          ) : (
            <div className="flex flex-wrap justify-end gap-2">
              <Boton type="button" onClick={() => enviar('OBSERVADO')} variante="secondary"><VscWarning className="h-4 w-4" />Marcar observado</Boton>
              <Boton type="button" onClick={() => enviar('VALIDADO')}><VscCheck className="h-4 w-4" />Validar mantenimiento</Boton>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
