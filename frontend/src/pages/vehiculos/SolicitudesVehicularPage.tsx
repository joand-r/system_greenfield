import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { VscArrowRight } from 'react-icons/vsc';
import { usePaginada } from '../../hooks/usePaginada';
import { BotonRegresar } from '@/components/ui/BotonRegresar';
import { CampoBusqueda } from '../../components/ui/CampoBusqueda';
import { SkeletonTabla } from '../../components/ui/Skeleton';
import { ESPERA_OPERADOR, InsigniaEstadoSolicitud } from '../../components/vehiculos/solicitudes';
import type { SolicitudMantenimiento } from '../../components/vehiculos/solicitudes';
import { solicitudService } from '../../services/vehiculos/solicitudes.service';
import { formatFecha } from '../../utils/fecha';

const FILTROS = [
  { v: 'ATENDER', t: 'Por atender' },
  { v: 'RESERVADA', t: 'Reservadas' },
  { v: 'COMPLETADA', t: 'Completadas' },
  { v: 'CERRADAS', t: 'Rechazadas y canceladas' },
  { v: '', t: 'Todas' },
] as const;

/** Bandeja del operador: todas las solicitudes de mantenimiento (de los comerciales y del encargado) */
export const SolicitudesVehicularPage: React.FC = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const placaInicial = params.get('q') || '';
  const [todas, setTodas] = useState<SolicitudMantenimiento[] | null>(null);
  const [filtro, setFiltro] = useState<string>(placaInicial ? '' : 'ATENDER');
  const [busqueda, setBusqueda] = useState(placaInicial);
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = 'Solicitudes de mantenimiento | Control Vehicular';
    solicitudService.listar().then(setTodas).catch((e) => setError(e.message || 'No se pudieron cargar las solicitudes'));
  }, []);

  const visibles = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    // El buscador mira la placa y el taller (el taller no se muestra en la lista)
    const l = (todas || []).filter((s) => !q || s.placa.toLowerCase().includes(q) || (s.taller || '').toLowerCase().includes(q));
    if (filtro === 'ATENDER') return l.filter((s) => ESPERA_OPERADOR.includes(s.estado));
    if (filtro === 'CERRADAS') return l.filter((s) => s.estado === 'RECHAZADA' || s.estado === 'CANCELADA');
    return filtro ? l.filter((s) => s.estado === filtro) : l;
  }, [todas, filtro, busqueda]);

  const pag = usePaginada(visibles, 10, 'solicitudes');

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 font-fruitela">
      <BotonRegresar a="/admin/panel/vehiculos/control" destino="Control Vehicular" />
      <div>
        <h1 className="font-titulo text-2xl font-bold text-black dark:text-white">Solicitudes de mantenimiento</h1>
        <p className="text-xs text-body-color dark:text-body-color-dark">Las que piden los comerciales y las que registra el encargado: imprime la hoja, consigue la firma y agenda con el taller.</p>
      </div>

      <CampoBusqueda tamano="grande" value={busqueda} onChange={setBusqueda} placeholder="Buscar por placa o taller..." />

      <section className="tarjeta p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap gap-1.5" role="tablist" aria-label="Filtrar solicitudes">
          {FILTROS.map((f) => (
            <button
              key={f.v}
              role="tab"
              aria-selected={filtro === f.v}
              onClick={() => setFiltro(f.v)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${filtro === f.v ? 'bg-primary text-white' : 'bg-gray-light text-body-color hover:bg-black/5 dark:bg-white/5 dark:text-body-color-dark dark:hover:bg-white/10'}`}
            >
              {f.t}
              {f.v === 'ATENDER' && todas ? ` (${todas.filter((s) => ESPERA_OPERADOR.includes(s.estado)).length})` : ''}
            </button>
          ))}
        </div>

        {error ? (
          <p className="py-8 text-center text-sm font-semibold text-body-color dark:text-body-color-dark">{error}</p>
        ) : !todas ? (
          <SkeletonTabla sinMarco filas={4} columnas={4} />
        ) : visibles.length === 0 ? (
          <p className="py-10 text-center text-sm font-semibold text-body-color dark:text-body-color-dark">No hay solicitudes en esta vista.</p>
        ) : (
          <>
          <ul className="divide-y divide-stroke dark:divide-stroke-dark">
            {pag.visibles.map((s) => (
              <li key={s.id}>
                <button type="button" onClick={() => navigate(`/admin/panel/vehiculos/control/solicitud/${s.id}`)} className="flex w-full flex-wrap items-center justify-between gap-3 py-3.5 text-left transition-colors hover:bg-gray-light/40 dark:hover:bg-white/[0.03]">
                  <span className="flex min-w-0 items-center gap-3">
                    <span className="rounded-md bg-black px-2 py-0.5 font-mono text-xs font-bold tracking-wider text-white dark:bg-white dark:text-black">{s.placa}</span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-bold text-black dark:text-white">{s.comercial}{s.origen === 'ENCARGADO' && <span className="ml-2 rounded-md bg-gray-light px-1.5 py-0.5 text-[10px] font-bold text-body-color dark:bg-white/10 dark:text-body-color-dark">Registrada por el encargado</span>}</span>
                      <span className="block text-[11px] text-body-color dark:text-body-color-dark">{formatFecha(s.created_at)} · {[s.es_rutinario && 'Rutinario', s.es_reparacion && 'Reparación'].filter(Boolean).join(' y ')}</span>
                    </span>
                  </span>
                  <span className="flex items-center gap-3"><InsigniaEstadoSolicitud estado={s.estado} /><VscArrowRight className="h-4 w-4 text-body-color" /></span>
                </button>
              </li>
            ))}
          </ul>
          {pag.pie}
          </>
        )}
      </section>
    </div>
  );
};

export default SolicitudesVehicularPage;
