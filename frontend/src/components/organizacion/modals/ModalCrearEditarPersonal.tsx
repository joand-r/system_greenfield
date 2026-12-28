import React, { useEffect, useState } from 'react';
import { organizacionService, Departamento } from '@/services/organizacion/organizacion.service';
import { Personal } from '@/services/telefonia/linea.service';
import { ETIQUETA_TIPO, type TipoPersonal } from '@/utils/tipoPersonal';
import { VscClose } from 'react-icons/vsc';

import { Boton, BotonIcono } from '../../ui/Boton';

type DatosPersonal = {
  nombre: string;
  departamento: string;
  cargo: string;
  ci?: string;
  zona?: string;
  estado?: 'ACTIVO' | 'INACTIVO';
  tipo?: TipoPersonal;
};

interface ModalCrearEditarPersonalProps<T extends DatosPersonal> {
  isOpen: boolean;
  modoEdicion?: boolean;
  personalSeleccionado?: Personal | null;
  formData: T;
  setFormData: React.Dispatch<React.SetStateAction<T>>;
  onSubmit: (e: React.FormEvent) => Promise<void>;
  onClose: () => void;
  guardando?: boolean;
  tiposDisponibles?: TipoPersonal[];
}

export function ModalCrearEditarPersonal<T extends DatosPersonal>({
  isOpen,
  modoEdicion = false,
  personalSeleccionado,
  formData,
  setFormData,
  onSubmit,
  onClose,
  guardando = false,
  tiposDisponibles = ['GREENFIELD', 'EXTERNO'],
}: ModalCrearEditarPersonalProps<T>) {
  const [catalogo, setCatalogo] = useState<Departamento[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    organizacionService
      .getAll()
      .then(setCatalogo)
      .catch(() => setCatalogo([]));
  }, [isOpen]);

  if (!isOpen) return null;

  const esFamilia = formData.tipo === 'FAMILIA';
  const departamentoActual = catalogo.find((d) => d.nombre === formData.departamento);
  const departamentos = catalogo.filter((d) => d.estado === 'ACTIVO' || d.nombre === formData.departamento);
  const cargos = (departamentoActual?.cargos || []).filter((c) => c.estado === 'ACTIVO' || c.nombre === formData.cargo);

  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto font-fruitela">
      <div className="relative w-full max-w-md max-h-[90vh] flex flex-col rounded-3xl bg-white dark:bg-gray-dark border border-black/10 dark:border-white/10 shadow-2xl overflow-hidden my-auto">
        <div className="flex items-center justify-between border-b border-gray-200 dark:border-gray-800 px-6 py-4 shrink-0 bg-gray-50/50 dark:bg-white/5">
          <div>
            <h3 className="text-base font-bold text-black dark:text-white leading-tight">
              {modoEdicion
                ? `Editar Colaborador - ${personalSeleccionado?.nombre || ''}`
                : 'Registrar Nuevo Colaborador'}
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              {modoEdicion
                ? 'Actualiza la información laboral y estado del personal.'
                : 'Registra un colaborador para asignaciones.'}
            </p>
          </div>
          <BotonIcono type="button" onClick={onClose} etiqueta="Cerrar">
            <VscClose className="w-5 h-5" />
          </BotonIcono>
        </div>

        <form onSubmit={onSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
          <div className="flex-1 overflow-y-auto p-6 space-y-4 text-xs custom-scrollbar">
            <div>
              <label className="block text-xs font-bold text-black dark:text-white mb-1.5">
                Nombre Completo <span className="text-red-500">*</span>
              </label>
              <input
                aria-label="Nombre Completo"
                type="text"
                value={formData.nombre}
                onChange={(e) => setFormData((prev) => ({ ...prev, nombre: e.target.value }))}
                placeholder="Ej: Lic. Juan Pérez Morales"
                required
                className="campo"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-black dark:text-white mb-1.5">Tipo</label>
              <select
                aria-label="Tipo de personal"
                value={formData.tipo || 'GREENFIELD'}
                onChange={(e) => setFormData((prev) => ({ ...prev, tipo: e.target.value as TipoPersonal }))}
                className="campo"
              >
                {[...new Set<TipoPersonal>([...tiposDisponibles, formData.tipo || 'GREENFIELD'])].map((t) => (
                  <option key={t} value={t}>
                    {ETIQUETA_TIPO[t]}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
                {esFamilia
                  ? 'Familia de gerencia: no se pide departamento ni cargo y solo se puede elegir en Telefonía.'
                  : formData.tipo === 'EXTERNO'
                    ? 'Externo: igual que el personal de Greenfield, pero no entra a planilla.'
                    : 'Greenfield: personal en planilla.'}
              </p>
            </div>

            {!esFamilia && (
              <>
                <div>
                  <label className="block text-xs font-bold text-black dark:text-white mb-1.5">
                    Departamento / Área <span className="text-red-500">*</span>
                  </label>
                  <select
                    aria-label="Departamento / Área"
                    value={formData.departamento}
                    onChange={(e) => setFormData((prev) => ({ ...prev, departamento: e.target.value, cargo: '' }))}
                    required
                    className="campo"
                  >
                    <option value="">-- Selecciona el departamento --</option>
                    {departamentos.map((d) => (
                      <option key={d.id} value={d.nombre}>
                        {d.nombre}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-black dark:text-white mb-1.5">
                    Cargo / Función <span className="text-red-500">*</span>
                  </label>
                  <select
                    aria-label="Cargo / Función"
                    value={formData.cargo}
                    onChange={(e) => setFormData((prev) => ({ ...prev, cargo: e.target.value }))}
                    required
                    disabled={!formData.departamento}
                    className="campo"
                  >
                    <option value="">
                      {formData.departamento ? '-- Selecciona el cargo --' : 'Primero elige el departamento'}
                    </option>
                    {cargos.map((c) => (
                      <option key={c.id} value={c.nombre}>
                        {c.nombre}
                      </option>
                    ))}
                  </select>
                  <p className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
                    ¿No está? Agrégalo en Gestión → Departamentos y cargos.
                  </p>
                </div>
              </>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-black dark:text-white mb-1.5">C.I.</label>
                <input
                  aria-label="C.I."
                  type="text"
                  value={formData.ci || ''}
                  onChange={(e) => setFormData((prev) => ({ ...prev, ci: e.target.value }))}
                  placeholder="Ej: 1234567 LP"
                  className="campo"
                />
              </div>
              {!esFamilia && (
                <div>
                  <label className="block text-xs font-bold text-black dark:text-white mb-1.5">Zona asignada</label>
                  <input
                    aria-label="Zona asignada"
                    type="text"
                    value={formData.zona || ''}
                    onChange={(e) => setFormData((prev) => ({ ...prev, zona: e.target.value }))}
                    placeholder="Ej: La Paz - Zona Sur"
                    className="campo"
                  />
                </div>
              )}
            </div>
            <p className="-mt-2 text-[11px] text-gray-500 dark:text-gray-400">
              Se usan en el acta de entrega de vehículo; también se pueden completar al hacer el acta.
            </p>

            {modoEdicion && (
              <div>
                <label className="block text-xs font-bold text-black dark:text-white mb-1.5">Estado</label>
                <select
                  aria-label="Estado"
                  value={formData.estado || 'ACTIVO'}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, estado: e.target.value as DatosPersonal['estado'] }))
                  }
                  className="campo"
                >
                  <option value="ACTIVO">Activo (Habilitado)</option>
                  <option value="INACTIVO">No disponible (no se puede elegir)</option>
                </select>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-white/5 shrink-0">
            <Boton type="button" onClick={onClose} variante="secondary">
              Cancelar
            </Boton>
            <Boton type="submit" cargando={guardando}>
              {guardando ? 'Guardando…' : modoEdicion ? 'Guardar' : 'Guardar'}
            </Boton>
          </div>
        </form>
      </div>
    </div>
  );
}
