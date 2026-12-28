import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { VscArrowRight, VscBell, VscCalendar, VscCircleSlash, VscListFlat, VscPass, VscTools } from 'react-icons/vsc';
import type { IconType } from 'react-icons';
import { EncabezadoPagina } from '../../../components/ui/EncabezadoPagina';
import { CampoBusqueda } from '../../../components/ui/CampoBusqueda';
import { TablaDatos, BotonFila } from '../../../components/ui/TablaDatos';
import type { Columna } from '../../../components/ui/TablaDatos';
import { TarjetasFiltro } from '../../../components/ui/TarjetasFiltro';
import type { TonoResumen } from '../../../components/ui/TarjetasFiltro';
import {
  NOMBRE_SERVICIO_MENOR,
  InsigniaEstadoSolicitud,
  TONO_SOLICITUD,
  esperaOperador,
  siguienteDe,
} from '../../../components/vehiculos/solicitudes';
import type { SolicitudMantenimiento } from '../../../components/vehiculos/solicitudes';
import { solicitudService } from '../../../services/vehiculos/solicitudes.service';

type Filtro = 'ATENDER' | 'RESERVADA' | 'COMPLETADA' | 'CERRADAS' | '';

const cumple = (s: SolicitudMantenimiento, f: Filtro) => {
  if (f === 'ATENDER') return esperaOperador(s);
  if (f === 'CERRADAS') return s.estado === 'RECHAZADA' || s.estado === 'CANCELADA';
  return f ? s.estado === f : true;
};

const RESUMEN: { valor: Filtro; titulo: string; icono: IconType; tono: TonoResumen }[] = [
  { valor: 'ATENDER', titulo: 'Por atender', icono: VscBell, tono: 'aviso' },
  { valor: 'RESERVADA', titulo: 'Programadas', icono: VscCalendar, tono: 'violeta' },
  { valor: 'COMPLETADA', titulo: 'Completadas', icono: VscPass, tono: 'ok' },
  { valor: 'CERRADAS', titulo: 'Rechazadas o canceladas', icono: VscCircleSlash, tono: 'neutro' },
  { valor: '', titulo: 'Todas', icono: VscListFlat, tono: 'primario' },
];

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const corta = (v?: string | null) => {
  if (!v) return '';
  const d =
    v.length <= 10
      ? (() => {
          const [a, m, dia] = v.split('-').map(Number);
          return new Date(a, m - 1, dia);
        })()
      : new Date(v);
  return Number.isNaN(d.getTime()) ? '' : `${d.getDate()} ${MESES[d.getMonth()]} ${d.getFullYear()}`;
};

const Placa: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span className="inline-block rounded-md bg-black px-2 py-0.5 font-mono text-xs font-bold tracking-wider text-white dark:bg-white dark:text-black">
    {children}
  </span>
);

const Servicio: React.FC<{ s: SolicitudMantenimiento }> = ({ s }) => (
  <span className="flex flex-wrap gap-1">
    {s.es_rutinario && (
      <span className="rounded-md bg-sky-500/10 px-1.5 py-0.5 text-[10px] font-bold text-sky-700 dark:text-sky-400">
        Rutinario
      </span>
    )}
    {s.es_reparacion && (
      <span className="rounded-md bg-orange-500/10 px-1.5 py-0.5 text-[10px] font-bold text-orange-700 dark:text-orange-400">
        Reparación
      </span>
    )}
    {s.es_menor && (
      <span className="rounded-md bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
        {NOMBRE_SERVICIO_MENOR}
      </span>
    )}
  </span>
);

