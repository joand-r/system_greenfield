import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { VscArrowRight, VscBell, VscCircleSlash, VscFilePdf, VscListFlat, VscPass, VscPlay, VscTable, VscClearAll } from 'react-icons/vsc';
import type { IconType } from 'react-icons';
import { EncabezadoPagina } from '../../../components/ui/EncabezadoPagina';
import { CampoBusqueda } from '../../../components/ui/CampoBusqueda';
import { Boton } from '../../../components/ui/Boton';
import { Chip } from '../../../components/ui/Controles';
import SearchableSelect from '../../../components/ui/SearchableSelect';
import { TablaDatos, BotonFila, EstadoPill } from '../../../components/ui/TablaDatos';
import type { Columna, TonoFila } from '../../../components/ui/TablaDatos';
import { TarjetasFiltro } from '../../../components/ui/TarjetasFiltro';
import type { TonoResumen } from '../../../components/ui/TarjetasFiltro';
import { ESTADO_ACTIVIDAD, ESTADO_VALIDACION, TIPOS_ACTIVIDAD, getTipoActividad } from '../../../components/vehiculos';
import type { ActividadResumen, TipoActividad, VehiculoControl } from '../../../components/vehiculos';
import { descargarExcelGeneral, descargarPdfGeneral, detalleDe, fechaLarga, responsableDe } from '../../../components/vehiculos/general/reporteGeneral';
import { vehiculoService } from '../../../services/vehiculos/vehiculos.service';
import { useToast } from '../../../contexts/ToastContext';

type Estado = '' | 'EN_CURSO' | 'POR_VALIDAR' | 'FINALIZADA' | 'ANULADA';

const cumpleEstado = (a: ActividadResumen, e: Estado) => {
  if (!e) return true;
  if (e === 'POR_VALIDAR') return a.tipo === 'MANTENIMIENTO' && a.validacion === 'PENDIENTE' && a.estado !== 'ANULADA' && !!a.fecha_fin;
  return a.estado === e;
};

const RESUMEN: { valor: Estado; titulo: string; icono: IconType; tono: TonoResumen }[] = [
  { valor: 'EN_CURSO', titulo: 'En curso', icono: VscPlay, tono: 'info' },
  { valor: 'POR_VALIDAR', titulo: 'Por validar', icono: VscBell, tono: 'aviso' },
  { valor: 'FINALIZADA', titulo: 'Finalizados', icono: VscPass, tono: 'ok' },
  { valor: 'ANULADA', titulo: 'Anulados', icono: VscCircleSlash, tono: 'neutro' },
  { valor: '', titulo: 'Todos', icono: VscListFlat, tono: 'primario' },
];

const tonoDe = (a: ActividadResumen): TonoFila =>
  a.estado === 'ANULADA' ? 'neutro' : cumpleEstado(a, 'POR_VALIDAR') ? 'aviso' : a.estado === 'EN_CURSO' ? 'info' : 'ok';

const Placa: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span className="inline-block rounded-md bg-black px-2 py-0.5 font-mono text-xs font-bold tracking-wider text-white dark:bg-white dark:text-black">{children}</span>
);

const campoFecha =
  'rounded-lg border border-stroke bg-white px-3 py-2 text-xs font-semibold text-black outline-none focus:border-primary dark:border-stroke-dark dark:bg-dark dark:text-white';

