import React, { useCallback, useEffect, useState } from 'react';
import { VscCreditCard, VscTools, VscCalendar, VscHistory, VscFile, VscVerified } from 'react-icons/vsc';
import { LiaTruckPickupSolid } from 'react-icons/lia';
import { EncabezadoPagina } from '../../components/ui/EncabezadoPagina';
import {
  TarjetaKpi, PanelGrafico, GraficoBarras, GraficoLinea, GraficoBarrasHorizontal, GraficoDona, ListaAlertas,
  FiltroPeriodo, SkeletonDashboard, bs, bsCorto, mesCorto, fechaCorta, rangoDe,
  type PeriodoClave, type DashboardVehiculos, type FiltroDashboard,
} from '../../components/vehiculos/dashboard';
import { dashboardService } from '../../services/vehiculos/dashboard.service';

const SITUACIONES = [
  { clave: 'DISPONIBLE', etiqueta: 'Disponible', stroke: 'stroke-emerald-500', punto: 'bg-emerald-500' },
  { clave: 'ASIGNADO', etiqueta: 'Asignado', stroke: 'stroke-green-800 dark:stroke-green-600', punto: 'bg-green-800 dark:bg-green-600' },
  { clave: 'EN_PRESTAMO', etiqueta: 'En préstamo', stroke: 'stroke-sky-500', punto: 'bg-sky-500' },
  { clave: 'EN_TALLER', etiqueta: 'En taller', stroke: 'stroke-amber-500', punto: 'bg-amber-500' },
];

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

