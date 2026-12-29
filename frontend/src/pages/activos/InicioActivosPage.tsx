import React, { useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { VscArrowSwap, VscGraph, VscHome, VscPackage, VscTag, VscWarning } from 'react-icons/vsc';
import { EncabezadoPagina } from '../../components/ui/EncabezadoPagina';
import { Boton } from '../../components/ui/Boton';
import { EstadoPill } from '../../components/ui/TablaDatos';
import { SkeletonTabla } from '../../components/ui/Skeleton';
import { Kpi } from '../../components/propiedades/comunes';
import {
  BarraApilada,
  Columnas,
  Panel,
  Ranking,
  SinDatosProp,
  type Segmento,
} from '../../components/propiedades/graficos/GraficosProp';
import { FilaInicio, VerTodo } from '../../components/inicio/listas';
import { enServicio } from '../../components/activos/reportes/armar';
import { useDatosActivos } from '../../components/activos/reportes/datos';
import { fechaDMA } from '../../components/reportes/modelo';
import { getNombreEstadoActivo, getNombreTipoActivo } from '../../services/activos/activo.service';
import { tonoEstadoActivo } from '../../utils/tonosEstado';
import { hoyISO } from '../../utils/fecha';

const num = (n: number) => n.toLocaleString('es-BO', { maximumFractionDigits: 0 });
const bs = (n: number) => `Bs ${n.toLocaleString('es-BO', { maximumFractionDigits: 0 })}`;

const COLOR_ESTADO: Record<string, string> = {
  ASIGNADO: '#12805a',
  DISPONIBLE: '#5aa583',
  NUEVO: '#3b82f6',
  USADO: '#94a3b8',
  REPARADO: '#8b5cf6',
  DESUSO: '#f59e0b',
  DANADO: '#dc2626',
  EXTRAVIADO: '#9f1239',
  TRANSFERIR: '#fb923c',
};

const ultimosDias = (n: number): string[] =>
  Array.from({ length: n }, (_, i) => {
    const d = new Date(`${hoyISO()}T12:00:00`);
    d.setDate(d.getDate() - (n - 1 - i));
    return d.toISOString().slice(0, 10);
  });

export const InicioActivosPage: React.FC = () => {
  const navigate = useNavigate();
  const { datos, cargando, verActivos, verMovimientos } = useDatosActivos();

  useEffect(() => {
    document.title = 'Inicio | Activos';
  }, []);

  const r = useMemo(() => {
    if (!datos) return null;
    const vivos = datos.activos.filter(enServicio);
    const porTipo = new Map<string, { n: number; costo: number }>();
    vivos.forEach((a) => {
      const t = getNombreTipoActivo(a.tipo_activo);
      const x = porTipo.get(t) ?? { n: 0, costo: 0 };
      x.n += 1;
      x.costo += Number(a.costo_adquision ?? 0) || 0;
      porTipo.set(t, x);
    });
    const porEstado = new Map<string, number>();
    datos.activos
      .filter((a) => a.estado && a.estado in COLOR_ESTADO)
      .forEach((a) => porEstado.set(a.estado!, (porEstado.get(a.estado!) ?? 0) + 1));
    const dias = ultimosDias(14);
    const porDia = dias.map(
      (d) => datos.movimientos.filter((m) => (m.fecha_movimiento ?? m.created_at).slice(0, 10) === d).length,
    );
    const mes = hoyISO().slice(0, 7);
    return {
      registros: vivos.length,
      unidades: vivos.reduce((t, a) => t + (a.cantidad ?? 1), 0),
      costo: vivos.reduce((t, a) => t + (Number(a.costo_adquision ?? 0) || 0), 0),
      danados: datos.activos.filter((a) => a.estado === 'DANADO').length,
      porTransferir: datos.activos.filter((a) => a.estado === 'TRANSFERIR').length,
      movimientosMes: datos.movimientos.filter((m) => (m.fecha_movimiento ?? m.created_at).startsWith(mes)).length,
      tipos: [...porTipo.entries()]
        .sort((a, b) => b[1].n - a[1].n)
        .slice(0, 6)
        .map(([t, x]) => ({
          clave: t,
          etiqueta: t,
          valor: x.n,
          texto: `${num(x.n)}${x.costo ? ` · ${bs(x.costo)}` : ''}`,
        })),
      estados: [...porEstado.entries()].map(([e, n]): Segmento => ({
        etiqueta: getNombreEstadoActivo(e),
        valor: n,
        color: COLOR_ESTADO[e],
      })),
      dias,
      porDia,
      ultimos: [...datos.movimientos]
        .sort((a, b) => `${b.fecha_movimiento ?? ''}${b.id}`.localeCompare(`${a.fecha_movimiento ?? ''}${a.id}`))
        .slice(0, 6),
    };
  }, [datos]);

  return (
    <div className="space-y-6 font-fruitela">
      <EncabezadoPagina
        icono={VscHome}
        titulo="Activos"
        regresarA={false}
        acciones={
          <Boton variante="secondary" icono={VscGraph} onClick={() => navigate('/admin/activos/reportes')}>
            Reportes
          </Boton>
        }
      />

      {cargando || !r ? (
        <div className="tarjeta">
          <SkeletonTabla sinMarco filas={4} columnas={3} />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-4">
            {verActivos && (
              <Kpi
                icono={VscPackage}
                etiqueta="Activos en servicio"
                valor={num(r.registros)}
                pie={`${num(r.unidades)} unidades`}
              />
            )}
            {verActivos && (
              <Kpi icono={VscTag} etiqueta="Costo de compra" valor={bs(r.costo)} pie="De los activos en servicio" />
            )}
            {verActivos && (
              <Kpi
                icono={VscWarning}
                etiqueta="Por atender"
                valor={r.danados + r.porTransferir}
                tono={r.danados ? 'error' : r.porTransferir ? 'aviso' : 'normal'}
                pie={`${r.danados} dañados · ${r.porTransferir} por transferir`}
              />
            )}
            {verMovimientos && (
              <Kpi
                icono={VscArrowSwap}
                etiqueta="Movimientos del mes"
                valor={num(r.movimientosMes)}
                pie="Traslados y cambios de lugar"
              />
            )}
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {verActivos && (
              <Panel
                titulo="Por tipo de activo"
                subtitulo="Cantidad de registros y costo de compra"
                derecha={<VerTodo a="/admin/activos" />}
              >
                <Ranking filas={r.tipos} vacio="Todavía no hay activos registrados." />
              </Panel>
            )}
            {verActivos && (
              <Panel titulo="Por estado" subtitulo="Cómo están hoy todos los activos">
                <BarraApilada segmentos={r.estados} vacio="Todavía no hay activos registrados." />
              </Panel>
            )}
            {verMovimientos && (
              <Panel
                titulo="Movimientos, últimos 14 días"
                subtitulo="Por día"
                derecha={<VerTodo a="/admin/movimientos" />}
              >
                <Columnas
                  datos={r.porDia}
                  unidad="movimientos"
                  etiquetas={r.dias.map((d) => d.slice(8))}
                  descripcion="Movimientos por día"
                />
              </Panel>
            )}
            {verMovimientos && (
              <Panel titulo="Últimos movimientos" derecha={<VerTodo a="/admin/movimientos" />}>
                {r.ultimos.length === 0 ? (
                  <SinDatosProp texto="Todavía no hay movimientos registrados." />
                ) : (
                  <ul className="divide-y divide-stroke dark:divide-white/10">
                    {r.ultimos.map((m) => (
                      <FilaInicio
                        key={m.id}
                        a={[m.activo_codigo, m.activo_nombre].filter(Boolean).join(' · ') || 'Activo'}
                        b={`${fechaDMA((m.fecha_movimiento ?? m.created_at).slice(0, 10))} · ${
                          m.lugar_origen_nombre ?? '—'
                        } → ${m.lugar_destino_nombre ?? '—'}`}
                        c={
                          m.estado ? (
                            <EstadoPill tono={tonoEstadoActivo(m.estado)}>{getNombreEstadoActivo(m.estado)}</EstadoPill>
                          ) : undefined
                        }
                      />
                    ))}
                  </ul>
                )}
              </Panel>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default InicioActivosPage;
