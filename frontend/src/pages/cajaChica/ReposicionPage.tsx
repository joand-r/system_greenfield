import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { VscHistory, VscSync } from 'react-icons/vsc';
import { EncabezadoPagina } from '../../components/ui/EncabezadoPagina';
import { CampoFormulario } from '../../components/ui/CampoFormulario';
import ConfirmModal from '../../components/ui/ConfirmModal';
import { TarjetaCaja } from '../../components/cajaChica/TarjetaCaja';
import { useLoading } from '../../contexts/LoadingContext';
import { useToast } from '../../contexts/ToastContext';
import { reposicionService } from '../../services/cajaChica/cajaChica.service';
import { bs, constanciaTexto, fechaCorta, periodoActual, periodoTexto } from '../../components/cajaChica/format';
import type { Caja, Gasto, Reposicion } from '../../components/cajaChica/types';
import { TablaDatos } from '../../components/ui/TablaDatos';

import { Boton } from '../../components/ui/Boton';
import { comoErrorApp } from '../../utils/errores';

const leerMonto = (t: string): number => {
  const limpio = t.trim().replace(/\s/g, '');
  if (!limpio) return NaN;
  const normal = limpio.includes(',') ? limpio.replace(/\./g, '').replace(',', '.') : limpio;
  return /^\d+(\.\d{1,2})?$/.test(normal) ? Number(normal) : NaN;
};