/** Control General: todas las camionetas y todos sus eventos en una sola tabla, con filtros y reporte en PDF o Excel. */
export const ControlGeneralPage: React.FC = () => {
  const toast = useToast();
  const navigate = useNavigate();
  const [todas, setTodas] = useState<ActividadResumen[] | null>(null);
  const [vehiculos, setVehiculos] = useState<VehiculoControl[]>([]);
  const [error, setError] = useState('');
  const [activo, setActivo] = useState('');
  const [tipo, setTipo] = useState<TipoActividad | ''>('');
  const [estado, setEstado] = useState<Estado>('');
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [generando, setGenerando] = useState<'PDF' | 'EXCEL' | null>(null);

  useEffect(() => {
    document.title = 'Control General | Vehículos';
    vehiculoService
      .listarActividades({ limite: 5000 })
      .then((r) => setTodas([...r].sort((a, b) => `${b.fecha_inicio}${b.hora_inicio || ''}`.localeCompare(`${a.fecha_inicio}${a.hora_inicio || ''}`))))
      .catch((e) => setError(e?.response?.data?.message || e.message || 'No se pudieron cargar los eventos'));
    vehiculoService.buscarVehiculos('').then(setVehiculos).catch(() => setVehiculos([]));
  }, []);

  // Los filtros se combinan: camioneta + evento + fechas + texto. El estado (tarjetas) se cuenta sobre lo demás.
  const sinEstado = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return (todas || []).filter((a) => {
      if (activo && String(a.activo_id) !== activo) return false;
      if (tipo && a.tipo !== tipo) return false;
      if (desde && (a.fecha_inicio || '') < desde) return false;
      if (hasta && (a.fecha_inicio || '') > hasta) return false;
      if (!q) return true;
      return [a.placa, a.vehiculo, a.codigo, a.comercial, a.comercial_nuevo, a.taller, a.lugar, a.conductor, a.motivo].some((v) => (v || '').toLowerCase().includes(q));
    });
  }, [todas, activo, tipo, desde, hasta, busqueda]);

  const visibles = useMemo(() => sinEstado.filter((a) => cumpleEstado(a, estado)), [sinEstado, estado]);
  const cuenta = (e: Estado) => sinEstado.filter((a) => cumpleEstado(a, e)).length;

  // Cuántos hay de cada evento, con los demás filtros aplicados
  const porTipo = useMemo(() => {
    const m = new Map<string, number>();
    (todas || []).filter((a) => {
      if (activo && String(a.activo_id) !== activo) return false;
      if (desde && (a.fecha_inicio || '') < desde) return false;
      if (hasta && (a.fecha_inicio || '') > hasta) return false;
      return cumpleEstado(a, estado);
    }).forEach((a) => m.set(a.tipo, (m.get(a.tipo) ?? 0) + 1));
    return m;
  }, [todas, activo, desde, hasta, estado]);

  const hayFiltros = !!(activo || tipo || estado || desde || hasta || busqueda.trim());
  const limpiar = () => { setActivo(''); setTipo(''); setEstado(''); setDesde(''); setHasta(''); setBusqueda(''); };

  const opcionesVehiculo = useMemo(
    () => [{ id: '', label: 'Todas las camionetas' }, ...vehiculos.map((v) => ({ id: String(v.id), label: v.placa || v.nombre, sublabel: v.nombre }))],
    [vehiculos],
  );

  const filtrosTexto = (): string[] => {
    const f: string[] = [];
    const v = vehiculos.find((x) => String(x.id) === activo);
    if (activo) f.push(`Camioneta: ${v?.placa || v?.nombre || activo}`);
    if (tipo) f.push(`Evento: ${getTipoActividad(tipo).label}`);
    if (estado) f.push(`Estado: ${RESUMEN.find((r) => r.valor === estado)?.titulo}`);
    if (desde || hasta) f.push(`Período: ${desde ? fechaLarga(desde) : 'inicio'} al ${hasta ? fechaLarga(hasta) : 'hoy'}`);
    if (busqueda.trim()) f.push(`Búsqueda: "${busqueda.trim()}"`);
    return f;
  };

  const reporte = async (formato: 'PDF' | 'EXCEL') => {
    setGenerando(formato);
    try {
      await (formato === 'PDF' ? descargarPdfGeneral : descargarExcelGeneral)(visibles, { filtros: filtrosTexto() });
    } catch {
      toast.error('Error', 'No se pudo generar el reporte. Intenta de nuevo.');
    } finally {
      setGenerando(null);
    }
  };

  const abrir = (a: ActividadResumen) => navigate(`/admin/panel/vehiculos/control/actividad/${a.id}`);

  const columnas: Columna<ActividadResumen>[] = [
    {
      titulo: 'Fecha',
      render: (a) => (
        <span className="block whitespace-nowrap">
          <span className="block font-semibold">{fechaLarga(a.fecha_inicio)}{a.hora_inicio ? ` · ${a.hora_inicio}` : ''}</span>
          {a.fecha_fin && a.fecha_fin !== a.fecha_inicio && <span className="block text-[11px] text-body-color dark:text-body-color-dark">hasta {fechaLarga(a.fecha_fin)}</span>}
        </span>
      ),
    },
    {
      titulo: 'Camioneta',
      render: (a) => (
        <span className="flex items-center gap-3">
          <Placa>{a.placa}</Placa>
          <span className="truncate text-[11px] font-semibold text-body-color dark:text-body-color-dark">{a.vehiculo}</span>
        </span>
      ),
    },
    {
      titulo: 'Evento',
      render: (a) => {
        const t = getTipoActividad(a.tipo);
        return (
          <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold ${t.clase}`}>
            <t.icono className="h-3.5 w-3.5" />
            {t.label}
          </span>
        );
      },
    },
    { titulo: 'Responsable', render: (a) => <span className="block max-w-[200px] truncate font-semibold">{responsableDe(a) || '—'}</span> },
    { titulo: 'Detalle', ocultarMovil: true, render: (a) => <span className="block max-w-[260px] truncate text-body-color dark:text-body-color-dark" title={detalleDe(a)}>{detalleDe(a) || '—'}</span> },
    { titulo: 'Km', derecha: true, render: (a) => <span className="whitespace-nowrap text-body-color dark:text-body-color-dark">{a.kilometraje > 0 ? a.kilometraje.toLocaleString('es-BO') : '—'}</span> },
    {
      titulo: 'Estado',
      render: (a) => (
        <span className="block">
          <EstadoPill tono={tonoDe(a)}>{ESTADO_ACTIVIDAD[a.estado].label}</EstadoPill>
          {a.tipo === 'MANTENIMIENTO' && a.validacion && a.estado !== 'ANULADA' && (
            <span className="mt-1 block text-[11px] font-semibold text-body-color dark:text-body-color-dark">{ESTADO_VALIDACION[a.validacion].label}</span>
          )}
        </span>
      ),
    },
  ];

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5 font-fruitela">
      <EncabezadoPagina
        titulo="Control General"
        descripcion="Todas las camionetas y todo lo que les ha pasado: entregas, mantenimientos, préstamos, siniestros y más."
        icono={VscListFlat}
        regresarA="/admin/panel/vehiculos/control"
        acciones={
          <>
            <Boton variante="secondary" icono={VscTable} cargando={generando === 'EXCEL'} disabled={generando !== null || !visibles.length} onClick={() => reporte('EXCEL')}>Excel</Boton>
            <Boton icono={VscFilePdf} cargando={generando === 'PDF'} disabled={generando !== null || !visibles.length} onClick={() => reporte('PDF')}>Reporte PDF</Boton>
          </>
        }
      />

      <TarjetasFiltro<Estado> opciones={RESUMEN.map((r) => ({ ...r, cuenta: todas ? cuenta(r.valor) : null }))} valor={estado} onChange={setEstado} etiqueta="Filtrar por estado" />

      {/* Filtros: camioneta, evento y fechas */}
      <section className="tarjeta space-y-3 p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[220px] flex-1">
            <SearchableSelect placeholder="Todas las camionetas" label="Camioneta" value={activo} options={opcionesVehiculo} onChange={setActivo} />
          </div>
          <label className="flex flex-col gap-1 text-[11px] font-bold text-body-color dark:text-body-color-dark">
            Desde
            <input type="date" value={desde} max={hasta || undefined} onChange={(e) => setDesde(e.target.value)} className={campoFecha} />
          </label>
          <label className="flex flex-col gap-1 text-[11px] font-bold text-body-color dark:text-body-color-dark">
            Hasta
            <input type="date" value={hasta} min={desde || undefined} onChange={(e) => setHasta(e.target.value)} className={campoFecha} />
          </label>
          {hayFiltros && <Boton variante="soft" icono={VscClearAll} onClick={limpiar}>Quitar filtros</Boton>}
        </div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Evento">
          <Chip activo={tipo === ''} onClick={() => setTipo('')}>Todos los eventos</Chip>
          {TIPOS_ACTIVIDAD.filter((t) => (porTipo.get(t.value) ?? 0) > 0 || tipo === t.value).map((t) => (
            <Chip key={t.value} activo={tipo === t.value} icono={t.icono} onClick={() => setTipo(tipo === t.value ? '' : t.value)}>
              {t.label} · {porTipo.get(t.value) ?? 0}
            </Chip>
          ))}
        </div>
      </section>

      <CampoBusqueda tamano="grande" value={busqueda} onChange={setBusqueda} placeholder="Buscar por placa, código, responsable, taller o detalle..." />

      {error ? (
        <p className="tarjeta p-8 text-center text-sm font-semibold text-body-color dark:text-body-color-dark">{error}</p>
      ) : (
        <TablaDatos
          filas={visibles}
          columnas={columnas}
          clave={(a) => a.id}
          cargando={!todas}
          nombre="eventos"
          porPagina={15}
          onFila={abrir}
          colorFila={tonoDe}
          claseFila={(a) => (a.estado === 'ANULADA' ? 'opacity-60' : '')}
          acciones={(a) => <BotonFila icono={VscArrowRight} titulo="Abrir evento" onClick={() => abrir(a)} />}
          tituloAcciones=""
          iconoVacio={VscListFlat}
          vacio="No hay eventos con estos filtros."
        />
      )}
    </div>
  );
};

export default ControlGeneralPage;
