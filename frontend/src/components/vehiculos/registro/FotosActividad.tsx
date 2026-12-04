import React, { useRef, useState } from 'react';
import { VscClose, VscCloudUpload } from 'react-icons/vsc';
import { vehiculoService } from '../../../services/vehiculos/vehiculos.service';
import { useToast } from '../../../contexts/ToastContext';
import { MAX_FOTOS } from '../tipos';
import { CARPETAS_IMAGEN } from '../../../config';

export interface FotoItem {
  id: string;
  url: string;
}

interface Props {
  fotos: FotoItem[];
  onChange: (fotos: FotoItem[]) => void;
  /** Máximo de fotos (10 por actividad) */
  max?: number;
  etiqueta?: string;
  /** Carpeta de Cloudinary donde se suben (por defecto, fotos de actividad vehicular) */
  carpeta?: string;
}

/** Fotos de partes: hasta 10 imágenes que se suben al elegirlas */
export const FotosActividad: React.FC<Props> = ({ fotos, onChange, max = MAX_FOTOS, etiqueta = 'Fotos de partes', carpeta = CARPETAS_IMAGEN.ACTIVIDAD_VEHICULAR }) => {
  const input = useRef<HTMLInputElement>(null);
  const toast = useToast();
  const [subiendo, setSubiendo] = useState(0);
  const lleno = fotos.length + subiendo >= max;

  const agregar = async (archivos: File[]) => {
    const permitidos = archivos.slice(0, max - fotos.length);
    if (archivos.length > permitidos.length) toast.warning('Límite de fotos', `Solo se admiten ${max} fotos por actividad`);
    setSubiendo(permitidos.length);
    const nuevas: FotoItem[] = [];
    for (const f of permitidos) {
      try {
        nuevas.push({ id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, url: await vehiculoService.subirFoto(f, carpeta) });
      } catch (e: any) {
        toast.error('No se pudo subir la foto', e.message || f.name);
      }
    }
    setSubiendo(0);
    onChange([...fotos, ...nuevas]);
  };

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <p className="text-xs font-bold text-black dark:text-white">{etiqueta}</p>
        <span className="text-[11px] font-semibold text-body-color dark:text-body-color-dark">
          {fotos.length} / {max}
        </span>
      </div>
      <div className="flex flex-wrap gap-2.5">
        {fotos.map((f) => (
          <div key={f.id} className="group relative h-24 w-24 overflow-hidden rounded-xl border border-stroke dark:border-stroke-dark">
            <img src={f.url} alt="Foto de la actividad" className="h-full w-full object-cover" />
            <button
              type="button"
              onClick={() => onChange(fotos.filter((x) => x.id !== f.id))}
              aria-label="Quitar foto"
              className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/70 text-white opacity-0 transition-opacity focus:opacity-100 group-hover:opacity-100"
            >
              <VscClose className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
        {Array.from({ length: subiendo }).map((_, i) => (
          <div key={`s${i}`} className="h-24 w-24 animate-pulse rounded-xl bg-gray-200 dark:bg-white/10" />
        ))}
        {!lleno && (
          <button
            type="button"
            onClick={() => input.current?.click()}
            className="flex h-24 w-24 flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-stroke text-[11px] font-bold text-body-color transition-colors hover:border-primary hover:text-primary dark:border-stroke-dark dark:text-body-color-dark dark:hover:border-white dark:hover:text-white"
          >
            <VscCloudUpload className="h-6 w-6" />
            Agregar
          </button>
        )}
      </div>
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          const archivos = Array.from(e.target.files || []);
          if (archivos.length) agregar(archivos);
          e.target.value = '';
        }}
      />
    </div>
  );
};
