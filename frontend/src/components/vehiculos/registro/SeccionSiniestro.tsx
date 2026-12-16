import React from 'react';
import { CampoFormulario } from '../../ui/CampoFormulario';
import { FotosActividad } from './FotosActividad';
import type { FotoItem } from './FotosActividad';
import { CARPETAS_IMAGEN } from '../../../config';
import { BotonTarjeta } from '../../ui/Controles';

export interface DatosConductor {
  esComercial: boolean;
  nombre: string;
  licencia: string;
  licenciaFoto: FotoItem[];
}

interface Props {
  value: DatosConductor;
  onChange: (c: Partial<DatosConductor>) => void;
  /** Nombre de la persona asignada al vehículo (se usa cuando ella conducía) */
  comercial?: string;
  errores: Record<string, string>;
}

/** Quién conducía en el siniestro: la persona asignada u otra persona, y su licencia */
export const SeccionConductor: React.FC<Props> = ({ value, onChange, comercial, errores }) => (
  <div className="space-y-4">
    <h3 className="text-lg font-bold text-black dark:text-white">Conductor</h3>

    <div role="radiogroup" aria-label="Quién conducía" className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      {[
        { v: true, t: 'Conducía la persona asignada', d: comercial || 'Este vehículo no tiene responsable asignado' },
        { v: false, t: 'Conducía otra persona', d: 'Escribe su nombre' },
      ].map((o) => (
        <BotonTarjeta variante="tarjeta" rol="radio" activo={value.esComercial === o.v} className="rounded-xl p-3 text-xs"
          key={String(o.v)}
          type="button"
          onClick={() => onChange({ esComercial: o.v })}
        >
          <span className="block font-bold text-black dark:text-white">{o.t}</span>
          <span className="mt-0.5 block text-body-color dark:text-body-color-dark">{o.d}</span>
        </BotonTarjeta>
      ))}
    </div>

    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
      {!value.esComercial && (
        <CampoFormulario etiqueta="Nombre del conductor" requerido error={errores.conductor}>
          <input className="campo" value={value.nombre} onChange={(e) => onChange({ nombre: e.target.value })} placeholder="Nombre completo" />
        </CampoFormulario>
      )}
      <CampoFormulario etiqueta="N.º de licencia" requerido error={errores.licencia}>
        <input className="campo" value={value.licencia} onChange={(e) => onChange({ licencia: e.target.value })} placeholder="Ej: 1234567" />
      </CampoFormulario>
    </div>

    <FotosActividad
      fotos={value.licenciaFoto}
      onChange={(f) => onChange({ licenciaFoto: f })}
      max={1}
      etiqueta="Foto de la licencia (opcional)"
      carpeta={CARPETAS_IMAGEN.ACTIVIDAD_VEHICULAR_LICENCIAS}
    />
  </div>
);
