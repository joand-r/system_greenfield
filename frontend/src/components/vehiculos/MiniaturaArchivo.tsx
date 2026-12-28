import React, { useState } from 'react';
import { VscFilePdf } from 'react-icons/vsc';
import { esPdfUrl } from '../../utils/archivo';
import { VisorArchivo } from '../ui/VisorArchivo';

interface Props {
  url: string;
  alt: string;
  className?: string;
  claseImagen?: string;
  grupo?: string[];
}

export const MiniaturaArchivo: React.FC<Props> = ({
  url,
  alt,
  className = 'block h-24 w-24 overflow-hidden rounded-xl border border-stroke dark:border-stroke-dark',
  claseImagen = 'h-full w-full object-cover',
  grupo,
}) => {
  const [abierto, setAbierto] = useState(false);
  const urls = grupo && grupo.includes(url) ? grupo : [url];
  return (
    <>
      <button
        type="button"
        onClick={() => setAbierto(true)}
        className={`${className} cursor-pointer`}
        title={esPdfUrl(url) ? 'Ver el PDF' : 'Ver en grande'}
      >
        {esPdfUrl(url) ? (
          <span className="flex h-full min-h-[6rem] w-full flex-col items-center justify-center gap-1 bg-red-50 text-red-600 dark:bg-red-950/30 dark:text-red-400">
            <VscFilePdf className="h-8 w-8" />
            <span className="text-[10px] font-bold">PDF</span>
          </span>
        ) : (
          <img src={url} alt={alt} className={claseImagen} loading="lazy" />
        )}
      </button>
      {abierto && (
        <VisorArchivo
          archivos={urls.map((u) => ({ url: u, titulo: alt }))}
          inicial={urls.indexOf(url)}
          onClose={() => setAbierto(false)}
        />
      )}
    </>
  );
};
