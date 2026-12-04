import React, { useState } from 'react';
import {
  Linea,
  HistorialLinea,
  HistorialLineaResponse,
} from '../../../services/telefonia/linea.service';
import { VscHistory, VscClose, VscDeviceMobile, VscAccount, VscFile } from 'react-icons/vsc';
import { HistorialTimeline, eventoLineaToItem } from '../../historial';
import { SkeletonTimeline } from '../../ui/Skeleton';

interface ModalHistorialLineaProps {
  isOpen: boolean;
  linea: Linea | null;
  historialList: HistorialLinea[];
  historialDetalle?: HistorialLineaResponse | null;
  cargandoHistorial: boolean;
  tabHistorial?: 'linea' | 'celular';
  setTabHistorial?: (tab: 'linea' | 'celular') => void;
  onClose: () => void;
}

export const ModalHistorialLinea: React.FC<ModalHistorialLineaProps> = ({
  isOpen,
  linea,
  historialList,
  cargandoHistorial,
  onClose,
}) => {
  const [filtroTipo, setFiltroTipo] = useState<string>('TODOS');

  if (!isOpen || !linea) return null;

  const totalCambiosEquipo = historialList.filter(
    (h) =>
      h.tipo_evento === 'CAMBIO_EQUIPO' ||
      (h.activo_nuevo_codigo &&
        h.activo_anterior_codigo &&
        h.activo_nuevo_codigo !== h.activo_anterior_codigo)
  ).length;

  const totalTransferencias = historialList.filter(
    (h) => h.tipo_evento === 'TRANSFERENCIA' || h.tipo_evento === 'ASIGNACION'
  ).length;

  const totalPlanes = historialList.filter(
    (h) => h.tipo_evento === 'CAMBIO_PLAN'
  ).length;

  const eventosFiltrados = historialList.filter((item) => {
    if (filtroTipo === 'TODOS') return true;
    if (filtroTipo === 'CAMBIO_EQUIPO') {
      return (
        item.tipo_evento === 'CAMBIO_EQUIPO' ||
        (item.activo_nuevo_codigo &&
          item.activo_anterior_codigo &&
          item.activo_nuevo_codigo !== item.activo_anterior_codigo)
      );
    }
    if (filtroTipo === 'TRANSFERENCIA') {
      return item.tipo_evento === 'TRANSFERENCIA' || item.tipo_evento === 'ASIGNACION';
    }
    if (filtroTipo === 'CAMBIO_PLAN') {
      return item.tipo_evento === 'CAMBIO_PLAN';
    }
    return true;
  });

  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto font-fruitela">
      <div className="relative w-full max-w-2xl max-h-[90vh] flex flex-col rounded-3xl bg-white dark:bg-gray-dark border border-black/10 dark:border-white/10 shadow-2xl overflow-hidden my-auto animate-scaleIn">
        {/* Header Fijo */}
        <div className="flex items-center justify-between border-b border-gray-200 dark:border-gray-700 px-6 py-4 shrink-0 bg-gray-50/50 dark:bg-white/5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary shrink-0">
              <VscHistory className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-black dark:text-white font-mono">
                  Historial de Línea #{linea.numero}
                </h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                  {historialList.length} eventos
                </span>
              </div>
              <p className="text-xs text-body-color dark:text-gray-400 mt-0.5">
                Trazabilidad de cambios de equipos, personal y planes tarifarios
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 cursor-pointer p-1.5 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 transition-all"
            title="Cerrar modal"
          >
            <VscClose className="h-5 w-5" />
          </button>
        </div>

        {/* Content con Scroll Suave */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4 text-xs custom-scrollbar">
          {cargandoHistorial ? (
            <SkeletonTimeline items={4} />
          ) : (
            <>
              {/* Filtros de eventos */}
              {historialList.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pb-2 border-b border-black/5 dark:border-white/5">
                  <span className="text-[10px] font-bold text-gray-400 uppercase mr-1">
                    Filtrar:
                  </span>
                  <button
                    type="button"
                    onClick={() => setFiltroTipo('TODOS')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      filtroTipo === 'TODOS'
                        ? 'bg-black/80 dark:bg-white/90 text-white dark:text-black shadow-sm'
                        : 'bg-black/5 dark:bg-white/5 text-gray-600 dark:text-gray-300 hover:bg-black/10'
                    }`}
                  >
                    Todos ({historialList.length})
                  </button>

                  <button
                    type="button"
                    onClick={() => setFiltroTipo('CAMBIO_EQUIPO')}
                    className={`flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      filtroTipo === 'CAMBIO_EQUIPO'
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'bg-indigo-50 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-400 hover:bg-indigo-100'
                    }`}
                  >
                    <VscDeviceMobile className="w-3.5 h-3.5" />
                    Cambios de Equipo ({totalCambiosEquipo})
                  </button>

                  <button
                    type="button"
                    onClick={() => setFiltroTipo('TRANSFERENCIA')}
                    className={`flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      filtroTipo === 'TRANSFERENCIA'
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-400 hover:bg-blue-100'
                    }`}
                  >
                    <VscAccount className="w-3.5 h-3.5" />
                    Personal ({totalTransferencias})
                  </button>

                  <button
                    type="button"
                    onClick={() => setFiltroTipo('CAMBIO_PLAN')}
                    className={`flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      filtroTipo === 'CAMBIO_PLAN'
                        ? 'bg-purple-600 text-white shadow-sm'
                        : 'bg-purple-50 dark:bg-purple-950/30 text-purple-700 dark:text-purple-400 hover:bg-purple-100'
                    }`}
                  >
                    <VscFile className="w-3.5 h-3.5" />
                    Planes ({totalPlanes})
                  </button>
                </div>
              )}

              {/* Línea de tiempo de eventos */}
              <HistorialTimeline
                items={eventosFiltrados.map(eventoLineaToItem)}
                vacio="No se encontraron eventos para el filtro seleccionado."
              />
            </>
          )}
        </div>

        {/* Footer Fijo */}
        <div className="flex justify-end px-6 py-4 border-t border-gray-200 dark:border-gray-700 shrink-0 bg-gray-50/50 dark:bg-white/5">
          <button
            type="button"
            onClick={onClose}
            className="btn btn-md btn-primary"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};
