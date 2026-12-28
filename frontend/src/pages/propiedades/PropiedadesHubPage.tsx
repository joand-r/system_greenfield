import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { VscArrowRight, VscCheck, VscDashboard, VscInbox, VscPackage, VscTools, VscWarning } from 'react-icons/vsc';
import { LiaGasPumpSolid, LiaTractorSolid } from 'react-icons/lia';
import { PaginaProp } from '../../components/propiedades/comunes';
import { SegmentedSwitch } from '../../components/ui/SegmentedSwitch';
import { EstadoPill, type TonoFila } from '../../components/ui/TablaDatos';
import { Insignia } from '../../components/ui/Insignia';
import {
  Anillo,
  BarraProgreso,
  Cambio,
  Columnas,
  Panel,
  SinDatosProp,
  Sparkline,
  Tubo,
} from '../../components/propiedades/graficos/GraficosProp';
import { calcularEstadisticas } from '../../components/propiedades/graficos/estadisticas';
import {
  avisosFueraDeTiempo,
  resultadosDeMantenimiento,
} from '../../components/propiedades/equipos/plazosMantenimiento';
import { InsigniaResultado } from '../../components/propiedades/equipos/HistorialMantenimiento';
import { EstadoTareaCelda, urgenciaTarea } from '../../components/propiedades/equipos/CuandoToca';
import { cant, fechaCorta } from '../../components/propiedades/dominio/format';
import { hoyISO } from '../../utils/fecha';
import { colorPorNivel } from '../../components/propiedades/equipos/TarjetaTanque';
import { usePropiedades } from '../../services/propiedades/usePropiedades';
import { estadoTareas, lecturaActual, type EstadoTarea } from '../../services/propiedades/store';
import { ESTADOS_EQUIPO } from './EquiposPage';
import { tieneAcceso } from '../../config/accesos';
import { useAuth } from '../../contexts/AuthContext';

type Periodo = '7' | '30' | '90';

const num = (n: number, dec = 0) => n.toLocaleString('es-BO', { maximumFractionDigits: dec });
const plural = (n: number, uno: string, varios: string) => `${num(n)} ${n === 1 ? uno : varios}`;

const veredicto = (n: number | null): { texto: string; color: string } => {
  if (n === null) return { texto: 'Todavía no hay tareas que medir', color: '#9ca3af' };
  if (n >= 85) return { texto: 'Todo al día', color: '#6ee7b7' };
  if (n >= 70) return { texto: 'Casi al día', color: '#bef264' };
  if (n >= 50) return { texto: 'Hay atrasos', color: '#fcd34d' };
  return { texto: 'Muchos atrasos', color: '#fca5a5' };
};

const SEMANAS = ['-7', '-6', '-5', '-4', '-3', '-2', '-1', 'Esta'];
const ORDEN_TAREA: Record<EstadoTarea['estado'], number> = { vencida: 0, proxima: 1, sin_historial: 2, al_dia: 3 };

