import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  VscArrowRight,
  VscCreditCard,
  VscFile,
  VscFilePdf,
  VscHistory,
  VscTable,
  VscTools,
  VscVerified,
  VscWarning,
  VscGraph,
} from 'react-icons/vsc';
import { LiaTruckPickupSolid } from 'react-icons/lia';
import type { IconType } from 'react-icons';
import { EncabezadoPagina } from '../../../components/ui/EncabezadoPagina';
import { Boton } from '../../../components/ui/Boton';
import {
  BarraProgreso,
  Cambio,
  Columnas,
  Panel,
  Ranking,
  SinDatosProp,
  Sparkline,
} from '../../../components/propiedades/graficos/GraficosProp';
import {
  GraficoDona,
  ListaAlertas,
  FiltroPeriodo,
  SkeletonDashboard,
  bs,
  mesCorto,
  fechaCorta,
  rangoDe,
  descargarExcelVehiculos,
  descargarPdfVehiculos,
  type PeriodoClave,
  type DashboardVehiculos,
  type FiltroDashboard,
} from '../../../components/vehiculos/dashboard';
import { dashboardService } from '../../../services/vehiculos/dashboard.service';
import { useAuth } from '../../../contexts/AuthContext';

const SITUACIONES = [
  { clave: 'DISPONIBLE', etiqueta: 'Disponible', stroke: 'stroke-emerald-500', punto: 'bg-emerald-500' },
  {
    clave: 'ASIGNADO',
    etiqueta: 'Asignado',
    stroke: 'stroke-green-800 dark:stroke-green-600',
    punto: 'bg-green-800 dark:bg-green-600',
  },
  { clave: 'EN_PRESTAMO', etiqueta: 'En préstamo', stroke: 'stroke-sky-500', punto: 'bg-sky-500' },
  { clave: 'EN_TALLER', etiqueta: 'En taller', stroke: 'stroke-amber-500', punto: 'bg-amber-500' },
];

const RUTA_MANTENIMIENTOS = '/admin/panel/vehiculos/control/solicitudes';
const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;
const cambio = (ahora: number, antes: number): number | null => (antes > 0 ? ((ahora - antes) / antes) * 100 : null);

const Cifra: React.FC<{
  icono: IconType;
  etiqueta: string;
  valor: string;
  pie: string;
  serie?: number[];
  barra?: number;
  cambio?: number | null;
  atencion?: boolean;
}> = ({ icono: Icono, etiqueta, valor, pie, serie, barra, cambio: c, atencion }) => (
  <div className="tarjeta flex flex-col gap-2 p-4">
    <div className="flex items-center justify-between gap-2">
      <p className="text-xs font-bold uppercase tracking-wide text-body-color dark:text-body-color-dark">{etiqueta}</p>
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary dark:bg-white/10 dark:text-white">
        <Icono className="h-4 w-4" />
      </span>
    </div>
    <p
      className={`font-titulo text-2xl font-bold ${atencion ? 'text-amber-600 dark:text-amber-400' : 'text-black dark:text-white'}`}
    >
      {valor}
    </p>
    {serie && serie.length > 1 ? (
      <Sparkline datos={serie} descripcion={`${etiqueta}: evolución por mes`} />
    ) : barra !== undefined ? (
      <div className="flex h-9 items-center">
        <BarraProgreso ratio={barra} />
      </div>
    ) : (
      <div className="h-9" />
    )}
    <div className="flex flex-wrap items-center justify-between gap-1">
      <p className="text-[11px] text-body-color dark:text-body-color-dark">{pie}</p>
      {c !== undefined && <Cambio valor={c} />}
    </div>
  </div>
);

