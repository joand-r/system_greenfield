import React from "react";
import { Telefonia } from "@/services/telefonia/linea.service";
import { MdPrint } from "react-icons/md";
import { CampoBusqueda } from "@/components/ui/CampoBusqueda";

interface LineasFilterBarProps {
  vistaTab: "todas" | "activas" | "disponibles" | "bajas";
  onTabChange: (tab: "todas" | "activas" | "disponibles" | "bajas") => void;
  counts: {
    total: number;
    activas: number;
    disponibles: number;
    bajas: number;
  };
  busqueda: string;
  onBusquedaChange: (val: string) => void;
  filtroTelefonia: number | "";
  onTelefoniaChange: (val: number | "") => void;
  telefonias: Telefonia[];
  filtroEstado: string;
  onEstadoChange: (val: string) => void;
  onPrint?: () => void;
}

export const LineasFilterBar: React.FC<LineasFilterBarProps> = ({
  vistaTab,
  onTabChange,
  counts,
  busqueda,
  onBusquedaChange,
  filtroTelefonia,
  onTelefoniaChange,
  telefonias,
  filtroEstado,
  onEstadoChange,
  onPrint,
}) => {
  const pestanas = [
    { id: "todas", label: `Todas (${counts.total})` },
    { id: "activas", label: `Activas (${counts.activas})` },
    { id: "disponibles", label: `Disponibles / Stock (${counts.disponibles})` },
    { id: "bajas", label: `De Baja (${counts.bajas})` },
  ] as const;

  return (
    <div className="space-y-6 font-fruitela">
      <CampoBusqueda tamano="grande" value={busqueda} onChange={onBusquedaChange} placeholder="Buscar por número, persona o equipo..." />

      <div className="tarjeta flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-1.5 rounded-xl bg-gray-light p-1 dark:bg-gray-dark">
          {pestanas.map((tab) => (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                vistaTab === tab.id
                  ? "bg-white text-primary shadow-sm dark:bg-dark dark:text-white"
                  : "text-body-color hover:text-black dark:text-body-color-dark dark:hover:text-white"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={filtroTelefonia}
            onChange={(e) => onTelefoniaChange(e.target.value ? Number(e.target.value) : "")}
            className="campo campo-sm"
            aria-label="Filtrar por telefonía"
          >
            <option value="">Todas las telefonías</option>
            {telefonias.map((t) => (
              <option key={t.id} value={t.id}>
                {t.nombre}
              </option>
            ))}
          </select>

          <select value={filtroEstado} onChange={(e) => onEstadoChange(e.target.value)} className="campo campo-sm" aria-label="Filtrar por estado">
            <option value="">Todos los estados</option>
            <option value="ACTIVA">Activa</option>
            <option value="DISPONIBLE">Disponible (Stock)</option>
            <option value="BAJA">De Baja</option>
          </select>

          {onPrint && (
            <button onClick={onPrint} className="btn btn-sm btn-secondary">
              <MdPrint className="h-4 w-4" />
              Imprimir Reporte
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
