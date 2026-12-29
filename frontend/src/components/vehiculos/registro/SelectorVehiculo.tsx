import React, { useEffect, useState } from 'react';
import { VscClose, VscSearch } from 'react-icons/vsc';
import { vehiculoService } from '../../../services/vehiculos/vehiculos.service';
import { useDebounce } from '../../../hooks/useDebounce';
import { SITUACION_VEHICULO } from '../tipos';
import { FUENTE_KM } from '../kilometraje/textos';
import type { VehiculoControl } from '../types';

import { BotonIcono } from '../../ui/Boton';
import { BotonTarjeta } from '../../ui/Controles';

interface Props {
  value: VehiculoControl | null;
  onChange: (v: VehiculoControl | null) => void;
  filtro?: (v: VehiculoControl) => boolean;
  textoVacio?: string;
  ayuda?: string;
}

export const SelectorVehiculo: React.FC<Props> = ({
  value,
  onChange,
  filtro,
  textoVacio = 'No hay vehículos con esa búsqueda.',
  ayuda,
}) => {
  const [q, setQ] = useState('');
  const [resultados, setResultados] = useState<VehiculoControl[]>([]);
  const [buscando, setBuscando] = useState(false);
  const qEspera = useDebounce(q, 300);

  useEffect(() => {
    if (qEspera.trim().length < 1) {
      setResultados([]);
      return;
    }
    let vivo = true;
    setBuscando(true);
    vehiculoService
      .buscarVehiculos(qEspera.trim())
      .then((r) => vivo && setResultados(filtro ? r.filter(filtro) : r))
      .catch(() => vivo && setResultados([]))
      .finally(() => vivo && setBuscando(false));
    return () => {
      vivo = false;
    };
  }, [qEspera]);

  if (value) {
    const sit = SITUACION_VEHICULO[value.situacion];
    return (
      <div className="flex items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary/5 px-4 py-3 dark:border-white/20 dark:bg-white/5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-black px-2 py-0.5 font-mono text-xs font-bold tracking-wider text-white dark:bg-white dark:text-black">
              {value.placa}
            </span>
            <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${sit.clase}`}>{sit.label}</span>
          </div>
          <p className="mt-1.5 truncate text-sm font-bold text-black dark:text-white">
            {value.comercial_actual ? `Asignado: ${value.comercial_actual}` : 'Sin asignar'}
          </p>
          <p className="text-[11px] text-body-color dark:text-body-color-dark">
            Último kilometraje: <b>{value.kilometraje_actual.toLocaleString('es-BO')} km</b>
            {value.kilometraje_fuente ? ` · ${FUENTE_KM[value.kilometraje_fuente] ?? value.kilometraje_fuente}` : ''}
          </p>
        </div>
        <BotonIcono type="button" onClick={() => onChange(null)} etiqueta="Cambiar vehículo" className="shrink-0">
          <VscClose className="h-5 w-5" />
        </BotonIcono>
      </div>
    );
  }

  return (
    <div className="relative">
      <VscSearch className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-body-color" />
      <input
        aria-label="Busca por placa, código o modelo…"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Busca por placa, código o modelo…"
        className="campo pl-11"
        autoComplete="off"
      />
      {q.trim() && (
        <div className="tarjeta absolute z-20 mt-2 max-h-64 w-full overflow-y-auto p-1">
          {buscando ? (
            <p className="px-4 py-3 text-xs text-body-color dark:text-body-color-dark">Buscando…</p>
          ) : resultados.length === 0 ? (
            <p className="px-4 py-3 text-xs text-body-color dark:text-body-color-dark">{textoVacio}</p>
          ) : (
            resultados.map((v) => (
              <BotonTarjeta
                variante="fila"
                className="flex items-center justify-between gap-3 px-4 py-2.5"
                key={v.id}
                type="button"
                onClick={() => {
                  onChange(v);
                  setQ('');
                }}
              >
                <span>
                  <span className="font-mono text-xs font-bold text-black dark:text-white">{v.placa}</span>
                  <span className="ml-2 text-xs text-body-color dark:text-body-color-dark">
                    {v.comercial_actual || 'Sin asignar'}
                  </span>
                </span>
                <span className="text-[11px] text-body-color dark:text-body-color-dark">
                  {v.kilometraje_actual.toLocaleString('es-BO')} km
                </span>
              </BotonTarjeta>
            ))
          )}
        </div>
      )}
      {ayuda && <p className="mt-1 text-[11px] text-body-color dark:text-body-color-dark">{ayuda}</p>}
    </div>
  );
};
