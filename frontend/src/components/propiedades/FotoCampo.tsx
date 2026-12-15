import React, { useRef } from 'react';
import { VscCloudUpload, VscTrash } from 'react-icons/vsc';

const MAX_MB = 5;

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

  const elegir = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    if (!f.type.startsWith('image/')) return onError?.('El archivo debe ser una imagen (PNG o JPG)');
    if (f.size > MAX_MB * 1024 * 1024) return onError?.(`La imagen pesa más de ${MAX_MB} MB`);
    const lector = new FileReader();
    lector.onload = () => onChange(String(lector.result));
    lector.readAsDataURL(f);
  };

  return (
    <div className="flex items-center gap-3">
      {value ? (
        <img src={value} alt="Foto del ítem" className="h-20 w-20 shrink-0 rounded-2xl border border-black/10 object-cover dark:border-white/10" />
      ) : (
        <button
          type="button"
          onClick={() => input.current?.click()}
          aria-label="Elegir foto"
          className="flex h-20 w-20 shrink-0 cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-gray-300 bg-gray-50/50 text-gray-400 transition-colors hover:bg-gray-100/50 dark:border-gray-700 dark:bg-gray-800/40"
        >
          <VscCloudUpload className="h-6 w-6" />
        </button>
      )}
      <div className="space-y-1.5">
        <div className="flex gap-2">
          <button type="button" onClick={() => input.current?.click()} className="btn btn-sm btn-soft">
            {value ? 'Cambiar foto' : 'Elegir foto'}
          </button>
          {value && (
            <button type="button" onClick={() => onChange(null)} className="btn btn-sm btn-secondary" aria-label="Quitar foto">
              <VscTrash className="h-4 w-4" /> Quitar
            </button>
          )}
        </div>
        <p className="text-[11px] text-body-color dark:text-body-color-dark">PNG o JPG, hasta {MAX_MB} MB. Es opcional.</p>
      </div>
      <input ref={input} type="file" accept="image/*" onChange={elegir} className="hidden" />
    </div>
  );
};