export const SolicitudesVehicularPage: React.FC = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const placaInicial = params.get('q') || '';
  const [todas, setTodas] = useState<SolicitudMantenimiento[] | null>(null);
  const [filtro, setFiltro] = useState<Filtro>(placaInicial ? '' : 'ATENDER');
  const [busqueda, setBusqueda] = useState(placaInicial);
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = 'Solicitudes de mantenimiento | Control Vehicular';
    solicitudService
      .listar()
      .then(setTodas)
      .catch((e) => setError(e.message || 'No se pudieron cargar las solicitudes'));
  }, []);

  const cuenta = (f: Filtro) => (todas || []).filter((s) => cumple(s, f)).length;

  const visibles = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return (todas || []).filter(
      (s) =>
        cumple(s, filtro) &&
        (!q ||
          s.placa.toLowerCase().includes(q) ||
          s.comercial.toLowerCase().includes(q) ||
          (s.taller || '').toLowerCase().includes(q)),
    );
  }, [todas, filtro, busqueda]);

  const abrir = (s: SolicitudMantenimiento) => navigate(`/admin/panel/vehiculos/control/solicitud/${s.id}`);

  const columnas: Columna<SolicitudMantenimiento>[] = [
    {
      titulo: 'Vehículo',
      render: (s) => (
        <span className="flex items-center gap-3">
          <Placa>{s.placa}</Placa>
          <span className="truncate text-[11px] font-semibold text-body-color dark:text-body-color-dark">
            {s.vehiculo}
          </span>
        </span>
      ),
    },
    {
      titulo: 'Colaborador',
      render: (s) => (
        <span className="block">
          <span className="block font-bold">{s.comercial}</span>
          {s.origen === 'ENCARGADO' && (
            <span className="text-[10px] font-semibold text-body-color dark:text-body-color-dark">
              Registrada por el encargado
            </span>
          )}
        </span>
      ),
    },
    { titulo: 'Servicio', render: (s) => <Servicio s={s} /> },
    {
      titulo: 'Solicitada',
      render: (s) => (
        <span className="whitespace-nowrap text-body-color dark:text-body-color-dark">{corta(s.created_at)}</span>
      ),
    },
    {
      titulo: 'Agenda',
      render: (s) =>
        s.fecha_agenda ? (
          <span className="block">
            <span className="block whitespace-nowrap font-semibold">
              {corta(s.fecha_agenda)}
              {s.hora_agenda_inicio ? ` · ${s.hora_agenda_inicio.slice(0, 5)}` : ''}
            </span>
            {s.taller && (
              <span className="block max-w-[180px] truncate text-[11px] text-body-color dark:text-body-color-dark">
                {s.taller}
              </span>
            )}
          </span>
        ) : (
          <span className="text-body-color dark:text-body-color-dark">Sin definir</span>
        ),
    },
    {
      titulo: 'Estado',
      render: (s) => (
        <span className="block">
          <InsigniaEstadoSolicitud estado={s.estado} />
          {siguienteDe(s) && (
            <span className="mt-1 block text-[11px] font-semibold text-body-color dark:text-body-color-dark">
              {siguienteDe(s)}
            </span>
          )}
        </span>
      ),
    },
  ];

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5 font-fruitela">
      <EncabezadoPagina
        titulo="Solicitudes de mantenimiento"
        descripcion="Las que piden los comerciales y las que registra el encargado: imprime la hoja, consigue la firma y agenda con el taller."
        icono={VscTools}
        regresarA="/admin/panel/vehiculos/control"
      />

      <TarjetasFiltro<Filtro>
        opciones={RESUMEN.map((r) => ({ ...r, cuenta: todas ? cuenta(r.valor) : null }))}
        valor={filtro}
        onChange={setFiltro}
        etiqueta="Filtrar solicitudes"
      />

      <CampoBusqueda
        tamano="grande"
        value={busqueda}
        onChange={setBusqueda}
        placeholder="Buscar por placa, colaborador o taller..."
      />

      {error ? (
        <p className="tarjeta p-8 text-center text-sm font-semibold text-body-color dark:text-body-color-dark">
          {error}
        </p>
      ) : (
        <TablaDatos
          filas={visibles}
          columnas={columnas}
          clave={(s) => s.id}
          cargando={!todas}
          nombre="solicitudes"
          onFila={abrir}
          colorFila={(s) => TONO_SOLICITUD[s.estado]}
          claseFila={(s) => (s.estado === 'RECHAZADA' || s.estado === 'CANCELADA' ? 'opacity-70' : '')}
          acciones={(s) => <BotonFila icono={VscArrowRight} titulo="Abrir solicitud" onClick={() => abrir(s)} />}
          tituloAcciones=""
          iconoVacio={VscTools}
          vacio="No hay solicitudes en esta vista."
        />
      )}
    </div>
  );
};

export default SolicitudesVehicularPage;
