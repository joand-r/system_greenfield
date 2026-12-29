import React from 'react';
import { VscAdd, VscCheck, VscClearAll, VscFilePdf, VscGraph, VscSearch, VscTable } from 'react-icons/vsc';
import type { IconType } from 'react-icons';
import { Boton } from '../ui/Boton';
import { Chip } from '../ui/Controles';
import { Insignia } from '../ui/Insignia';
import { SegmentedSwitch } from '../ui/SegmentedSwitch';
import { SelectorMultiple, type OpcionMultiple } from '../ui/SelectorMultiple';
import { TablaDatos, type Columna } from '../ui/TablaDatos';
import { BarraPeriodo, type ControlPeriodo } from './Periodo';
import { descargarExcelReporte, descargarPdfReporte } from './exportar';
import { esNumerica, textoCelda, type FilaReporte, type ModeloReporte } from './modelo';
import { unirValores, valores } from './filtros';
import { useToast } from '../../contexts/ToastContext';

export interface TipoReporteUI {
  clave: string;
  titulo: string;
  icono: IconType;
}

export interface FiltroUI {
  clave: string;
  etiqueta: string;
  todos: string;
  opciones: OpcionMultiple[];
  valor: string;
  onChange: (valor: string) => void;
  unica?: boolean;
}

export interface ExtraUI {
  clave: string;
  etiqueta: string;
  activo: boolean;
  onChange: (activo: boolean) => void;
}

interface Props {
  tipos: TipoReporteUI[];
  tipo: string;
  onTipo: (clave: string) => void;
  vistas?: { valor: string; texto: string }[];
  vista?: string;
  onVista?: (valor: string) => void;
  periodo?: ControlPeriodo | null;
  filtros: FiltroUI[];
  extras?: ExtraUI[];
  extrasAyuda?: string;
  q: string;
  onQ: (q: string) => void;
  modelo: ModeloReporte;
  cargando?: boolean;
  onFila?: (f: FilaReporte) => void;
  acciones?: (f: FilaReporte) => React.ReactNode;
  onLimpiar: () => void;
  aviso?: React.ReactNode;
  children?: React.ReactNode;
}

export const AccionesReporte: React.FC<{ modelo: ModeloReporte; extra?: React.ReactNode }> = ({ modelo, extra }) => {
  const toast = useToast();
  const [bajando, setBajando] = React.useState<'xlsx' | 'pdf' | null>(null);
  const bajar = async (tipo: 'xlsx' | 'pdf') => {
    setBajando(tipo);
    try {
      if (tipo === 'xlsx') await descargarExcelReporte(modelo);
      else await descargarPdfReporte(modelo);
    } catch {
      toast.error('No se pudo crear el archivo', 'Vuelve a intentarlo.');
    } finally {
      setBajando(null);
    }
  };
  return (
    <div className="flex flex-wrap items-center gap-2">
      {extra}
      <Boton
        variante="secondary"
        icono={VscTable}
        cargando={bajando === 'xlsx'}
        disabled={!modelo.filas.length || bajando !== null}
        onClick={() => void bajar('xlsx')}
      >
        Excel
      </Boton>
      <Boton
        variante="secondary"
        icono={VscFilePdf}
        cargando={bajando === 'pdf'}
        disabled={!modelo.filas.length || bajando !== null}
        onClick={() => void bajar('pdf')}
      >
        PDF
      </Boton>
    </div>
  );
};

