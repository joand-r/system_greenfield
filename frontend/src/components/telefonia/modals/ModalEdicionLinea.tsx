import React from 'react';
import { Linea, CelularLinea, Personal, PlanTelefonia } from '../../../services/telefonia/linea.service';
import { VscEdit, VscClose } from 'react-icons/vsc';
import { Boton, BotonIcono } from '../../ui/Boton';

interface ModalEdicionLineaProps {
  isOpen: boolean;
  linea: Linea | null;
  celulares: CelularLinea[];
  personalList: Personal[];
  planes?: PlanTelefonia[];
  editData: {
    numero: string;
    activo_id: string;
    personal_id: string;
    plan_id?: string;
    estado?: string;
    observaciones: string;
  };
  setEditData: React.Dispatch<
    React.SetStateAction<{
      numero: string;
      activo_id: string;
      personal_id: string;
      plan_id?: string;
      estado?: string;
      observaciones: string;
    }>
  >;
  onSubmit: (e: React.FormEvent) => Promise<void>;
  onClose: () => void;
}

export const ModalEdicionLinea: React.FC<ModalEdicionLineaProps> = ({
  isOpen,
  linea,
  celulares,
  personalList,
  planes = [],
  editData,
  setEditData,
  onSubmit,
  onClose,
}) => {
  if (!isOpen || !linea) return null;

  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto font-fruitela">
      <div className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-3xl bg-white dark:bg-gray-dark border border-black/10 dark:border-white/10 shadow-2xl overflow-hidden my-auto animate-scaleIn">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-200 dark:border-gray-700 px-6 py-4 shrink-0 bg-gray-50/50 dark:bg-white/5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 shrink-0">
              <VscEdit className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-black dark:text-white leading-tight">
                Editar Línea #{linea.numero}
              </h3>
              <p className="text-xs text-body-color dark:text-gray-400 mt-0.5">
                Corrige número, plan, colaborador responsable o equipo vinculado
              </p>
            </div>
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
          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4 text-xs">
            {/* Grid Número y Estado */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Número */}
              <div>
                <label className="block text-xs font-bold text-black dark:text-white mb-1.5">
                  Número Telefónico <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={editData.numero}
                  onChange={(e) =>
                    setEditData((prev) => ({ ...prev, numero: e.target.value }))
                  }
                  required
                  className="campo font-mono"
                />
              </div>

              {/* Estado de la Línea */}
              <div>
                <label className="block text-xs font-bold text-black dark:text-white mb-1.5">
                  Estado de la Línea <span className="text-red-500">*</span>
                </label>
                <select
                  value={editData.estado || 'ACTIVA'}
                  onChange={(e) => {
                    const nuevoEstado = e.target.value;
                    setEditData((prev) => ({
                      ...prev,
                      estado: nuevoEstado,
                      ...(nuevoEstado === 'DISPONIBLE' && prev.personal_id ? { personal_id: '' } : {}),
                    }));
                  }}
                  className="campo font-bold"
                >
                  <option value="ACTIVA">🟢 Activa (En Uso)</option>
                  <option value="DISPONIBLE">🔵 Disponible (En Stock)</option>
                  <option value="BAJA">🔴 De Baja (Inactiva)</option>
                </select>
              </div>
            </div>

            {/* Plan de Telefonía */}
            {planes.length > 0 && (
              <div>
                <label className="block text-xs font-bold text-black dark:text-white mb-1.5">
                  Plan de Telefonía
                </label>
                <select
                  value={editData.plan_id || String(linea.plan_id)}
                  onChange={(e) =>
                    setEditData((prev) => ({ ...prev, plan_id: e.target.value }))
                  }
                  className="campo"
                >
                  {planes.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nombre} — Bs. {parseFloat(String(p.costo || 0)).toFixed(2)}/mes {p.telefonia_nombre ? `(${p.telefonia_nombre})` : ''}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Colaborador / Personal Asignado */}
            <div>
              <label className="block text-xs font-bold text-black dark:text-white mb-1.5">
                Colaborador Asignado (Personal)
              </label>
              <select
                value={editData.personal_id}
                onChange={(e) => {
                  const nuevoPersonal = e.target.value;
                  setEditData((prev) => ({
                    ...prev,
                    personal_id: nuevoPersonal,
                    estado:
                      nuevoPersonal === '' && prev.estado === 'ACTIVA'
                        ? 'DISPONIBLE'
                        : nuevoPersonal !== '' && prev.estado === 'DISPONIBLE'
                        ? 'ACTIVA'
                        : prev.estado,
                  }));
                }}
                className="campo"
              >
                <option value="">-- Sin Asignar (Línea Disponible en Stock) --</option>
                {personalList.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nombre} — {p.cargo || 'Sin Cargo'} {p.departamento ? `(${p.departamento})` : ''}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-[10px] text-gray-400">
                Al seleccionar &quot;Sin Asignar&quot; la línea pasa a disponible en stock. Al seleccionar un colaborador, se asigna directamente.
              </p>
            </div>

            {/* Equipo Celular */}
            <div>
              <label className="block text-xs font-bold text-black dark:text-white mb-1.5">
                Equipo Celular Vinculado
              </label>
              <select
                value={editData.activo_id}
                onChange={(e) =>
                  setEditData((prev) => ({ ...prev, activo_id: e.target.value }))
                }
                className="campo"
              >
                <option value="">-- Sin Celular (Solo Chip / Desvincular) --</option>
                {celulares.map((cel) => {
                  const isAsignadoAEstaLinea = String(linea.activo_id) === String(cel.id);
                  const isBaja = cel.estado_operativo === 'BAJA' || cel.estado_operativo === 'DESHABILITADO';
                  const isOcupado = !cel.disponible_para_linea && !isAsignadoAEstaLinea && !isBaja;
                  const lineasTexto =
                    cel.lineas_asignadas && cel.lineas_asignadas.length > 0
                      ? `(Líneas: ${cel.lineas_asignadas.map((l) => `#${l.numero}`).join(', ')})`
                      : '';

                  if (isBaja && !isAsignadoAEstaLinea) {
                    return (
                      <option key={cel.id} value={cel.id} disabled className="text-gray-400">
                        [{cel.codigo}] {cel.nombre} — {cel.modelo} [NO DISPONIBLE / {cel.estado_operativo}]
                      </option>
                    );
                  }

                  if (isOcupado) {
                    return (
                      <option key={cel.id} value={cel.id} disabled className="text-gray-400">
                        [{cel.codigo}] {cel.nombre} — {cel.modelo} (IMEI 1: {cel.imei_1 || 'N/A'}) — [OCUPADO ${
                          cel.max_lineas === 2 ? '2/2 Dual SIM' : '1/1'
                        } ${lineasTexto}]
                      </option>
                    );
                  }

                  return (
                    <option key={cel.id} value={cel.id}>
                      {isAsignadoAEstaLinea ? '✓ ' : ''}
                      [{cel.codigo}] {cel.nombre} — {cel.modelo} (IMEI 1: {cel.imei_1 || 'S/I'}
                      {cel.imei_2 ? ` | IMEI 2: ${cel.imei_2}` : ''}){' '}
                      {cel.max_lineas === 2
                        ? `[Dual SIM: ${cel.total_lineas_asignadas || (isAsignadoAEstaLinea ? 1 : 0)}/2]`
                        : ''}
                      {isAsignadoAEstaLinea ? ' (Actual)' : ''}
                    </option>
                  );
                })}
              </select>
              <p className="mt-1 text-[10px] text-gray-400">
                Dispositivos con 1 IMEI admiten 1 línea; equipos Dual SIM admiten hasta 2 líneas simultáneas.
              </p>
            </div>

            {/* Observaciones */}
            <div>
              <label className="block text-xs font-bold text-black dark:text-white mb-1.5">
                Observaciones
              </label>
              <textarea
                value={editData.observaciones}
                onChange={(e) =>
                  setEditData((prev) => ({ ...prev, observaciones: e.target.value }))
                }
                placeholder="Notas internas..."
                rows={3}
                className="campo p-3 resize-none"
              ></textarea>
            </div>
          </div>

          {/* Footer */}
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
              variante="aviso"
            >
              Guardar Cambios
            </Boton>
          </div>
        </form>
      </div>
    </div>
  );
};
