import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { VscArrowRight, VscCreditCard, VscNotebook, VscSync, VscWarning, VscGraph } from 'react-icons/vsc';
import type { IconType } from 'react-icons';
import { EncabezadoPagina } from '../../components/ui/EncabezadoPagina';
import { SegmentedSwitch } from '../../components/ui/SegmentedSwitch';
import {
  BarraApilada,
  BarraProgreso,
  Cambio,
  Columnas,
  Panel,
  Sparkline,
  SinDatosProp,
} from '../../components/propiedades/graficos/GraficosProp';
import { cajaChicaService } from '../../services/cajaChica/cajaChica.service';
import { useAuth } from '../../contexts/AuthContext';
import { bs, fechaCorta, periodoTexto } from '../../components/cajaChica/format';
import type { DashCaja, Dashboard } from '../../components/cajaChica/types';
import { type ErrorApp } from '../../utils/errores';

type Meses = '3' | '6' | '12';

const MES_CORTO = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const etiquetaMes = (m: string) => MES_CORTO[Number(m.slice(5, 7)) - 1] ?? m;
const COLORES = ['#06402B', '#2f9e6e', '#5aa583', '#0ea5e9', '#f59e0b', '#a78bfa'];
const cambio = (ahora: number, antes: number): number | null => (antes > 0 ? ((ahora - antes) / antes) * 100 : null);
const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