export const PanelReportes: React.FC<Props> = ({
  tipos,
  tipo,
  onTipo,
  vistas,
  vista,
  onVista,
  periodo,
  filtros,
  extras,
  extrasAyuda,
  q,
  onQ,
  modelo,
  cargando,
  onFila,
  acciones,
  onLimpiar,
  aviso,
  children,
}) => {
  const hayFiltros = !!q.trim() || filtros.some((f) => valores(f.valor).length > 0);

  const columnas: Columna<FilaReporte>[] = modelo.columnas.map((c, i) => ({
    titulo: c.titulo,
    derecha: esNumerica(c.tipo),
    ocultarMovil: c.ocultarMovil,
    render: (f) => {
      const t = textoCelda(f.celdas[i], c.tipo);
      if (c.tonos && t) return <Insignia tono={c.tonos[t] ?? 'neutro'}>{t}</Insignia>;
      return (
        <span
          className={`${f.anulada ? 'line-through' : ''} ${c.lineas ? 'block min-w-[12rem] whitespace-pre-line text-xs leading-5' : ''}`}
        >
          {t || '—'}
        </span>
      );
    },
  }));
  const totales = modelo.totales?.map((t, i) =>
    t === null ? '' : <b key={i}>{textoCelda(t, modelo.columnas[i].tipo)}</b>,
  );

  return (
    <div className="space-y-5">
      {tipos.length > 1 && (
        <section aria-label="Reporte" className="space-y-2">
          <h2 className="text-[11px] font-bold uppercase tracking-wider text-body-color dark:text-body-color-dark">
            1 · Qué reporte
          </h2>
          <div
            className="flex gap-2 overflow-x-auto pb-1 sm:grid sm:overflow-visible sm:[grid-template-columns:var(--cols)]"
            style={
              {
                '--cols': `repeat(${tipos.length <= 4 ? tipos.length : tipos.length <= 6 ? 3 : 4}, minmax(0, 1fr))`,
              } as React.CSSProperties
            }
            role="tablist"
            aria-label="Reporte"
          >
            {tipos.map((r) => {
              const I = r.icono;
              const activo = r.clave === tipo;
              return (
                <button
                  key={r.clave}
                  type="button"
                  role="tab"
                  aria-selected={activo}
                  onClick={() => onTipo(r.clave)}
                  className={`ctl flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-2xl border p-3 text-left text-sm font-bold transition-colors sm:whitespace-normal ${activo ? 'border-primary bg-primary text-white shadow-md' : 'border-stroke bg-white text-black hover:border-primary/50 dark:border-stroke-dark dark:bg-dark dark:text-white'}`}
                >
                  <I className="h-5 w-5 shrink-0" aria-hidden="true" />
                  {r.titulo}
                </button>
              );
            })}
          </div>
        </section>
      )}

      <section aria-label="Filtros" className="tarjeta space-y-4 p-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0 space-y-1.5">
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-body-color dark:text-body-color-dark">
              {tipos.length > 1 ? '2 · De cuándo' : 'De cuándo'}
            </h2>
            {periodo ? (
              <BarraPeriodo control={periodo} />
            ) : (
              <p className="text-xs font-bold text-black dark:text-white">Datos de hoy</p>
            )}
          </div>
          {vistas && vistas.length > 1 && onVista && (
            <div className="space-y-1.5">
              <h2 className="text-[11px] font-bold uppercase tracking-wider text-body-color dark:text-body-color-dark">
                Vista
              </h2>
              <SegmentedSwitch<string>
                aria-label="Vista"
                value={vista || vistas[0].valor}
                onChange={onVista}
                options={vistas.map((v) => ({ value: v.valor, label: v.texto }))}
              />
            </div>
          )}
        </div>

        <div className="space-y-1.5 border-t border-stroke pt-4 dark:border-stroke-dark">
          <h2 className="text-[11px] font-bold uppercase tracking-wider text-body-color dark:text-body-color-dark">
            {tipos.length > 1 ? '3 · Qué mostrar' : 'Qué mostrar'}
          </h2>
          <div className="grid grid-cols-2 items-end gap-3 sm:flex sm:flex-wrap">
            {filtros.map((f) => (
              <SelectorMultiple
                key={f.clave}
                etiqueta={f.etiqueta}
                todos={f.todos}
                opciones={f.opciones}
                unica={f.unica}
                valor={valores(f.valor)}
                onChange={(v) => f.onChange(unirValores(v))}
              />
            ))}
            <label className="relative col-span-2 block sm:min-w-[12rem] sm:flex-1">
              <span className="mb-1 block text-[11px] font-bold text-body-color dark:text-body-color-dark">Buscar</span>
              <VscSearch
                className="pointer-events-none absolute bottom-[0.6rem] left-3 h-4 w-4 text-body-color"
                aria-hidden="true"
              />
              <input
                type="search"
                value={q}
                onChange={(e) => onQ(e.target.value)}
                placeholder="Texto en cualquier columna…"
                className="campo campo-sm pl-9"
              />
            </label>
            {hayFiltros && (
              <Boton
                variante="soft"
                tamano="sm"
                icono={VscClearAll}
                onClick={onLimpiar}
                className="col-span-2 h-9 sm:col-span-1"
              >
                Quitar filtros
              </Boton>
            )}
          </div>
        </div>

        {extras && extras.length > 0 && (
          <div className="space-y-1.5 border-t border-stroke pt-4 dark:border-stroke-dark">
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-body-color dark:text-body-color-dark">
              Agregar al reporte
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              {extras.map((x) => (
                <Chip
                  key={x.clave}
                  activo={x.activo}
                  icono={x.activo ? VscCheck : VscAdd}
                  onClick={() => x.onChange(!x.activo)}
                >
                  {x.etiqueta}
                </Chip>
              ))}
            </div>
            {extrasAyuda && <p className="text-[11px] text-body-color dark:text-body-color-dark">{extrasAyuda}</p>}
          </div>
        )}
      </section>

      {aviso}

      {modelo.resumen.length > 0 && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {modelo.resumen.slice(0, 4).map((r) => (
            <div key={r.etiqueta} className="tarjeta p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-body-color dark:text-body-color-dark">
                {r.etiqueta}
              </p>
              <p className="font-titulo text-2xl font-bold text-black dark:text-white">{r.valor}</p>
            </div>
          ))}
        </div>
      )}

      <TablaDatos<FilaReporte>
        filas={modelo.filas}
        columnas={columnas}
        clave={(f) => f.id}
        cargando={cargando}
        nombre="filas"
        porPagina={25}
        compacta
        vacio="No hay datos con estos filtros en el período elegido."
        iconoVacio={VscGraph}
        claseFila={(f) => (f.anulada ? 'opacity-50' : '')}
        totales={totales}
        onFila={onFila}
        acciones={acciones}
        tituloAcciones=""
      />
      {children}
    </div>
  );
};
