import React from 'react';
import { VscCalendar, VscEdit } from 'react-icons/vsc';
import { TablaDatos, BotonFila, TonoFila } from '../../ui/TablaDatos';
import { ESTADOS_FILA, fechaCorta } from './formato';
import { claveFila } from './types';
import type { FilaDetalleCamioneta } from './types';

interface Props {
  filas: FilaDetalleCamioneta[];
  /** Sin esta función (usuario sin permiso de registrar) la tabla es solo de lectura */
  onEditar?: (f: FilaDetalleCamioneta) => void;
}

const TONO_ESTADO: Record<string, TonoFila> = { PENDIENTE: 'aviso', FIRMADA: 'info', RESERVADA: 'ok', EN_TALLER: 'primario' };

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
  <TablaDatos
    filas={filas}
    clave={(f) => claveFila(f)}
    nombre="camionetas"
    porPagina={100}
    vacio="No hay camionetas para mostrar."
    colorFila={(f) => TONO_ESTADO[f.estado_clave] ?? 'neutro'}
    tituloAcciones=""
    columnas={[
      { titulo: 'N°', render: (f) => <span className="font-bold">{filas.indexOf(f) + 1}</span> },
      { titulo: 'Comercial', render: (f) => <span className="font-semibold">{f.comercial || <span className="text-black/30 dark:text-white/30">—</span>}</span> },
      { titulo: 'Placa', render: (f) => <span className="whitespace-nowrap rounded-md bg-black px-2 py-0.5 font-mono text-xs font-bold tracking-wider text-white dark:bg-white dark:text-black">{f.placa}</span> },
      {
        titulo: 'Estado',
        render: (f) => {
          const est = ESTADOS_FILA[f.estado_clave];
          return (
            <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold ${est.clase}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${est.punto}`} />
              {est.texto}
            </span>
          );
        },
      },
      {
        titulo: 'Detalle',
        render: (f) => (
          <>
            <div className="flex max-w-[16rem] flex-wrap gap-1">
              {f.trabajos.map((t) => (
                <span key={t} className="rounded-lg bg-gray-light px-2 py-0.5 text-[11px] font-semibold dark:bg-white/10">{t}</span>
              ))}
            </div>
            {f.nota_comercial && <p className="mt-1.5 line-clamp-2 max-w-[16rem] whitespace-pre-line text-black/60 dark:text-white/60">{f.nota_comercial}</p>}
          </>
        ),
      },
      { titulo: 'Taller', render: (f) => <Texto valor={f.taller} /> },
      { titulo: 'Ingreso', render: (f) => <Fecha fecha={f.fecha_ingreso} hora={f.hora_ingreso} /> },
      { titulo: 'Entrega', render: (f) => <Fecha fecha={f.fecha_entrega} /> },
      { titulo: 'Observaciones', render: (f) => <Texto valor={f.observaciones} /> },
      { titulo: 'Se quedó en', render: (f) => <Texto valor={f.se_quedo_en} /> },
    ]}
    acciones={onEditar ? (f) => <BotonFila icono={VscEdit} titulo={`Completar datos de ${f.placa}`} tono="info" onClick={() => onEditar(f)} /> : undefined}
  />
);
