import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { VscCheck, VscCreditCard, VscNotebook, VscInfo } from 'react-icons/vsc';
import { BsPrinter } from 'react-icons/bs';
import { EncabezadoPagina } from '../../components/ui/EncabezadoPagina';
import { CampoFormulario } from '../../components/ui/CampoFormulario';
import { useToast } from '../../contexts/ToastContext';
import { cajaChicaService } from '../../services/cajaChica/cajaChica.service';
import { hoyISO } from '../../utils/fecha';
import { bs, constanciaTexto, datosReciboDeGasto, fechaCorta } from '../../components/cajaChica/format';
import { ReciboVistaPrevia } from '../../components/cajaChica/recibo/ReciboVistaPrevia';
import { ReciboModal } from '../../components/cajaChica/recibo/ReciboModal';
import { RECIBO_CONCEPTO_MAX } from '../../components/cajaChica/recibo/reciboCanvas';
import type { Aprobador, Caja, Gasto, OpcionesCaja } from '../../components/cajaChica/types';

import { Boton, BotonNuevo } from '../../components/ui/Boton';
import { Chip } from '../../components/ui/Controles';
import { comoErrorApp, type ErrorApp } from '../../utils/errores';

interface Formulario {
  cajaId: string;
  fecha: string;
  tipoId: string;
  origen: string;
  destino: string;
  detalle: string;
  monto: string;
  constancia: '' | 'FACTURA' | 'RECIBO';
  tengoRecibo: boolean;
  concepto: string;
  pEfectivo: string;
  pCheque: string;
  pBanco: string;
  conceptoManual: boolean;
  pagoManual: boolean;
  numero: string;
  aprobadorId: string;
}

const vacio = (cajaId = '', fecha = hoyISO()): Formulario => ({
  cajaId,
  fecha,
  tipoId: '',
  origen: '',
  destino: '',
  detalle: '',
  monto: '',
  constancia: '',
  tengoRecibo: true,
  concepto: '',
  pEfectivo: '',
  pCheque: '',
  pBanco: '',
  conceptoManual: false,
  pagoManual: false,
  numero: '',
  aprobadorId: '',
});

const leerMonto = (t: string): number => {
  const limpio = t.trim().replace(/\s/g, '');
  if (!limpio) return NaN;
  const normal = limpio.includes(',') ? limpio.replace(/\./g, '').replace(',', '.') : limpio;
  return /^\d+(\.\d{1,2})?$/.test(normal) ? Number(normal) : NaN;
};

