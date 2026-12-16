import React from 'react';
import { Telefonia, PlanTelefonia } from '../../../services/telefonia/linea.service';
import { VscClose } from 'react-icons/vsc';
import { Boton, BotonIcono } from '../../ui/Boton';

interface ModalCrearEditarPlanProps {
  isOpen: boolean;
  modoEdicion?: boolean;
  planSeleccionado?: PlanTelefonia | null;
  telefonias: Telefonia[];
  formData: {
    telefonia_id: string;
    nombre: string;
    costo: string;
    estado?: 'DISPONIBLE' | 'NO_DISPONIBLE';
    descripcion?: string;
  };
  setFormData: React.Dispatch<React.SetStateAction<any>>;
  onSubmit: (e: React.FormEvent) => Promise<void>;
  onClose: () => void;
  guardando?: boolean;
}

export const ModalCrearEditarPlan: React.FC<ModalCrearEditarPlanProps> = ({
  isOpen,
  modoEdicion = false,
  planSeleccionado,
  telefonias,
  formData,
  setFormData,
  onSubmit,
  onClose,
  guardando = false,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto font-fruitela">
      <div className="relative w-full max-w-md max-h-[90vh] flex flex-col rounded-3xl bg-white dark:bg-gray-dark border border-black/10 dark:border-white/10 shadow-2xl overflow-hidden my-auto animate-scaleIn">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-200 dark:border-gray-700 px-6 py-4 shrink-0 bg-gray-50/50 dark:bg-white/5">
          <div>
            <h3 className="text-base font-bold text-black dark:text-white leading-tight">
              {modoEdicion ? `Editar Plan - ${planSeleccionado?.nombre || ''}` : 'Crear Nuevo Plan Tarifario'}
            </h3>
            <p className="text-xs text-body-color dark:text-gray-400 mt-0.5">
              {modoEdicion
                ? 'Actualiza las condiciones tarifarias y operativas del plan.'
                : 'Registra un nuevo plan telefónico corporativo.'}
            </p>
          </div>
          <BotonIcono
            type="button"
            onClick={onClose}
            etiqueta="Cerrar"
          >
            <VscClose className="w-5 h-5" />
          </BotonIcono>
        </div>

        {/* Form */}
        <form onSubmit={onSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
          <div className="flex-1 overflow-y-auto p-6 space-y-4 text-xs custom-scrollbar">
            <div>
              <label className="block text-xs font-bold text-black dark:text-white mb-1.5">
                Telefonía / Operadora <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.telefonia_id}
                onChange={(e) =>
                  setFormData((prev: any) => ({ ...prev, telefonia_id: e.target.value }))
                }
                required
                className="campo"
              >
                <option value="">-- Seleccionar Operadora --</option>
                {telefonias.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-black dark:text-white mb-1.5">
                Nombre del Plan <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.nombre}
                onChange={(e) =>
                  setFormData((prev: any) => ({ ...prev, nombre: e.target.value }))
                }
                placeholder="Ej: Plan Corporativo 25GB"
                required
                className="campo"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-black dark:text-white mb-1.5">
                Costo Mensual (Bs.) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={formData.costo}
                onChange={(e) =>
                  setFormData((prev: any) => ({ ...prev, costo: e.target.value }))
                }
                placeholder="Ej: 180.00"
                required
                className="campo font-mono"
              />
            </div>

            {modoEdicion && (
              <div>
                <label className="block text-xs font-bold text-black dark:text-white mb-1.5">
                  Estado del Plan
                </label>
                <select
                  value={formData.estado || 'DISPONIBLE'}
                  onChange={(e) =>
                    setFormData((prev: any) => ({ ...prev, estado: e.target.value }))
                  }
                  className="campo"
                >
                  <option value="DISPONIBLE">Disponible (Para nuevas contrataciones)</option>
                  <option value="NO_DISPONIBLE">No Disponible (Descontinuado)</option>
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-black dark:text-white mb-1.5">
                Descripción / Beneficios
              </label>
              <textarea
                value={formData.descripcion || ''}
                onChange={(e) =>
                  setFormData((prev: any) => ({ ...prev, descripcion: e.target.value }))
                }
                placeholder="Ej: Incluye 25GB, llamadas ilimitadas y WhatsApp libre..."
                rows={3}
                className="campo p-3"
              ></textarea>
            </div>
          </div>

          {/* Footer Fijo */}
          <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50/50 dark:bg-white/5 shrink-0">
            <Boton
              type="button"
              onClick={onClose}
              variante="secondary"
            >
              Cancelar
            </Boton>
            <Boton
              type="submit"
              cargando={guardando}
            >
              {guardando ? 'Guardando...' : modoEdicion ? 'Guardar Cambios' : 'Crear Plan'}
            </Boton>
          </div>
        </form>
      </div>
    </div>
  );
};
