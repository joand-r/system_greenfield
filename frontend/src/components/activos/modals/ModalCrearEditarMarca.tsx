import React from "react";
import { Marca } from "@/services/activos/marca.service";
import { VscTag, VscClose } from "react-icons/vsc";

interface ModalCrearEditarMarcaProps {
  isOpen: boolean;
  modoEdicion: boolean;
  marca?: Marca | null;
  formData: { nombre: string; descripcion: string };
  setFormData: React.Dispatch<React.SetStateAction<{ nombre: string; descripcion: string }>>;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
  guardando?: boolean;
}

export const ModalCrearEditarMarca: React.FC<ModalCrearEditarMarcaProps> = ({
  isOpen,
  modoEdicion,
  marca,
  formData,
  setFormData,
  onSubmit,
  onClose,
  guardando = false,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto font-fruitela">
      <div className="relative w-full max-w-md rounded-3xl bg-white dark:bg-gray-dark shadow-2xl border border-black/10 dark:border-white/10 overflow-hidden my-auto">
        <div className="flex items-center justify-between border-b border-gray-200 dark:border-gray-800 px-6 py-4 shrink-0 bg-gray-50/50 dark:bg-white/5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary shrink-0">
              <VscTag className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-black dark:text-white leading-tight">
                {modoEdicion ? `Editar Marca ${marca ? `[#${marca.id}]` : ""}` : "Registrar Nueva Marca"}
              </h3>
              <p className="text-[11px] text-gray-500 dark:text-gray-400">
                {modoEdicion ? "Modifica los datos de la marca" : "Ingresa los datos para registrar la marca"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-1.5 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors cursor-pointer"
          >
            <VscClose className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={onSubmit}>
          <div className="p-6 space-y-4 text-xs">
            <div>
              <label className="block text-xs font-bold text-black dark:text-white mb-1.5">
                Nombre de la Marca <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="Ej: Samsung, Dell, Apple"
                value={formData.nombre}
                onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                className="campo"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-black dark:text-white mb-1.5">
                Descripción (Opcional)
              </label>
              <textarea
                rows={3}
                placeholder="Describe la marca o detalles adicionales..."
                value={formData.descripcion}
                onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })}
                className="campo resize-none"
              />
            </div>
          </div>

          <div className="flex justify-end items-center gap-2 border-t border-gray-200 dark:border-gray-800 px-6 py-4 text-xs bg-gray-50/50 dark:bg-white/5">
            <button
              type="button"
              onClick={onClose}
              className="btn btn-md btn-secondary"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={guardando}
              className="btn btn-md btn-primary"
            >
              {guardando ? "Guardando..." : modoEdicion ? "Guardar Cambios" : "Registrar Marca"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
