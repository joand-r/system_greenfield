import React from 'react';
import { VscFilePdf } from 'react-icons/vsc';
import { TarjetaDocumento } from './TarjetaDocumento';
import type { DocumentoVehiculo } from './types';

interface Props {
  documentos: DocumentoVehiculo[];
  onVer: (d: DocumentoVehiculo) => void;
  onDescargar: (d: DocumentoVehiculo) => void;
  onEliminar?: (d: DocumentoVehiculo) => void;
}

export const ListaDocumentos: React.FC<Props> = ({ documentos, onVer, onDescargar, onEliminar }) =>
  documentos.length === 0 ? (
    <div className="flex min-h-[160px] flex-col items-center justify-center gap-2 text-center text-black/50 dark:text-white/40">
      <VscFilePdf className="h-8 w-8" />
      <p className="text-sm font-semibold">Este vehículo todavía no tiene documentos</p>
    </div>
  ) : (
    <div className="space-y-3">
      {documentos.map((d) => (
        <TarjetaDocumento
          key={String(d.id)}
          doc={d}
          onVer={() => onVer(d)}
          onDescargar={() => onDescargar(d)}
          onEliminar={onEliminar && (() => onEliminar(d))}
        />
      ))}
    </div>
  );
