import React, { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { VscArrowRight, VscBriefcase, VscCalendar, VscCheck, VscFile, VscWarning } from 'react-icons/vsc';
import type { IconType } from 'react-icons';
import { EncabezadoPagina } from '../../components/ui/EncabezadoPagina';
import { BotonNuevo } from '../../components/ui/Boton';
import { BarraApilada, BarraProgreso, Panel, SinDatosProp } from '../../components/propiedades/graficos/GraficosProp';
import { AvisoDiseno, EstadoDocPill, IconoTipo } from '../../components/patrimonio/Comunes';
import {
  DOCUMENTOS,
  ORDEN_TIPOS,
  TIPOS,
  diasPara,
  dinero,
  estadoDe,
  fechaCorta,
  textoDias,
} from '../../components/patrimonio/datos';

const MES_CORTO = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

const Cifra: React.FC<{ icono: IconType; etiqueta: string; valor: string; pie: string; barra?: number }> = ({
  icono: Icono,
  etiqueta,
  valor,
  pie,
  barra,
}) => (
  <div className="tarjeta flex flex-col gap-2 p-4">
    <div className="flex items-center justify-between gap-2">
      <p className="text-xs font-bold uppercase tracking-wide text-body-color dark:text-body-color-dark">{etiqueta}</p>
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary dark:bg-white/10 dark:text-white">
        <Icono className="h-4 w-4" />
      </span>
    </div>
    <p className="font-titulo text-2xl font-bold text-black dark:text-white">{valor}</p>
    <div className="flex h-6 items-center">{barra !== undefined ? <BarraProgreso ratio={barra} /> : null}</div>
    <p className="text-[11px] text-body-color dark:text-body-color-dark">{pie}</p>
  </div>
);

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

export const PatrimonioInicioPage: React.FC = () => {
  useEffect(() => {
    document.title = 'Patrimonio | Sistema de Activos';
  }, []);

  const r = useMemo(() => {
    const activos = DOCUMENTOS.filter((d) => estadoDe(d) !== 'ARCHIVADO');
    const cuenta = (e: string) => activos.filter((d) => estadoDe(d) === e).length;
    const vencidos = activos.filter((d) => estadoDe(d) === 'VENCIDO');
    const porVencer = activos.filter((d) => estadoDe(d) === 'POR_VENCER');
    const en30 = activos.filter((d) => {
      const x = diasPara(d.vence);
      return x !== null && x >= 0 && x <= 30;
    });
    const tramite = activos.filter((d) => estadoDe(d) === 'EN_TRAMITE');
    const hoy = new Date();
    const meses = Array.from({ length: 6 }, (_, i) => {
      const f = new Date(hoy.getFullYear(), hoy.getMonth() + i, 1);
      return { y: f.getFullYear(), m: f.getMonth() };
    });
    const porMes = meses.map(
      ({ y, m }) =>
        activos.filter((d) => {
          if (!d.vence) return false;
          const f = new Date(`${d.vence}T00:00:00`);
          return f.getFullYear() === y && f.getMonth() === m;
        }).length,
    );
    const proximos = activos
      .filter((d) => d.vence)
      .sort((a, b) => (diasPara(a.vence) ?? 0) - (diasPara(b.vence) ?? 0))
      .slice(0, 6);
    const alquileres = activos
      .filter((d) => d.tipo === 'contrato' && estadoDe(d) !== 'VENCIDO')
      .reduce((s, d) => s + (d.monto ?? 0), 0);
    const avaluado = activos
      .filter((d) => d.tipo === 'avaluo' && estadoDe(d) !== 'VENCIDO')
      .reduce((s, d) => s + (d.monto ?? 0), 0);
    return { activos, cuenta, vencidos, porVencer, en30, tramite, meses, porMes, proximos, alquileres, avaluado };
  }, []);

  const vigentes = r.cuenta('VIGENTE');
  const conEstado = r.activos.filter((d) => d.tipo !== 'marca').length;
  const ratio = conEstado
    ? (vigentes - r.activos.filter((d) => d.tipo === 'marca').length + r.cuenta('POR_VENCER')) / conEstado
    : 0;
  const colores = ['#0ea5e9', '#2f9e6e', '#a78bfa', '#f59e0b', '#ec4899'];
  const porTipo = ORDEN_TIPOS.map((t, i) => ({
    etiqueta: TIPOS[t].plural,
    valor: r.activos.filter((d) => d.tipo === t).length,
    color: colores[i],
  }));
  const hayAtencion = r.vencidos.length + r.en30.length + r.tramite.length > 0;

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 font-fruitela">
      <EncabezadoPagina
        titulo="Patrimonio"
        descripcion="Qué está al día y qué vence."
        icono={VscBriefcase}
        regresarA="/admin/panel"
        acciones={
          <Link to="/admin/patrimonio/nuevo">
            <BotonNuevo>Nuevo documento</BotonNuevo>
          </Link>
        }
      />
      <AvisoDiseno />

      <div className="grid gap-4 lg:grid-cols-3">
        <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#06402B] via-[#0a5a3c] to-[#0f7a52] p-6 text-white shadow-lg lg:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-white/70">Documentos en seguimiento</p>
              <p className="mt-1 font-titulo text-4xl font-bold">{r.activos.length}</p>
              <p className="mt-1 text-xs text-white/80">
                {Math.round(ratio * 100)} % al día · {r.vencidos.length}{' '}
                {r.vencidos.length === 1 ? 'vencido' : 'vencidos'} · {r.tramite.length} en trámite
              </p>
            </div>
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15">
              <VscFile className="h-6 w-6" />
            </span>
          </div>

          <div className="mt-6">
            <div className="mb-1.5 flex items-center justify-between text-xs text-white/80">
              <span>Documentos al día (vigentes o con aviso)</span>
              <span className="font-bold text-white">{Math.round(ratio * 100)} %</span>
            </div>
            <BarraProgreso ratio={ratio} color={ratio < 0.6 ? '#fbbf24' : '#86efac'} claro />
          </div>

          <div className="mt-6" role="img" aria-label="Documentos que vencen en cada uno de los próximos meses">
            <p className="mb-2 text-xs text-white/80">Vencimientos en los próximos 6 meses</p>
            <div className="flex h-16 items-end gap-2">
              {r.porMes.map((v, i) => (
                <div
                  key={i}
                  className="flex h-full flex-1 flex-col items-center justify-end gap-1"
                  title={`${MES_CORTO[r.meses[i].m]}: ${v}`}
                >
                  <span className="text-[10px] font-bold text-white/90">{v || ''}</span>
                  <div
                    className={`w-full rounded-t-sm ${i === 0 ? 'bg-white' : 'bg-white/30'}`}
                    style={{ height: `${Math.max((v / Math.max(...r.porMes, 1)) * 100, v > 0 ? 10 : 3)}%` }}
                  />
                  <span className="text-[9px] text-white/70">{MES_CORTO[r.meses[i].m]}</span>
                </div>
              ))}
            </div>
          </div>

          <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { k: 'Vigentes', v: vigentes },
              { k: 'Por vencer', v: r.cuenta('POR_VENCER') },
              { k: 'Vencidos', v: r.vencidos.length },
              { k: 'En trámite', v: r.tramite.length },
            ].map((x) => (
              <div key={x.k} className="rounded-xl bg-white/10 p-3">
                <dt className="text-[11px] text-white/70">{x.k}</dt>
                <dd className="mt-0.5 font-titulo text-base font-bold">{x.v}</dd>
              </div>
            ))}
          </dl>
        </section>

        <Panel titulo="Pide atención" derecha={<VscWarning className="h-5 w-5 text-primary dark:text-white" />}>
          {hayAtencion ? (
            <ul className="space-y-2">
              {r.vencidos.length > 0 && (
                <Atencion
                  a="/admin/patrimonio/documentos?estado=VENCIDO"
                  numero={r.vencidos.length}
                  rojo
                  titulo={r.vencidos.length === 1 ? 'Documento vencido' : 'Documentos vencidos'}
                  detalle={r.vencidos
                    .slice(0, 2)
                    .map((d) => d.codigo)
                    .join(' · ')}
                />
              )}
              {r.en30.length > 0 && (
                <Atencion
                  a="/admin/patrimonio/documentos?estado=POR_VENCER"
                  numero={r.en30.length}
                  titulo={r.en30.length === 1 ? 'Vence en 30 días' : 'Vencen en 30 días'}
                  detalle={r.en30
                    .slice(0, 2)
                    .map((d) => d.codigo)
                    .join(' · ')}
                />
              )}
              {r.tramite.length > 0 && (
                <Atencion
                  a="/admin/patrimonio/documentos?estado=EN_TRAMITE"
                  numero={r.tramite.length}
                  titulo="Trámites y avalúos en proceso"
                  detalle="Todavía sin terminar"
                />
              )}
            </ul>
          ) : (
            <p className="flex items-center gap-2 rounded-xl bg-green-50 p-4 text-xs font-bold text-green-800 dark:bg-green-950/30 dark:text-green-300">
              <VscCheck className="h-4 w-4" /> Todo al día: nada vence pronto.
            </p>
          )}
          <p className="mt-4 text-[11px] text-body-color dark:text-body-color-dark">
            El aviso de “por vencer” se adelanta distinto según la documentación (padrones 60 días, licencias 90).
          </p>
        </Panel>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Cifra
          icono={VscFile}
          etiqueta="Documentos"
          valor={String(r.activos.length)}
          pie={`${DOCUMENTOS.length - r.activos.length} archivados aparte`}
          barra={ratio}
        />
        <Cifra
          icono={VscCalendar}
          etiqueta="Vencen en 30 días"
          valor={String(r.en30.length)}
          pie={r.en30.length ? 'conviene renovarlos ya' : 'nada urgente'}
        />
        <Cifra
          icono={VscBriefcase}
          etiqueta="Alquileres al mes"
          valor={dinero(r.alquileres)}
          pie="contratos vigentes"
        />
        <Cifra
          icono={VscBriefcase}
          etiqueta="Valor avaluado"
          valor={dinero(r.avaluado)}
          pie="avalúos vigentes (en Bs)"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel className="lg:col-span-2" titulo="Por documentación">
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {ORDEN_TIPOS.map((t) => {
              const docs = r.activos.filter((d) => d.tipo === t);
              const atencion = docs.filter((d) => ['VENCIDO', 'POR_VENCER'].includes(estadoDe(d))).length;
              return (
                <li key={t}>
                  <Link
                    to={`/admin/patrimonio/${TIPOS[t].slug}`}
                    className="flex h-full items-center gap-3 rounded-xl border border-stroke p-3 transition-colors hover:bg-gray-light/60 dark:border-stroke-dark dark:hover:bg-white/5"
                  >
                    <IconoTipo tipo={t} grande />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-bold text-black dark:text-white">
                        {TIPOS[t].plural}
                      </span>
                      <span className="block font-titulo text-xl font-bold leading-tight text-black dark:text-white">
                        {docs.length}
                      </span>
                      <span
                        className={`block text-[10px] font-bold ${atencion ? 'text-amber-600 dark:text-amber-400' : 'text-body-color dark:text-body-color-dark'}`}
                      >
                        {t === 'marca' ? 'sin vencimiento' : atencion ? `${atencion} por revisar` : 'todo al día'}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Panel>
        <Panel titulo="Reparto">
          <BarraApilada segmentos={porTipo} />
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel
          className="lg:col-span-3"
          titulo="Próximos vencimientos"
          derecha={
            <Link
              to="/admin/patrimonio/documentos"
              className="inline-flex items-center gap-1 text-xs font-bold text-primary dark:text-white"
            >
              Ver todos <VscArrowRight className="h-3.5 w-3.5" />
            </Link>
          }
        >
          {r.proximos.length === 0 ? (
            <SinDatosProp texto="No hay documentos con fecha de vencimiento." />
          ) : (
            <ul className="divide-y divide-stroke dark:divide-stroke-dark">
              {r.proximos.map((d) => {
                const dias = diasPara(d.vence);
                return (
                  <li key={d.id}>
                    <Link
                      to={`/admin/patrimonio/documento/${d.id}`}
                      className="flex items-center gap-3 py-3 transition-colors hover:bg-gray-light/50 dark:hover:bg-white/5 sm:px-2"
                    >
                      <IconoTipo tipo={d.tipo} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-bold text-black dark:text-white">{d.nombre}</span>
                        <span className="block truncate text-[11px] text-body-color dark:text-body-color-dark">
                          {d.codigo} · vence {fechaCorta(d.vence)}
                        </span>
                      </span>
                      <span
                        className={`hidden shrink-0 text-xs font-bold sm:block ${dias !== null && dias < 0 ? 'text-red-600 dark:text-red-400' : dias !== null && dias <= 30 ? 'text-amber-600 dark:text-amber-400' : 'text-body-color dark:text-body-color-dark'}`}
                      >
                        {textoDias(dias)}
                      </span>
                      <EstadoDocPill doc={d} />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
};

export default PatrimonioInicioPage;
