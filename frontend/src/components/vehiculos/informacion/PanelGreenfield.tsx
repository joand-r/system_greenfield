import React from 'react';
import { VscCloudDownload, VscEye, VscLaw } from 'react-icons/vsc';
import { DOCUMENTOS_GREENFIELD } from './documentosGreenfield';
import type { DocumentoGreenfield } from './documentosGreenfield';

import { Boton } from '../../ui/Boton';
import { BotonTarjeta } from '../../ui/Controles';

interface Props {
  onVer: (d: DocumentoGreenfield) => void;
  onDescargar: (d: DocumentoGreenfield) => void;
}

export const PanelGreenfield: React.FC<Props> = ({ onVer, onDescargar }) => (
  <div className="space-y-4">
    <p className="text-xs text-body-color dark:text-body-color-dark">
      Aplican a todas las camionetas y a todos los colaboradores; no pertenecen a una en particular.
    </p>
    {DOCUMENTOS_GREENFIELD.map((d) => (
      <div
        key={d.codigo}
        className="flex flex-wrap items-center gap-3 rounded-2xl border border-gray-200 p-3.5 dark:border-gray-800"
      >
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary dark:bg-white/10 dark:text-white/80">
          <VscLaw className="h-6 w-6" />
        </span>
        <BotonTarjeta variante="plano" className="min-w-0 flex-1" type="button" onClick={() => onVer(d)}>
          <p className="truncate text-sm font-bold text-black dark:text-white">
            {d.codigo} · {d.nombre}
          </p>
          <p className="text-[11px] text-body-color dark:text-body-color-dark">{d.descripcion}</p>
        </BotonTarjeta>
        <div className="flex shrink-0 gap-1.5">
          <Boton type="button" onClick={() => onVer(d)} variante="secondary" tamano="sm" aria-label={`Ver ${d.nombre}`}>
            <VscEye className="h-4 w-4" />
            Ver
          </Boton>
          <Boton
            type="button"
            onClick={() => onDescargar(d)}
            variante="secondary"
            tamano="sm"
            aria-label={`Descargar ${d.nombre}`}
          >
            <VscCloudDownload className="h-4 w-4" />
          </Boton>
        </div>
      </div>
    ))}
  </div>
);
