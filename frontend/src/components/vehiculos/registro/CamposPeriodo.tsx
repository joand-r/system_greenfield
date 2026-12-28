import React from 'react';
import { CampoFormulario } from '../../ui/CampoFormulario';

export interface Periodo {
  fecha_inicio: string;
  hora_inicio: string;
  fecha_fin: string;
  hora_fin: string;
}

interface Props {
  value: Periodo;
  onChange: (c: Partial<Periodo>) => void;
  errores: Partial<Record<keyof Periodo, string>>;
  ayudaFin: string;
}

export const CamposPeriodo: React.FC<Props> = ({ value, onChange, errores, ayudaFin }) => (
  <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
    <CampoFormulario etiqueta="Fecha de inicio" requerido error={errores.fecha_inicio}>
      <input
        type="date"
        className="campo"
        value={value.fecha_inicio}
        onChange={(e) => onChange({ fecha_inicio: e.target.value })}
      />
    </CampoFormulario>
    <CampoFormulario etiqueta="Hora de inicio" requerido error={errores.hora_inicio}>
      <input
        type="time"
        className="campo"
        value={value.hora_inicio}
        onChange={(e) => onChange({ hora_inicio: e.target.value })}
      />
    </CampoFormulario>
    <CampoFormulario etiqueta="Fecha de fin" error={errores.fecha_fin} ayuda={ayudaFin}>
      <input
        type="date"
        className="campo"
        value={value.fecha_fin}
        min={value.fecha_inicio}
        onChange={(e) => onChange({ fecha_fin: e.target.value })}
      />
    </CampoFormulario>
    <CampoFormulario etiqueta="Hora de fin" error={errores.hora_fin}>
      <input
        type="time"
        className="campo"
        value={value.hora_fin}
        onChange={(e) => onChange({ hora_fin: e.target.value })}
      />
    </CampoFormulario>
  </div>
);
