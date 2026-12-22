import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { VscArrowRight, VscCheck, VscChecklist, VscInbox, VscPackage, VscPulse, VscSymbolField, VscTools, VscWarning } from 'react-icons/vsc';
import { LiaGasPumpSolid, LiaTractorSolid } from 'react-icons/lia';
import { PaginaProp } from '../../components/propiedades/comunes';
import { SegmentedSwitch } from '../../components/ui/SegmentedSwitch';
import { GraficoDona } from '../../components/vehiculos/dashboard';
import { Anillo, BarraApilada, BarraProgreso, Cambio, Columnas, MapaCalor, Panel, Ranking, SinDatosProp, Sparkline, Tubo } from '../../components/propiedades/GraficosProp';
import { calcularEstadisticas } from '../../components/propiedades/estadisticas';
import { colorPorNivel } from '../../components/propiedades/TarjetaTanque';
import { usePropiedades } from '../../services/propiedades/usePropiedades';
import { tieneAcceso } from '../../config/accesos';
import { useAuth } from '../../contexts/AuthContext';

type Periodo = '7' | '30' | '90';

const num = (n: number, dec = 0) => n.toLocaleString('es-BO', { maximumFractionDigits: dec });
const plural = (n: number, uno: string, varios: string) => `${num(n)} ${n === 1 ? uno : varios}`;

const veredicto = (n: number | null): { texto: string; color: string } => {
  if (n === null) return { texto: 'Todavía no hay datos para medir', color: '#9ca3af' };
  if (n >= 85) return { texto: 'Todo bajo control', color: '#6ee7b7' };
  if (n >= 70) return { texto: 'Va bien, con detalles', color: '#bef264' };
  if (n >= 50) return { texto: 'Requiere atención', color: '#fcd34d' };
  return { texto: 'Situación crítica', color: '#fca5a5' };
};

const SEMANAS = ['-7', '-6', '-5', '-4', '-3', '-2', '-1', 'Esta'];
const DIAS_LARGOS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];

/** Tarjeta con un número grande, su tendencia y la forma de los últimos días */
const Cifra: React.FC<{ icono: React.ElementType; etiqueta: string; valor: string; pie: string; dias: number[]; cambio: number | null }> = ({ icono: Icono, etiqueta, valor, pie, dias, cambio }) => (
  <div className="tarjeta flex flex-col gap-2 p-4">
    <div className="flex items-center justify-between gap-2">
      <p className="text-xs font-bold uppercase tracking-wide text-body-color dark:text-body-color-dark">{etiqueta}</p>
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary dark:bg-white/10 dark:text-white"><Icono className="h-4 w-4" /></span>
    </div>
    <p className="font-titulo text-2xl font-bold text-black dark:text-white">{valor}</p>
    <Sparkline datos={dias} descripcion={`${etiqueta}: evolución diaria`} />
    <div className="flex flex-wrap items-center justify-between gap-1">
      <p className="text-[11px] text-body-color dark:text-body-color-dark">{pie}</p>
      <Cambio valor={cambio} />
    </div>
  </div>
);