export const ReposicionPage: React.FC = () => {
  const toast = useToast();
  const { showLoading, hideLoading } = useLoading();
  const [cajas, setCajas] = useState<Caja[]>([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState('');
  const [cajaId, setCajaId] = useState('');
  const [periodo, setPeriodo] = useState(periodoActual());
  const [pendientes, setPendientes] = useState<Gasto[]>([]);
  const [historial, setHistorial] = useState<Reposicion[]>([]);
  const [monto, setMonto] = useState('');
  const [nota, setNota] = useState('');
  const [confirmando, setConfirmando] = useState(false);

  const cargarCajas = useCallback(async () => {
    try {
      const cs = await reposicionService.cajas();
      setCajas(cs);
    } catch (causa) {
      const e = comoErrorApp(causa);
      setErrorCarga(e?.message || 'No se pudieron cargar las cajas');
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    document.title = 'Reposición | Caja chica';
    cargarCajas();
  }, [cargarCajas]);

  const cargarDetalle = useCallback(async () => {
    if (!cajaId) {
      setPendientes([]);
      setHistorial([]);
      return;
    }
    try {
      const [p, h] = await Promise.all([
        reposicionService.pendientes(Number(cajaId), periodo),
        reposicionService.historial(Number(cajaId)),
      ]);
      setPendientes(p);
      setHistorial(h);
    } catch (causa) {
      const e = comoErrorApp(causa);
      toast.error('No se pudo cargar la caja', e?.message);
    }
  }, [cajaId, periodo]);

  useEffect(() => {
    cargarDetalle();
  }, [cargarDetalle]);

  const suma = useMemo(() => Math.round(pendientes.reduce((s, g) => s + g.monto, 0) * 100) / 100, [pendientes]);
  useEffect(() => {
    setMonto(suma > 0 ? String(suma).replace('.', ',') : '');
  }, [suma, cajaId, periodo]);

  const caja = cajas.find((c) => String(c.id) === cajaId);
  const montoNum = leerMonto(monto);
  const montoValido = !Number.isNaN(montoNum) && montoNum > 0;
  const saldoDespues = caja && montoValido ? Math.round((caja.saldo + montoNum) * 100) / 100 : null;

  const reponer = async () => {
    if (!caja || !montoValido) return;
    setConfirmando(false);
    showLoading('Registrando la reposición...');
    try {
      const r = await reposicionService.reponer({
        caja_id: caja.id,
        periodo,
        monto: montoNum,
        nota: nota.trim() || undefined,
      });
      toast.success(
        'Reposición registrada',
        `${bs(r.monto)} · ${r.gastos_cerrados} gasto(s) cerrados · saldo ${bs(r.saldo)}`,
      );
      setNota('');
      await Promise.all([cargarCajas(), cargarDetalle()]);
    } catch (causa) {
      const e = comoErrorApp(causa);
      toast.error('No se pudo reponer', e?.message);
    } finally {
      hideLoading();
    }
  };

  return (
    <div className="space-y-6 font-fruitela">
      <EncabezadoPagina
        titulo="Reposición"
        descripcion="Repón las cajas chicas a fin de mes"
        icono={VscSync}
        regresarA="/admin/caja-chica"
      />

      {errorCarga && (
        <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-xs text-red-600 dark:text-red-400">
          {errorCarga}
        </div>
      )}

      {cargando ? (
        <div className="tarjeta h-40 animate-pulse bg-gray-light/60 dark:bg-white/5" aria-busy="true" />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {cajas.map((c) => (
              <TarjetaCaja
                key={c.id}
                caja={c}
                activa={String(c.id) === cajaId}
                onClick={() => setCajaId(String(c.id))}
              />
            ))}
            {cajas.length === 0 && !errorCarga && <p className="text-xs text-body-color">No hay cajas activas.</p>}
          </div>

          {caja && (
            <section className="tarjeta space-y-5 p-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 className="font-titulo text-lg font-bold text-black dark:text-white">{caja.nombre}</h2>
                  <p className="text-xs text-body-color dark:text-body-color-dark">
                    {caja.lugar} · {caja.responsable}
                  </p>
                </div>
                <CampoFormulario etiqueta="Reponer los gastos hasta el mes de">
                  <input
                    type="month"
                    value={periodo}
                    onChange={(e) => setPeriodo(e.target.value || periodoActual())}
                    className="campo campo-sm"
                  />
                </CampoFormulario>
              </div>

              {pendientes.length === 0 ? (
                <p className="rounded-xl bg-primary/5 p-4 text-xs text-body-color dark:bg-white/5 dark:text-body-color-dark">
                  No hay gastos pendientes de reponer hasta {periodoTexto(periodo)}.
                </p>
              ) : (
                <>
                  <TablaDatos
                    filas={pendientes}
                    clave={(g) => g.id}
                    nombre="gastos"
                    colorFila={() => 'aviso'}
                    columnas={[
                      {
                        titulo: 'Fecha',
                        render: (g) => <span className="whitespace-nowrap font-semibold">{fechaCorta(g.fecha)}</span>,
                      },
                      { titulo: 'Tipo de gasto', render: (g) => g.tipo_gasto },
                      {
                        titulo: 'Detalle',
                        render: (g) => <span className="text-body-color dark:text-body-color-dark">{g.detalle}</span>,
                        className: 'max-w-xs',
                      },
                      {
                        titulo: 'Constancia',
                        render: (g) => (
                          <span className="text-body-color dark:text-body-color-dark">{constanciaTexto(g)}</span>
                        ),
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
                        render: (g) => <span className="whitespace-nowrap font-bold">{bs(g.monto)}</span>,
                      },
                    ]}
                  />

                  <div className="grid items-end gap-4 sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)]">
                    <CampoFormulario
                      etiqueta="Monto a reponer (Bs)"
                      requerido
                      ayuda={`Suma de los gastos pendientes: ${bs(suma)}`}
                      error={monto && !montoValido ? 'Monto no válido' : undefined}
                    >
                      <input
                        type="text"
                        inputMode="decimal"
                        value={monto}
                        onChange={(e) => setMonto(e.target.value)}
                        className="campo font-titulo text-base font-bold"
                      />
                    </CampoFormulario>
                    <CampoFormulario etiqueta="Nota (opcional)">
                      <input
                        type="text"
                        value={nota}
                        maxLength={300}
                        onChange={(e) => setNota(e.target.value)}
                        placeholder="Ej: reposición de diciembre"
                        className="campo"
                      />
                    </CampoFormulario>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-primary/5 p-4 text-xs dark:bg-white/5">
                    <p className="text-body-color dark:text-body-color-dark">
                      Saldo actual <strong className="text-black dark:text-white">{bs(caja.saldo)}</strong>
                      {saldoDespues != null && (
                        <>
                          {' '}
                          → después de reponer{' '}
                          <strong className="text-primary dark:text-white">{bs(saldoDespues)}</strong> (fondo{' '}
                          {bs(caja.fondo)})
                        </>
                      )}
                    </p>
                    <Boton type="button" disabled={!montoValido} onClick={() => setConfirmando(true)}>
                      <VscSync className="h-4 w-4" /> Reponer caja
                    </Boton>
                  </div>
                </>
              )}

              <div className="space-y-2">
                <h3 className="flex items-center gap-2 text-sm font-bold text-black dark:text-white">
                  <VscHistory className="h-4 w-4" /> Reposiciones anteriores
                </h3>
                {historial.length === 0 ? (
                  <p className="text-xs text-body-color dark:text-body-color-dark">Todavía no se repuso esta caja.</p>
                ) : (
                  <ul className="divide-y divide-stroke rounded-2xl border border-stroke text-xs dark:divide-stroke-dark dark:border-stroke-dark">
                    {historial.map((h) => (
                      <li key={h.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
                        <span className="font-semibold text-black dark:text-white">{periodoTexto(h.periodo)}</span>
                        <span className="text-body-color dark:text-body-color-dark">
                          {fechaCorta(h.fecha)} · {h.gastos} gasto(s) por {bs(h.gastado)} · por{' '}
                          {h.registrado_por_nombre}
                          {h.nota ? ` · ${h.nota}` : ''}
                        </span>
                        <span className="font-bold text-primary dark:text-white">{bs(h.monto)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          )}
        </>
      )}

      <ConfirmModal
        isOpen={confirmando}
        title="¿Reponer esta caja?"
        message={`Se repondrán ${bs(montoNum)} a ${caja?.nombre ?? 'la caja'} y se cerrarán ${pendientes.length} gasto(s): ya no se podrán modificar ni anular.`}
        confirmText="Reponer"
        confirmVariant="primary"
        onConfirm={reponer}
        onCancel={() => setConfirmando(false)}
      />
    </div>
  );
};

export default ReposicionPage;
