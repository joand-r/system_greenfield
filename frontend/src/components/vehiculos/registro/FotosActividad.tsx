import React, { useRef, useState } from 'react';
import { VscClose, VscCloudUpload, VscFilePdf } from 'react-icons/vsc';
import { vehiculoService } from '../../../services/vehiculos/vehiculos.service';
import { useToast } from '../../../contexts/ToastContext';
import { MAX_FOTOS } from '../tipos';
import { CARPETAS_IMAGEN } from '../../../config';
import { ACEPTA_FOTO_O_PDF, esImagenPermitida, esPdfArchivo, esPdfUrl } from '../../../utils/archivo';
import { BotonIcono } from '../../ui/Boton';
import { BotonLibre } from '../../ui/Controles';
import { VisorArchivo } from '../../ui/VisorArchivo';
import { comoErrorApp } from '../../../utils/errores';

export interface FotoItem {
  id: string;
  url: string;
  ref?: string;
}

export type SubidaArchivo = (archivo: File) => Promise<{ url: string; ref?: string }>;

interface Props {
  fotos: FotoItem[];
  onChange: (fotos: FotoItem[]) => void;
  max?: number;
  etiqueta?: string;
  carpeta?: string;
  subir?: SubidaArchivo;
}

export const FotosActividad: React.FC<Props> = ({
  fotos,
  onChange,
  max = MAX_FOTOS,
  etiqueta = 'Fotos de partes',
  carpeta = CARPETAS_IMAGEN.ACTIVIDAD_VEHICULAR,
  subir,
}) => {
  const input = useRef<HTMLInputElement>(null);
  const toast = useToast();
  const [subiendo, setSubiendo] = useState(0);
  const [visor, setVisor] = useState<number | null>(null);
  const lleno = fotos.length + subiendo >= max;

  const agregar = async (archivos: File[]) => {
    const validos = archivos.filter((f) => esPdfArchivo(f) || esImagenPermitida(f));
    if (validos.length < archivos.length)
      toast.warning('Archivo no permitido', 'Solo se aceptan archivos JPG, PNG o PDF');
    const permitidos = validos.slice(0, max - fotos.length);
    if (validos.length > permitidos.length)
      toast.warning('Límite de archivos', `Solo se admiten ${max} archivos por actividad`);
    setSubiendo(permitidos.length);
    const nuevas: FotoItem[] = [];
    for (const f of permitidos) {
      try {
        const subido = subir ? await subir(f) : { url: await vehiculoService.subirFoto(f, carpeta) };
        nuevas.push({ id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, ...subido });
      } catch (causa) {
        const e = comoErrorApp(causa);
        toast.error('No se pudo subir el archivo', e.message || f.name);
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
        {fotos.map((f, idx) => (
          <div
            key={f.id}
            className="group relative h-24 w-24 overflow-hidden rounded-xl border border-stroke dark:border-stroke-dark"
          >
            {esPdfUrl(f.url) ? (
              <button
                type="button"
                onClick={() => setVisor(idx)}
                title="Ver el PDF"
                className="flex h-full w-full cursor-pointer flex-col items-center justify-center gap-1 bg-red-50 text-red-600 dark:bg-red-950/30 dark:text-red-400"
              >
                <VscFilePdf className="h-8 w-8" />
                <span className="text-[10px] font-bold">PDF</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setVisor(idx)}
                title="Ver en grande"
                className="block h-full w-full cursor-pointer"
              >
                <img src={f.url} alt="Foto de la actividad" className="h-full w-full object-cover" />
              </button>
            )}
            <BotonIcono
              etiqueta="Quitar archivo"
              tono="oscuro"
              redondo
              tamano="sm"
              className="absolute right-1 top-1 h-6 w-6 p-0 opacity-0 focus:opacity-100 group-hover:opacity-100"
              type="button"
              onClick={() => onChange(fotos.filter((x) => x.id !== f.id))}
            >
              <VscClose className="h-3.5 w-3.5" />
            </BotonIcono>
          </div>
        ))}
        {Array.from({ length: subiendo }).map((_, i) => (
          <div key={`s${i}`} className="h-24 w-24 animate-pulse rounded-xl bg-gray-200 dark:bg-white/10" />
        ))}
        {!lleno && (
          <BotonLibre
            type="button"
            onClick={() => input.current?.click()}
            className="flex h-24 w-24 flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-stroke text-[11px] font-bold text-body-color transition-colors hover:border-primary hover:text-primary dark:border-stroke-dark dark:text-body-color-dark dark:hover:border-white dark:hover:text-white"
          >
            <VscCloudUpload className="h-6 w-6" />
            Agregar
          </BotonLibre>
        )}
      </div>
      <p className="mt-1.5 text-[10px] text-body-color dark:text-body-color-dark">Formatos: JPG, PNG o PDF.</p>
      {visor !== null && (
        <VisorArchivo
          archivos={fotos.map((f, n) => ({ url: f.url, titulo: `Archivo ${n + 1} de ${fotos.length}` }))}
          inicial={visor}
          onClose={() => setVisor(null)}
        />
      )}
      <input
        ref={input}
        type="file"
        accept={ACEPTA_FOTO_O_PDF}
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