/** Inicio de Propiedades: dashboard de estadísticas (cantidades y porcentajes, sin montos) */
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

  // Solo lo que el usuario puede ver: cada bloque pide el permiso de su submódulo
  const puede = { inv: ver('prop_inventario'), ped: ver('prop_pedidos'), equ: ver('prop_equipos'), comb: ver('prop_combustible'), lotes: ver('prop_lotes') };
  const PERMISO_INDICADOR: Record<string, boolean> = { inventario: puede.inv, mantenimiento: puede.equ, equipos: puede.equ, combustible: puede.comb, solicitudes: puede.ped };
  const indicadores = s ? s.salud.indicadores.filter((i) => PERMISO_INDICADOR[i.clave]) : [];
  const conDatos = indicadores.filter((i) => i.total > 0);
  const puntaje = conDatos.length ? Math.round((conDatos.reduce((t, i) => t + i.ok / i.total, 0) / conDatos.length) * 100) : null;
  const v = s ? veredicto(puntaje) : veredicto(null);
  const verActividad = puede.inv && puede.comb && puede.equ;
  // Resumen del mapa de calor
  const celdas = s ? s.calor.flat().filter((c) => !c.futuro) : [];
  const porDiaSemana = [0, 1, 2, 3, 4, 5, 6].map((d) => (s ? s.calor.reduce((t, sem) => t + (sem[d].futuro ? 0 : sem[d].n), 0) : 0));
  const diaTop = porDiaSemana.some((x) => x > 0) ? porDiaSemana.indexOf(Math.max(...porDiaSemana)) : null;
  const diasActivos = celdas.filter((c) => c.n > 0).length;
  const diasTotales = celdas.length;
  const maxDia = Math.max(0, ...celdas.map((c) => c.n));
  const tanquesBajos = s?.tanques.filter((t) => t.nivel !== null && t.nivel < 0.2).length ?? 0;

  // Lo que pide atención, con enlace a donde se resuelve
  const alertas = s
    ? [
        { n: s.flota.tareasVencidas, texto: s.flota.tareasVencidas === 1 ? 'mantenimiento vencido' : 'mantenimientos vencidos', ruta: '/admin/propiedades/mantenimiento', clave: 'prop_equipos', tono: 'error' },
        { n: s.inventario.sin, texto: s.inventario.sin === 1 ? 'ítem sin stock' : 'ítems sin stock', ruta: '/admin/propiedades/inventario', clave: 'prop_inventario', tono: 'error' },
        { n: s.inventario.bajo, texto: s.inventario.bajo === 1 ? 'ítem bajo su mínimo' : 'ítems bajo su mínimo', ruta: '/admin/propiedades/inventario', clave: 'prop_inventario', tono: 'aviso' },
        { n: s.pedidos.vencidas, texto: s.pedidos.vencidas === 1 ? 'solicitud atrasada' : 'solicitudes atrasadas', ruta: '/admin/propiedades/pedidos', clave: 'prop_pedidos', tono: 'error' },
        { n: tanquesBajos, texto: tanquesBajos === 1 ? 'tanque bajo el 20 %' : 'tanques bajo el 20 %', ruta: '/admin/propiedades/combustible', clave: 'prop_combustible', tono: 'aviso' },
        { n: s.flota.mantenimiento, texto: s.flota.mantenimiento === 1 ? 'equipo en taller' : 'equipos en taller', ruta: '/admin/propiedades/equipos', clave: 'prop_equipos', tono: 'aviso' },
        { n: s.incidentes.total, texto: s.incidentes.total === 1 ? 'incidente de herramientas (90 días)' : 'incidentes de herramientas (90 días)', ruta: '/admin/propiedades/ajustes', clave: 'prop_inventario', tono: 'aviso' },
      ].filter((a) => a.n > 0 && ver(a.clave))
    : [];

  return (
    <PaginaProp
      titulo="Propiedades"
      descripcion="Cómo van el inventario, los equipos, el combustible y el campo."
      icono={LiaTractorSolid}
      regresarA="/admin/panel"
      acciones={<SegmentedSwitch<Periodo> value={periodo} onChange={setPeriodo} aria-label="Período" options={[{ value: '7', label: '7 días' }, { value: '30', label: '30 días' }, { value: '90', label: '90 días' }]} />}
    >
      {s && (
        <>
          {/* ── Índice de salud + lo que pide atención ───────────────────────────── */}
          <div className="grid gap-4 lg:grid-cols-3">
            {indicadores.length > 0 && (
            <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#06402B] via-[#0a5a3c] to-[#0f7a52] p-6 text-white shadow-lg lg:col-span-2">
              <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/5" />
              <div aria-hidden className="pointer-events-none absolute -bottom-20 right-24 h-48 w-48 rounded-full bg-white/5" />
              <div className="relative flex flex-col items-center gap-6 sm:flex-row">
                <div className="flex flex-col items-center gap-1">
                  <Anillo valor={puntaje} color={v.color} />
                  <p className="text-sm font-bold" style={{ color: v.color }}>{v.texto}</p>
                </div>
                <div className="w-full flex-1">
                  <h2 className="font-titulo text-lg font-bold">Salud de las propiedades</h2>
                  <p className="mb-3 text-[11px] text-white/70">Promedio de cinco indicadores: cuánto de cada cosa está en orden.</p>
                  <ul className="space-y-2.5">
                    {indicadores.map((i) => {
                      const ratio = i.total > 0 ? i.ok / i.total : 0;
                      return (
                        <li key={i.clave}>
                          <div className="mb-1 flex items-baseline justify-between gap-2 text-xs">
                            <span className="font-bold">{i.etiqueta}</span>
                            <span className="truncate text-white/70">{i.total > 0 ? i.detalle : 'sin datos todavía'}</span>
                          </div>
                          <BarraProgreso ratio={ratio} claro color={i.total === 0 ? 'transparent' : ratio >= 0.85 ? '#6ee7b7' : ratio >= 0.6 ? '#fcd34d' : '#fca5a5'} />
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            </section>
            )}

            <Panel className={indicadores.length > 0 ? '' : 'lg:col-span-3'} titulo="Pide atención" subtitulo="Toca una fila para ir a resolverla">
              {alertas.length === 0 ? (
                <div className="flex flex-1 flex-col items-center justify-center gap-2 py-6 text-center">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950/40"><VscCheck className="h-6 w-6" /></span>
                  <p className="text-sm font-bold text-black dark:text-white">Nada pendiente</p>
                  <p className="text-[11px] text-body-color dark:text-body-color-dark">No hay vencimientos, faltantes ni atrasos.</p>
                </div>
              ) : (
                <ul className="space-y-1.5">
                  {alertas.map((a) => {
                    const dentro = (
                      <>
                        <span className={`flex h-8 min-w-[2rem] items-center justify-center rounded-lg px-1.5 font-titulo text-sm font-bold ${a.tono === 'error' ? 'bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-400' : 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400'}`}>{a.n}</span>
                        <span className="min-w-0 flex-1 text-xs font-semibold text-black dark:text-white">{a.texto}</span>
                        <VscArrowRight className="h-3.5 w-3.5 shrink-0 text-body-color" />
                      </>
                    );
                    return (
                      <li key={a.texto}>
                        <Link to={a.ruta} className="flex items-center gap-3 rounded-xl p-1.5 transition-colors hover:bg-gray-light dark:hover:bg-white/10">{dentro}</Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Panel>
          </div>

          {/* ── Cifras del período, cada una con su tendencia ───────────────────── */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {puede.comb && <Cifra icono={LiaGasPumpSolid} etiqueta="Diésel cargado" valor={`${num(s.litros.valor)} L`} pie={`últimos ${dias} días`} dias={s.litros.dias} cambio={s.litros.cambio} />}
            {puede.inv && <Cifra icono={VscPackage} etiqueta="Salidas de insumos" valor={num(s.salidas.valor)} pie={`${plural(s.entradas.valor, 'entrada', 'entradas')} en el período`} dias={s.salidas.dias} cambio={s.salidas.cambio} />}
            {puede.equ && <Cifra icono={LiaTractorSolid} etiqueta="Jornadas de equipos" valor={num(s.jornadas.valor)} pie={s.horas.valor > 0 ? `${num(s.horas.valor, 1)} horas de motor` : 'trabajos anotados en la bitácora'} dias={s.jornadas.dias} cambio={s.jornadas.cambio} />}
            {puede.ped && <div className="tarjeta flex flex-col gap-2 p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold uppercase tracking-wide text-body-color dark:text-body-color-dark">Solicitudes abiertas</p>
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary dark:bg-white/10 dark:text-white"><VscInbox className="h-4 w-4" /></span>
              </div>
              <p className="font-titulo text-2xl font-bold text-black dark:text-white">{num(s.pedidos.pendiente + s.pedidos.aprobada)}</p>
              <div className="space-y-1 text-[11px] text-body-color dark:text-body-color-dark">
                <p>{num(s.pedidos.pendiente)} por aprobar · {num(s.pedidos.aprobada)} por entregar</p>
                <p>{s.pedidos.antiguoDias === null ? 'No hay ninguna esperando' : `La más antigua espera hace ${plural(s.pedidos.antiguoDias, 'día', 'días')}`}</p>
              </div>
            </div>}
          </div>

          {/* ── Combustible ──────────────────────────────────────────────────────── */}
          {puede.comb && (
          <div className="grid gap-4 lg:grid-cols-3">
            <Panel titulo="Nivel de los tanques" subtitulo="Cuánto queda en cada uno" derecha={<LiaGasPumpSolid className="h-5 w-5 text-primary dark:text-white" />}>
              {s.tanques.length === 0 ? (
                <SinDatosProp texto="No hay tanques de combustible" />
              ) : (
                <div className="flex flex-wrap justify-center gap-x-3 gap-y-4">
                  {s.tanques.map((t) => (
                    <Tubo key={t.id} nombre={t.nombre} propiedad={p.visibles.length > 1 ? t.propiedad : undefined} litros={t.litros} nivel={t.nivel} color={colorPorNivel(t.nivel)} />
                  ))}
                </div>
              )}
            </Panel>
            <Panel titulo="Litros por semana" subtitulo="Diésel cargado, últimas 8 semanas (−1 = la semana pasada)">
              {s.litrosSemanales.some((x) => x > 0) ? <Columnas datos={s.litrosSemanales} unidad="L" etiquetas={SEMANAS} /> : <SinDatosProp texto="Todavía no hay cargas de combustible" />}
            </Panel>
            <Panel titulo="Quién consume más" subtitulo={`Litros por equipo, últimos ${dias} días`}>
              <Ranking vacio="Sin cargas en este período" filas={s.consumidores.map((c) => ({ clave: c.id, etiqueta: c.nombre, valor: c.litros, texto: `${num(c.litros)} L` }))} />
            </Panel>
          </div>
          )}

          {/* ── Equipos e inventario ─────────────────────────────────────────────── */}
          {(puede.equ || puede.inv) && (
          <div className="grid gap-4 lg:grid-cols-2">
            {puede.equ && <Panel titulo="Equipos y mantenimiento" subtitulo="Cómo está la maquinaria y si sus mantenimientos están al día" derecha={<VscTools className="h-5 w-5 text-primary dark:text-white" />}>
              {s.flota.total === 0 ? (
                <SinDatosProp texto="Todavía no hay equipos habilitados" />
              ) : (
                <div className="space-y-5">
                  <GraficoDona
                    centro={String(s.flota.total)}
                    descripcion="Equipos según su estado"
                    datos={[
                      { etiqueta: 'Operativos', valor: s.flota.operativo, stroke: 'stroke-emerald-500', punto: 'bg-emerald-500' },
                      { etiqueta: 'En taller', valor: s.flota.mantenimiento, stroke: 'stroke-amber-500', punto: 'bg-amber-500' },
                      { etiqueta: 'Fuera de servicio', valor: s.flota.fueraServicio, stroke: 'stroke-red-500', punto: 'bg-red-500' },
                    ]}
                  />
                  <div>
                    <p className="mb-2 text-xs font-bold text-black dark:text-white">Tareas del plan de mantenimiento</p>
                    <BarraApilada
                      vacio="Los equipos todavía no tienen plan de mantenimiento"
                      segmentos={[
                        { etiqueta: 'Al día', valor: s.flota.tareasAlDia, color: '#2f9e6e' },
                        { etiqueta: 'Próximas', valor: s.flota.tareasProximas, color: '#d9a21b' },
                        { etiqueta: 'Vencidas', valor: s.flota.tareasVencidas, color: '#dc2626' },
                        { etiqueta: 'Sin historial', valor: s.flota.tareasSinHistorial, color: '#9ca3af' },
                      ]}
                    />
                  </div>
                </div>
              )}
            </Panel>}

            {puede.inv && <Panel titulo="Salud del inventario" subtitulo="Ítems con movimiento, según su stock mínimo" derecha={<VscChecklist className="h-5 w-5 text-primary dark:text-white" />}>
              <div className="space-y-5">
                <BarraApilada
                  vacio="Todavía no hay ítems con stock"
                  segmentos={[
                    { etiqueta: 'Suficiente', valor: s.inventario.ok, color: '#2f9e6e' },
                    { etiqueta: 'Bajo el mínimo', valor: s.inventario.bajo, color: '#d9a21b' },
                    { etiqueta: 'Sin stock', valor: s.inventario.sin, color: '#dc2626' },
                  ]}
                />
                <div>
                  <p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-black dark:text-white">
                    <VscWarning className="h-4 w-4 text-amber-500" /> Los que más urgen reponer
                  </p>
                  {s.inventario.porReponer.length === 0 ? (
                    <SinDatosProp texto="Ningún ítem está bajo su mínimo" />
                  ) : (
                    <ul className="space-y-3">
                      {s.inventario.porReponer.slice(0, 5).map((r) => (
                        <li key={r.item.id} className="space-y-1">
                          <div className="flex items-baseline justify-between gap-2 text-xs">
                            <span className="truncate font-bold text-black dark:text-white">{r.item.nombre}</span>
                            <span className="shrink-0 text-body-color dark:text-body-color-dark">{num(r.total, 1)} de {num(r.item.stockMinimo, 1)} {p.lista(r.item.unidadId).toLowerCase()}</span>
                          </div>
                          <BarraProgreso ratio={r.cobertura} color={r.sin ? '#dc2626' : '#d9a21b'} />
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </Panel>}
          </div>
          )}

          {/* ── Solicitudes y campo ──────────────────────────────────────────────── */}
          {(puede.ped || puede.lotes) && (
          <div className="grid gap-4 lg:grid-cols-2">
            {puede.ped && <Panel titulo="Solicitudes de insumos" subtitulo="Por dónde van los pedidos (cerrados, últimos 90 días)" derecha={<VscInbox className="h-5 w-5 text-primary dark:text-white" />}>
              <div className="space-y-5">
                <div className="grid grid-cols-4 gap-3 text-center">
                  {[
                    { n: s.pedidos.pendiente, t: 'Por aprobar', c: 'text-amber-600 dark:text-amber-400' },
                    { n: s.pedidos.aprobada, t: 'Por entregar', c: 'text-sky-600 dark:text-sky-400' },
                    { n: s.pedidos.atendida, t: 'Entregadas', c: 'text-emerald-600 dark:text-emerald-400' },
                    { n: s.pedidos.cerradas, t: 'Rechazadas o canceladas', c: 'text-body-color dark:text-body-color-dark' },
                  ].map((x, i) => (
                    <div key={x.t} className="relative rounded-xl bg-gray-light/70 px-1 py-3 dark:bg-white/[0.06]">
                      <p className={`font-titulo text-2xl font-bold ${x.c}`}>{x.n}</p>
                      <p className="mt-0.5 text-[10px] font-semibold leading-tight text-body-color dark:text-body-color-dark">{x.t}</p>
                      {i < 2 && <VscArrowRight aria-hidden className="absolute -right-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-body-color" />}
                    </div>
                  ))}
                </div>
                <div>
                  <div className="mb-1.5 flex items-baseline justify-between gap-2 text-xs">
                    <span className="font-bold text-black dark:text-white">Entregadas a tiempo</span>
                    <span className="text-right text-body-color dark:text-body-color-dark">{s.pedidos.aTiempo === null ? 'todavía sin entregas' : `${s.pedidos.aTiempo} % llegó antes de la fecha pedida`}</span>
                  </div>
                  <BarraProgreso ratio={(s.pedidos.aTiempo ?? 0) / 100} color={s.pedidos.aTiempo !== null && s.pedidos.aTiempo < 60 ? '#d9a21b' : '#2f9e6e'} />
                </div>
              </div>
            </Panel>}

            {puede.lotes && <Panel titulo="Campo" subtitulo={s.campo.campana ? `Hectáreas por cultivo · ${s.campo.campana}` : 'Hectáreas por cultivo'} derecha={<VscSymbolField className="h-5 w-5 text-primary dark:text-white" />}>
              {s.campo.totalHa === 0 ? (
                <SinDatosProp texto="Todavía no hay lotes con superficie" />
              ) : (
                <div className="space-y-4">
                  <p className="font-titulo text-2xl font-bold text-black dark:text-white">
                    {num(s.campo.totalHa, 1)} <span className="text-sm font-semibold text-body-color dark:text-body-color-dark">hectáreas en total</span>
                  </p>
                  <BarraApilada
                    unidad=" ha"
                    segmentos={[
                      ...s.campo.porCultivo.map((c, i) => ({ etiqueta: `${c.nombre} (${plural(c.lotes, 'lote', 'lotes')})`, valor: c.ha, color: ['#06402B', '#2f9e6e', '#d9a21b', '#0ea5e9', '#8b5cf6', '#ec4899'][i % 6] })),
                      ...(s.campo.sinCultivo.lotes > 0 ? [{ etiqueta: `Sin cultivo (${plural(s.campo.sinCultivo.lotes, 'lote', 'lotes')})`, valor: s.campo.sinCultivo.ha, color: '#9ca3af' }] : []),
                    ]}
                  />
                </div>
              )}
            </Panel>}
          </div>
          )}

          {/* ── Actividad ────────────────────────────────────────────────────────── */}
          {verActividad && <Panel
            titulo="Actividad de las últimas 12 semanas"
            subtitulo="Cada cuadro es un día; cuenta entradas, salidas, traspasos, cargas, jornadas y mantenimientos"
            derecha={
              <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary dark:bg-white/10 dark:text-white">
                <VscPulse className="h-3.5 w-3.5" /> {num(s.actividadTotal)} movimientos
              </span>
            }
          >
            <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <MapaCalor semanas={s.calor} />
              <dl className="grid shrink-0 grid-cols-3 gap-3 text-center lg:w-80 lg:grid-cols-1 lg:text-left">
                <div className="min-w-0 rounded-xl bg-gray-light/70 px-2 py-2.5 sm:px-3 dark:bg-white/[0.06]">
                  <dt className="text-[10px] font-bold uppercase tracking-wide text-body-color dark:text-body-color-dark">Día más movido</dt>
                  <dd className="font-titulo text-base font-bold capitalize text-black dark:text-white">{diaTop === null ? '—' : DIAS_LARGOS[diaTop]}</dd>
                </div>
                <div className="min-w-0 rounded-xl bg-gray-light/70 px-2 py-2.5 sm:px-3 dark:bg-white/[0.06]">
                  <dt className="text-[10px] font-bold uppercase tracking-wide text-body-color dark:text-body-color-dark">Días con actividad</dt>
                  <dd className="font-titulo text-base font-bold text-black dark:text-white">{diasActivos} de {diasTotales}</dd>
                </div>
                <div className="min-w-0 rounded-xl bg-gray-light/70 px-2 py-2.5 sm:px-3 dark:bg-white/[0.06]">
                  <dt className="text-[10px] font-bold uppercase tracking-wide text-body-color dark:text-body-color-dark">Récord en un día</dt>
                  <dd className="font-titulo text-base font-bold text-black dark:text-white">{num(maxDia)}<span className="block text-[11px] font-semibold lg:inline lg:text-base lg:font-bold"> movimientos</span></dd>
                </div>
              </dl>
            </div>
          </Panel>}
        </>
      )}
    </PaginaProp>
  );
};

export default PropiedadesHubPage;
