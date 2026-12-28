import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { VscArrowDown, VscArrowUp, VscCreditCard, VscHome, VscWarning } from 'react-icons/vsc';
import { EncabezadoPagina } from '../../components/ui/EncabezadoPagina';
import { EstadoPill } from '../../components/ui/TablaDatos';
import { SkeletonTabla } from '../../components/ui/Skeleton';
import { Kpi } from '../../components/propiedades/comunes';
import { BarraProgreso, Columnas, Panel, SinDatosProp } from '../../components/propiedades/graficos/GraficosProp';
import { fechaDMA } from '../../components/reportes/modelo';
import { fechaCorta } from '../../components/recepcion/fechas';
import { reporteRecepcionService, type InicioRecepcion } from '../../services/recepcion/reporte.service';
import { contraparte } from '../../services/recepcion/documento.service';
import { useToast } from '../../contexts/ToastContext';
import { type ErrorApp } from '../../utils/errores';

const num = (n: number) => n.toLocaleString('es-BO', { maximumFractionDigits: 2 });
const cuando = (d: number) => (d === 0 ? 'Hoy' : d === 1 ? 'Mañana' : d < 0 ? `Hace ${-d} d` : `En ${d} d`);
const Fila: React.FC<{ a: React.ReactNode; b?: React.ReactNode; c?: React.ReactNode }> = ({ a, b, c }) => (
  <li className="flex items-center justify-between gap-3 py-2.5 text-xs">
    <div className="min-w-0">
      <p className="truncate font-bold text-black dark:text-white">{a}</p>
      {b && <p className="truncate text-[11px] text-body-color dark:text-body-color-dark">{b}</p>}
    </div>
    {c}
  </li>
);
const Ver: React.FC<{ a: string; texto?: string }> = ({ a, texto = 'Ver todo' }) => (
  <Link to={a} className="text-[11px] font-bold text-primary hover:underline dark:text-emerald-400">
    {texto}
  </Link>
);

