import React, { useEffect } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { VscArrowRight, VscEdit, VscFilePdf, VscGraph, VscHome } from 'react-icons/vsc';
import { EncabezadoPagina } from '../../components/ui/EncabezadoPagina';
import { Boton, BotonNuevo } from '../../components/ui/Boton';
import { EstadoPill } from '../../components/ui/TablaDatos';
import { Panel, SinDatosProp } from '../../components/propiedades/graficos/GraficosProp';
import { useToast } from '../../contexts/ToastContext';
import { AvisoDiseno, FotoInmueble } from '../../components/patrimonio/Comunes';
import { TablaValores, aTextoValores } from '../../components/patrimonio/TablaValores';
import { DOCUMENTOS, INMUEBLES, dinero, dineroUsd, fechaCorta, tcTexto } from '../../components/patrimonio/datos';

export const InmuebleDetallePage: React.FC = () => {
  const { id } = useParams();
  const navegar = useNavigate();
  const toast = useToast();
  const inm = INMUEBLES.find((i) => String(i.id) === id);
  useEffect(() => {
    document.title = `${inm?.nombre ?? 'Inmueble'} | Patrimonio`;
  }, [inm]);
  if (!inm) return <Navigate to="/admin/patrimonio/avaluos" replace />;

  const avaluos = DOCUMENTOS.filter((d) => d.avaluo?.inmuebleId === inm.id).sort((a, b) =>
    (b.avaluo?.fechaTasacion ?? '').localeCompare(a.avaluo?.fechaTasacion ?? ''),
  );
  const evaluados = avaluos.filter((d) => d.avaluo?.estado === 'EVALUADO');
  const ultimo = evaluados[0];
  const anterior = evaluados[1];
  const enProceso = avaluos.filter((d) => d.avaluo?.estado === 'EN_PROCESO');
  const cambio =
    ultimo?.avaluo?.valores.comercial.bs && anterior?.avaluo?.valores.comercial.bs
      ? ((ultimo.avaluo.valores.comercial.bs - anterior.avaluo.valores.comercial.bs) /
          anterior.avaluo.valores.comercial.bs) *
        100
      : null;
  const nuevo = `/admin/patrimonio/nuevo?tipo=avaluo&inmueble=${inm.id}`;

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5 font-fruitela">
      <EncabezadoPagina
        titulo={inm.nombre}
        descripcion={inm.codigo}
        icono={VscHome}
        regresarA="/admin/patrimonio/avaluos"
        acciones={
          <div className="flex flex-wrap items-center gap-2">
            <Boton
              variante="secondary"
              icono={VscEdit}
              onClick={() => toast.info('Vista de diseño', 'Aquí se editará el inmueble.')}
            >
              Editar inmueble
            </Boton>
            <Link to={nuevo}>
              <BotonNuevo>Nuevo avalúo</BotonNuevo>
            </Link>
          </div>
        }
      />
      <AvisoDiseno />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4">
          <Panel titulo="Inmueble">
            <FotoInmueble inmueble={inm} tam="lg" />
            <dl className="mt-4 grid grid-cols-2 gap-4">
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-wide text-body-color dark:text-body-color-dark">
                  Ubicación
                </dt>
                <dd className="mt-0.5 text-sm font-semibold text-black dark:text-white">{inm.ubicacion}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-wide text-body-color dark:text-body-color-dark">
                  Superficie
                </dt>
                <dd className="mt-0.5 text-sm font-semibold text-black dark:text-white">{inm.superficie}</dd>
              </div>
            </dl>
          </Panel>
          {enProceso.length > 0 && (
            <div
              role="status"
              className="rounded-2xl border-2 border-sky-300 bg-sky-50 p-4 dark:border-sky-500/40 dark:bg-sky-500/10"
            >
              <p className="font-titulo text-lg font-bold text-sky-800 dark:text-sky-300">
                {enProceso.length} en proceso
              </p>
              <p className="text-xs text-black dark:text-white">Esperando el informe del banco.</p>
            </div>
          )}
        </div>

        <div className="space-y-4 lg:col-span-2">
          {ultimo?.avaluo ? (
            <Panel
              titulo="Último avalúo"
              derecha={
                <Link
                  to={`/admin/patrimonio/documento/${ultimo.id}`}
                  className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline dark:text-emerald-300"
                >
                  Abrir <VscArrowRight className="h-3.5 w-3.5" />
                </Link>
              }
            >
              <p className="mb-3 text-xs text-body-color dark:text-body-color-dark">
                Fecha Tasación{' '}
                <span className="font-bold text-black dark:text-white">{fechaCorta(ultimo.avaluo.fechaTasacion)}</span>{' '}
                · {ultimo.avaluo.banco}
                {cambio !== null && (
                  <>
                    {' '}
                    ·{' '}
                    <span className="font-bold text-black dark:text-white">
                      {cambio >= 0 ? '▲' : '▼'} {Math.abs(cambio).toFixed(1).replace('.', ',')} %
                    </span>{' '}
                    vs el anterior
                  </>
                )}
              </p>
              <TablaValores
                modo="ver"
                valores={aTextoValores(ultimo.avaluo.valores)}
                tipoCambio={tcTexto(ultimo.avaluo.tipoCambio)}
              />
            </Panel>
          ) : (
            <Panel titulo="Último avalúo">
              <SinDatosProp
                texto={
                  avaluos.length
                    ? 'Todavía no llega el informe del primer avalúo.'
                    : 'Este inmueble aún no tiene avalúos.'
                }
              />
            </Panel>
          )}

          <Panel titulo={`Historial de avalúos (${avaluos.length})`}>
            {avaluos.length === 0 ? (
              <SinDatosProp texto="Sin avalúos todavía." />
            ) : (
              <ul className="divide-y divide-stroke dark:divide-stroke-dark">
                {avaluos.map((d) => {
                  const c = d.avaluo?.valores.comercial;
                  const listo = d.avaluo?.estado === 'EVALUADO';
                  return (
                    <li key={d.id}>
                      <button
                        type="button"
                        onClick={() => navegar(`/admin/patrimonio/documento/${d.id}`)}
                        className="flex w-full items-center gap-3 py-3 text-left transition-colors hover:bg-gray-light/50 dark:hover:bg-white/5 sm:px-2"
                      >
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                          <VscGraph className="h-4 w-4" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-bold text-black dark:text-white">
                            {fechaCorta(d.avaluo?.fechaTasacion ?? null)}
                          </span>
                          <span className="block truncate text-[11px] text-body-color dark:text-body-color-dark">
                            {d.codigo} · {d.avaluo?.banco}
                          </span>
                        </span>
                        <span className="hidden shrink-0 text-right sm:block">
                          {listo && c ? (
                            <>
                              <span className="block text-xs font-bold text-black dark:text-white">
                                {dinero(c.bs ?? 0)}
                              </span>
                              <span className="block text-[11px] text-body-color dark:text-body-color-dark">
                                {dineroUsd(c.usd)}
                              </span>
                            </>
                          ) : (
                            <span className="text-xs text-body-color dark:text-body-color-dark">—</span>
                          )}
                        </span>
                        {d.archivos.length > 0 && (
                          <VscFilePdf className="h-4 w-4 shrink-0 text-red-500" aria-label="Tiene PDF" />
                        )}
                        <EstadoPill tono={listo ? 'ok' : 'info'}>{listo ? 'Evaluado' : 'En proceso'}</EstadoPill>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
};

export default InmuebleDetallePage;
