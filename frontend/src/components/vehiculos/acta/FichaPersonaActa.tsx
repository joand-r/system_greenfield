import React from 'react';
import { VscInfo } from 'react-icons/vsc';
import { CampoFormulario } from '../../ui/CampoFormulario';

export interface DatosPersonaActa {
  ci: string;
  cargo: string;
  zona: string;
}

interface Props {
  value: DatosPersonaActa;
  onChange: (c: Partial<DatosPersonaActa>) => void;
  errores: Record<string, string>;
}

export const FichaPersonaActa: React.FC<Props> = ({ value, onChange, errores }) => (
  <div className="space-y-4 rounded-2xl border border-stroke bg-white p-5 dark:border-stroke-dark dark:bg-dark">
    <p className="text-sm font-bold text-black dark:text-white">Datos del colaborador para el acta</p>
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
      <CampoFormulario etiqueta="C.I." requerido error={errores.ci}>
        <input
          className="campo"
          value={value.ci}
          onChange={(e) => onChange({ ci: e.target.value })}
          placeholder="Ej: 9772366"
        />
      </CampoFormulario>
      <CampoFormulario etiqueta="Zona asignada" requerido error={errores.zona}>
        <input
          className="campo"
          value={value.zona}
          onChange={(e) => onChange({ zona: e.target.value })}
          placeholder="Ej: La Planchada, Aguaí, Piraí"
        />
      </CampoFormulario>
      <CampoFormulario etiqueta="Cargo" requerido error={errores.cargo} className="sm:col-span-2">
        <input
          className="campo"
          value={value.cargo}
          onChange={(e) => onChange({ cargo: e.target.value })}
          placeholder="Ej: Desarrollista Técnico Comercial Agroindustria"
        />
      </CampoFormulario>
    </div>
    <p className="flex items-start gap-2 text-[11px] text-body-color dark:text-body-color-dark">
      <VscInfo className="mt-0.5 h-3.5 w-3.5 shrink-0" />
      Si completas o corriges estos datos, también se actualizan en su ficha de Personal.
    </p>
  </div>
);
