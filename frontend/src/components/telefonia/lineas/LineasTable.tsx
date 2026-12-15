import React from "react";
import {
  Linea,
  getColorEstadoLinea,
  getNombreEstadoLinea,
} from "@/services/telefonia/linea.service";
import {
  VscEye,
  VscArrowSwap,
  VscListFlat,
  VscDeviceMobile,
  VscHistory,
  VscEdit,
  VscError,
} from "react-icons/vsc";
import { usePaginada } from '../../../hooks/usePaginada';

/** Las acciones que cambian datos son opcionales: sin permiso de registrar no se pasan y no se muestran */
interface LineasTableProps {
  lineas: Linea[];
  onDetalle: (linea: Linea) => void;
  onTransferir?: (linea: Linea) => void;
  onCambiarPlan?: (linea: Linea) => void;
  onCambiarEquipo?: (linea: Linea) => void;
  onHistorial: (linea: Linea) => void;
  onEdicion?: (linea: Linea) => void;
  onBaja?: (linea: Linea) => void;
}

export const LineasTable: React.FC<LineasTableProps> = ({
  lineas,
  onDetalle,
  onTransferir,
  onCambiarPlan,
  onCambiarEquipo,
  onHistorial,
  onEdicion,
  onBaja,
}) => {
  const pag = usePaginada(lineas, 10, 'líneas');

  return (
    <div className="tarjeta overflow-hidden shadow-sm font-fruitela">
      <>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-black/5 dark:bg-white/5 border-b border-black/5 dark:border-white/10">
            <tr>
              <th className="px-5 py-4 text-left text-[10px] font-bold uppercase tracking-wider text-black dark:text-white">
                Número
              </th>
              <th className="px-5 py-4 text-left text-[10px] font-bold uppercase tracking-wider text-black dark:text-white">
                Personal Asignado
              </th>
              <th className="px-5 py-4 text-left text-[10px] font-bold uppercase tracking-wider text-black dark:text-white">
                Telefonía
              </th>
              <th className="px-5 py-4 text-left text-[10px] font-bold uppercase tracking-wider text-black dark:text-white">
                Plan (Tarifa Mensual)
              </th>
              <th className="px-5 py-4 text-left text-[10px] font-bold uppercase tracking-wider text-black dark:text-white">
                Equipo Celular
              </th>
              <th className="px-5 py-4 text-center text-[10px] font-bold uppercase tracking-wider text-black dark:text-white">
                Estado
              </th>
              <th className="px-5 py-4 text-center text-[10px] font-bold uppercase tracking-wider text-black dark:text-white">
                Acciones
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/5 dark:divide-white/5">
            {lineas.length > 0 ? (
              pag.visibles.map((linea) => (
                <tr
                  key={linea.id}
                  className="hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                >
                  <td className="px-5 py-4 font-mono font-bold text-black dark:text-white text-sm">
                    {linea.numero}
                  </td>

                  <td className="px-5 py-4">
                    {linea.personal_nombre ? (
                      <div>
                        <p className="font-bold text-black dark:text-white text-sm">
                          {linea.personal_nombre}
                        </p>
                        <p className="text-[10px] text-gray-500 dark:text-gray-400 mt-0.5">
                          {linea.personal_cargo} • {linea.personal_departamento}
                        </p>
                      </div>
                    ) : (
                      <span className="text-gray-400 dark:text-gray-500 italic">
                        Disponible en Stock
                      </span>
                    )}
                  </td>

                  <td className="px-5 py-4 font-bold text-primary">
                    <span className="inline-flex items-center rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary">
                      {linea.telefonia_nombre || "N/A"}
                    </span>
                  </td>

                  <td className="px-5 py-4">
                    <p className="font-semibold text-black dark:text-white">
                      {linea.plan_nombre || "N/A"}
                    </p>
                    <p className="font-mono font-bold text-emerald-600 dark:text-emerald-400 text-xs mt-0.5">
                      Bs. {parseFloat(String(linea.plan_costo || 0)).toFixed(2)}/mes
                    </p>
                  </td>

                  <td className="px-5 py-4">
                    {linea.celular_codigo ? (
                      <div className="flex flex-col">
                        <span className="font-bold text-black dark:text-white text-xs flex items-center gap-1.5">
                          <span className="font-mono text-[10px] bg-primary/10 text-primary px-1.5 py-0.5 rounded font-bold">
                            {linea.celular_codigo}
                          </span>
                          {linea.celular_modelo || linea.celular_nombre}
                        </span>
                        {(linea.celular_imei_asignado || linea.celular_imei_1) && (
                          <span className="text-[10px] font-mono text-gray-500 dark:text-gray-400 mt-0.5">
                            IMEI{linea.celular_imei_2 && linea.sim_slot ? ` (SIM ${linea.sim_slot})` : ""}: {linea.celular_imei_asignado || linea.celular_imei_1}
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="text-gray-400 dark:text-gray-500 text-xs italic">
                        Solo Chip
                      </span>
                    )}
                  </td>

                  <td className="px-5 py-4 text-center">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-bold border ${getColorEstadoLinea(
                        linea.estado
                      )}`}
                    >
                      {getNombreEstadoLinea(linea.estado)}
                    </span>
                  </td>

                  <td className="px-5 py-4">
                    <div className="flex items-center justify-center gap-1.5">
                      <button
                        onClick={() => onDetalle(linea)}
                        className="w-7 h-7 rounded-lg bg-blue-500 hover:bg-blue-600 text-white inline-flex items-center justify-center shadow-sm cursor-pointer transition-colors"
                        title="Ver Detalle"
                      >
                        <VscEye className="w-4 h-4" />
                      </button>

                      {linea.estado !== "BAJA" && onTransferir && (
                        <button
                          onClick={() => onTransferir(linea)}
                          className="w-7 h-7 rounded-lg bg-indigo-500 hover:bg-indigo-600 text-white inline-flex items-center justify-center shadow-sm cursor-pointer transition-colors"
                          title="Transferir / Reasignar a otro personal"
                        >
                          <VscArrowSwap className="w-4 h-4" />
                        </button>
                      )}

                      {linea.estado !== "BAJA" && onCambiarPlan && (
                        <button
                          onClick={() => onCambiarPlan(linea)}
                          className="w-7 h-7 rounded-lg bg-teal-500 hover:bg-teal-600 text-white inline-flex items-center justify-center shadow-sm cursor-pointer transition-colors"
                          title="Cambiar Plan de Telefonía"
                        >
                          <VscListFlat className="w-4 h-4" />
                        </button>
                      )}

                      {linea.estado !== "BAJA" && onCambiarEquipo && (
                        <button
                          onClick={() => onCambiarEquipo(linea)}
                          className="w-7 h-7 rounded-lg bg-violet-600 hover:bg-violet-700 text-white inline-flex items-center justify-center shadow-sm cursor-pointer transition-colors"
                          title="Cambiar / Reemplazar Equipo Celular"
                        >
                          <VscDeviceMobile className="w-4 h-4" />
                        </button>
                      )}

                      <button
                        onClick={() => onHistorial(linea)}
                        className="w-7 h-7 rounded-lg bg-purple-500 hover:bg-purple-600 text-white inline-flex items-center justify-center shadow-sm cursor-pointer transition-colors"
                        title="Historial de Movimientos y Cambios de Equipo"
                      >
                        <VscHistory className="w-4 h-4" />
                      </button>

                      {linea.estado !== "BAJA" && onEdicion && (
                        <button
                          onClick={() => onEdicion(linea)}
                          className="w-7 h-7 rounded-lg bg-amber-500 hover:bg-amber-600 text-white inline-flex items-center justify-center shadow-sm cursor-pointer transition-colors"
                          title="Editar"
                        >
                          <VscEdit className="w-4 h-4" />
                        </button>
                      )}

                      {linea.estado !== "BAJA" && onBaja && (
                        <button
                          onClick={() => onBaja(linea)}
                          className="w-7 h-7 rounded-lg bg-rose-500 hover:bg-rose-600 text-white inline-flex items-center justify-center shadow-sm cursor-pointer transition-colors"
                          title="Dar de Baja"
                        >
                          <VscError className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={7} className="px-6 py-8 text-center text-gray-500">
                  No se encontraron líneas telefónicas con los filtros seleccionados.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {pag.pie}
      </>
    </div>
  );
};
