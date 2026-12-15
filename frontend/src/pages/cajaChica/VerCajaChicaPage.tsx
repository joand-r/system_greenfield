import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { VscAdd, VscCircleSlash, VscCreditCard, VscFilePdf, VscNotebook } from 'react-icons/vsc';
import { BsPrinter } from 'react-icons/bs';
import { EncabezadoPagina } from '../../components/ui/EncabezadoPagina';
import { ModalBase } from '../../components/ui/ModalBase';
import { TarjetaCaja } from '../../components/cajaChica/TarjetaCaja';
import { InsigniaEstadoGasto } from '../../components/cajaChica/InsigniaEstadoGasto';
import { useToast } from '../../contexts/ToastContext';
import { cajaChicaService } from '../../services/cajaChica.service';
import { bs, constanciaTexto, datosReciboDeGasto, fechaCorta, periodoActual, periodoAnterior, rangoDelMes } from '../../components/cajaChica/format';
import { ReciboModal } from '../../components/cajaChica/recibo/ReciboModal';
import { RendicionModal } from '../../components/cajaChica/RendicionModal';
import type { Caja, Gasto } from '../../components/cajaChica/types';
import { usePaginada } from '../../hooks/usePaginada';

/** Ver Caja Chica: saldo, gastos del período, anulaciones y rendición mensual en PDF */
export const VerCajaChicaPage: React.FC = () => {
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const [cajas, setCajas] = useState<Caja[]>([]);
  const [reciboVer, setReciboVer] = useState<Gasto | null>(null);
  const [verRendicion, setVerRendicion] = useState(false);
  const [cargandoCajas, setCargandoCajas] = useState(true);
  const [errorCarga, setErrorCarga] = useState('');
  const [cajaId, setCajaId] = useState<string>(params.get('caja') || '');
  const [{ desde, hasta }, setRango] = useState(() => rangoDelMes(periodoActual()));
  const [gastos, setGastos] = useState<Gasto[]>([]);
  const [cargando, setCargando] = useState(false);
  const [anulando, setAnulando] = useState<Gasto | null>(null);
  const [motivo, setMotivo] = useState('');
  const [guardando, setGuardando] = useState(false);

  const cargarCajas = useCallback(async () => {
    try {
      const cs = await cajaChicaService.cajas();
      setCajas(cs);
      setCajaId((actual) => (actual && cs.some((c) => String(c.id) === actual) ? actual : cs.length ? String(cs[0].id) : ''));
    } catch (e: any) {
      setErrorCarga(e?.message || 'No se pudieron cargar tus cajas');
    } finally {
      setCargandoCajas(false);
    }
  }, []);

  useEffect(() => {
    document.title = 'Ver Caja Chica | Caja chica';
    cargarCajas();
  }, [cargarCajas]);

  const cargarGastos = useCallback(async () => {
    if (!cajaId) return setGastos([]);
    setCargando(true);
    try {
      setGastos(await cajaChicaService.gastos(Number(cajaId), { desde: desde || undefined, hasta: hasta || undefined }));
    } catch (e: any) {
      toast.error('No se pudieron cargar los gastos', e?.message);
      setGastos([]);
    } finally {
      setCargando(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cajaId, desde, hasta]);

  useEffect(() => {
    cargarGastos();
  }, [cargarGastos]);

  const caja = cajas.find((c) => String(c.id) === cajaId);
  const totalPeriodo = useMemo(() => gastos.filter((g) => g.estado === 'VIGENTE').reduce((s, g) => s + g.monto, 0), [gastos]);

  const elegirCaja = (id: string) => {
    setCajaId(id);
    setParams(id ? { caja: id } : {}, { replace: true });
  };

  const hoyMes = periodoActual();
  const esEsteMes = desde === rangoDelMes(hoyMes).desde && hasta === rangoDelMes(hoyMes).hasta;
  const esMesAnterior = desde === rangoDelMes(periodoAnterior(hoyMes)).desde && hasta === rangoDelMes(periodoAnterior(hoyMes)).hasta;
  const esTodo = !desde && !hasta;

  const claseChip = (activo: boolean) =>
    `cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
      activo ? 'border-primary bg-primary text-white' : 'border-stroke bg-white text-black hover:border-primary/50 dark:border-stroke-dark dark:bg-transparent dark:text-white'
    }`;

  const anular = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!anulando || guardando) return;
    if (!motivo.trim()) return toast.warning('Falta el motivo', 'Escribe por qué se anula el gasto');
    setGuardando(true);
    try {
      await cajaChicaService.anularGasto(anulando.id, motivo.trim());
      toast.success('Gasto anulado', 'Ya no suma en el saldo de la caja');
      setAnulando(null);
      setMotivo('');
      await Promise.all([cargarGastos(), cargarCajas()]);
    } catch (e: any) {
      toast.error('No se pudo anular', e?.message);
    } finally {
      setGuardando(false);
    }
  };

  const pag = usePaginada(gastos, 10, 'gastos');

  return (
    <div className="space-y-6 font-fruitela">
      <EncabezadoPagina
        titulo="Ver Caja Chica"
        descripcion="Tus gastos, el saldo de la caja y su rendición mensual"
        icono={VscNotebook}
        regresarA="/admin/caja-chica"
        acciones={
          <>
            {caja?.puede_registrar && (
              <Link to="/admin/caja-chica/registrar" className="btn btn-md btn-secondary">
                <VscAdd className="h-4 w-4" /> Registrar gasto
              </Link>
            )}
            <button type="button" onClick={() => setVerRendicion(true)} disabled={!caja} className="btn btn-md btn-primary">
              <VscFilePdf className="h-4 w-4" /> Rendición mensual
            </button>
          </>
        }
      />

      {errorCarga && <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-xs text-red-600 dark:text-red-400">{errorCarga}</div>}

      {cargandoCajas ? (
        <div className="tarjeta h-40 animate-pulse bg-gray-light/60 dark:bg-white/5" aria-busy="true" />
      ) : cajas.length === 0 ? (
        <div className="tarjeta flex flex-col items-center gap-2 p-8 text-center text-body-color dark:text-body-color-dark">
          <VscCreditCard className="h-10 w-10 stroke-1" />
          <p className="text-sm font-bold text-black dark:text-white">Todavía no tienes cajas chicas</p>
          <p className="max-w-md text-xs">Pide al administrador que te designe responsable de una caja. Tu usuario debe estar enlazado a tu ficha de Personal.</p>
        </div>
      ) : (
        <>
          {/* Cajas: tarjetas si son pocas, selector si son muchas */}
          {cajas.length <= 3 ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {cajas.map((c) => (
                <TarjetaCaja key={c.id} caja={c} activa={String(c.id) === cajaId} onClick={() => elegirCaja(String(c.id))} />
              ))}
            </div>
          ) : (
            <div className="grid gap-4 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
              <select value={cajaId} onChange={(e) => elegirCaja(e.target.value)} className="campo h-fit" aria-label="Caja">
                {cajas.map((c) => (
                  <option key={c.id} value={c.id}>{c.lugar} · {c.nombre}</option>
                ))}
              </select>
              {caja && <TarjetaCaja caja={caja} />}
            </div>
          )}

          {/* Período */}
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Período">
              <button type="button" className={claseChip(esEsteMes)} onClick={() => setRango(rangoDelMes(hoyMes))}>Este mes</button>
              <button type="button" className={claseChip(esMesAnterior)} onClick={() => setRango(rangoDelMes(periodoAnterior(hoyMes)))}>Mes anterior</button>
              <button type="button" className={claseChip(esTodo)} onClick={() => setRango({ desde: '', hasta: '' })}>Todo</button>
            </div>
            <label className="text-[11px] font-bold text-black dark:text-white">
              Desde
              <input type="date" value={desde} max={hasta || undefined} onChange={(e) => setRango((r) => ({ ...r, desde: e.target.value }))} className="campo campo-sm mt-1 block" />
            </label>
            <label className="text-[11px] font-bold text-black dark:text-white">
              Hasta
              <input type="date" value={hasta} min={desde || undefined} onChange={(e) => setRango((r) => ({ ...r, hasta: e.target.value }))} className="campo campo-sm mt-1 block" />
            </label>
            <p className="ml-auto rounded-full bg-primary/10 px-3 py-1.5 text-xs font-bold text-primary dark:bg-white/10 dark:text-white">
              Gastado en el período: {bs(totalPeriodo)}
            </p>
          </div>

          {/* Gastos */}
          <div className="tarjeta overflow-hidden">
            {cargando ? (
              <div className="h-56 animate-pulse bg-gray-light/60 dark:bg-white/5" aria-busy="true" />
            ) : gastos.length === 0 ? (
              <div className="flex h-56 flex-col items-center justify-center gap-2 text-body-color">
                <VscNotebook className="h-10 w-10 stroke-1" />
                <p className="text-sm font-semibold">No hay gastos en este período</p>
              </div>
            ) : (
              <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-stroke bg-gray-light/50 font-bold uppercase tracking-wider text-body-color dark:border-stroke-dark dark:bg-gray-dark/50 dark:text-body-color-dark">
                    <tr>
                      <th className="px-4 py-3">Fecha</th>
                      <th className="px-4 py-3">Tipo de gasto</th>
                      <th className="px-4 py-3">Detalle</th>
                      <th className="px-4 py-3">Constancia</th>
                      <th className="px-4 py-3">Aprobado por</th>
                      <th className="px-4 py-3 text-right">Monto</th>
                      <th className="px-4 py-3">Estado</th>
                      <th className="px-4 py-3" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stroke dark:divide-stroke-dark">
                    {pag.visibles.map((g) => {
                      const anulado = g.estado === 'ANULADO';
                      return (
                        <tr key={g.id} className={`align-top transition-colors hover:bg-gray-light/30 dark:hover:bg-gray-dark/30 ${anulado ? 'opacity-60' : ''}`}>
                          <td className="whitespace-nowrap px-4 py-3 font-semibold text-black dark:text-white">{fechaCorta(g.fecha)}</td>
                          <td className="px-4 py-3 text-black dark:text-white">{g.tipo_gasto}</td>
                          <td className="max-w-xs px-4 py-3 text-body-color dark:text-body-color-dark">
                            <p className="text-black dark:text-white">{g.detalle}</p>
                            {g.origen && <p className="mt-0.5 text-[11px]">De {g.origen} a {g.destino}</p>}
                            {anulado && g.motivo_anulacion && <p className="mt-0.5 text-[11px] text-red-600 dark:text-red-400">Anulado: {g.motivo_anulacion}</p>}
                          </td>
                          <td className="px-4 py-3 text-body-color dark:text-body-color-dark">{constanciaTexto(g)}</td>
                          <td className="px-4 py-3 text-body-color dark:text-body-color-dark">{g.aprobado_por || '—'}</td>
                          <td className={`whitespace-nowrap px-4 py-3 text-right font-bold text-black dark:text-white ${anulado ? 'line-through' : ''}`}>{bs(g.monto)}</td>
                          <td className="px-4 py-3"><InsigniaEstadoGasto gasto={g} /></td>
                          <td className="whitespace-nowrap px-4 py-3 text-right">
                            {g.recibo_generado && (
                              <button
                                type="button"
                                onClick={() => setReciboVer(g)}
                                title="Ver, imprimir o descargar el recibo"
                                aria-label={`Ver el recibo ${g.recibo_numero ?? ''} de ${bs(g.monto)}`}
                                className="cursor-pointer rounded-lg p-1.5 text-primary transition-colors hover:bg-primary/10 dark:text-white"
                              >
                                <BsPrinter className="h-4 w-4" />
                              </button>
                            )}
                            {caja?.puede_registrar && g.estado === 'VIGENTE' && g.reposicion_id == null && (
                              <button
                                type="button"
                                onClick={() => { setMotivo(''); setAnulando(g); }}
                                title="Anular gasto"
                                aria-label={`Anular el gasto de ${bs(g.monto)}`}
                                className="cursor-pointer rounded-lg p-1.5 text-red-500 transition-colors hover:bg-red-500/10"
                              >
                                <VscCircleSlash className="h-4 w-4" />
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {pag.pie}
              </>
            )}
          </div>
        </>
      )}

      <RendicionModal caja={verRendicion && caja ? caja : null} onClose={() => setVerRendicion(false)} />
      <ReciboModal recibo={reciboVer ? datosReciboDeGasto(reciboVer) : null} onClose={() => setReciboVer(null)} />

      <ModalBase
        isOpen={!!anulando}
        titulo="Anular gasto"
        subtitulo={anulando ? `${fechaCorta(anulando.fecha)} · ${anulando.tipo_gasto} · ${bs(anulando.monto)}` : undefined}
        icono={VscCircleSlash}
        onClose={() => setAnulando(null)}
        onSubmit={anular}
        pie={
          <>
            <button type="button" onClick={() => setAnulando(null)} className="btn btn-md btn-secondary">Cancelar</button>
            <button type="submit" disabled={guardando} className="btn btn-md btn-danger">{guardando ? 'Anulando...' : 'Anular gasto'}</button>
          </>
        }
      >
        <p className="text-body-color dark:text-body-color-dark">El gasto no se borra: queda en el historial como anulado y deja de sumar en el saldo.</p>
        <label className="block text-xs font-bold text-black dark:text-white">
          Motivo <span className="text-red-500">*</span>
          <textarea rows={3} maxLength={300} value={motivo} onChange={(e) => setMotivo(e.target.value)} className="campo mt-1.5 resize-none" placeholder="Ej: registrado dos veces" autoFocus />
        </label>
      </ModalBase>
    </div>
  );
};

export default VerCajaChicaPage;
