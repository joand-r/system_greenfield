import React, { useCallback, useEffect, useState } from 'react';
import { VscBell } from 'react-icons/vsc';
import { EncabezadoPagina } from '../../components/ui/EncabezadoPagina';
import { alertasService } from '../../services/cajaChica/cajaChica.service';
import { LeyendaAlertas } from '../../components/cajaChica/LeyendaAlertas';
import { bs, fechaCorta, periodoActual, periodoTexto } from '../../components/cajaChica/format';
import type { AlertaCaja, Alertas, CajaSemaforo } from '../../components/cajaChica/types';
import { comoErrorApp } from '../../utils/errores';

const ESTILO = {
  ROJO: {
    punto: 'bg-red-500',
    caja: 'border-red-500/30 bg-red-500/5',
    barra: 'border-red-500',
    texto: 'text-red-700 dark:text-red-300',
  },
  AMBAR: {
    punto: 'bg-amber-500',
    caja: 'border-amber-500/30 bg-amber-500/5',
    barra: 'border-amber-500',
    texto: 'text-amber-700 dark:text-amber-400',
  },
  VERDE: {
    punto: 'bg-emerald-500',
    caja: 'border-emerald-500/30 bg-emerald-500/5',
    barra: 'border-emerald-500',
    texto: 'text-emerald-700 dark:text-emerald-300',
  },
  NEUTRO: {
    punto: 'bg-gray-400',
    caja: 'border-stroke dark:border-stroke-dark',
    barra: 'border-gray-400',
    texto: 'text-body-color dark:text-body-color-dark',
  },
} as const;

const FilaAlerta: React.FC<{ a: AlertaCaja }> = ({ a }) => {
  const e = ESTILO[a.nivel];
  const MAX = 5;
  return (
    <li className={`border-l-4 ${e.barra} pl-3`}>
      <p className={`text-xs font-bold ${e.texto}`}>{a.titulo}</p>
      <p className="text-[11px] text-body-color dark:text-body-color-dark">{a.detalle}</p>
      {a.gastos.length > 0 && (
        <ul className="mt-1 space-y-0.5 text-[11px] text-black dark:text-white">
          {a.gastos.slice(0, MAX).map((g) => (
            <li key={g.id} className="flex flex-wrap gap-x-2">
              <span className="w-20 shrink-0 font-semibold">{fechaCorta(g.fecha)}</span>
              <span className="min-w-0 flex-1">
                {g.detalle}
                {g.nota && <span className="block italic text-body-color dark:text-body-color-dark">{g.nota}</span>}
              </span>
              <span className="font-bold">{bs(g.monto)}</span>
            </li>
          ))}
          {a.gastos.length > MAX && (
            <li className="text-body-color dark:text-body-color-dark">y {a.gastos.length - MAX} más…</li>
          )}
        </ul>
      )}
    </li>
  );
};

const FilaSemaforo: React.FC<{ c: CajaSemaforo }> = ({ c }) => {
  const e = ESTILO[c.estado];
  return (
    <li className={`rounded-2xl border p-3 ${e.caja}`}>
      <div className="flex items-center gap-3">
        <span className={`h-3 w-3 shrink-0 rounded-full ${e.punto}`} aria-hidden />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-bold text-black dark:text-white">{c.caja}</span>
          <span className="block truncate text-[11px] text-body-color dark:text-body-color-dark">
            {c.lugar} · {c.responsable}
          </span>
        </span>
        <span className="text-right">
          <span className="block text-[10px] font-bold uppercase text-body-color dark:text-body-color-dark">
            Gastado
          </span>
          <span className="block font-titulo text-sm font-bold text-black dark:text-white">
            {bs(c.gastado)} <span className="font-normal text-body-color">/ {bs(c.fondo)}</span>
          </span>
        </span>
      </div>
      {c.alertas.length > 0 ? (
        <ul className="mt-3 space-y-3">
          {c.alertas.map((a, i) => (
            <FilaAlerta key={`${a.codigo}-${i}`} a={a} />
          ))}
        </ul>
      ) : (
        <p className={`mt-2 text-[11px] font-bold ${e.texto}`}>
          {c.estado === 'VERDE' ? `Sobra ${bs(c.saldo_mes)} · sin alertas` : 'Sin alertas'}
        </p>
      )}
    </li>
  );
};

export const AlertasCajaPage: React.FC = () => {
  const [mes, setMes] = useState(periodoActual());
  const [datos, setDatos] = useState<Alertas | null>(null);
  const [error, setError] = useState('');

  const cargar = useCallback(async () => {
    setError('');
    setDatos(null);
    try {
      setDatos(await alertasService.alertas(mes));
    } catch (causa) {
      const e = comoErrorApp(causa);
      setError(e?.message || 'No se pudieron cargar las alertas');
      setDatos({ mes, limite: 300, saldo_minimo: 500, rojas: 0, ambar: 0, semaforo: [] });
    }
  }, [mes]);

  useEffect(() => {
    document.title = 'Alertas | Caja chica';
  }, []);
  useEffect(() => {
    cargar();
  }, [cargar]);

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 font-fruitela">
      <EncabezadoPagina
        titulo="Alertas"
        junto={<LeyendaAlertas limite={datos?.limite ?? 300} saldoMinimo={datos?.saldo_minimo ?? 500} />}
        icono={VscBell}
        regresarA="/admin/caja-chica"
      />

      <div className="tarjeta p-4">
        <label className="block w-fit">
          <span className="mb-1 block text-xs font-bold text-black dark:text-white">Mes</span>
          <input
            type="month"
            value={mes}
            onChange={(e) => setMes(e.target.value || periodoActual())}
            className="campo campo-sm"
          />
        </label>
      </div>

      {error && (
        <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-xs text-red-600 dark:text-red-400">
          {error}
        </div>
      )}

      {datos === null ? (
        <div className="space-y-3" aria-busy="true">
          {[0, 1].map((i) => (
            <div key={i} className="tarjeta h-20 animate-pulse bg-gray-light/60 dark:bg-white/5" />
          ))}
        </div>
      ) : (
        <>
          {datos.semaforo.length > 0 && (
            <section className="space-y-3">
              <h2 className="flex flex-wrap items-center gap-2 font-titulo text-lg font-bold text-black dark:text-white">
                <span
                  className={`h-3 w-3 rounded-full ${datos.rojas > 0 ? 'bg-red-500' : datos.ambar > 0 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                  aria-hidden
                />
                {datos.rojas === 0 && datos.ambar === 0
                  ? 'Ninguna caja con alertas'
                  : [
                      datos.rojas > 0 && (datos.rojas === 1 ? '1 caja en rojo' : `${datos.rojas} cajas en rojo`),
                      datos.ambar > 0 && (datos.ambar === 1 ? '1 en ámbar' : `${datos.ambar} en ámbar`),
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                <span className="text-sm font-normal text-body-color dark:text-body-color-dark">
                  · {periodoTexto(datos.mes)}
                </span>
              </h2>
              <ul className="grid gap-3 md:grid-cols-2">
                {datos.semaforo.map((c) => (
                  <FilaSemaforo key={c.caja_id} c={c} />
                ))}
              </ul>
            </section>
          )}

          {datos.semaforo.length === 0 && !error && (
            <div className="tarjeta p-8 text-center text-sm text-body-color dark:text-body-color-dark">
              No hay cajas chicas registradas.
            </div>
          )}
        </>
      )}
    </div>
  );
};
