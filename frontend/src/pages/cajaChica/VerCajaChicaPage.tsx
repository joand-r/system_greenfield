import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { VscAdd, VscCircleSlash, VscCreditCard, VscFilePdf, VscNotebook } from 'react-icons/vsc';
import { BsPrinter } from 'react-icons/bs';
import { EncabezadoPagina } from '../../components/ui/EncabezadoPagina';
import { ModalBase } from '../../components/ui/ModalBase';
import { TarjetaCaja } from '../../components/cajaChica/TarjetaCaja';
import { InsigniaEstadoGasto } from '../../components/cajaChica/InsigniaEstadoGasto';
import { useToast } from '../../contexts/ToastContext';
import { cajaChicaService } from '../../services/cajaChica/cajaChica.service';
import {
  bs,
  constanciaTexto,
  datosReciboDeGasto,
  fechaCorta,
  periodoActual,
  periodoAnterior,
  rangoDelMes,
} from '../../components/cajaChica/format';
import { ReciboModal } from '../../components/cajaChica/recibo/ReciboModal';
import { RendicionModal } from '../../components/cajaChica/RendicionModal';
import type { Caja, Gasto } from '../../components/cajaChica/types';
import { TablaDatos, BotonFila } from '../../components/ui/TablaDatos';

import { Boton } from '../../components/ui/Boton';
import { Chip } from '../../components/ui/Controles';
import { comoErrorApp } from '../../utils/errores';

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
      setCajaId((actual) =>
        actual && cs.some((c) => String(c.id) === actual) ? actual : cs.length ? String(cs[0].id) : '',
      );
    } catch (causa) {
      const e = comoErrorApp(causa);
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
      setGastos(
        await cajaChicaService.gastos(Number(cajaId), { desde: desde || undefined, hasta: hasta || undefined }),
      );
    } catch (causa) {
      const e = comoErrorApp(causa);
      toast.error('No se pudieron cargar los gastos', e?.message);
      setGastos([]);
    } finally {
      setCargando(false);
    }
  }, [cajaId, desde, hasta]);

  useEffect(() => {
    cargarGastos();
  }, [cargarGastos]);

  const caja = cajas.find((c) => String(c.id) === cajaId);
  const totalPeriodo = useMemo(
    () => gastos.filter((g) => g.estado === 'VIGENTE').reduce((s, g) => s + g.monto, 0),
    [gastos],
  );

  const elegirCaja = (id: string) => {
    setCajaId(id);
    setParams(id ? { caja: id } : {}, { replace: true });
  };

  const hoyMes = periodoActual();
  const esEsteMes = desde === rangoDelMes(hoyMes).desde && hasta === rangoDelMes(hoyMes).hasta;
  const esMesAnterior =
    desde === rangoDelMes(periodoAnterior(hoyMes)).desde && hasta === rangoDelMes(periodoAnterior(hoyMes)).hasta;
  const esTodo = !desde && !hasta;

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
    } catch (causa) {
      const e = comoErrorApp(causa);
      toast.error('No se pudo anular', e?.message);
    } finally {
      setGuardando(false);
    }
  };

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
            <Boton type="button" onClick={() => setVerRendicion(true)} disabled={!caja}>
              <VscFilePdf className="h-4 w-4" /> Rendición mensual
            </Boton>
          </>
        }
      />

      {errorCarga && (
        <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-xs text-red-600 dark:text-red-400">
          {errorCarga}
        </div>
      )}

      {cargandoCajas ? (
        <div className="tarjeta h-40 animate-pulse bg-gray-light/60 dark:bg-white/5" aria-busy="true" />
      ) : cajas.length === 0 ? (
        <div className="tarjeta flex flex-col items-center gap-2 p-8 text-center text-body-color dark:text-body-color-dark">
          <VscCreditCard className="h-10 w-10 stroke-1" />
          <p className="text-sm font-bold text-black dark:text-white">Todavía no tienes cajas chicas</p>
          <p className="max-w-md text-xs">
            Pide al administrador que te designe responsable de una caja. Tu usuario debe estar enlazado a tu ficha de
            Personal.
          </p>
        </div>
      ) : (
        <>
          {cajas.length <= 3 ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {cajas.map((c) => (
                <TarjetaCaja
                  key={c.id}
                  caja={c}
                  activa={String(c.id) === cajaId}
                  onClick={() => elegirCaja(String(c.id))}
                />
              ))}
            </div>
          ) : (
            <div className="grid gap-4 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
              <select
                value={cajaId}
                onChange={(e) => elegirCaja(e.target.value)}
                className="campo h-fit"
                aria-label="Caja"
              >
                {cajas.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.lugar} · {c.nombre}
                  </option>
                ))}
              </select>
              {caja && <TarjetaCaja caja={caja} />}
            </div>
          )}

          <div className="flex flex-wrap items-end gap-3">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Período">
              <Chip activo={esEsteMes} type="button" onClick={() => setRango(rangoDelMes(hoyMes))}>
                Este mes
              </Chip>
              <Chip activo={esMesAnterior} type="button" onClick={() => setRango(rangoDelMes(periodoAnterior(hoyMes)))}>
                Mes anterior
              </Chip>
              <Chip activo={esTodo} type="button" onClick={() => setRango({ desde: '', hasta: '' })}>
                Todo
              </Chip>
            </div>
            <label className="text-[11px] font-bold text-black dark:text-white">
              Desde
              <input
                type="date"
                value={desde}
                max={hasta || undefined}
                onChange={(e) => setRango((r) => ({ ...r, desde: e.target.value }))}
                className="campo campo-sm mt-1 block"
              />
            </label>
            <label className="text-[11px] font-bold text-black dark:text-white">
              Hasta
              <input
                type="date"
                value={hasta}
                min={desde || undefined}
                onChange={(e) => setRango((r) => ({ ...r, hasta: e.target.value }))}
                className="campo campo-sm mt-1 block"
              />
            </label>
            <p className="ml-auto rounded-full bg-primary/10 px-3 py-1.5 text-xs font-bold text-primary dark:bg-white/10 dark:text-white">
              Gastado en el período: {bs(totalPeriodo)}
            </p>
          </div>

          <TablaDatos
            filas={gastos}
            cargando={cargando}
            clave={(g) => g.id}
            nombre="gastos"
            iconoVacio={VscNotebook}
            vacio="No hay gastos en este período"
            colorFila={(g) =>
              g.estado === 'ANULADO' ? 'peligro' : g.reposicion_id != null ? 'ok' : g.sobre_fondo ? 'aviso' : 'neutro'
            }
            claseFila={(g) => (g.estado === 'ANULADO' ? 'opacity-60' : '')}
            columnas={[
              {
                titulo: 'Fecha',
                render: (g) => <span className="whitespace-nowrap font-semibold">{fechaCorta(g.fecha)}</span>,
              },
              { titulo: 'Tipo de gasto', render: (g) => g.tipo_gasto },
              {
                titulo: 'Detalle',
                className: 'max-w-xs',
                render: (g) => (
                  <div className="text-body-color dark:text-body-color-dark">
                    <p className="text-black dark:text-white">{g.detalle}</p>
                    {g.origen && (
                      <p className="mt-0.5 text-[11px]">
                        De {g.origen} a {g.destino}
                      </p>
                    )}
                    {g.estado === 'ANULADO' && g.motivo_anulacion && (
                      <p className="mt-0.5 text-[11px] text-red-600 dark:text-red-400">Anulado: {g.motivo_anulacion}</p>
                    )}
                  </div>
                ),
              },
              {
                titulo: 'Constancia',
                render: (g) => <span className="text-body-color dark:text-body-color-dark">{constanciaTexto(g)}</span>,
              },
              {
                titulo: 'Aprobado por',
                render: (g) => (
                  <span className="text-body-color dark:text-body-color-dark">{g.aprobado_por || '—'}</span>
                ),
              },
              {
                titulo: 'Monto',
                derecha: true,
                render: (g) => (
                  <span className={`whitespace-nowrap font-bold ${g.estado === 'ANULADO' ? 'line-through' : ''}`}>
                    {bs(g.monto)}
                  </span>
                ),
              },
              { titulo: 'Estado', render: (g) => <InsigniaEstadoGasto gasto={g} /> },
            ]}
            acciones={(g) => (
              <>
                {g.recibo_generado && (
                  <BotonFila
                    icono={BsPrinter}
                    titulo={`Ver el recibo ${g.recibo_numero ?? ''} de ${bs(g.monto)}`}
                    tono="info"
                    onClick={() => setReciboVer(g)}
                  />
                )}
                {caja?.puede_registrar && g.estado === 'VIGENTE' && g.reposicion_id == null && (
                  <BotonFila
                    icono={VscCircleSlash}
                    titulo={`Anular el gasto de ${bs(g.monto)}`}
                    tono="peligro"
                    onClick={() => {
                      setMotivo('');
                      setAnulando(g);
                    }}
                  />
                )}
              </>
            )}
          />
        </>
      )}

      <RendicionModal caja={verRendicion && caja ? caja : null} onClose={() => setVerRendicion(false)} />
      <ReciboModal recibo={reciboVer ? datosReciboDeGasto(reciboVer) : null} onClose={() => setReciboVer(null)} />

      <ModalBase
        isOpen={!!anulando}
        titulo="Anular gasto"
        subtitulo={
          anulando ? `${fechaCorta(anulando.fecha)} · ${anulando.tipo_gasto} · ${bs(anulando.monto)}` : undefined
        }
        icono={VscCircleSlash}
        onClose={() => setAnulando(null)}
        onSubmit={anular}
        pie={
          <>
            <Boton type="button" onClick={() => setAnulando(null)} variante="secondary">
              Cancelar
            </Boton>
            <Boton type="submit" cargando={guardando} variante="danger">
              {guardando ? 'Anulando…' : 'Anular gasto'}
            </Boton>
          </>
        }
      >
        <p className="text-body-color dark:text-body-color-dark">
          El gasto no se borra: queda en el historial como anulado y deja de sumar en el saldo.
        </p>
        <label className="block text-xs font-bold text-black dark:text-white">
          Motivo <span className="text-red-500">*</span>
          <textarea
            rows={3}
            maxLength={300}
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            className="campo mt-1.5 resize-none"
            placeholder="Ej: registrado dos veces"
            autoFocus
          />
        </label>
      </ModalBase>
    </div>
  );
};

export default VerCajaChicaPage;