const Cifra: React.FC<{
  icono: IconType;
  etiqueta: string;
  valor: string;
  pie: string;
  serie?: number[];
  barra?: number;
  cambio?: number | null;
}> = ({ icono: Icono, etiqueta, valor, pie, serie, barra, cambio: c }) => (
  <div className="tarjeta flex flex-col gap-2 p-4">
    <div className="flex items-center justify-between gap-2">
      <p className="text-xs font-bold uppercase tracking-wide text-body-color dark:text-body-color-dark">{etiqueta}</p>
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary dark:bg-white/10 dark:text-white">
        <Icono className="h-4 w-4" />
      </span>
    </div>
    <p className="font-titulo text-2xl font-bold text-black dark:text-white">{valor}</p>
    {serie && serie.length > 1 ? (
      <Sparkline datos={serie} descripcion={`${etiqueta}: evolución`} />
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

const ESTADO: Record<DashCaja['estado'], { texto: string; clase: string; barra: string }> = {
  ROJO: {
    texto: 'Con alertas',
    clase: 'bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300',
    barra: '#ef4444',
  },
  AMBAR: {
    texto: 'Por revisar',
    clase: 'bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300',
    barra: '#f59e0b',
  },
  VERDE: {
    texto: 'En orden',
    clase: 'bg-green-100 text-green-800 dark:bg-green-950/40 dark:text-green-300',
    barra: '#2f9e6e',
  },
  NEUTRO: {
    texto: 'Sin saldo',
    clase: 'bg-gray-100 text-body-color dark:bg-white/10 dark:text-body-color-dark',
    barra: '#9ca3af',
  },
};

const Atencion: React.FC<{ a: string; numero: number; titulo: string; detalle: string; rojo?: boolean }> = ({
  a,
  numero,
  titulo,
  detalle,
  rojo,
}) => (
  <li>
    <Link
      to={a}
      className="group flex items-center gap-3 rounded-xl border border-stroke p-2.5 transition-colors hover:bg-gray-light/60 dark:border-stroke-dark dark:hover:bg-white/5"
    >
      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg font-titulo text-base font-bold ${rojo ? 'bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300' : 'bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300'}`}
      >
        {numero}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-xs font-bold text-black dark:text-white">{titulo}</span>
        <span className="block truncate text-[11px] text-body-color dark:text-body-color-dark">{detalle}</span>
      </span>
      <VscArrowRight className="h-4 w-4 shrink-0 text-body-color transition-transform group-hover:translate-x-0.5 dark:text-body-color-dark" />
    </Link>
  </li>
);

export const CajaChicaHubPage: React.FC = () => {
  const { tienePermiso } = useAuth();
  const [meses, setMeses] = useState<Meses>('6');
  const [d, setD] = useState<Dashboard | null>(null);
  const [error, setError] = useState('');

  const registra = tienePermiso('caja_chica');
  const veTodas = tienePermiso('caja_ver') || tienePermiso('caja_reposicion');
  const veCajas = registra || veTodas;
  const reposicion = tienePermiso('caja_reposicion');

  useEffect(() => {
    document.title = 'Caja chica | Sistema de Activos';
  }, []);

  useEffect(() => {
    if (!veCajas) return setD(null);
    let vivo = true;
    setError('');
    cajaChicaService
      .dashboard(Number(meses))
      .then((x) => vivo && setD(x))
      .catch((e: ErrorApp) => {
        if (!vivo) return;
        setError(e?.message || 'No se pudo cargar el resumen');
        setD(null);
      });
    return () => {
      vivo = false;
    };
  }, [meses, veCajas]);

  const t = d?.totales;
  const mesActual = d?.mes ?? '';
  const ratioSaldo = t && t.fondo > 0 ? Math.max(0, Math.min(1, t.saldo / t.fondo)) : 0;
  const serieMeses = d?.meses ?? [];
  const mayorMes = useMemo(
    () => (serieMeses.length ? serieMeses.reduce((a, b) => (b.gastado > a.gastado ? b : a)) : null),
    [serieMeses],
  );
  const promedio = serieMeses.length ? serieMeses.reduce((s, x) => s + x.gastado, 0) / serieMeses.length : 0;

  const tipos = useMemo(() => {
    const lista = d?.por_tipo ?? [];
    const top = lista.slice(0, 5);
    const resto = lista.slice(5).reduce((s, x) => s + x.monto, 0);
    return [
      ...top.map((x, i) => ({ etiqueta: x.tipo, valor: x.monto, color: COLORES[i] })),
      ...(resto > 0 ? [{ etiqueta: 'Otros', valor: resto, color: COLORES[5] }] : []),
    ];
  }, [d]);

  const cajasConAlerta = (d?.cajas ?? []).filter((c) => c.estado === 'ROJO' || c.estado === 'AMBAR');
  const enContra = (d?.cajas ?? []).filter((c) => c.saldo < 0);
  const hayAtencion =
    !!d &&
    (enContra.length > 0 ||
      (d.ve_alertas && (d.rojas > 0 || d.ambar > 0)) ||
      d.totales.por_reponer > 0 ||
      d.totales.anulados_mes > 0);

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 font-fruitela">
      <EncabezadoPagina
        titulo="Caja chica"
        descripcion={
          veTodas
            ? 'Cuánto se gasta cada mes, en qué y cómo está cada caja.'
            : 'Cuánto gastas cada mes, en qué y cómo está tu caja.'
        }
        icono={VscCreditCard}
        regresarA="/admin/panel"
        acciones={
          veCajas ? (
            <SegmentedSwitch<Meses>
              value={meses}
              onChange={setMeses}
              aria-label="Meses a mostrar"
              options={[
                { value: '3', label: '3 meses' },
                { value: '6', label: '6 meses' },
                { value: '12', label: '12 meses' },
              ]}
            />
          ) : undefined
        }
      />

      {error && (
        <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-xs text-red-600 dark:text-red-400">
          {error}
        </div>
      )}

      {!veCajas ? (
        <SinDatosProp texto="Tu usuario no tiene cajas propias para mostrar aquí. Usa el menú de la izquierda para entrar a tus opciones." />
      ) : !d && !error ? (
        <div className="space-y-4" aria-busy="true">
          <div className="grid gap-4 lg:grid-cols-3">
            <div className="tarjeta h-56 animate-pulse bg-gray-light/60 dark:bg-white/5 lg:col-span-2" />
            <div className="tarjeta h-56 animate-pulse bg-gray-light/60 dark:bg-white/5" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="tarjeta h-40 animate-pulse bg-gray-light/60 dark:bg-white/5" />
            ))}
          </div>
        </div>
      ) : d && t ? (
        d.cajas.length === 0 ? (
          <div className="tarjeta flex flex-col items-center gap-2 p-8 text-center text-body-color dark:text-body-color-dark">
            <VscCreditCard className="h-10 w-10 stroke-1" />
            <p className="text-sm font-bold text-black dark:text-white">
              {veTodas ? 'Todavía no hay cajas chicas' : 'Todavía no tienes cajas chicas'}
            </p>
            <p className="max-w-md text-xs">
              {veTodas
                ? tienePermiso('caja_config')
                  ? 'Crea la primera con "Crear cajas chicas".'
                  : 'Cuando se creen cajas chicas aparecerán aquí.'
                : 'Pide al administrador que te designe responsable de una caja. Tu usuario debe estar enlazado a tu ficha de Personal.'}
            </p>
          </div>
        ) : (
          <>
            <div className="grid gap-4 lg:grid-cols-3">
              <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#06402B] via-[#0a5a3c] to-[#0f7a52] p-6 text-white shadow-lg lg:col-span-2">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-white/70">
                      Gastado en {periodoTexto(mesActual)}
                    </p>
                    <p className="mt-1 font-titulo text-4xl font-bold">{bs(t.gastado_mes)}</p>
                    <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-white/80">
                      {plural(t.cantidad_mes, 'gasto', 'gastos')} <span aria-hidden>·</span> mes anterior{' '}
                      {bs(t.gastado_anterior)} <Cambio valor={cambio(t.gastado_mes, t.gastado_anterior)} claro />
                    </p>
                  </div>
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15">
                    <VscGraph className="h-6 w-6" />
                  </span>
                </div>

                <div className="mt-6">
                  <div className="mb-1.5 flex items-center justify-between text-xs text-white/80">
                    <span>Saldo disponible de {plural(d.cajas.length, 'caja', 'cajas')}</span>
                    <span className="font-bold text-white">{Math.round(ratioSaldo * 100)} % del fondo</span>
                  </div>
                  <BarraProgreso ratio={ratioSaldo} color={ratioSaldo <= 0.25 ? '#fbbf24' : '#86efac'} claro />
                </div>

                <div className="mt-6" role="img" aria-label={`Gasto de cada día de ${periodoTexto(mesActual)}`}>
                  <p className="mb-2 text-xs text-white/80">Día por día este mes</p>
                  <div className="flex h-14 items-end gap-[3px]">
                    {d.diario.map((v, i) => (
                      <div
                        key={i}
                        title={`Día ${i + 1}: ${bs(v)}`}
                        className={`flex-1 rounded-t-sm ${i === d.diario.length - 1 ? 'bg-white' : 'bg-white/30'}`}
                        style={{ height: `${Math.max((v / Math.max(...d.diario, 1)) * 100, v > 0 ? 6 : 2)}%` }}
                      />
                    ))}
                  </div>
                </div>

                <dl className="mt-6 grid grid-cols-3 gap-3">
                  {[
                    { k: 'Saldo', v: bs(t.saldo) },
                    { k: 'Por reponer', v: bs(t.por_reponer) },
                    { k: 'Repuesto este mes', v: bs(t.repuesto_mes) },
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
                subtitulo="Toca una fila para ir a revisarla"
                derecha={<VscWarning className="h-5 w-5 text-primary dark:text-white" />}
              >
                {hayAtencion ? (
                  <ul className="space-y-2">
                    {d.ve_alertas && d.rojas > 0 && (
                      <Atencion
                        a="/admin/caja-chica/alertas"
                        numero={d.rojas}
                        rojo
                        titulo={d.rojas === 1 ? 'Caja con alerta roja' : 'Cajas con alerta roja'}
                        detalle={`Saldo en contra o gasto mayor a ${bs(d.limite)}`}
                      />
                    )}
                    {d.ve_alertas && d.ambar > 0 && (
                      <Atencion
                        a="/admin/caja-chica/alertas"
                        numero={d.ambar}
                        titulo={d.ambar === 1 ? 'Caja por revisar' : 'Cajas por revisar'}
                        detalle="Saldo bajo, compra repetida o posible activo"
                      />
                    )}
                    {enContra.length > 0 && (
                      <Atencion
                        a="/admin/caja-chica/ver"
                        numero={enContra.length}
                        rojo
                        titulo="Con saldo en contra"
                        detalle={enContra
                          .slice(0, 2)
                          .map((c) => c.nombre)
                          .join(' · ')}
                      />
                    )}
                    {t.por_reponer > 0 && (
                      <Atencion
                        a={reposicion ? '/admin/caja-chica/reposicion' : '/admin/caja-chica/ver'}
                        numero={d.cajas.filter((c) => c.por_reponer > 0).length}
                        titulo="Cajas esperan reposición"
                        detalle={`${bs(t.por_reponer)} gastados sin reponer`}
                      />
                    )}
                    {t.anulados_mes > 0 && (
                      <Atencion
                        a="/admin/caja-chica/ver"
                        numero={t.anulados_mes}
                        titulo={t.anulados_mes === 1 ? 'Gasto anulado este mes' : 'Gastos anulados este mes'}
                        detalle="Revisa el motivo en cada caja"
                      />
                    )}
                  </ul>
                ) : (
                  <p className="flex items-center gap-2 rounded-xl bg-green-50 p-4 text-xs font-bold text-green-800 dark:bg-green-950/30 dark:text-green-300">
                    Todo en orden: sin alertas ni reposiciones pendientes.
                  </p>
                )}
              </Panel>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Cifra
                icono={VscGraph}
                etiqueta="Gasto del mes"
                valor={bs(t.gastado_mes)}
                pie={`día ${d.diario.length} de ${periodoTexto(mesActual)}`}
                serie={d.diario.reduce<number[]>((a, v, i) => [...a, (a[i - 1] ?? 0) + v], [])}
                cambio={cambio(t.gastado_mes, t.gastado_anterior)}
              />
              <Cifra
                icono={VscNotebook}
                etiqueta="Gastos registrados"
                valor={String(t.cantidad_mes)}
                pie={`mes anterior: ${t.cantidad_anterior}`}
                serie={serieMeses.map((x) => x.cantidad)}
                cambio={cambio(t.cantidad_mes, t.cantidad_anterior)}
              />
              <Cifra
                icono={VscCreditCard}
                etiqueta="Saldo disponible"
                valor={bs(t.saldo)}
                pie={`de un fondo de ${bs(t.fondo)}`}
                barra={ratioSaldo}
              />
              <Cifra
                icono={VscSync}
                etiqueta="Por reponer"
                valor={bs(t.por_reponer)}
                pie={t.por_reponer > 0 ? 'gastado y aún no repuesto' : 'nada pendiente'}
                barra={t.fondo > 0 ? t.por_reponer / t.fondo : 0}
              />
            </div>

            <div className="grid gap-4 lg:grid-cols-3">
              <Panel
                className="lg:col-span-2"
                titulo="Gasto por mes"
                subtitulo={`Bs gastados cada mes, últimos ${meses} meses`}
                derecha={
                  mayorMes && mayorMes.gastado > 0 ? (
                    <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-bold text-primary dark:bg-white/10 dark:text-white">
                      Más alto: {etiquetaMes(mayorMes.mes)} · {bs(mayorMes.gastado)}
                    </span>
                  ) : undefined
                }
              >
                {serieMeses.some((x) => x.gastado > 0) ? (
                  <>
                    <Columnas
                      datos={serieMeses.map((x) => Math.round(x.gastado))}
                      unidad="Bs"
                      etiquetas={serieMeses.map((x) => etiquetaMes(x.mes))}
                    />
                    <p className="mt-3 text-[11px] text-body-color dark:text-body-color-dark">
                      Promedio mensual: <span className="font-bold text-black dark:text-white">{bs(promedio)}</span> ·
                      el último mes (resaltado) va hasta hoy.
                    </p>
                  </>
                ) : (
                  <SinDatosProp texto="Todavía no hay gastos en este período." />
                )}
              </Panel>

              <Panel titulo="En qué se gasta" subtitulo={`Por tipo de gasto, últimos ${meses} meses`}>
                <BarraApilada segmentos={tipos} unidad="" vacio="Todavía no hay gastos en este período." />
              </Panel>
            </div>

            <div className="grid gap-4 lg:grid-cols-3">
              <Panel
                className="lg:col-span-2"
                titulo={veTodas ? 'Cajas' : 'Tus cajas'}
                subtitulo={
                  d.ve_alertas && cajasConAlerta.length
                    ? `${plural(cajasConAlerta.length, 'caja necesita', 'cajas necesitan')} revisión`
                    : 'Saldo de cada caja y lo gastado este mes'
                }
                derecha={
                  <Link
                    to="/admin/caja-chica/ver"
                    className="inline-flex items-center gap-1 text-xs font-bold text-primary dark:text-white"
                  >
                    Ver todas <VscArrowRight className="h-3.5 w-3.5" />
                  </Link>
                }
              >
                <ul className="divide-y divide-stroke dark:divide-stroke-dark">
                  {d.cajas.map((c) => {
                    const e = ESTADO[c.estado];
                    const ratio = c.fondo > 0 ? Math.max(0, Math.min(1, c.saldo / c.fondo)) : 0;
                    return (
                      <li key={c.id}>
                        <Link
                          to={`/admin/caja-chica/ver?caja=${c.id}`}
                          className="grid gap-x-4 gap-y-2 py-3 transition-colors hover:bg-gray-light/50 dark:hover:bg-white/5 sm:grid-cols-[1.4fr_1fr_6.5rem] sm:items-center sm:px-2"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-black dark:text-white">{c.nombre}</p>
                            <p className="truncate text-[11px] text-body-color dark:text-body-color-dark">
                              {c.lugar} · {c.responsable}
                            </p>
                          </div>
                          <div className="min-w-0 space-y-1">
                            <div className="flex items-baseline justify-between gap-2 text-xs">
                              <span
                                className={`font-bold ${c.saldo < 0 ? 'text-red-600 dark:text-red-400' : 'text-black dark:text-white'}`}
                              >
                                {bs(c.saldo)}
                              </span>
                              <span className="text-[11px] text-body-color dark:text-body-color-dark">
                                de {bs(c.fondo)}
                              </span>
                            </div>
                            <BarraProgreso ratio={ratio} color={c.saldo < 0 ? '#ef4444' : e.barra} />
                            <p className="text-[11px] text-body-color dark:text-body-color-dark">
                              Este mes:{' '}
                              <span className="font-bold text-black dark:text-white">{bs(c.gastado_mes)}</span>
                            </p>
                          </div>
                          <span className={`w-fit rounded-full px-2.5 py-1 text-[11px] font-bold ${e.clase}`}>
                            {c.estado === 'ROJO' && !d.ve_alertas ? 'Saldo en contra' : e.texto}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </Panel>

              <Panel titulo="Gastos más grandes" subtitulo={`Los 5 mayores, últimos ${meses} meses`}>
                {d.mayores.length === 0 ? (
                  <SinDatosProp texto="Todavía no hay gastos en este período." />
                ) : (
                  <ol className="space-y-3">
                    {d.mayores.map((g, i) => (
                      <li key={g.id} className="flex items-start gap-3">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 font-titulo text-xs font-bold text-primary dark:bg-white/10 dark:text-white">
                          {i + 1}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-bold text-black dark:text-white">{g.detalle}</p>
                          <p className="truncate text-[11px] text-body-color dark:text-body-color-dark">
                            {g.tipo} · {g.caja} · {fechaCorta(g.fecha)}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 text-xs font-bold ${g.monto > d.limite ? 'text-red-600 dark:text-red-400' : 'text-black dark:text-white'}`}
                        >
                          {bs(g.monto)}
                        </span>
                      </li>
                    ))}
                  </ol>
                )}
                <p className="mt-4 text-[11px] text-body-color dark:text-body-color-dark">
                  En rojo: mayores al monto que requiere aprobación ({bs(d.limite)}).
                </p>
              </Panel>
            </div>
          </>
        )
      ) : null}
    </div>
  );
};

export default CajaChicaHubPage;