const Atencion: React.FC<{
  numero: number;
  titulo: string;
  detalle: string;
  rojo?: boolean;
  a?: string;
  alIr?: () => void;
}> = ({ numero, titulo, detalle, rojo, a, alIr }) => {
  const contenido = (
    <>
      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg font-titulo text-base font-bold ${rojo ? 'bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300' : 'bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300'}`}
      >
        {numero}
      </span>
      <span className="min-w-0 flex-1 text-left">
        <span className="block truncate text-xs font-bold text-black dark:text-white">{titulo}</span>
        <span className="block truncate text-[11px] text-body-color dark:text-body-color-dark">{detalle}</span>
      </span>
      {(a || alIr) && (
        <VscArrowRight className="h-4 w-4 shrink-0 text-body-color transition-transform group-hover:translate-x-0.5 dark:text-body-color-dark" />
      )}
    </>
  );
  const clase = 'group flex w-full items-center gap-3 rounded-xl border border-stroke p-2.5 dark:border-stroke-dark';
  return (
    <li>
      {a ? (
        <Link to={a} className={`${clase} transition-colors hover:bg-gray-light/60 dark:hover:bg-white/5`}>
          {contenido}
        </Link>
      ) : alIr ? (
        <button
          type="button"
          onClick={alIr}
          className={`${clase} transition-colors hover:bg-gray-light/60 dark:hover:bg-white/5`}
        >
          {contenido}
        </button>
      ) : (
        <div className={clase}>{contenido}</div>
      )}
    </li>
  );
};

export const DashboardVehiculosPage: React.FC<{ regresarA?: string | false }> = ({ regresarA = false }) => {
  const { tienePermiso } = useAuth();
  const [periodo, setPeriodo] = useState<PeriodoClave>('6MESES');
  const [filtro, setFiltro] = useState<FiltroDashboard>(() => rangoDe('6MESES'));
  const [datos, setDatos] = useState<DashboardVehiculos | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [generando, setGenerando] = useState<'EXCEL' | 'PDF' | null>(null);

  const puedeControl = tienePermiso('vehiculos');

  useEffect(() => {
    document.title = 'Vehículos | Sistema de Activos';
  }, []);

  const cargar = useCallback((f: FiltroDashboard) => {
    setCargando(true);
    setError('');
    dashboardService
      .vehiculos(f)
      .then(setDatos)
      .catch((e) => setError(e?.response?.data?.message || e.message || 'No se pudo cargar el dashboard'))
      .finally(() => setCargando(false));
  }, []);

  useEffect(() => {
    if (filtro.desde <= filtro.hasta) cargar(filtro);
  }, [filtro, cargar]);

  const descargar = async (tipo: 'EXCEL' | 'PDF') => {
    if (!datos) return;
    setGenerando(tipo);
    try {
      await (tipo === 'EXCEL' ? descargarExcelVehiculos(datos) : descargarPdfVehiculos(datos));
    } catch {
      setError('No se pudo generar el reporte. Intenta de nuevo.');
    } finally {
      setGenerando(null);
    }
  };

  const cambiarPeriodo = (p: PeriodoClave, rango?: { desde: string; hasta: string }) => {
    setPeriodo(p);
    if (rango) setFiltro((f) => ({ ...f, ...rango }));
  };

  const k = datos?.kpis;
  const totalFlota = datos?.flota.reduce((s, f) => s + f.cantidad, 0) ?? 0;
  const porMes = datos?.por_mes ?? [];
  const gastoMeses = porMes.map((m) => m.gasto);
  const maxMes = porMes.length ? porMes.reduce((a, b) => (b.gasto > a.gasto ? b : a)) : null;
  const alKm = (datos?.alertas ?? []).filter((a) => a.tipo === 'KILOMETRAJE').length;
  const alRep = (datos?.alertas ?? []).filter((a) => a.tipo !== 'KILOMETRAJE').length;
  const hayAtencion = !!k && (k.sin_factura > 0 || k.por_validar > 0 || k.en_taller_ahora > 0 || alKm > 0 || alRep > 0);
  const irAAlertas = () =>
    document.getElementById('alertas-vehiculos')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  const rango = datos ? `${fechaCorta(datos.periodo.desde)} al ${fechaCorta(datos.periodo.hasta)}` : '';

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 font-fruitela">
      <EncabezadoPagina
        titulo="Vehículos"
        descripcion={
          datos
            ? `Gasto en mantenimiento, taller y alertas · ${rango}`
            : 'Gasto en mantenimiento, ingresos al taller y alertas'
        }
        icono={LiaTruckPickupSolid}
        regresarA={regresarA}
        acciones={
          datos ? (
            <>
              <Boton
                variante="secondary"
                icono={VscTable}
                cargando={generando === 'EXCEL'}
                disabled={generando !== null}
                onClick={() => descargar('EXCEL')}
              >
                Excel
              </Boton>
              <Boton
                variante="secondary"
                icono={VscFilePdf}
                cargando={generando === 'PDF'}
                disabled={generando !== null}
                onClick={() => descargar('PDF')}
              >
                PDF
              </Boton>
            </>
          ) : undefined
        }
      />

      <FiltroPeriodo
        periodo={periodo}
        filtro={filtro}
        vehiculos={datos?.vehiculos ?? []}
        onPeriodo={cambiarPeriodo}
        onFiltro={setFiltro}
      />

      {error ? (
        <p className="tarjeta p-8 text-center text-sm font-semibold text-body-color dark:text-body-color-dark">
          {error}
        </p>
      ) : !datos || !k ? (
        <SkeletonDashboard />
      ) : (
        <div className={`space-y-6 transition-opacity ${cargando ? 'opacity-60' : ''}`} aria-busy={cargando}>
          <div className="grid gap-4 lg:grid-cols-3">
            <section className="relative flex flex-col overflow-hidden rounded-2xl bg-gradient-to-br from-[#06402B] via-[#0a5a3c] to-[#0f7a52] p-6 text-white shadow-lg lg:col-span-2">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-white/70">Gasto en mantenimiento</p>
                  <p className="mt-1 font-titulo text-4xl font-bold">{bs(k.gasto_total)}</p>
                  <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-white/80">
                    {plural(k.ingresos, 'ingreso', 'ingresos')} al taller <span aria-hidden>·</span>
                    {k.variacion_gasto == null ? (
                      'sin gasto en el período anterior'
                    ) : (
                      <>
                        antes {bs(k.gasto_anterior)} <Cambio valor={k.variacion_gasto} claro />
                      </>
                    )}
                  </p>
                </div>
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15">
                  <VscGraph className="h-6 w-6" />
                </span>
              </div>

              <div className="mt-6 flex flex-1 flex-col" role="img" aria-label="Gasto de cada mes del período">
                <p className="mb-2 text-xs text-white/80">Mes por mes</p>
                <div className="flex min-h-[4rem] flex-1 items-end gap-1.5">
                  {porMes.map((m, i) => (
                    <div
                      key={m.mes}
                      title={`${mesCorto(m.mes)}: ${bs(m.gasto)}`}
                      className="flex h-full flex-1 flex-col justify-end"
                    >
                      <div
                        className={`w-full rounded-t-sm ${i === porMes.length - 1 ? 'bg-white' : 'bg-white/30'}`}
                        style={{
                          height: `${Math.max((m.gasto / Math.max(...gastoMeses, 1)) * 100, m.gasto > 0 ? 6 : 2)}%`,
                        }}
                      />
                    </div>
                  ))}
                </div>
              </div>

              <dl className="mt-auto grid grid-cols-3 gap-3 pt-6">
                {[
                  { k: 'Gasto por ingreso', v: bs(k.gasto_promedio) },
                  {
                    k: 'Días en taller (prom.)',
                    v: k.dias_promedio_taller.toLocaleString('es-BO', { maximumFractionDigits: 1 }),
                  },
                  { k: 'En taller ahora', v: String(k.en_taller_ahora) },
                ].map((x) => (
                  <div key={x.k} className="rounded-xl bg-white/10 p-3">
                    <dt className="text-[11px] text-white/70">{x.k}</dt>
                    <dd className="mt-0.5 font-titulo text-sm font-bold sm:text-base">{x.v}</dd>
                  </div>
                ))}
              </dl>
            </section>

            <Panel
              titulo="Pide atención"
              subtitulo="Lo que está pendiente o por vencer"
              derecha={<VscWarning className="h-5 w-5 text-primary dark:text-white" />}
            >
              {hayAtencion ? (
                <ul className="space-y-2">
                  {alRep > 0 && (
                    <Atencion
                      rojo
                      numero={alRep}
                      titulo={alRep === 1 ? 'Servicio que se repite' : 'Servicios que se repiten'}
                      detalle="Camionetas con el mismo arreglo seguido"
                      alIr={irAAlertas}
                    />
                  )}
                  {alKm > 0 && (
                    <Atencion
                      numero={alKm}
                      titulo={
                        alKm === 1 ? 'Camioneta por llegar al kilometraje' : 'Camionetas por llegar al kilometraje'
                      }
                      detalle="Les toca su próximo servicio"
                      alIr={irAAlertas}
                    />
                  )}
                  {k.sin_factura > 0 && (
                    <Atencion
                      numero={k.sin_factura}
                      titulo={k.sin_factura === 1 ? 'Mantenimiento sin factura' : 'Mantenimientos sin factura'}
                      detalle="No suman al gasto"
                      a={puedeControl ? RUTA_MANTENIMIENTOS : undefined}
                    />
                  )}
                  {k.por_validar > 0 && (
                    <Atencion
                      numero={k.por_validar}
                      titulo={k.por_validar === 1 ? 'Mantenimiento por validar' : 'Mantenimientos por validar'}
                      detalle="Ya terminados, falta revisarlos"
                      a={puedeControl ? RUTA_MANTENIMIENTOS : undefined}
                    />
                  )}
                  {k.en_taller_ahora > 0 && (
                    <Atencion
                      numero={k.en_taller_ahora}
                      titulo={k.en_taller_ahora === 1 ? 'Camioneta en el taller' : 'Camionetas en el taller'}
                      detalle="Todavía no vuelven"
                      a={puedeControl ? '/admin/panel/vehiculos/control' : undefined}
                    />
                  )}
                </ul>
              ) : (
                <p className="rounded-xl bg-green-50 p-4 text-xs font-bold text-green-800 dark:bg-green-950/30 dark:text-green-300">
                  Todo en orden: nada pendiente ni por vencer.
                </p>
              )}
            </Panel>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Cifra
              icono={VscCreditCard}
              etiqueta="Gasto en mantenimiento"
              valor={bs(k.gasto_total)}
              pie={k.variacion_gasto == null ? 'sin gasto antes' : `antes ${bs(k.gasto_anterior)}`}
              serie={gastoMeses}
              cambio={k.variacion_gasto}
            />
            <Cifra
              icono={VscTools}
              etiqueta="Ingresos al taller"
              valor={String(k.ingresos)}
              pie={`antes ${k.ingresos_anterior}`}
              serie={porMes.map((m) => m.ingresos)}
              cambio={cambio(k.ingresos, k.ingresos_anterior)}
            />
            <Cifra
              icono={VscHistory}
              etiqueta="Días en taller"
              valor={k.dias_promedio_taller.toLocaleString('es-BO', { maximumFractionDigits: 1 })}
              pie="promedio por ingreso"
              barra={Math.min(1, k.dias_promedio_taller / 30)}
            />
            <Cifra
              icono={VscFile}
              etiqueta="Sin factura"
              valor={String(k.sin_factura)}
              pie="mantenimientos que no suman al gasto"
              atencion={k.sin_factura > 0}
              barra={k.ingresos > 0 ? k.sin_factura / k.ingresos : 0}
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <Panel
              className="lg:col-span-2"
              titulo="Gasto por mes"
              subtitulo="Suma de las facturas de mantenimiento"
              derecha={
                maxMes && maxMes.gasto > 0 ? (
                  <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-bold text-primary dark:bg-white/10 dark:text-white">
                    Más alto: {mesCorto(maxMes.mes)} · {bs(maxMes.gasto)}
                  </span>
                ) : undefined
              }
            >
              {gastoMeses.some((g) => g > 0) ? (
                <Columnas
                  datos={gastoMeses.map((g) => Math.round(g))}
                  unidad="Bs"
                  etiquetas={porMes.map((m) => mesCorto(m.mes))}
                />
              ) : (
                <SinDatosProp texto="Todavía no hay gastos en este período." />
              )}
            </Panel>
            <Panel
              titulo="Estado de la flota"
              subtitulo="Dónde está cada camioneta hoy"
              derecha={<LiaTruckPickupSolid className="h-5 w-5 text-primary dark:text-white" />}
            >
              <GraficoDona
                datos={SITUACIONES.map((s) => ({
                  etiqueta: s.etiqueta,
                  valor: datos.flota.find((f) => f.situacion === s.clave)?.cantidad ?? 0,
                  stroke: s.stroke,
                  punto: s.punto,
                }))}
                centro={String(totalFlota)}
                descripcion="Camionetas por situación"
              />
            </Panel>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <Panel titulo="Gasto por camioneta" subtitulo="Las que más costaron en el período">
              <Ranking
                vacio="Sin gastos en este período"
                filas={datos.por_vehiculo.map((v) => ({
                  clave: v.activo_id,
                  etiqueta: v.placa ?? v.vehiculo,
                  valor: v.gasto,
                  texto: bs(v.gasto),
                }))}
              />
            </Panel>
            <Panel titulo="Cada cuánto entra al taller" subtitulo="Ingresos y días entre uno y otro">
              <Ranking
                vacio="Sin ingresos en este período"
                filas={datos.por_vehiculo.map((v) => ({
                  clave: v.activo_id,
                  etiqueta: v.placa ?? v.vehiculo,
                  valor: v.ingresos,
                  texto: `${plural(v.ingresos, 'ingreso', 'ingresos')}${v.dias_entre_ingresos != null ? ` · cada ${v.dias_entre_ingresos} d` : ''}`,
                }))}
              />
            </Panel>
            <Panel titulo="Gasto por taller" subtitulo="Dónde se hicieron los mantenimientos">
              <Ranking
                vacio="Sin gastos en este período"
                filas={datos.por_taller.map((t) => ({
                  clave: t.taller,
                  etiqueta: t.taller,
                  valor: t.gasto,
                  texto: `${bs(t.gasto)} · ${plural(t.ingresos, 'ingreso', 'ingresos')}`,
                }))}
              />
            </Panel>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <div id="alertas-vehiculos" className="lg:col-span-2">
              <Panel
                className="h-full"
                titulo="Alertas"
                subtitulo="Lo que está por vencer o se está repitiendo"
                derecha={<VscVerified className="h-5 w-5 text-primary dark:text-white" />}
              >
                <ListaAlertas alertas={datos.alertas} enlazar={puedeControl} />
              </Panel>
            </div>
            <Panel titulo="Ingresos al taller por mes" subtitulo="Cuántas veces entraron camionetas">
              {porMes.some((m) => m.ingresos > 0) ? (
                <Columnas
                  datos={porMes.map((m) => m.ingresos)}
                  unidad="ingresos"
                  etiquetas={porMes.map((m) => mesCorto(m.mes))}
                />
              ) : (
                <SinDatosProp texto="Todavía no hay ingresos en este período." />
              )}
            </Panel>
          </div>
        </div>
      )}
    </div>
  );
};

export default DashboardVehiculosPage;
