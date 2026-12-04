import React, { useMemo } from 'react';
import { VscFilePdf } from 'react-icons/vsc';
import { formatFecha } from '../../../utils/fecha';
import { TarjetaDocumento } from './TarjetaDocumento';
import { tamanoLegible } from './types';
import type { ActaInfo } from './types';

interface Props {
  actas: ActaInfo[];
  onVer: (a: ActaInfo) => void;
  onDescargar: (a: ActaInfo) => void;
  vacio?: string;
}

/** Actas de entrega agrupadas por colaborador: cada persona con sus actas (la vigente y las de camionetas anteriores) */
export const PanelActas: React.FC<Props> = ({ actas, onVer, onDescargar, vacio = 'Todavía no hay actas de entrega' }) => {
  const grupos = useMemo(() => {
    const m = new Map<string, ActaInfo[]>();
    actas.forEach((a) => m.set(a.colaborador, [...(m.get(a.colaborador) || []), a]));
    return Array.from(m.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [actas]);

  if (grupos.length === 0) {
    return (
      <div className="flex min-h-[200px] flex-col items-center justify-center gap-2 text-center text-black/50 dark:text-white/40">
        <VscFilePdf className="h-8 w-8" />
        <p className="text-sm font-semibold">{vacio}</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {grupos.map(([nombre, lista]) => (
        <div key={nombre}>
          <div className="mb-3 flex items-baseline gap-3">
            <h3 className="font-titulo text-base font-bold text-black dark:text-white">{nombre}</h3>
            {lista[0].cargo && <span className="text-xs text-body-color dark:text-body-color-dark">{lista[0].cargo}</span>}
            <span className="ml-auto text-xs font-semibold text-black/45 dark:text-white/40">
              {lista.length} {lista.length === 1 ? 'acta' : 'actas'}
            </span>
          </div>
          <div className="space-y-3">
            {lista.map((a) => (
              <TarjetaDocumento
                key={String(a.id)}
                doc={{ ...a, nombre: `Camioneta ${a.placa}` }}
                subtitulo={`Entregada el ${formatFecha(a.fecha_entrega)} · ${tamanoLegible(a.tamano_bytes)}`}
                insignia={
                  <span className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-bold ${a.vigente ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400' : 'bg-gray-100 text-gray-500 dark:bg-white/10 dark:text-gray-400'}`}>
                    {a.vigente ? 'Vigente' : 'Dada de baja'}
                  </span>
                }
                onVer={() => onVer(a)}
                onDescargar={() => onDescargar(a)}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};
