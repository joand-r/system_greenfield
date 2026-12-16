import React, { useRef } from 'react';
import { VscCloudUpload, VscTrash } from 'react-icons/vsc';
import { Boton } from '../ui/Boton';
import { BotonLibre } from '../ui/Controles';

const MAX_MB = 25;

interface Props {
  /** Foto actual (URL o data URL) */
  value: string | null;
  onChange: (v: string | null) => void;
  onError?: (mensaje: string) => void;
}

/**
 * Foto pequeña de un registro (ítem, equipo...). Por ahora la deja como imagen local;
 * al conectar el servidor se sube a Cloudinary con uploadService.uploadImage y se guarda la URL.
 */
export const FotoCampo: React.FC<Props> = ({ value, onChange, onError }) => {
  const input = useRef<HTMLInputElement>(null);

  const elegir = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    if (!f.type.startsWith('image/')) return onError?.('El archivo debe ser una imagen (PNG o JPG)');
    if (f.size > MAX_MB * 1024 * 1024) return onError?.(`La imagen pesa más de ${MAX_MB} MB`);
    try {
      // Se reduce en el navegador (máx. 1200 px y 4 MB): una foto de celular de 10 MB queda en cientos de KB
      const { compressImage } = await import('../../utils/image');
      onChange(await compressImage(f, 1200, 1200, 0.75));
    } catch (err: any) {
      onError?.(err.message || 'No se pudo leer la imagen');
    }
  };

  return (
    <div className="flex items-center gap-3">
      {value ? (
        <img src={value} alt="Foto del ítem" className="h-20 w-20 shrink-0 rounded-2xl border border-black/10 object-cover dark:border-white/10" />
      ) : (
        <BotonLibre
          type="button"
          onClick={() => input.current?.click()}
          aria-label="Elegir foto"
          className="flex h-20 w-20 shrink-0 cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-gray-300 bg-gray-50/50 text-gray-400 transition-colors hover:bg-gray-100/50 dark:border-gray-700 dark:bg-gray-800/40"
        >
          <VscCloudUpload className="h-6 w-6" />
        </BotonLibre>
      )}
      <div className="space-y-1.5">
        <div className="flex gap-2">
          <Boton type="button" onClick={() => input.current?.click()} variante="soft" tamano="sm">
            {value ? 'Cambiar foto' : 'Elegir foto'}
          </Boton>
          {value && (
            <Boton type="button" onClick={() => onChange(null)} variante="secondary" tamano="sm" aria-label="Quitar foto">
              <VscTrash className="h-4 w-4" /> Quitar
            </Boton>
          )}
        </div>
        <p className="text-[11px] text-body-color dark:text-body-color-dark">PNG o JPG, hasta {MAX_MB} MB (se reduce sola). Es opcional.</p>
      </div>
      <input ref={input} type="file" accept="image/*" onChange={elegir} className="hidden" />
    </div>
  );
};
