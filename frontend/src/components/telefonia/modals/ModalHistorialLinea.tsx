import React, { useState } from 'react';
import {
  Linea,
  HistorialLinea,
  HistorialLineaResponse,
} from '../../../services/telefonia/linea.service';
import { VscHistory, VscClose, VscDeviceMobile, VscAccount, VscFile } from 'react-icons/vsc';
import { HistorialTimeline, eventoLineaToItem } from '../../historial';
import { SkeletonTimeline } from '../../ui/Skeleton';
import { Boton, BotonIcono } from '../../ui/Boton';
import { Chip } from '../../ui/Controles';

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

          <BotonIcono
            type="button"
            onClick={onClose}
            etiqueta="Cerrar modal"
          >
            <VscClose className="h-5 w-5" />
          </BotonIcono>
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
                  <Chip tono="neutro" tamano="sm" activo={filtroTipo === 'TODOS'} className="rounded-lg"
                    type="button"
                    onClick={() => setFiltroTipo('TODOS')}
                  >
                    Todos ({historialList.length})
                  </Chip>

                  <Chip tono="indigo" tamano="sm" activo={filtroTipo === 'CAMBIO_EQUIPO'} className="rounded-lg"
                    type="button"
                    onClick={() => setFiltroTipo('CAMBIO_EQUIPO')}
                  >
                    <VscDeviceMobile className="w-3.5 h-3.5" />
                    Cambios de Equipo ({totalCambiosEquipo})
                  </Chip>

                  <Chip tono="azul" tamano="sm" activo={filtroTipo === 'TRANSFERENCIA'} className="rounded-lg"
                    type="button"
                    onClick={() => setFiltroTipo('TRANSFERENCIA')}
                  >
                    <VscAccount className="w-3.5 h-3.5" />
                    Personal ({totalTransferencias})
                  </Chip>

                  <Chip tono="violeta" tamano="sm" activo={filtroTipo === 'CAMBIO_PLAN'} className="rounded-lg"
                    type="button"
                    onClick={() => setFiltroTipo('CAMBIO_PLAN')}
                  >
                    <VscFile className="w-3.5 h-3.5" />
                    Planes ({totalPlanes})
                  </Chip>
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
          <Boton
            type="button"
            onClick={onClose}
          >
            Cerrar
          </Boton>
        </div>
      </div>
    </div>
  );
};