export const RegistrarGastoPage: React.FC = () => {
  const toast = useToast();
  const [cajas, setCajas] = useState<Caja[]>([]);
  const [opciones, setOpciones] = useState<OpcionesCaja | null>(null);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState('');
  const [aprobadores, setAprobadores] = useState<Aprobador[]>([]);
  const [f, setF] = useState<Formulario>(vacio());
  const [errores, setErrores] = useState<Partial<Record<keyof Formulario, string>>>({});
  const [enviando, setEnviando] = useState(false);
  const enviandoRef = useRef(false);
  const [registrado, setRegistrado] = useState<Gasto | null>(null);

  useEffect(() => {
    document.title = 'Registrar gasto | Caja chica';
    Promise.all([cajaChicaService.cajas(), cajaChicaService.opciones()])
      .then(([cs, op]) => {
        const propias = cs.filter((c) => c.puede_registrar);
        setCajas(propias);
        setOpciones(op);
        if (propias.length === 1) setF((a) => ({ ...a, cajaId: String(propias[0].id) }));
      })
      .catch((e: ErrorApp) => setErrorCarga(e?.message || 'No se pudo cargar el formulario'))
      .finally(() => setCargando(false));
  }, []);

  useEffect(() => {
    setAprobadores([]);
    if (!f.cajaId) return;
    let vigente = true;
    cajaChicaService
      .aprobadores(Number(f.cajaId))
      .then((a) => vigente && setAprobadores(a))
      .catch(() => vigente && setAprobadores([]));
    return () => {
      vigente = false;
    };
  }, [f.cajaId]);

  const caja = cajas.find((c) => String(c.id) === f.cajaId);
  const tipo = opciones?.tipos_gasto.find((t) => String(t.id) === f.tipoId);
  const monto = leerMonto(f.monto);
  const limite = opciones?.monto_aprobacion ?? 0;
  const requiereAprobacion = !Number.isNaN(monto) && monto > limite;
  const [verRecibo, setVerRecibo] = useState(false);
  const generaRecibo = f.constancia === 'RECIBO' && !f.tengoRecibo;
  const pideNumero = f.constancia === 'FACTURA' || (f.constancia === 'RECIBO' && f.tengoRecibo);

  const poner = <K extends keyof Formulario>(k: K, v: Formulario[K]) => {
    setF((a) => ({ ...a, [k]: v }));
    setErrores((e) => ({ ...e, [k]: undefined }));
  };

  const conceptoVal = f.conceptoManual ? f.concepto : f.detalle.slice(0, RECIBO_CONCEPTO_MAX);
  const pEf = f.pagoManual ? f.pEfectivo : Number.isNaN(monto) ? '' : f.monto.trim();
  const pCh = f.pagoManual ? f.pCheque : '';
  const pBa = f.pagoManual ? f.pBanco : '';
  const num0 = (t: string) => leerMonto(t) || 0;
  const pagoRecibo = { efectivo: num0(pEf), cheque: num0(pCh), cheque_nro: '', banco: num0(pBa), banco_nombre: '' };
  const sumaPago = pagoRecibo.efectivo + pagoRecibo.cheque + pagoRecibo.banco;
  const pagoLleno = sumaPago > 0;
  const hayPago = pagoLleno;
  const pagoFinal = pagoRecibo;

  const cambiarPago = (clave: 'pEfectivo' | 'pCheque' | 'pBanco', valor: string) => {
    setF((a) => ({ ...a, pEfectivo: pEf, pCheque: pCh, pBanco: pBa, [clave]: valor, pagoManual: true }));
    setErrores((e) => ({ ...e, pEfectivo: undefined }));
  };

  const validar = (): boolean => {
    const e: Partial<Record<keyof Formulario, string>> = {};
    if (!f.cajaId) e.cajaId = 'Elige la caja';
    if (!f.fecha) e.fecha = 'Indica la fecha';
    else if (f.fecha > hoyISO()) e.fecha = 'La fecha no puede ser futura';
    if (!f.tipoId) e.tipoId = 'Elige el tipo de gasto';
    if (tipo?.pide_origen_destino) {
      if (!f.origen.trim()) e.origen = 'Indica el origen';
      if (!f.destino.trim()) e.destino = 'Indica el destino';
    }
    if (!f.detalle.trim()) e.detalle = 'Escribe el detalle del gasto';
    if (Number.isNaN(monto) || monto <= 0) e.monto = 'Escribe un valor válido (máximo 2 decimales)';
    if (!f.constancia) e.constancia = 'Elige si el gasto tiene factura o recibo';
    else if (generaRecibo && !conceptoVal.trim()) e.concepto = 'Escribe el concepto del recibo';
    else if (pideNumero && !f.numero.trim())
      e.numero = f.constancia === 'FACTURA' ? 'Escribe el número de la factura' : 'Escribe el número del recibo';
    if (generaRecibo && pagoLleno && Math.abs(sumaPago - (Number.isNaN(monto) ? 0 : monto)) > 0.005) {
      e.pEfectivo = `La forma de pago debe sumar ${bs(Number.isNaN(monto) ? 0 : monto)}`;
    }
    if (requiereAprobacion && !f.aprobadorId)
      e.aprobadorId = `Un gasto mayor a ${bs(limite)} necesita saber quién lo aprobó`;
    setErrores(e);
    return Object.keys(e).length === 0;
  };

  const enviar = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (enviandoRef.current || !validar()) return;
    enviandoRef.current = true;
    setEnviando(true);
    try {
      const gasto = await cajaChicaService.crearGasto({
        caja_id: Number(f.cajaId),
        fecha: f.fecha,
        tipo_gasto_id: Number(f.tipoId),
        origen: tipo?.pide_origen_destino ? f.origen.trim() : undefined,
        destino: tipo?.pide_origen_destino ? f.destino.trim() : undefined,
        detalle: f.detalle.trim(),
        monto,
        tipo_constancia: f.constancia as 'FACTURA' | 'RECIBO',
        factura_numero: f.constancia === 'FACTURA' ? f.numero.trim() : undefined,
        recibo_numero: f.constancia === 'RECIBO' && f.tengoRecibo ? f.numero.trim() : undefined,
        recibo_concepto: generaRecibo ? conceptoVal.trim() || undefined : undefined,
        pago_efectivo: generaRecibo && pagoFinal.efectivo > 0 ? pagoFinal.efectivo : undefined,
        pago_cheque: generaRecibo && pagoFinal.cheque > 0 ? pagoFinal.cheque : undefined,
        pago_banco: generaRecibo && pagoFinal.banco > 0 ? pagoFinal.banco : undefined,
        aprobador_id: requiereAprobacion ? Number(f.aprobadorId) : undefined,
      });
      setRegistrado(gasto);
      toast.success('Gasto registrado', `${bs(gasto.monto)} · ${gasto.tipo_gasto}`);
    } catch (causa) {
      const err = comoErrorApp(causa);
      toast.error('No se pudo registrar', err?.message || 'Intenta de nuevo');
    } finally {
      enviandoRef.current = false;
      setEnviando(false);
    }
  };

  const otro = () => {
    setRegistrado(null);
    setErrores({});
    setF(vacio(f.cajaId, f.fecha));
  };

  const aprobadoresActivos = useMemo(() => aprobadores.filter((a) => a.activo), [aprobadores]);

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 font-fruitela">
      <EncabezadoPagina
        titulo="Registrar gasto"
        descripcion="Anota un gasto de tu caja chica"
        icono={VscCreditCard}
        regresarA="/admin/caja-chica"
      />

      {errorCarga && (
        <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-xs text-red-600 dark:text-red-400">
          {errorCarga}
        </div>
      )}

      {cargando ? (
        <div className="tarjeta h-96 animate-pulse bg-gray-light/60 dark:bg-white/5" aria-busy="true" />
      ) : !errorCarga && cajas.length === 0 ? (
        <div className="tarjeta flex flex-col items-center gap-2 p-8 text-center text-body-color dark:text-body-color-dark">
          <VscCreditCard className="h-10 w-10 stroke-1" />
          <p className="text-sm font-bold text-black dark:text-white">No tienes una caja chica para registrar gastos</p>
          <p className="max-w-md text-xs">
            Pide al administrador que te designe responsable de una caja. Tu usuario debe estar enlazado a tu ficha de
            Personal.
          </p>
        </div>
      ) : registrado ? (
        <div className="tarjeta space-y-5 p-6 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary text-white">
            <VscCheck className="h-8 w-8" />
          </span>
          <div>
            <h2 className="font-titulo text-xl font-bold text-black dark:text-white">Gasto registrado</h2>
            <p className="text-xs text-body-color dark:text-body-color-dark">
              {fechaCorta(registrado.fecha)} · {registrado.tipo_gasto}
            </p>
          </div>
          <p className="font-titulo text-3xl font-bold text-primary dark:text-white">{bs(registrado.monto)}</p>
          <dl className="mx-auto grid max-w-md gap-1.5 text-left text-xs">
            <div className="flex justify-between gap-4">
              <dt className="text-body-color dark:text-body-color-dark">Detalle</dt>
              <dd className="text-right font-semibold text-black dark:text-white">{registrado.detalle}</dd>
            </div>
            {registrado.origen && (
              <div className="flex justify-between gap-4">
                <dt className="text-body-color dark:text-body-color-dark">Recorrido</dt>
                <dd className="text-right font-semibold text-black dark:text-white">
                  {registrado.origen} a {registrado.destino}
                </dd>
              </div>
            )}
            <div className="flex justify-between gap-4">
              <dt className="text-body-color dark:text-body-color-dark">Constancia</dt>
              <dd className="text-right font-semibold text-black dark:text-white">{constanciaTexto(registrado)}</dd>
            </div>
            {registrado.aprobado_por && (
              <div className="flex justify-between gap-4">
                <dt className="text-body-color dark:text-body-color-dark">Aprobado por</dt>
                <dd className="text-right font-semibold text-black dark:text-white">{registrado.aprobado_por}</dd>
              </div>
            )}
          </dl>
          {registrado.recibo_generado && (
            <div className="mx-auto max-w-2xl space-y-3 text-left">
              <p className="flex items-start gap-2 rounded-xl bg-amber-500/10 p-3 text-[11px] text-amber-800 dark:text-amber-300">
                <VscInfo className="mt-0.5 h-4 w-4 shrink-0" />
                Este gasto no tiene recibo del proveedor: imprime el recibo de la empresa y llévalo para que lo firmen.
              </p>
              <ReciboVistaPrevia datos={datosReciboDeGasto(registrado)} />
              <div className="text-center">
                <Boton type="button" onClick={() => setVerRecibo(true)}>
                  <BsPrinter className="h-4 w-4" /> Imprimir o descargar recibo
                </Boton>
              </div>
              <ReciboModal
                recibo={verRecibo ? datosReciboDeGasto(registrado) : null}
                onClose={() => setVerRecibo(false)}
              />
            </div>
          )}
          <div className="flex flex-wrap items-center justify-center gap-3">
            <BotonNuevo onClick={otro}>Nuevo gasto</BotonNuevo>
            <Link to={`/admin/caja-chica/ver?caja=${registrado.caja_id}`} className="btn btn-md btn-secondary">
              <VscNotebook className="h-4 w-4" /> Ver Caja Chica
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={enviar} noValidate className="tarjeta space-y-6 p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <CampoFormulario etiqueta="Caja" requerido error={errores.cajaId}>
              {cajas.length === 1 ? (
                <p className="campo flex items-center">
                  {cajas[0].lugar} · {cajas[0].nombre}
                </p>
              ) : (
                <select value={f.cajaId} onChange={(e) => poner('cajaId', e.target.value)} className="campo">
                  <option value="">Elige la caja</option>
                  {cajas.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.lugar} · {c.nombre}
                    </option>
                  ))}
                </select>
              )}
            </CampoFormulario>
            <CampoFormulario etiqueta="Fecha" requerido error={errores.fecha}>
              <input
                type="date"
                value={f.fecha}
                max={hoyISO()}
                onChange={(e) => poner('fecha', e.target.value)}
                className="campo"
              />
            </CampoFormulario>
          </div>

          <CampoFormulario etiqueta="Tipo de gasto" requerido error={errores.tipoId}>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Tipo de gasto">
              {opciones?.tipos_gasto.map((t) => (
                <Chip
                  rol="radio"
                  activo={String(t.id) === f.tipoId}
                  className="rounded-xl px-4 py-2.5"
                  key={t.id}
                  type="button"
                  onClick={() => poner('tipoId', String(t.id))}
                >
                  {t.nombre}
                </Chip>
              ))}
            </div>
          </CampoFormulario>

          {tipo?.pide_origen_destino && (
            <div className="grid gap-4 sm:grid-cols-2">
              <CampoFormulario etiqueta="Origen" requerido error={errores.origen}>
                <input
                  type="text"
                  value={f.origen}
                  maxLength={120}
                  onChange={(e) => poner('origen', e.target.value)}
                  placeholder="Ej: Oficina central"
                  className="campo"
                />
              </CampoFormulario>
              <CampoFormulario etiqueta="Destino" requerido error={errores.destino}>
                <input
                  type="text"
                  value={f.destino}
                  maxLength={120}
                  onChange={(e) => poner('destino', e.target.value)}
                  placeholder="Ej: Almacén Warnes"
                  className="campo"
                />
              </CampoFormulario>
            </div>
          )}

          <CampoFormulario etiqueta="Detalle" requerido error={errores.detalle}>
            <textarea
              rows={2}
              maxLength={500}
              value={f.detalle}
              onChange={(e) => poner('detalle', e.target.value)}
              placeholder="¿Qué se compró o pagó?"
              className="campo resize-none"
            />
          </CampoFormulario>

          <div className="grid gap-4 sm:grid-cols-2">
            <CampoFormulario etiqueta="Valor del gasto (Bs)" requerido error={errores.monto}>
              <input
                type="text"
                inputMode="decimal"
                value={f.monto}
                onChange={(e) => poner('monto', e.target.value)}
                placeholder="0,00"
                className="campo font-titulo text-base font-bold"
              />
            </CampoFormulario>
            {requiereAprobacion && (
              <CampoFormulario
                etiqueta="Aprobado por"
                requerido
                error={errores.aprobadorId}
                ayuda={`Los gastos mayores a ${bs(limite)} necesitan aprobación`}
              >
                {aprobadoresActivos.length === 0 ? (
                  <p className="rounded-xl bg-red-500/10 p-3 text-[11px] text-red-600 dark:text-red-400">
                    Esta caja no tiene aprobadores designados. Pide al administrador que los designe.
                  </p>
                ) : (
                  <select
                    value={f.aprobadorId}
                    onChange={(e) => poner('aprobadorId', e.target.value)}
                    className="campo"
                  >
                    <option value="">Elige quién aprobó</option>
                    {aprobadoresActivos.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.nombre} · {a.cargo}
                      </option>
                    ))}
                  </select>
                )}
              </CampoFormulario>
            )}
          </div>

          <fieldset className="space-y-4 rounded-2xl border border-stroke p-4 dark:border-stroke-dark">
            <legend className="px-2 text-xs font-bold text-black dark:text-white">Constancia</legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <CampoFormulario etiqueta="Tipo de constancia" requerido error={errores.constancia}>
                <select
                  value={f.constancia}
                  onChange={(e) => {
                    poner('constancia', e.target.value as Formulario['constancia']);
                    poner('numero', '');
                    poner('tengoRecibo', true);
                  }}
                  className="campo"
                >
                  <option value="">Elige factura o recibo</option>
                  <option value="FACTURA">Factura</option>
                  <option value="RECIBO">Recibo</option>
                </select>
              </CampoFormulario>
              {pideNumero && (
                <CampoFormulario
                  etiqueta={f.constancia === 'FACTURA' ? 'N.º de factura' : 'N.º de recibo'}
                  requerido
                  error={errores.numero}
                >
                  <input
                    type="text"
                    value={f.numero}
                    maxLength={40}
                    onChange={(e) => poner('numero', e.target.value)}
                    className="campo"
                  />
                </CampoFormulario>
              )}
            </div>
            {f.constancia === 'RECIBO' && (
              <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-black dark:text-white">
                <input
                  type="checkbox"
                  checked={f.tengoRecibo}
                  onChange={(e) => {
                    poner('tengoRecibo', e.target.checked);
                    poner('numero', '');
                  }}
                  className="h-4 w-4 accent-[#06402B]"
                />
                Tengo recibo
              </label>
            )}
            {generaRecibo && (
              <div className="space-y-3">
                <div className="space-y-2 rounded-xl border border-black/10 p-3 dark:border-white/10">
                  <p className="text-[11px] font-bold text-black dark:text-white">
                    Forma de pago{' '}
                    <span className="font-normal text-body-color dark:text-body-color-dark">
                      (se llena con el valor en efectivo · puedes cambiarlo o combinar)
                    </span>
                  </p>
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    {(
                      [
                        ['Efectivo', 'pEfectivo'],
                        ['Cheque', 'pCheque'],
                        ['Banco', 'pBanco'],
                      ] as const
                    ).map(([etiqueta, clave]) => (
                      <label key={clave} className="block">
                        <span className="mb-1 block font-bold text-black dark:text-white">{etiqueta}</span>
                        <input
                          type="text"
                          inputMode="decimal"
                          placeholder="Monto"
                          value={clave === 'pEfectivo' ? pEf : clave === 'pCheque' ? pCh : pBa}
                          onChange={(e) => cambiarPago(clave, e.target.value)}
                          className="campo"
                        />
                      </label>
                    ))}
                  </div>
                  {pagoLleno && (
                    <p
                      className={`text-[11px] font-bold ${Math.abs(sumaPago - (Number.isNaN(monto) ? 0 : monto)) <= 0.005 ? 'text-[#06402B] dark:text-green-400' : 'text-red-600'}`}
                    >
                      Suma {bs(sumaPago)} de {bs(Number.isNaN(monto) ? 0 : monto)}
                    </p>
                  )}
                  {errores.pEfectivo && <p className="text-[11px] font-bold text-red-600">{errores.pEfectivo}</p>}
                </div>
                <CampoFormulario etiqueta="Por concepto de" requerido error={errores.concepto}>
                  <textarea
                    rows={2}
                    maxLength={RECIBO_CONCEPTO_MAX}
                    value={conceptoVal}
                    onChange={(e) => setF((a) => ({ ...a, concepto: e.target.value, conceptoManual: true }))}
                    placeholder="Ej.: Pago de flete de la mercadería a bodega"
                    className="campo resize-none"
                  />
                  <span className="mt-1 block text-right text-[10px] text-body-color dark:text-body-color-dark">
                    {conceptoVal.length}/{RECIBO_CONCEPTO_MAX}
                  </span>
                </CampoFormulario>
                <div>
                  <p className="mb-1.5 text-[11px] font-bold text-black dark:text-white">Así saldrá el recibo</p>
                  <ReciboVistaPrevia
                    datos={{
                      numero: null,
                      fecha: f.fecha,
                      monto: Number.isNaN(monto) ? 0 : monto,
                      concepto: conceptoVal,
                      pago: hayPago ? pagoFinal : undefined,
                    }}
                  />
                  <p className="mt-1 text-[10px] text-body-color dark:text-body-color-dark">
                    El número rojo se asigna al guardar.
                  </p>
                </div>
              </div>
            )}
          </fieldset>

          {caja && (
            <p className="text-[11px] text-body-color dark:text-body-color-dark">
              Saldo actual de {caja.nombre}: <strong className="text-black dark:text-white">{bs(caja.saldo)}</strong>
            </p>
          )}

          <div className="flex justify-end">
            <Boton type="submit" cargando={enviando} tamano="lg">
              {enviando ? 'Registrando…' : 'Guardar'}
            </Boton>
          </div>
        </form>
      )}
    </div>
  );
};

export default RegistrarGastoPage;
