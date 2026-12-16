import React from 'react';
import { VscCloudDownload, VscEye, VscFilePdf, VscTrash } from 'react-icons/vsc';
import { formatFecha } from '../../../utils/fecha';
import { tamanoLegible } from './types';
import type { DocumentoVehiculo } from './types';
import { Boton } from '../../ui/Boton';
import { BotonTarjeta } from '../../ui/Controles';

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
    <BotonTarjeta variante="plano" className="min-w-0 flex-1" type="button" onClick={onVer}>
      <p className="flex items-center gap-2 text-sm font-bold text-black dark:text-white">
        <span className="truncate">{doc.nombre}</span>
        {insignia}
      </p>
      <p className="text-[11px] text-body-color dark:text-body-color-dark">
        {subtitulo ?? `${tamanoLegible(doc.tamano_bytes)}${doc.created_at ? ` · ${formatFecha(doc.created_at)}` : ''}${doc.subido_por ? ` · ${doc.subido_por}` : ''}`}
      </p>
    </BotonTarjeta>
    <div className="flex shrink-0 gap-1.5">
      <Boton type="button" onClick={onVer} variante="secondary" tamano="sm" aria-label={`Ver ${doc.nombre}`}>
        <VscEye className="h-4 w-4" />
        Ver
      </Boton>
      <Boton type="button" onClick={onDescargar} variante="secondary" tamano="sm" aria-label={`Descargar ${doc.nombre}`}>
        <VscCloudDownload className="h-4 w-4" />
      </Boton>
      {onEliminar && (
        <Boton type="button" onClick={onEliminar} variante="secondary" tamano="sm" className="text-red-600" aria-label={`Eliminar ${doc.nombre}`}>
          <VscTrash className="h-4 w-4" />
        </Boton>
      )}
    </div>
  </div>
);
