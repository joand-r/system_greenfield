import React from "react";
import { LineasStats } from "@/services/telefonia/linea.service";
import { VscCallIncoming, VscCheckAll, VscOrganization } from "react-icons/vsc";

interface LineasStatsCardsProps {
  stats: LineasStats;
}

export const LineasStatsCards: React.FC<LineasStatsCardsProps> = ({ stats }) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 font-fruitela">
      <div className="tarjeta p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[10px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Total Líneas
            </p>
            <p className="text-2xl font-bold text-primary mt-1">{stats.total_lineas}</p>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <VscCallIncoming className="w-6 h-6" />
          </div>
        </div>
      </div>

      <div className="tarjeta p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[10px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Costo Mensual Total
            </p>
            <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
              Bs. {parseFloat(String(stats.costo_mensual_total || 0)).toFixed(2)}
            </p>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600">
            <span className="text-lg font-bold">Bs.</span>
          </div>
        </div>
      </div>

      <div className="tarjeta p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[10px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Líneas Activas
            </p>
            <p className="text-2xl font-bold text-emerald-600 mt-1">{stats.lineas_activas}</p>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600">
            <VscCheckAll className="w-6 h-6" />
          </div>
        </div>
      </div>

      <div className="tarjeta p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[10px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Colaboradores con Línea
            </p>
            <p className="text-2xl font-bold text-indigo-600 mt-1">{stats.total_personal_con_lineas}</p>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-600">
            <VscOrganization className="w-6 h-6" />
          </div>
        </div>
      </div>
    </div>
  );
};
