import React from 'react';
import { VscFilePdf } from 'react-icons/vsc';
import { esPdfUrl } from '../../utils/archivo';

interface Props {
  url: string;
  alt: string;
  /** Clases del contenedor (tamaño y bordes) */
  className?: string;
  /** Clases de la imagen (por defecto, rellena el recuadro) */
  claseImagen?: string;
}

/** Un archivo subido: si es una foto se ve la foto; si es un PDF, un recuadro con su ícono. Ambos abren el archivo en otra pestaña. */
export const MiniaturaArchivo: React.FC<Props> = ({ url, alt, className = 'block h-24 w-24 overflow-hidden rounded-xl border border-stroke dark:border-stroke-dark', claseImagen = 'h-full w-full object-cover' }) => (
  <a href={url} target="_blank" rel="noreferrer" className={className} title={esPdfUrl(url) ? 'Abrir el PDF' : undefined}>
    {esPdfUrl(url) ? (
      <span className="flex h-full min-h-[6rem] w-full flex-col items-center justify-center gap-1 bg-red-50 text-red-600 dark:bg-red-950/30 dark:text-red-400">
        <VscFilePdf className="h-8 w-8" />
        <span className="text-[10px] font-bold">PDF</span>
      </span>
    ) : (
      <img src={url} alt={alt} className={claseImagen} loading="lazy" />
    )}
  </a>
);
