import React from 'react';
import { VscAdd, VscChevronDown, VscTrash } from 'react-icons/vsc';
import { CampoFormulario } from '../../ui/CampoFormulario';
import { TIPO_DANIO } from '../tipos';
import type { TipoDanio, VehiculoTercero } from '../types';

export interface DatosDanio {
  abierto: boolean;
  tipo: TipoDanio | '';
  descripcion: string;
  terceros: VehiculoTercero[];
}

interface Props {
  value: DatosDanio;
  onChange: (c: Partial<DatosDanio>) => void;
  errores: Record<string, string>;
}

export const tercerosVacio = (): VehiculoTercero => ({ tipo: 'VEHICULO', conductor_nombre: '', licencia: '', placa: '' });

/** Sección desplegable "Daño a tercero": tipo de daño, descripción y los vehículos involucrados */
export const DanioTercero: React.FC<Props> = ({ value, onChange, errores }) => {
  const cambiar = (i: number, c: Partial<VehiculoTercero>) => onChange({ terceros: value.terceros.map((t, k) => (k === i ? { ...t, ...c } : t)) });
  return (
    <div className="rounded-2xl border border-stroke bg-white dark:border-stroke-dark dark:bg-dark">
      <button
        type="button"
        aria-expanded={value.abierto}
        onClick={() => onChange({ abierto: !value.abierto })}
        className="flex w-full items-center justify-between gap-3 p-4 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <span>
          <span className="block text-sm font-bold text-black dark:text-white">Daño a tercero</span>
        </span>
        <VscChevronDown className={`h-5 w-5 shrink-0 text-body-color transition-transform ${value.abierto ? 'rotate-180' : ''}`} />
      </button>

      {value.abierto && (
        <div className="space-y-5 border-t border-stroke p-4 dark:border-stroke-dark">
          <CampoFormulario etiqueta="Tipo de daño" requerido error={errores.danio_tipo}>
            <div role="radiogroup" aria-label="Tipo de daño" className="flex flex-wrap gap-2">
              {(Object.keys(TIPO_DANIO) as TipoDanio[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  role="radio"
                  aria-checked={value.tipo === k}
                  onClick={() => onChange({ tipo: k })}
                  className={`rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${value.tipo === k ? 'bg-primary text-white' : 'bg-gray-light text-body-color hover:bg-black/5 dark:bg-white/5 dark:text-body-color-dark dark:hover:bg-white/10'}`}
                >
                  {TIPO_DANIO[k]}
                </button>
              ))}
            </div>
          </CampoFormulario>

          <CampoFormulario etiqueta="Descripción del daño" requerido error={errores.danio_descripcion}>
            <textarea rows={3} className="campo resize-none" value={value.descripcion} onChange={(e) => onChange({ descripcion: e.target.value })} placeholder="Qué se dañó (poste, muro, vehículo, local...) y cómo ocurrió" />
          </CampoFormulario>

          <div className="space-y-3">
            <p className="text-xs font-bold text-black dark:text-white">Vehículos de terceros involucrados</p>
                        {value.terceros.map((t, i) => (
              <div key={i} className="rounded-xl border border-stroke p-3 dark:border-stroke-dark">
                <div className="mb-2 flex items-center justify-between">
                  <span className="rounded-md bg-gray-light px-2 py-0.5 text-[11px] font-bold text-black dark:bg-white/10 dark:text-white">Vehículo {i + 1}</span>
                  <button type="button" aria-label={`Quitar vehículo ${i + 1}`} onClick={() => onChange({ terceros: value.terceros.filter((_, k) => k !== i) })} className="text-red-600 hover:text-red-700">
                    <VscTrash className="h-4 w-4" />
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <CampoFormulario etiqueta="Conductor" requerido error={errores[`t${i}c`]}>
                    <input className="campo" value={t.conductor_nombre} onChange={(e) => cambiar(i, { conductor_nombre: e.target.value })} placeholder="Nombre" />
                  </CampoFormulario>
                  <CampoFormulario etiqueta="Licencia" requerido error={errores[`t${i}l`]}>
                    <input className="campo" value={t.licencia} onChange={(e) => cambiar(i, { licencia: e.target.value })} placeholder="N.º de licencia" />
                  </CampoFormulario>
                  <CampoFormulario etiqueta="Placa" requerido error={errores[`t${i}p`]}>
                    <input className="campo uppercase" value={t.placa} onChange={(e) => cambiar(i, { placa: e.target.value })} placeholder="Ej: 1234-ABC" />
                  </CampoFormulario>
                </div>
              </div>
            ))}
            <button type="button" onClick={() => onChange({ terceros: [...value.terceros, tercerosVacio()] })} className="btn btn-sm btn-secondary">
              <VscAdd className="h-4 w-4" />
              Vehículo
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
