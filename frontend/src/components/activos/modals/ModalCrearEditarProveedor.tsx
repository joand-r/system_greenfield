import React from "react";
import { Proveedor } from "@/services/activos/proveedor.service";
import { VscBriefcase, VscClose } from "react-icons/vsc";

export interface DatosProveedor {
  nombre: string;
  nit: string;
  es_fabricante: boolean;
  es_comercializador: boolean;
}

interface ModalCrearEditarProveedorProps {
  isOpen: boolean;
  modoEdicion: boolean;
  proveedor?: Proveedor | null;
  formData: DatosProveedor;
  setFormData: React.Dispatch<React.SetStateAction<DatosProveedor>>;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
  guardando?: boolean;
}

export const ModalCrearEditarProveedor: React.FC<ModalCrearEditarProveedorProps> = ({
  isOpen,
  modoEdicion,
  proveedor,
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
              <VscBriefcase className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-black dark:text-white leading-tight">
                {modoEdicion ? `Editar Proveedor ${proveedor ? `[#${proveedor.id}]` : ""}` : "Registrar Nuevo Proveedor"}
              </h3>
              <p className="text-[11px] text-gray-500 dark:text-gray-400">
                {modoEdicion ? "Modifica los datos fiscales o de contacto" : "Registra un nuevo proveedor de bienes o servicios"}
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
                Nombre / Razón Social <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="Ej: Distribuidora Central S.R.L."
                value={formData.nombre}
                onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                className="campo"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-black dark:text-white mb-1.5">
                NIT / Documento Fiscal <span className="font-normal text-gray-400">(opcional)</span>
              </label>
              <input
                type="text"
                placeholder="Ej: 1023456789"
                value={formData.nit}
                onChange={(e) => setFormData({ ...formData, nit: e.target.value })}
                className="campo font-mono font-bold"
              />
            </div>

            <div>
              <span className="block text-xs font-bold text-black dark:text-white mb-1.5">Qué hace</span>
              <div className="flex flex-wrap gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.es_fabricante}
                    onChange={(e) => setFormData({ ...formData, es_fabricante: e.target.checked })}
                  />
                  Fabricante
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.es_comercializador}
                    onChange={(e) => setFormData({ ...formData, es_comercializador: e.target.checked })}
                  />
                  Comercializador
                </label>
              </div>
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
              {guardando ? "Guardando..." : modoEdicion ? "Guardar Cambios" : "Registrar Proveedor"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
