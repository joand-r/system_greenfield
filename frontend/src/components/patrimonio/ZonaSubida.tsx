import React from 'react';
import { VscClose, VscCloudUpload, VscFilePdf } from 'react-icons/vsc';
import { tamano, type Archivo } from './datos';

export const ZonaSubida: React.FC<{
  archivos: Archivo[];
  onSubir: () => void;
  onQuitar: (nombre: string) => void;
  texto?: string;
}> = ({ archivos, onSubir, onQuitar, texto = 'Arrastra el PDF aquí o toca para elegirlo' }) => (
  <div>
    <button
      type="button"
      onClick={onSubir}
      className="flex w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-stroke p-7 text-center transition-colors hover:border-primary hover:bg-primary/5 dark:border-stroke-dark dark:hover:border-emerald-400"
    >
      <VscCloudUpload className="h-9 w-9 text-primary dark:text-white" />
      <span className="text-sm font-bold text-black dark:text-white">{texto}</span>
      <span className="text-[11px] text-body-color dark:text-body-color-dark">
        En esta vista solo se agrega un archivo de ejemplo.
      </span>
    </button>
    {archivos.length > 0 && (
      <ul className="mt-3 space-y-2">
        {archivos.map((a) => (
          <li
            key={a.nombre}
            className="flex items-center gap-3 rounded-xl border border-stroke p-2.5 dark:border-stroke-dark"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-500/10 text-red-600 dark:text-red-400">
              <VscFilePdf className="h-4 w-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-xs font-bold text-black dark:text-white">{a.nombre}</span>
              <span className="text-[11px] text-body-color dark:text-body-color-dark">
                {a.formato} · {tamano(a.kb)}
              </span>
            </span>
            <button
              type="button"
              aria-label={`Quitar ${a.nombre}`}
              onClick={() => onQuitar(a.nombre)}
              className="rounded-lg p-1.5 text-body-color hover:bg-gray-light dark:hover:bg-white/10"
            >
              <VscClose className="h-4 w-4" />
            </button>
          </li>
        ))}
      </ul>
    )}
  </div>
);
