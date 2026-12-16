import React, { useEffect, useState } from 'react';
import { VscClose, VscCloudDownload, VscLinkExternal } from 'react-icons/vsc';
import { SkeletonTimeline } from '../../ui/Skeleton';
import type { DocumentoVehiculo } from './types';
import { Boton, BotonIcono } from '../../ui/Boton';

interface Props {
  doc: DocumentoVehiculo | null;
  /** Pide el PDF (el modal lo muestra y libera la memoria al cerrar) */
  obtener: (d: DocumentoVehiculo) => Promise<Blob>;
  onDescargar: (d: DocumentoVehiculo) => void;
  onClose: () => void;
}

/** Vista previa del PDF dentro de la página, con botones para abrirlo en otra pestaña o descargarlo */
export const ModalVistaPrevia: React.FC<Props> = ({ doc, obtener, onDescargar, onClose }) => {
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!doc) return;
    let activo = true;
    let creada: string | null = null;
    setUrl(null);
    setError('');
    obtener(doc)
      .then((b) => {
        if (!activo) return;
        creada = URL.createObjectURL(b);
        setUrl(creada);
      })
      .catch((e) => activo && setError(e.message || 'No se pudo abrir el documento'));
    return () => {
      activo = false;
      if (creada) URL.revokeObjectURL(creada);
    };
  }, [doc]);

  useEffect(() => {
    if (!doc) return;
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [doc, onClose]);

  if (!doc) return null;
  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/70 p-3 font-fruitela backdrop-blur-xs sm:p-6" onMouseDown={onClose}>
      <div className="flex h-full max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-black/10 bg-white shadow-2xl dark:border-white/10 dark:bg-gray-dark" onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={doc.nombre}>
        <div className="flex items-center gap-2 border-b border-gray-200 bg-gray-50/50 px-5 py-3 dark:border-gray-800 dark:bg-white/5">
          <h3 className="min-w-0 flex-1 truncate text-base font-bold text-black dark:text-white">{doc.nombre}</h3>
          {url && (
            <a href={url} target="_blank" rel="noreferrer" className="btn btn-sm btn-secondary" aria-label="Abrir en otra pestaña">
              <VscLinkExternal className="h-4 w-4" />
              <span className="hidden sm:inline">Abrir</span>
            </a>
          )}
          <Boton type="button" onClick={() => onDescargar(doc)} variante="secondary" tamano="sm" aria-label="Descargar">
            <VscCloudDownload className="h-4 w-4" />
            <span className="hidden sm:inline">Descargar</span>
          </Boton>
          <BotonIcono type="button" onClick={onClose} etiqueta="Cerrar">
            <VscClose className="h-5 w-5" />
          </BotonIcono>
        </div>
        <div className="min-h-0 flex-1 bg-gray-100 dark:bg-black/30">
          {error ? (
            <p className="p-8 text-center text-sm font-semibold text-red-600">{error}</p>
          ) : url ? (
            <iframe src={url} title={doc.nombre} className="h-full w-full border-0" />
          ) : (
            <div className="p-6">
              <SkeletonTimeline items={3} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