/** Dashboard de Vehículos: gasto en mantenimiento, ingresos al taller, alertas y estado de la flota */
export const DashboardVehiculosPage: React.FC<{ regresarA?: string | false }> = ({ regresarA = false }) => {
  const [periodo, setPeriodo] = useState<PeriodoClave>('6MESES');
  const [filtro, setFiltro] = useState<FiltroDashboard>(() => rangoDe('6MESES'));
  const [datos, setDatos] = useState<DashboardVehiculos | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = 'Dashboard de Vehículos';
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

  const cambiarPeriodo = (p: PeriodoClave, rango?: { desde: string; hasta: string }) => {
    setPeriodo(p);
    if (rango) setFiltro((f) => ({ ...f, ...rango }));
  };

  const k = datos?.kpis;
  const total = datos?.flota.reduce((s, f) => s + f.cantidad, 0) ?? 0;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 font-fruitela">
      <EncabezadoPagina
        titulo="Dashboard de Vehículos"
        descripcion={datos ? `${fechaCorta(datos.periodo.desde)} al ${fechaCorta(datos.periodo.hasta)}` : 'Gasto en mantenimiento, ingresos al taller y alertas'}
        icono={LiaTruckPickupSolid}
        regresarA={regresarA}
      />

      <FiltroPeriodo periodo={periodo} filtro={filtro} vehiculos={datos?.vehiculos ?? []} onPeriodo={cambiarPeriodo} onFiltro={setFiltro} />

      {error ? (
        <p className="tarjeta p-8 text-center text-sm font-semibold text-body-color dark:text-body-color-dark">{error}</p>
      ) : !datos || !k ? (
        <SkeletonDashboard />
      ) : (
        <div className={`space-y-4 transition-opacity ${cargando ? 'opacity-60' : ''}`} aria-busy={cargando}>
          {/* Cuadros */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <TarjetaKpi titulo="Gasto en mantenimiento" valor={bs(k.gasto_total)} icono={VscCreditCard} variacion={k.variacion_gasto} detalle={k.variacion_gasto == null ? 'Sin gasto en el período anterior' : `antes ${bs(k.gasto_anterior)}`} />
            <TarjetaKpi titulo="Ingresos al taller" valor={String(k.ingresos)} icono={VscTools} detalle={`antes ${k.ingresos_anterior}`} />
            <TarjetaKpi titulo="Gasto por ingreso" valor={bs(k.gasto_promedio)} icono={VscCalendar} detalle="promedio por mantenimiento" />
            <TarjetaKpi titulo="Días en taller" valor={k.dias_promedio_taller.toLocaleString('es-BO', { maximumFractionDigits: 1 })} icono={VscHistory} detalle="promedio por ingreso" />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <TarjetaKpi titulo="En taller ahora" valor={String(k.en_taller_ahora)} icono={LiaTruckPickupSolid} detalle={k.en_taller_ahora === 1 ? 'camioneta' : 'camionetas'} />
            <TarjetaKpi titulo="Sin factura" valor={String(k.sin_factura)} icono={VscFile} atencion={k.sin_factura > 0} detalle="mantenimientos que no suman al gasto" />
            <TarjetaKpi titulo="Por validar" valor={String(k.por_validar)} icono={VscVerified} atencion={k.por_validar > 0} detalle="mantenimientos terminados" />
          </div>

          {/* Gráficos */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <PanelGrafico titulo="Gasto por mes" subtitulo="Suma de las facturas de mantenimiento">
              <GraficoBarras datos={datos.por_mes.map((m) => ({ etiqueta: mesCorto(m.mes), valor: m.gasto }))} formato={bsCorto} descripcion="Gasto en mantenimiento por mes" />
            </PanelGrafico>
            <PanelGrafico titulo="Ingresos al taller por mes" subtitulo="Cuántas veces entraron camionetas a mantenimiento">
              <GraficoLinea datos={datos.por_mes.map((m) => ({ etiqueta: mesCorto(m.mes), valor: m.ingresos }))} formato={(n) => String(Math.round(n))} descripcion="Ingresos al taller por mes" />
            </PanelGrafico>
            <PanelGrafico titulo="Gasto por camioneta" subtitulo="Las que más costaron en el período">
              <GraficoBarrasHorizontal datos={datos.por_vehiculo.map((v) => ({ etiqueta: v.placa ?? v.vehiculo, sub: v.placa ? v.vehiculo : undefined, valor: v.gasto, texto: bs(v.gasto) }))} />
            </PanelGrafico>
            <PanelGrafico titulo="Cada cuánto entra al taller" subtitulo="Ingresos y días promedio entre uno y otro">
              <GraficoBarrasHorizontal
                datos={datos.por_vehiculo.map((v) => ({
                  etiqueta: v.placa ?? v.vehiculo,
                  sub: v.placa ? v.vehiculo : undefined,
                  valor: v.ingresos,
                  texto: `${plural(v.ingresos, 'ingreso', 'ingresos')}${v.dias_entre_ingresos != null ? ` · cada ${v.dias_entre_ingresos} días` : ''}`,
                }))}
              />
            </PanelGrafico>
            <PanelGrafico titulo="Gasto por taller" subtitulo="Dónde se hicieron los mantenimientos">
              <GraficoBarrasHorizontal datos={datos.por_taller.map((t) => ({ etiqueta: t.taller, sub: plural(t.ingresos, 'ingreso', 'ingresos'), valor: t.gasto, texto: bs(t.gasto) }))} />
            </PanelGrafico>
            <PanelGrafico titulo="Estado de la flota" subtitulo="Dónde está cada camioneta hoy">
              <GraficoDona
                datos={SITUACIONES.map((s) => ({ etiqueta: s.etiqueta, valor: datos.flota.find((f) => f.situacion === s.clave)?.cantidad ?? 0, stroke: s.stroke, punto: s.punto }))}
                centro={String(total)}
                descripcion="Camionetas por situación"
              />
            </PanelGrafico>
          </div>

          <PanelGrafico titulo="Alertas" subtitulo="Lo que está por vencer o se está repitiendo">
            <ListaAlertas alertas={datos.alertas} />
          </PanelGrafico>
        </div>
      )}
    </div>
  );
};
