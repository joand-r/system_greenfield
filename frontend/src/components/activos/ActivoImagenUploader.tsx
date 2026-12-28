import React from 'react';
import { VscCloudUpload, VscTrash, VscLoading } from 'react-icons/vsc';
import { BotonIcono } from '../ui/Boton';

interface ActivoImagenUploaderProps {
  imagenPreview: string;
  subiendoImagen: boolean;
  onImagenChange: (e: React.ChangeEvent<HTMLInputElement>) => Promise<void>;
  onEliminarImagen: () => void;
}

export const ActivoImagenUploader: React.FC<ActivoImagenUploaderProps> = ({
  imagenPreview,
  subiendoImagen,
  onImagenChange,
  onEliminarImagen,
}) => {
  return (
    <div className="md:col-span-2 font-fruitela">
      <label htmlFor="imagen" className="mb-1.5 block text-xs font-bold text-dark dark:text-white">
        Imagen del Activo
      </label>

      {!imagenPreview ? (
        <div className="flex flex-col items-center justify-center w-full">
          <label
            htmlFor="imagen-upload"
            className="flex flex-col items-center justify-center w-full h-48 border-2 border-gray-300 border-dashed rounded-2xl cursor-pointer bg-gray-50/50 dark:bg-gray-800/40 hover:bg-gray-100/50 dark:hover:bg-gray-700/40 dark:border-gray-700 transition-colors"
          >
            <div className="flex flex-col items-center justify-center pt-5 pb-6">
              {subiendoImagen ? (
                <>
                  <VscLoading className="w-10 h-10 mb-3 text-primary animate-spin" />
                  <p className="text-sm font-semibold text-gray-500 dark:text-gray-400">Subiendo imagen...</p>
                </>
              ) : (
                <>
                  <VscCloudUpload className="w-10 h-10 mb-3 text-gray-500" />
                  <p className="mb-2 text-sm text-gray-600 dark:text-gray-300">
                    <span className="font-bold text-primary">Click para subir</span> o arrastra la imagen
                  </p>
                  <p className="text-xs text-gray-500">PNG o JPG hasta 25 MB (se reduce sola antes de subir)</p>
                </>
              )}
            </div>
            <input
              id="imagen-upload"
              type="file"
              accept="image/*"
              onChange={onImagenChange}
              disabled={subiendoImagen}
              className="hidden"
            />
          </label>
        </div>
      ) : (
        <div className="relative">
          <img
            src={imagenPreview}
            alt="Preview"
            className="w-full h-64 object-cover rounded-2xl border border-black/10 dark:border-white/10"
          />
          {subiendoImagen && (
            <div className="absolute inset-0 flex flex-col items-center justify-center rounded-2xl bg-black/50 text-white">
              <VscLoading className="w-10 h-10 mb-2 animate-spin" />
              <p className="text-sm font-semibold">Subiendo imagen...</p>
            </div>
          )}
          <BotonIcono
            etiqueta="Eliminar imagen"
            tono="peligroSolido"
            redondo
            className="absolute right-3 top-3 p-2 disabled:hidden"
            type="button"
            onClick={onEliminarImagen}
            disabled={subiendoImagen}
          >
            <VscTrash className="w-5 h-5" />
          </BotonIcono>
          <div
            className={`mt-2 text-xs font-semibold ${subiendoImagen ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'}`}
          >
            {subiendoImagen ? 'Subiendo… espera antes de guardar' : '✓ Imagen subida correctamente'}
          </div>
        </div>
      )}
    </div>
  );
};
