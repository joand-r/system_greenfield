import React from 'react';
import { VscCalendar, VscEdit } from 'react-icons/vsc';
import { ESTADOS_FILA, fechaCorta } from './formato';
import { claveFila } from './types';
import type { FilaDetalleCamioneta } from './types';

interface Props {
  filas: FilaDetalleCamioneta[];
  /** Sin esta función (usuario sin permiso de registrar) la tabla es solo de lectura */
  onEditar?: (f: FilaDetalleCamioneta) => void;
}

const TH = 'whitespace-nowrap px-3 py-3 text-left text-[11px] font-bold uppercase tracking-wide text-black/50 dark:text-white/50';
const TD = 'px-3 py-3 align-top text-xs text-black dark:text-white';

const Fecha: React.FC<{ fecha?: string | null; hora?: string | null }> = ({ fecha, hora }) =>
  fecha ? (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap font-semibold">
      <VscCalendar className="h-3.5 w-3.5 text-primary dark:text-white/70" />
      {fechaCorta(fecha)}
      {hora && <span className="text-black/50 dark:text-white/50">{hora}</span>}
    </span>
  ) : (
    <span className="text-black/30 dark:text-white/30">—</span>
  );

const Texto: React.FC<{ valor?: string | null }> = ({ valor }) =>
  valor ? <p className="max-w-[16rem] whitespace-pre-line break-words">{valor}</p> : <span className="text-black/30 dark:text-white/30">—</span>;

/** Tabla del Reporte de detalles de camionetas: Nro, comercial, placa, estado, detalle, taller, fechas y lo que completa el operador */
export const TablaDetalleCamionetas: React.FC<Props> = ({ filas, onEditar }) => (
  <div className="overflow-x-auto rounded-2xl border border-stroke bg-white dark:border-stroke-dark dark:bg-dark">
    <table className="w-full min-w-[1180px] border-collapse">
      <thead className="border-b border-stroke bg-gray-light/60 dark:border-stroke-dark dark:bg-white/[0.03]">
        <tr>
          <th className={TH}>N°</th>
          <th className={TH}>Comercial</th>
          <th className={TH}>Placa</th>
          <th className={TH}>Estado</th>
          <th className={TH}>Detalle</th>
          <th className={TH}>Taller</th>
          <th className={TH}>Ingreso</th>
          <th className={TH}>Entrega</th>
          <th className={TH}>Observaciones</th>
          <th className={TH}>Se quedó en</th>
          <th className={TH} aria-label="Editar" />
        </tr>
      </thead>
      <tbody className="divide-y divide-stroke dark:divide-stroke-dark">
        {filas.map((f, i) => {
          const est = ESTADOS_FILA[f.estado_clave];
          return (
            <tr key={claveFila(f)} className="transition-colors hover:bg-gray-light/40 dark:hover:bg-white/[0.02]">
              <td className={`${TD} font-bold`}>{i + 1}</td>
              <td className={`${TD} font-semibold`}>{f.comercial || <span className="text-black/30 dark:text-white/30">—</span>}</td>
              <td className={TD}>
                <span className="whitespace-nowrap rounded-md bg-black px-2 py-0.5 font-mono text-xs font-bold tracking-wider text-white dark:bg-white dark:text-black">{f.placa}</span>
              </td>
              <td className={TD}>
                <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold ${est.clase}`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${est.punto}`} />
                  {est.texto}
                </span>
              </td>
              <td className={TD}>
                <div className="flex max-w-[16rem] flex-wrap gap-1">
                  {f.trabajos.map((t) => (
                    <span key={t} className="rounded-lg bg-gray-light px-2 py-0.5 text-[11px] font-semibold dark:bg-white/10">{t}</span>
                  ))}
                </div>
                {f.nota_comercial && <p className="mt-1.5 line-clamp-2 max-w-[16rem] whitespace-pre-line text-black/60 dark:text-white/60">{f.nota_comercial}</p>}
              </td>
              <td className={TD}><Texto valor={f.taller} /></td>
              <td className={TD}><Fecha fecha={f.fecha_ingreso} hora={f.hora_ingreso} /></td>
              <td className={TD}><Fecha fecha={f.fecha_entrega} /></td>
              <td className={TD}><Texto valor={f.observaciones} /></td>
              <td className={TD}><Texto valor={f.se_quedo_en} /></td>
              <td className={`${TD} text-right`}>
                {onEditar && <button
                  type="button"
                  onClick={() => onEditar(f)}
                  aria-label={`Completar datos de ${f.placa}`}
                  title="Completar"
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors hover:bg-primary hover:text-white dark:bg-white/10 dark:text-white dark:hover:bg-white dark:hover:text-black"
                >
                  <VscEdit className="h-4 w-4" />
                </button>}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  </div>
);
