import React, { useMemo, useState } from 'react';
import { VscCalendar, VscFilePdf, VscPackage, VscTable, VscTools } from 'react-icons/vsc';
import { LiaGasPumpSolid, LiaTractorSolid } from 'react-icons/lia';
import type { IconType } from 'react-icons';
import { Boton } from '../../ui/Boton';
import { ModalBase } from '../../ui/ModalBase';
import { useToast } from '../../../contexts/ToastContext';
import { descargarExcelReporte, descargarPdfReporte } from '../../reportes/exportar';
import { cant } from '../dominio/format';
import { fechaDMA } from '../../reportes/modelo';
import type { P } from './comun';
import { TEXTO_EVENTO, historialEquipo, reporteHistorialEquipo, type EventoEquipo } from './equiposLotes';
import type { FiltrosReporte } from './tipos';

type Tipo = EventoEquipo['tipo'];

const ESTILO: Record<Tipo, { icono: IconType; clase: string }> = {
  consumible: { icono: VscPackage, clase: 'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400' },
  combustible: { icono: LiaGasPumpSolid, clase: 'bg-sky-100 text-sky-700 dark:bg-sky-950/50 dark:text-sky-400' },
  mantenimiento: {
    icono: VscTools,
    clase: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400',
  },
  uso: { icono: LiaTractorSolid, clase: 'bg-gray-200 text-gray-700 dark:bg-white/10 dark:text-gray-300' },
};
const ORDEN: Tipo[] = ['consumible', 'combustible', 'mantenimiento', 'uso'];

const bs = (n: number) => `Bs ${n.toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

interface Props {
  p: P;
  filtros: FiltrosReporte;
  equipoId: number | null;
  onClose: () => void;
}

export const LineaTiempoReporte: React.FC<Props> = ({ p, filtros, equipoId, onClose }) => {
  const toast = useToast();
  const [tipo, setTipo] = useState<Tipo | ''>('');
  const [bajando, setBajando] = useState<'xlsx' | 'pdf' | null>(null);
  const equipo = p.e.equipos.find((q) => q.id === equipoId);
  const todo = useMemo(() => (equipoId == null ? [] : historialEquipo(p, filtros, equipoId)), [p.e, equipoId]);
  const lista = tipo ? todo.filter((e) => e.tipo === tipo) : todo;
  const cuenta = (t: Tipo) => todo.filter((e) => e.tipo === t).length;
  const bajar = async (formato: 'xlsx' | 'pdf') => {
    if (equipoId == null) return;
    setBajando(formato);
    try {
      const m = reporteHistorialEquipo(p, filtros, equipoId, tipo);
      if (formato === 'xlsx') await descargarExcelReporte(m);
      else await descargarPdfReporte(m);
    } catch {
      toast.error('No se pudo crear el archivo', 'Vuelve a intentarlo.');
    } finally {
      setBajando(null);
    }
  };
  const cerrar = () => {
    setTipo('');
    onClose();
  };

  return (
    <ModalBase
      isOpen={equipoId != null}
      titulo={equipo ? `${equipo.codigo} · ${equipo.nombre}` : 'Equipo'}
      subtitulo="Historial"
      icono={LiaTractorSolid}
      ancho="lg"
      onClose={cerrar}
      pie={
        <>
          <Boton
            variante="secondary"
            icono={VscTable}
            cargando={bajando === 'xlsx'}
            disabled={!lista.length || bajando !== null}
            onClick={() => void bajar('xlsx')}
          >
            Excel
          </Boton>
          <Boton
            icono={VscFilePdf}
            cargando={bajando === 'pdf'}
            disabled={!lista.length || bajando !== null}
            onClick={() => void bajar('pdf')}
          >
            PDF
          </Boton>
        </>
      }
    >
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Concepto">
        <button
          type="button"
          onClick={() => setTipo('')}
          className={`rounded-full px-3 py-1 text-[11px] font-bold transition-colors ${tipo === '' ? 'bg-primary text-white dark:bg-white dark:text-primary' : 'bg-gray-100 text-black hover:bg-gray-200 dark:bg-white/10 dark:text-white'}`}
        >
          Todo · {todo.length}
        </button>
        {ORDEN.filter((t) => cuenta(t) > 0).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTipo(tipo === t ? '' : t)}
            className={`rounded-full px-3 py-1 text-[11px] font-bold transition-colors ${tipo === t ? 'bg-primary text-white dark:bg-white dark:text-primary' : 'bg-gray-100 text-black hover:bg-gray-200 dark:bg-white/10 dark:text-white'}`}
          >
            {TEXTO_EVENTO[t]} · {cuenta(t)}
          </button>
        ))}
      </div>

      {lista.length === 0 ? (
        <p className="py-10 text-center text-sm font-semibold text-body-color dark:text-body-color-dark">
          Todavía no hay nada registrado para este equipo.
        </p>
      ) : (
        <ol className="relative max-h-[60vh] space-y-0 overflow-y-auto pr-1">
          {lista.map((e, i) => {
            const { icono: I, clase } = ESTILO[e.tipo];
            const datos = [
              e.cantidad != null && e.cantidad > 0 ? `${cant(e.cantidad)} ${e.unidad}`.trim() : '',
              e.lote,
              e.labor,
              e.quien,
            ].filter(Boolean);
            return (
              <li key={e.id} className="relative flex gap-3 pb-5 last:pb-0">
                {i < lista.length - 1 && (
                  <span aria-hidden className="absolute left-[15px] top-9 bottom-0 w-px bg-stroke dark:bg-white/15" />
                )}
                <span
                  className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${clase}`}
                >
                  <I className="h-4 w-4" aria-hidden />
                </span>
                <div className="min-w-0 flex-1 pt-0.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <p className="text-sm font-bold text-black dark:text-white">{TEXTO_EVENTO[e.tipo]}</p>
                    <p className="flex items-center gap-1 text-[11px] font-semibold text-body-color dark:text-body-color-dark">
                      <VscCalendar className="h-3 w-3" aria-hidden />
                      {fechaDMA(e.fecha)}
                    </p>
                  </div>
                  <p className="mt-0.5 text-xs font-semibold leading-5 text-black dark:text-white">{e.titulo}</p>
                  {e.nota && <p className="text-xs leading-5 text-body-color dark:text-body-color-dark">{e.nota}</p>}
                  {(datos.length > 0 || (p.puede.costos && e.valor > 0)) && (
                    <p className="mt-1 text-[11px] font-semibold text-body-color dark:text-body-color-dark">
                      {datos.join(' · ')}
                      {p.puede.costos && e.valor > 0 && (
                        <span className="ml-1 font-bold text-black dark:text-white">
                          {datos.length ? '· ' : ''}
                          {bs(e.valor)}
                        </span>
                      )}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </ModalBase>
  );
};
