import React from 'react';
import { VscCloudDownload, VscEye, VscFilePdf, VscTrash } from 'react-icons/vsc';
import { formatFecha } from '../../../utils/fecha';
import { tamanoLegible } from './types';
import type { DocumentoVehiculo } from './types';

interface Props {
  doc: Pick<DocumentoVehiculo, 'nombre' | 'tamano_bytes' | 'created_at' | 'subido_por'>;
  /** Reemplaza la línea de tamaño y fecha */
  subtitulo?: string;
  insignia?: React.ReactNode;
  onVer: () => void;
  onDescargar: () => void;
  onEliminar?: () => void;
}

/** Un documento: nombre, tamaño y acciones (ver, descargar, eliminar) */
export const TarjetaDocumento: React.FC<Props> = ({ doc, subtitulo, insignia, onVer, onDescargar, onEliminar }) => (
  <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-gray-200 p-3.5 dark:border-gray-800">
    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary dark:bg-white/10 dark:text-white/80">
      <VscFilePdf className="h-6 w-6" />
    </span>
    <button type="button" onClick={onVer} className="min-w-0 flex-1 text-left">
      <p className="flex items-center gap-2 text-sm font-bold text-black dark:text-white">
        <span className="truncate">{doc.nombre}</span>
        {insignia}
      </p>
      <p className="text-[11px] text-body-color dark:text-body-color-dark">
        {subtitulo ?? `${tamanoLegible(doc.tamano_bytes)}${doc.created_at ? ` · ${formatFecha(doc.created_at)}` : ''}${doc.subido_por ? ` · ${doc.subido_por}` : ''}`}
      </p>
    </button>
    <div className="flex shrink-0 gap-1.5">
      <button type="button" onClick={onVer} className="btn btn-sm btn-secondary" aria-label={`Ver ${doc.nombre}`}>
        <VscEye className="h-4 w-4" />
        Ver
      </button>
      <button type="button" onClick={onDescargar} className="btn btn-sm btn-secondary" aria-label={`Descargar ${doc.nombre}`}>
        <VscCloudDownload className="h-4 w-4" />
      </button>
      {onEliminar && (
        <button type="button" onClick={onEliminar} className="btn btn-sm btn-secondary text-red-600" aria-label={`Eliminar ${doc.nombre}`}>
          <VscTrash className="h-4 w-4" />
        </button>
      )}
    </div>
  </div>
);
