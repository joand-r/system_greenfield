import React from 'react';
import SearchableSelect from '@/components/ui/SearchableSelect';
import {
  TipoActivo,
  ClasificacionActivo,
  CLASIFICACIONES,
  getNombreTipoActivo,
} from '@/services/activos/activo.service';

const TIPOS: TipoActivo[] = [
  'EDIFICACION',
  'ELECTRODOMESTICO',
  'EQUIPO_CAMPO',
  'HERRAMIENTA',
  'MUEBLES_OFICINA',
  'MUEBLES_HOGAR',
  'UTENSILIO_EQUIPAMIENTO',
  'EQUIPO_TECNOLOGICO',
  'CELULAR',
  'VEHICULO',
  'MAQUINARIA',
  'TERRENO',
  'CONTENEDOR',
  'EQUIPAMIENTO_ESTACION_SERVICIO',
  'EQUIPAMIENTO_VEHICULO',
];

interface TipoClasificacionSectionProps {
  tipoActivo: TipoActivo | '';
  onTipoChange: (tipo: TipoActivo | '') => void;
  clasificacion: ClasificacionActivo;
  onClasificacionChange: (clasificacion: ClasificacionActivo) => void;
}

export const TipoClasificacionSection: React.FC<TipoClasificacionSectionProps> = ({
  tipoActivo,
  onTipoChange,
  clasificacion,
  onClasificacionChange,
}) => {
  return (
    <div className="mb-8 tarjeta p-6 font-fruitela">
      <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-black/70 dark:text-white/70 border-b border-black/5 dark:border-white/5 pb-2">
        1. Tipo y Clasificación del Activo
      </h3>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <SearchableSelect
            label="Seleccione el Tipo de Activo"
            placeholder="-- Seleccione un tipo --"
            value={tipoActivo}
            options={TIPOS.map((t) => ({ id: t, label: getNombreTipoActivo(t) }))}
            required
            onChange={(v) => onTipoChange(v as TipoActivo | '')}
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-bold text-dark dark:text-white">
            Clasificación del Activo <span className="text-red-500">*</span>
          </label>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {CLASIFICACIONES.map((op) => (
              <label
                key={op.valor}
                className={`flex items-center justify-center py-2.5 px-4 rounded-xl border cursor-pointer transition-all ${
                  clasificacion === op.valor
                    ? 'border-primary bg-primary/10 text-primary shadow-sm font-bold'
                    : 'border-black/10 dark:border-white/10 bg-gray-50/50 dark:bg-gray-dark/50 text-dark dark:text-white opacity-80 hover:opacity-100 font-medium'
                }`}
              >
                <input
                  type="radio"
                  name="clasificacion"
                  value={op.valor}
                  checked={clasificacion === op.valor}
                  onChange={() => onClasificacionChange(op.valor)}
                  className="w-3.5 h-3.5 text-primary mr-2"
                />
                <span className="text-xs">{op.nombre}</span>
              </label>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
