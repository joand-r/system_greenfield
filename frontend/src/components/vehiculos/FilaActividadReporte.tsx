import React from 'react';
import { VscCheck, VscClose } from 'react-icons/vsc';
import SearchableSelect from '../ui/SearchableSelect';
import type { ActividadDetalle } from './types';
import { esPdfUrl } from '../../utils/archivo';
import { BotonIcono } from '../ui/Boton';
import { BotonLibre } from '../ui/Controles';

interface Props {
  numero: number;
  opciones: { id: string; label: string; sublabel?: string }[];
  actividadId: string;
  /** Detalle ya cargado de la actividad elegida (con sus fotos) */
  detalle?: ActividadDetalle;
  cargando?: boolean;
  fotosElegidas: string[];
  onElegirActividad: (id: string) => void;
  onAlternarFoto: (url: string) => void;
  onQuitar?: () => void;
}

/** Una fila del reporte personalizado: elegir actividad y marcar las imágenes que irán en el PDF */
export const FilaActividadReporte: React.FC<Props> = ({ numero, opciones, actividadId, detalle, cargando, fotosElegidas, onElegirActividad, onAlternarFoto, onQuitar }) => {
  // Los PDF no se pueden incrustar como imagen en el reporte: solo se ofrecen las fotos
  const fotos = (detalle?.fotos || []).filter((f) => !esPdfUrl(f.url));
  return (
  <div className="rounded-2xl border border-gray-200 p-3 dark:border-gray-800">
    <div className="mb-2 flex items-center justify-between">
      <p className="text-[10px] font-bold uppercase text-gray-400">Actividad {numero}</p>
      {onQuitar && (
        <BotonIcono type="button" onClick={onQuitar} etiqueta="Quitar actividad" tamano="sm">
          <VscClose className="h-4 w-4" />
        </BotonIcono>
      )}
    </div>
    <SearchableSelect placeholder="Elige la actividad" value={actividadId} options={opciones} onChange={onElegirActividad} />

    {actividadId && (
      <div className="mt-3">
        {cargando && <p className="text-[11px] text-gray-400">Cargando fotos...</p>}
        {!cargando && detalle && fotos.length === 0 && <p className="text-[11px] text-gray-400">Esta actividad no tiene fotos; saldrá solo con sus datos.</p>}
        {!cargando && detalle && fotos.length > 0 && (
          <>
            <p className="mb-1.5 text-[11px] font-semibold text-gray-500 dark:text-gray-400">
              Elige las imágenes ({fotosElegidas.length} de {fotos.length})
            </p>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {fotos.map((f) => {
                const activa = fotosElegidas.includes(f.url);
                return (
                  <BotonLibre
                    key={String(f.id)}
                    type="button"
                    onClick={() => onAlternarFoto(f.url)}
                    aria-pressed={activa}
                    className={`relative aspect-square overflow-hidden rounded-xl border-2 transition ${activa ? 'border-primary' : 'border-transparent opacity-70 hover:opacity-100'}`}
                  >
                    <img src={f.url} alt="Foto de la actividad" className="h-full w-full object-cover" loading="lazy" />
                    {activa && (
                      <span className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-white">
                        <VscCheck className="h-3 w-3" />
                      </span>
                    )}
                  </BotonLibre>
                );
              })}
            </div>
          </>
        )}
      </div>
    )}
  </div>
  );
};