const isoDesde = (delta: number): string => {
  const d = new Date(`${hoyISO()}T00:00:00`);
  d.setDate(d.getDate() + delta);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const Cifra: React.FC<{
  icono: React.ElementType;
  etiqueta: string;
  valor: string;
  pie: string;
  dias: number[];
  cambio: number | null;
  vacio?: string;
}> = ({ icono: Icono, etiqueta, valor, pie, dias, cambio, vacio }) => (
  <div className="tarjeta flex flex-col gap-2 p-4">
    <div className="flex items-center justify-between gap-2">
      <p className="text-xs font-bold uppercase tracking-wide text-body-color dark:text-body-color-dark">{etiqueta}</p>
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary dark:bg-white/10 dark:text-white">
        <Icono className="h-4 w-4" />
      </span>
    </div>
    <p className="font-titulo text-2xl font-bold text-black dark:text-white">{valor}</p>
    <Sparkline datos={dias} descripcion={`${etiqueta}: evolución diaria`} />
    <div className="flex flex-wrap items-center justify-between gap-1">
      <p className="text-[11px] text-body-color dark:text-body-color-dark">{pie}</p>
      <Cambio valor={cambio} vacio={vacio} />
    </div>
  </div>
);

export const PropiedadesHubPage: React.FC = () => {
  const p = usePropiedades();
  const { tienePermiso } = useAuth();
  const [periodo, setPeriodo] = useState<Periodo>('30');
  useEffect(() => {
    document.title = 'Propiedades | Sistema de Activos';
  }, []);

  const dias = Number(periodo);
  const s = p.listo ? calcularEstadisticas(p, dias) : null;
  const ver = (clave: string) => tieneAcceso(tienePermiso, clave);

  const puede = { inv: ver('prop_inventario'), equ: ver('prop_equipos'), comb: ver('prop_combustible') };
  const tanquesBajos = s?.tanques.filter((t) => t.nivel !== null && t.nivel < 0.2).length ?? 0;

  const equipos = p.e.equipos.filter((q) => p.enAlcance(q.propiedadId) && q.estado !== 'baja');
  const filasEquipo = equipos
    .map((q) => {
      const ts = estadoTareas(p.e, q);
      const cuenta = (k: EstadoTarea['estado']) => ts.filter((t) => t.estado === k).length;
      const ultimo =
        p.e.mantenimientos
          .filter((m) => m.equipoId === q.id)
          .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id - a.id)[0] ?? null;
      return {
        q,
        ts,
        vencidas: cuenta('vencida'),
        proximas: cuenta('proxima'),
        alDia: cuenta('al_dia'),
        sinRegistro: cuenta('sin_historial'),
        ultimo,
        lectura: lecturaActual(p.e, q),
      };
    })
    .sort((a, b) => b.vencidas - a.vencidas || b.proximas - a.proximas || a.q.nombre.localeCompare(b.q.nombre));
  const tareasQueTocan = filasEquipo
    .flatMap((f) =>
      f.ts.filter((t) => t.estado === 'vencida' || t.estado === 'proxima').map((t) => ({ ...t, equipo: f.q })),
    )
    .sort(
      (a, b) =>
        ORDEN_TAREA[a.estado] - ORDEN_TAREA[b.estado] ||
        urgenciaTarea(b, b.equipo.tipoMedidor) - urgenciaTarea(a, a.equipo.tipoMedidor),
    );
  const ultimosMant = p.e.mantenimientos
    .filter((m) => equipos.some((q) => q.id === m.equipoId))
    .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id - a.id)
    .slice(0, 5);

  const totalTareas = s
    ? s.flota.tareasAlDia + s.flota.tareasProximas + s.flota.tareasVencidas + s.flota.tareasSinHistorial
    : 0;
  const medibles = s ? s.flota.tareasAlDia + s.flota.tareasProximas + s.flota.tareasVencidas : 0;
  const puntaje = s && medibles > 0 ? Math.round((s.flota.tareasAlDia / medibles) * 100) : null;
  const v = veredicto(puntaje);

  const fueraDeTiempo = s ? avisosFueraDeTiempo(p.e, equipos, isoDesde(-dias)).length : 0;
  const limite = isoDesde(7);
  const porPagar = p.e.entradas.filter(
    (x) =>
      p.enAlcance(p.e.depositos.find((d) => d.id === x.depositoId)?.propiedadId) &&
      x.condicion === 'credito' &&
      !x.pagada &&
      x.vence &&
      x.vence <= limite,
  ).length;

  const porRevisar = p.puede.aprobar
    ? p.e.solicitudes.filter((x) => x.estado === 'enviada' && x.solicitanteId !== p.yo.id).length
    : 0;
  const mias = p.e.solicitudes.filter((x) => x.solicitanteId === p.yo.id);
  const observadas = mias.filter((x) => x.estado === 'observada').length;
  const aprobadasSinHacer = mias.filter((x) => x.estado === 'aprobada').length;

  const bandeja = p.puede.aprobar
    ? p.e.solicitudes
        .filter((x) => x.estado === 'enviada' && x.solicitanteId !== p.yo.id)
        .sort((a, b) => Number(b.urgencia === 'urgente') - Number(a.urgencia === 'urgente') || a.id - b.id)
    : [];
  const urgentesBandeja = bandeja.filter((x) => x.urgencia === 'urgente').length;
  const hace = (fecha: string) => {
    const n = Math.max(
      0,
      Math.round((Date.parse(`${hoyISO()}T00:00:00`) - Date.parse(`${fecha.slice(0, 10)}T00:00:00`)) / 86400000),
    );
    return n === 0 ? 'hoy' : n === 1 ? 'hace 1 día' : `hace ${n} días`;
  };

  const alertas = s
    ? [
        {
          n: porRevisar,
          texto:
            porRevisar === 1 ? 'solicitud de mantenimiento por revisar' : 'solicitudes de mantenimiento por revisar',
          ruta: '/admin/propiedades/solicitudes/bandeja',
          clave: 'prop_solicitudes_aprobar',
          tono: 'aviso',
        },
        {
          n: observadas,
          texto: observadas === 1 ? 'solicitud observada por Contabilidad' : 'solicitudes observadas por Contabilidad',
          ruta: '/admin/propiedades/solicitudes',
          clave: 'prop_solicitudes',
          tono: 'aviso',
        },
        {
          n: aprobadasSinHacer,
          texto: aprobadasSinHacer === 1 ? 'solicitud aprobada por ejecutar' : 'solicitudes aprobadas por ejecutar',
          ruta: '/admin/propiedades/solicitudes',
          clave: 'prop_solicitudes',
          tono: 'aviso',
        },
        {
          n: s.flota.tareasVencidas,
          texto: s.flota.tareasVencidas === 1 ? 'mantenimiento vencido' : 'mantenimientos vencidos',
          ruta: '/admin/propiedades/equipos',
          clave: 'prop_equipos',
          tono: 'error',
        },
        {
          n: s.flota.tareasProximas,
          texto: s.flota.tareasProximas === 1 ? 'mantenimiento próximo' : 'mantenimientos próximos',
          ruta: '/admin/propiedades/equipos',
          clave: 'prop_equipos',
          tono: 'aviso',
        },
        {
          n: fueraDeTiempo,
          texto:
            fueraDeTiempo === 1
              ? `mantenimiento hecho fuera de tiempo (${dias} días)`
              : `mantenimientos hechos fuera de tiempo (${dias} días)`,
          ruta: '/admin/propiedades/mantenimiento',
          clave: 'prop_equipos',
          tono: 'aviso',
        },
        {
          n: s.flota.mantenimiento,
          texto: s.flota.mantenimiento === 1 ? 'equipo en taller' : 'equipos en taller',
          ruta: '/admin/propiedades/equipos',
          clave: 'prop_equipos',
          tono: 'aviso',
        },
        {
          n: s.inventario.sin,
          texto: s.inventario.sin === 1 ? 'ítem sin stock' : 'ítems sin stock',
          ruta: '/admin/propiedades/inventario',
          clave: 'prop_inventario',
          tono: 'error',
        },
        {
          n: s.inventario.bajo,
          texto: s.inventario.bajo === 1 ? 'ítem bajo su mínimo' : 'ítems bajo su mínimo',
          ruta: '/admin/propiedades/inventario',
          clave: 'prop_inventario',
          tono: 'aviso',
        },
        {
          n: tanquesBajos,
          texto: tanquesBajos === 1 ? 'tanque bajo el 20 %' : 'tanques bajo el 20 %',
          ruta: '/admin/propiedades/combustible',
          clave: 'prop_combustible',
          tono: 'aviso',
        },
        {
          n: porPagar,
          texto:
            porPagar === 1
              ? 'compra a crédito por pagar (vence en 7 días)'
              : 'compras a crédito por pagar (vencen en 7 días)',
          ruta: '/admin/propiedades/entradas',
          clave: 'prop_inventario',
          tono: 'aviso',
        },
        {
          n: s.incidentes.total,
          texto:
            s.incidentes.total === 1 ? 'incidente de herramientas (90 días)' : 'incidentes de herramientas (90 días)',
          ruta: '/admin/propiedades/ajustes',
          clave: 'prop_control_stock',
          tono: 'aviso',
        },
      ].filter((a) => a.n > 0 && ver(a.clave))
    : [];

  const barras = s
    ? [
        { etiqueta: 'Al día', n: s.flota.tareasAlDia, color: '#6ee7b7' },
        { etiqueta: 'Próximas', n: s.flota.tareasProximas, color: '#fcd34d' },
        { etiqueta: 'Vencidas', n: s.flota.tareasVencidas, color: '#fca5a5' },
        { etiqueta: 'Sin registro', n: s.flota.tareasSinHistorial, color: '#d1d5db' },
      ]
    : [];

  return (
    <PaginaProp
      titulo="Propiedades"
      descripcion="Qué pide atención hoy: mantenimientos, inventario, tanques y equipos."
      icono={LiaTractorSolid}
      regresarA="/admin/panel"
      acciones={
        <SegmentedSwitch<Periodo>
          value={periodo}
          onChange={setPeriodo}
          aria-label="Período"
          options={[
            { value: '7', label: '7 días' },
            { value: '30', label: '30 días' },
            { value: '90', label: '90 días' },
          ]}
        />
      }
    >
      {s && (
        <>
          <div className="grid gap-4 lg:grid-cols-3">
            {puede.equ && (
              <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#06402B] via-[#0a5a3c] to-[#0f7a52] p-6 text-white shadow-lg lg:col-span-2">
                <div
                  aria-hidden
                  className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/5"
                />
                <div
                  aria-hidden
                  className="pointer-events-none absolute -bottom-20 right-24 h-48 w-48 rounded-full bg-white/5"
                />
                <div className="relative flex flex-col items-center gap-6 sm:flex-row">
                  <div className="flex flex-col items-center gap-1">
                    <Anillo
                      valor={puntaje}
                      color={v.color}
                      descripcion={
                        puntaje === null ? 'Sin tareas' : `Tareas de mantenimiento al día: ${puntaje} de 100`
                      }
                    />
                    <p className="text-sm font-bold" style={{ color: v.color }}>
                      {v.texto}
                    </p>
                  </div>
                  <div className="w-full flex-1">
                    <h2 className="font-titulo text-lg font-bold">Mantenimiento de la maquinaria</h2>
                    <p className="mb-3 text-[11px] text-white/70">
                      Cuántas tareas del plan de cada equipo están al día.
                    </p>
                    <ul className="space-y-2.5">
                      {barras.map((b) => (
                        <li key={b.etiqueta}>
                          <div className="mb-1 flex items-baseline justify-between gap-2 text-xs">
                            <span className="font-bold">{b.etiqueta}</span>
                            <span className="truncate text-white/70">
                              {totalTareas > 0 ? plural(b.n, 'tarea', 'tareas') : 'sin tareas todavía'}
                            </span>
                          </div>
                          <BarraProgreso
                            ratio={totalTareas > 0 ? b.n / totalTareas : 0}
                            claro
                            color={b.n === 0 ? 'transparent' : b.color}
                          />
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </section>
            )}

            <Panel
              className={puede.equ ? '' : 'lg:col-span-3'}
              titulo="Pide atención"
              subtitulo="Toca una fila para ir a resolverla"
            >
              {alertas.length === 0 ? (
                <div className="flex flex-1 flex-col items-center justify-center gap-2 py-6 text-center">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950/40">
                    <VscCheck className="h-6 w-6" />
                  </span>
                  <p className="text-sm font-bold text-black dark:text-white">Nada pendiente</p>
                  <p className="text-[11px] text-body-color dark:text-body-color-dark">
                    No hay vencimientos, faltantes ni atrasos.
                  </p>
                </div>
              ) : (
                <ul className="space-y-1.5">
                  {alertas.map((a) => (
                    <li key={a.texto}>
                      <Link
                        to={a.ruta}
                        className="flex items-center gap-3 rounded-xl p-1.5 transition-colors hover:bg-gray-light dark:hover:bg-white/10"
                      >
                        <span
                          className={`flex h-8 min-w-[2rem] items-center justify-center rounded-lg px-1.5 font-titulo text-sm font-bold ${a.tono === 'error' ? 'bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-400' : 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400'}`}
                        >
                          {a.n}
                        </span>
                        <span className="min-w-0 flex-1 text-xs font-semibold text-black dark:text-white">
                          {a.texto}
                        </span>
                        <VscArrowRight className="h-3.5 w-3.5 shrink-0 text-body-color" />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>

          {p.puede.aprobar && (
            <Panel
              titulo="Bandeja de solicitudes"
              subtitulo="Mantenimientos que esperan tu revisión, las urgentes primero"
              derecha={
                <Link
                  to="/admin/propiedades/solicitudes/bandeja"
                  className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline dark:text-white"
                >
                  Abrir bandeja <VscArrowRight className="h-3.5 w-3.5" />
                </Link>
              }
            >
              {bandeja.length === 0 ? (
                <div className="flex items-center gap-3 rounded-xl bg-emerald-50 p-4 dark:bg-emerald-950/30">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950/40">
                    <VscCheck className="h-5 w-5" />
                  </span>
                  <p className="text-sm font-bold text-black dark:text-white">No hay solicitudes pendientes</p>
                </div>
              ) : (
                <>
                  <div className="mb-3 flex flex-wrap items-center gap-3">
                    <span className="flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2 dark:bg-amber-950/30">
                      <VscInbox className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                      <span className="font-titulo text-xl font-bold text-black dark:text-white">{bandeja.length}</span>
                      <span className="text-[11px] font-bold text-body-color dark:text-body-color-dark">
                        {bandeja.length === 1 ? 'pendiente' : 'pendientes'}
                      </span>
                    </span>
                    {urgentesBandeja > 0 && (
                      <span className="flex items-center gap-2 rounded-xl bg-red-50 px-3 py-2 dark:bg-red-950/30">
                        <VscWarning className="h-5 w-5 text-red-600 dark:text-red-400" />
                        <span className="font-titulo text-xl font-bold text-black dark:text-white">
                          {urgentesBandeja}
                        </span>
                        <span className="text-[11px] font-bold text-body-color dark:text-body-color-dark">
                          {urgentesBandeja === 1 ? 'urgente' : 'urgentes'}
                        </span>
                      </span>
                    )}
                  </div>
                  <ul className={`grid gap-x-6 ${bandeja.length > 2 ? 'lg:grid-cols-2' : ''}`}>
                    {bandeja.slice(0, 6).map((x) => (
                      <li key={x.id} className="border-b border-stroke last:border-b-0 dark:border-stroke-dark">
                        <Link
                          to="/admin/propiedades/solicitudes/bandeja"
                          className="flex items-center gap-3 rounded-lg py-2.5 transition-colors hover:bg-gray-light dark:hover:bg-white/10"
                        >
                          <span
                            className={`h-9 w-1 shrink-0 rounded-full ${x.urgencia === 'urgente' ? 'bg-red-500' : 'bg-amber-400'}`}
                          />
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center gap-2">
                              <span className="truncate text-xs font-bold text-black dark:text-white">{x.equipo}</span>
                              {x.urgencia === 'urgente' && <EstadoPill tono="peligro">Urgente</EstadoPill>}
                            </span>
                            <span className="block truncate text-[11px] text-body-color dark:text-body-color-dark">
                              {x.descripcion}
                            </span>
                            <span className="block truncate text-[11px] text-body-color dark:text-body-color-dark">
                              {x.numero} · {x.propiedad} · {x.solicitante}
                            </span>
                          </span>
                          <span className="shrink-0 text-[11px] text-body-color dark:text-body-color-dark">
                            {hace(x.fecha)}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                  {bandeja.length > 6 && (
                    <p className="pt-2 text-[11px] text-body-color dark:text-body-color-dark">
                      y {bandeja.length - 6} más en la bandeja
                    </p>
                  )}
                </>
              )}
            </Panel>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {puede.comb && (
              <Cifra
                icono={LiaGasPumpSolid}
                etiqueta="Diésel cargado hoy"
                valor={`${num(s.litrosDia.valor)} L`}
                pie={`ayer ${num(s.litrosDia.previo)} L`}
                dias={s.litrosDia.dias}
                cambio={s.litrosDia.cambio}
                vacio="sin cargas ayer"
              />
            )}
            {puede.inv && (
              <Cifra
                icono={VscPackage}
                etiqueta="Salidas de insumos hoy"
                valor={num(s.salidasDia.valor)}
                pie={`ayer ${num(s.salidasDia.previo)}`}
                dias={s.salidasDia.dias}
                cambio={s.salidasDia.cambio}
                vacio="sin salidas ayer"
              />
            )}
            {puede.equ && (
              <Cifra
                icono={VscDashboard}
                etiqueta="Rendimiento de equipos"
                valor={s.rendimiento.lh === null ? '—' : `${num(s.rendimiento.lh, 1)} L/h`}
                pie={
                  s.rendimiento.lh === null
                    ? `sin horas de motor en ${dias} días`
                    : `${num(s.rendimiento.horas, 1)} h de motor · ${num(s.rendimiento.litros)} L · ${dias} días`
                }
                dias={s.rendimiento.dias}
                cambio={s.rendimiento.cambio}
              />
            )}
          </div>

          {puede.comb && (
            <div className="grid gap-4 lg:grid-cols-3">
              <Panel
                titulo="Nivel de los tanques"
                subtitulo="Cuánto queda en cada uno"
                derecha={<LiaGasPumpSolid className="h-5 w-5 text-primary dark:text-white" />}
              >
                {s.tanques.length === 0 ? (
                  <SinDatosProp texto="No hay tanques de combustible" />
                ) : (
                  <div className="flex flex-wrap justify-center gap-x-3 gap-y-4">
                    {s.tanques.map((t) => (
                      <Tubo
                        key={t.id}
                        nombre={t.nombre}
                        propiedad={p.visibles.length > 1 ? t.propiedad : undefined}
                        litros={t.litros}
                        nivel={t.nivel}
                        color={colorPorNivel(t.nivel)}
                      />
                    ))}
                  </div>
                )}
              </Panel>
              <Panel
                className="lg:col-span-2"
                titulo="Litros por semana"
                subtitulo="Diésel cargado, últimas 8 semanas (−1 = la semana pasada)"
              >
                {s.litrosSemanales.some((x) => x > 0) ? (
                  <Columnas datos={s.litrosSemanales} unidad="L" etiquetas={SEMANAS} />
                ) : (
                  <SinDatosProp texto="Todavía no hay cargas de combustible" />
                )}
              </Panel>
            </div>
          )}

          {(puede.equ || puede.inv) && (
            <div className="grid gap-4 lg:grid-cols-2">
              {puede.equ && (
                <Panel
                  titulo="Mantenimientos que tocan"
                  subtitulo="Tareas vencidas y próximas, las más urgentes primero"
                  derecha={<VscTools className="h-5 w-5 text-primary dark:text-white" />}
                >
                  {tareasQueTocan.length === 0 ? (
                    <SinDatosProp texto="No hay mantenimientos vencidos ni próximos" />
                  ) : (
                    <ul className="divide-y divide-stroke dark:divide-stroke-dark">
                      {tareasQueTocan.slice(0, 6).map((t) => (
                        <li key={`${t.equipo.id}-${t.tarea.id}`}>
                          <Link
                            to={`/admin/propiedades/equipos/${t.equipo.id}?vista=plan`}
                            className="flex items-center justify-between gap-3 rounded-lg py-2.5 transition-colors hover:bg-gray-light dark:hover:bg-white/10"
                          >
                            <span className="min-w-0">
                              <span className="block truncate text-xs font-bold text-black dark:text-white">
                                {t.tarea.nombre}
                              </span>
                              <span className="block truncate text-[11px] text-body-color dark:text-body-color-dark">
                                {t.equipo.nombre} · {t.equipo.codigo}
                              </span>
                            </span>
                            <EstadoTareaCelda tarea={t} tipoMedidor={t.equipo.tipoMedidor} />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                  {tareasQueTocan.length > 6 && (
                    <p className="pt-2 text-[11px] text-body-color dark:text-body-color-dark">
                      y {tareasQueTocan.length - 6} más en la hoja de vida de cada equipo
                    </p>
                  )}
                </Panel>
              )}

              {puede.inv && (
                <Panel
                  titulo="Ítems por reponer"
                  subtitulo="Los que están bajo su stock mínimo"
                  derecha={<VscPackage className="h-5 w-5 text-primary dark:text-white" />}
                >
                  {s.inventario.porReponer.length === 0 ? (
                    <SinDatosProp texto="Ningún ítem está bajo su mínimo" />
                  ) : (
                    <>
                      <p className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-bold">
                        <span className="text-red-600 dark:text-red-400">
                          {plural(s.inventario.sin, 'ítem sin stock', 'ítems sin stock')}
                        </span>
                        <span className="text-amber-600 dark:text-amber-400">
                          {plural(s.inventario.bajo, 'ítem bajo el mínimo', 'ítems bajo el mínimo')}
                        </span>
                      </p>
                      <ul className="space-y-3">
                        {s.inventario.porReponer.slice(0, 6).map((r) => (
                          <li key={r.item.id} className="space-y-1">
                            <div className="flex items-baseline justify-between gap-2 text-xs">
                              <span className="truncate font-bold text-black dark:text-white">{r.item.nombre}</span>
                              <span className="shrink-0 text-body-color dark:text-body-color-dark">
                                {num(r.total, 1)} de {num(r.item.stockMinimo, 1)}{' '}
                                {p.lista(r.item.unidadId).toLowerCase()}
                              </span>
                            </div>
                            <BarraProgreso ratio={r.cobertura} color={r.sin ? '#dc2626' : '#d9a21b'} />
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                </Panel>
              )}
            </div>
          )}

          {puede.equ && (
            <div className="grid gap-4 lg:grid-cols-3">
              <Panel
                className="lg:col-span-2"
                titulo="Equipos"
                subtitulo="Cómo está cada máquina y sus tareas de mantenimiento"
                derecha={
                  <span className="flex items-center gap-3 text-[11px] font-bold">
                    <span className="text-emerald-600 dark:text-emerald-400">{s.flota.operativo} operativos</span>
                    {s.flota.mantenimiento > 0 && (
                      <span className="text-amber-600 dark:text-amber-400">{s.flota.mantenimiento} en taller</span>
                    )}
                    {s.flota.fueraServicio > 0 && (
                      <span className="text-red-600 dark:text-red-400">{s.flota.fueraServicio} fuera de servicio</span>
                    )}
                  </span>
                }
              >
                {filasEquipo.length === 0 ? (
                  <SinDatosProp texto="Todavía no hay equipos habilitados" />
                ) : (
                  <ul className="divide-y divide-stroke dark:divide-stroke-dark">
                    {filasEquipo.map((f) => {
                      const un = f.q.tipoMedidor === 'km' ? 'km' : 'h';
                      const chips: { n: number; texto: string; tono: TonoFila }[] = [
                        { n: f.vencidas, texto: f.vencidas === 1 ? 'vencida' : 'vencidas', tono: 'peligro' },
                        { n: f.proximas, texto: f.proximas === 1 ? 'próxima' : 'próximas', tono: 'aviso' },
                        { n: f.alDia, texto: 'al día', tono: 'ok' },
                      ];
                      return (
                        <li key={f.q.id}>
                          <Link
                            to={`/admin/propiedades/equipos/${f.q.id}?vista=plan`}
                            className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg py-3 transition-colors hover:bg-gray-light dark:hover:bg-white/10"
                          >
                            <span className="min-w-[10rem] flex-1">
                              <span className="block truncate text-sm font-bold text-black dark:text-white">
                                {f.q.nombre}
                              </span>
                              <span className="block text-[11px] text-body-color dark:text-body-color-dark">
                                {f.q.codigo} · {cant(f.lectura)} {un}
                              </span>
                            </span>
                            <Insignia tono={ESTADOS_EQUIPO[f.q.estado].tono}>
                              {ESTADOS_EQUIPO[f.q.estado].texto}
                            </Insignia>
                            <span className="flex min-w-[11rem] flex-wrap items-center gap-1.5">
                              {f.ts.length === 0 ? (
                                <span className="text-[11px] text-body-color dark:text-body-color-dark">
                                  Sin tareas en el plan
                                </span>
                              ) : (
                                chips
                                  .filter((c) => c.n > 0)
                                  .map((c) => (
                                    <EstadoPill key={c.texto} tono={c.tono}>
                                      {c.n} {c.texto}
                                    </EstadoPill>
                                  ))
                              )}
                            </span>
                            <span className="w-24 text-right text-[11px] text-body-color dark:text-body-color-dark">
                              {f.ultimo ? (
                                <>
                                  Último
                                  <br />
                                  {fechaCorta(f.ultimo.fecha)}
                                </>
                              ) : (
                                'Sin mantenimientos'
                              )}
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </Panel>

              <Panel titulo="Últimos mantenimientos" subtitulo="Lo que se registró y cómo salió">
                {ultimosMant.length === 0 ? (
                  <SinDatosProp texto="Todavía no hay mantenimientos registrados" />
                ) : (
                  <ul className="space-y-3">
                    {ultimosMant.map((m) => {
                      const q = equipos.find((x) => x.id === m.equipoId)!;
                      const rs = resultadosDeMantenimiento(p.e, q, m).filter(
                        (x) => x.resultado.veredicto !== 'primera',
                      );
                      return (
                        <li key={m.id} className="space-y-1">
                          <div className="flex items-baseline justify-between gap-2 text-xs">
                            <span className="truncate font-bold text-black dark:text-white">{q.nombre}</span>
                            <span className="shrink-0 text-body-color dark:text-body-color-dark">
                              {fechaCorta(m.fecha)}
                            </span>
                          </div>
                          <p className="truncate text-[11px] text-body-color dark:text-body-color-dark">
                            {m.descripcion || (m.tipo === 'correctivo' ? 'Correctivo' : 'Preventivo')}
                          </p>
                          {rs.length > 0 && (
                            <div className="flex flex-wrap gap-1.5">
                              {rs.map((x) => (
                                <span
                                  key={x.nombre}
                                  className="inline-flex items-center gap-1 text-[11px] text-black dark:text-white"
                                >
                                  {x.nombre}
                                  <InsigniaResultado r={x.resultado} />
                                </span>
                              ))}
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </Panel>
            </div>
          )}
        </>
      )}
    </PaginaProp>
  );
};

export default PropiedadesHubPage;