export const InicioRecepcionPage: React.FC = () => {
  const toast = useToast();
  const [d, setD] = useState<InicioRecepcion | null>(null);

  useEffect(() => {
    document.title = 'Inicio | Recepción';
    reporteRecepcionService
      .inicio()
      .then(setD)
      .catch((e: ErrorApp) => toast.error('No se pudo cargar el inicio', e?.message));
  }, []);

  const hoyDoc = d?.documentos?.dias[d.documentos.dias.length - 1];

  return (
    <div className="space-y-6 font-fruitela">
      <EncabezadoPagina icono={VscHome} titulo="Recepción" regresarA={false} />

      {!d ? (
        <div className="tarjeta">
          <SkeletonTabla sinMarco filas={4} columnas={3} />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {d.documentos && (
              <Kpi icono={VscArrowDown} etiqueta="Recibidos hoy" valor={hoyDoc?.recibidos ?? 0} pie="Documentos" />
            )}
            {d.documentos && (
              <Kpi icono={VscArrowUp} etiqueta="Enviados hoy" valor={hoyDoc?.enviados ?? 0} pie="Documentos" />
            )}
            {d.inventario && (
              <Kpi
                icono={VscWarning}
                etiqueta="Bajo el mínimo"
                valor={d.inventario.bajoMinimo}
                tono={d.inventario.bajoMinimo ? 'aviso' : 'normal'}
                pie={`de ${d.inventario.items} materiales`}
              />
            )}
            {d.personal && (
              <Kpi
                icono={VscCreditCard}
                etiqueta="Documentos por vencer"
                valor={d.personal.vencimientosTotal}
                tono={
                  d.personal.vencimientos.some((l) => l.dias < 0)
                    ? 'error'
                    : d.personal.vencimientosTotal
                      ? 'aviso'
                      : 'normal'
                }
                pie="Vencidas o por vencer (30 d)"
              />
            )}
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {d.documentos && (
              <Panel
                titulo="Documentos, últimos 14 días"
                subtitulo="Recibidos y enviados por día"
                derecha={<Ver a="/admin/recepcion/documentos" />}
              >
                <Columnas
                  datos={d.documentos.dias.map((x) => x.recibidos + x.enviados)}
                  unidad="documentos"
                  etiquetas={d.documentos.dias.map((x) => x.fecha.slice(8))}
                  descripcion="Documentos por día"
                />
              </Panel>
            )}
            {d.documentos && (
              <Panel titulo="Últimos documentos" derecha={<Ver a="/admin/recepcion/documentos" />}>
                {d.documentos.ultimos.length === 0 ? (
                  <SinDatosProp texto="Todavía no hay documentos registrados." />
                ) : (
                  <ul className="divide-y divide-stroke dark:divide-white/10">
                    {d.documentos.ultimos.map((x) => (
                      <Fila
                        key={x.id}
                        a={`${x.direccion === 'enviado' ? 'A' : 'De'} ${contraparte(x) ?? '—'}`}
                        b={`${fechaDMA(x.fecha)} · ${x.hora}`}
                        c={
                          <EstadoPill tono={x.direccion === 'recibido' ? 'info' : 'ok'}>
                            {x.direccion === 'recibido' ? 'Recibido' : 'Enviado'}
                          </EstadoPill>
                        }
                      />
                    ))}
                  </ul>
                )}
              </Panel>
            )}

            {d.inventario && (
              <Panel
                titulo="Ítems por reponer"
                subtitulo="En el mínimo o por debajo"
                derecha={<Ver a="/admin/recepcion/inventario" />}
              >
                {d.inventario.bajo.length === 0 ? (
                  <SinDatosProp texto="Todo el stock está por encima del mínimo." />
                ) : (
                  <ul className="space-y-3">
                    {d.inventario.bajo.map((i) => (
                      <li key={i.id} className="space-y-1">
                        <div className="flex items-baseline justify-between gap-2 text-xs">
                          <span className="truncate font-bold text-black dark:text-white">{i.nombre}</span>
                          <span className="shrink-0 font-bold text-amber-700 dark:text-amber-400">
                            {num(i.stock)} / {num(i.stockMinimo)} {i.unidad}
                          </span>
                        </div>
                        <BarraProgreso
                          ratio={i.stockMinimo > 0 ? i.stock / i.stockMinimo : 0}
                          color={i.stock <= 0 ? '#dc2626' : '#f59e0b'}
                        />
                      </li>
                    ))}
                  </ul>
                )}
              </Panel>
            )}
            {d.inventario && (
              <Panel
                titulo="Salidas de ítems"
                subtitulo={`Unidades entregadas por día · hoy ${d.inventario.salidas} salida${d.inventario.salidas === 1 ? '' : 's'} y ${d.inventario.entradas} entrada${d.inventario.entradas === 1 ? '' : 's'}`}
                derecha={<Ver a="/admin/recepcion/inventario/salidas" />}
              >
                <Columnas
                  datos={d.inventario.salidasPorDia.map((x) => x.cantidad)}
                  unidad="unidades"
                  etiquetas={d.inventario.salidasPorDia.map((x) => x.fecha.slice(8))}
                  descripcion="Unidades entregadas por día"
                  decimales={0}
                />
              </Panel>
            )}

            {d.personal && (
              <Panel
                titulo="Próximos cumpleaños"
                subtitulo="En los próximos 30 días"
                derecha={<Ver a="/admin/recepcion/personal" />}
              >
                {d.personal.cumples.length === 0 ? (
                  <SinDatosProp texto="No hay cumpleaños en los próximos 30 días." />
                ) : (
                  <ul className="divide-y divide-stroke dark:divide-white/10">
                    {d.personal.cumples.map((p) => (
                      <Fila
                        key={p.id}
                        a={p.nombre}
                        b={`${p.cargo} · ${fechaCorta(p.fecha).replace(/\s\d{4}$/, '')}`}
                        c={<EstadoPill tono={p.dias === 0 ? 'ok' : 'neutro'}>{cuando(p.dias)}</EstadoPill>}
                      />
                    ))}
                  </ul>
                )}
              </Panel>
            )}
            {d.personal && (
              <Panel
                titulo="Carnets y licencias"
                subtitulo="Vencidas o por vencer en 30 días"
                derecha={<Ver a="/admin/recepcion/personal" />}
              >
                {d.personal.vencimientos.length === 0 ? (
                  <SinDatosProp texto="No hay carnets ni licencias por atender." />
                ) : (
                  <ul className="divide-y divide-stroke dark:divide-white/10">
                    {d.personal.vencimientos.map((p) => (
                      <Fila
                        key={`${p.id}-${p.documento}`}
                        a={p.nombre}
                        b={`${p.documento} · vence ${fechaCorta(p.vence)}`}
                        c={
                          <EstadoPill tono={p.dias < 0 ? 'peligro' : 'aviso'}>
                            {p.dias < 0 ? `Vencido hace ${-p.dias} d` : cuando(p.dias)}
                          </EstadoPill>
                        }
                      />
                    ))}
                  </ul>
                )}
              </Panel>
            )}
          </div>

          {!d.documentos && !d.inventario && !d.personal && (
            <Panel titulo="Recepción">
              <SinDatosProp texto="Usa el menú para abrir lo que tienes disponible." />
            </Panel>
          )}
        </>
      )}
    </div>
  );
};

export default InicioRecepcionPage;
