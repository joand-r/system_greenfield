import React from 'react';
import { VscArrowSwap } from 'react-icons/vsc';
import { VALORES_AVALUO } from './datos';

export type ValoresTexto = Record<string, { bs: string; usd: string }>;

export const aTextoValores = (v: Record<string, { bs: number | null; usd: number | null }> | undefined): ValoresTexto =>
  Object.fromEntries(
    VALORES_AVALUO.map((x) => [
      x.clave,
      {
        bs: v?.[x.clave]?.bs != null ? String(v[x.clave].bs) : '',
        usd: v?.[x.clave]?.usd != null ? String(v[x.clave].usd) : '',
      },
    ]),
  );

const miles = (raw: string): string => (raw === '' ? '' : Number(raw).toLocaleString('es-BO'));

interface Props {
  modo: 'ver' | 'editar';
  valores: ValoresTexto;
  tipoCambio: string;
  pendiente?: boolean;
  bloqueado?: boolean;
  onValor?: (clave: string, lado: 'bs' | 'usd', raw: string) => void;
  onTipoCambio?: (texto: string) => void;
}

const CAMPO =
  'h-11 w-full rounded-xl border border-stroke bg-white pl-11 pr-3 text-right text-sm font-semibold tabular-nums text-black shadow-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/25 disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/25 dark:bg-[#1c1c1c] dark:text-white dark:focus:border-emerald-400 dark:focus:ring-emerald-400/25';

export const TablaValores: React.FC<Props> = ({
  modo,
  valores,
  tipoCambio,
  pendiente,
  bloqueado,
  onValor,
  onTipoCambio,
}) => (
  <div
    className="overflow-hidden rounded-2xl border border-stroke shadow-sm dark:border-white/15"
    role="group"
    aria-label="Resumen de valores"
  >
    <div className="grid items-center gap-2 bg-gradient-to-r from-[#06402B] to-[#0f7a52] px-5 py-3 text-white sm:grid-cols-[1fr_12rem_12rem]">
      <span className="text-[11px] font-bold uppercase tracking-wider text-white/80">Concepto</span>
      <span
        className={`hidden ${modo === 'editar' ? 'justify-self-center' : 'justify-self-end'} rounded-full bg-white/15 px-3 py-0.5 text-[11px] font-bold sm:block`}
      >
        Bs
      </span>
      <span
        className={`hidden ${modo === 'editar' ? 'justify-self-center' : 'justify-self-end'} rounded-full bg-white/15 px-3 py-0.5 text-[11px] font-bold sm:block`}
      >
        US$
      </span>
    </div>

    <ul className="divide-y divide-stroke bg-white dark:divide-white/10 dark:bg-transparent">
      {VALORES_AVALUO.map((v, i) => {
        const principal = i === 0;
        const x = valores[v.clave] ?? { bs: '', usd: '' };
        return (
          <li
            key={v.clave}
            className={`grid gap-x-3 gap-y-2 border-l-4 px-5 py-3 sm:grid-cols-[1fr_12rem_12rem] sm:items-center ${principal ? 'border-primary bg-primary/[0.06] dark:border-emerald-400 dark:bg-white/[0.06]' : 'border-transparent'}`}
          >
            <span className={`text-sm ${principal ? 'font-bold' : 'font-semibold'} text-black dark:text-white`}>
              {v.etiqueta}
            </span>
            {(['bs', 'usd'] as const).map((lado) => {
              const etiqueta = lado === 'bs' ? 'Bs' : 'US$';
              return modo === 'editar' ? (
                <label key={lado} className="relative block">
                  <span className="sr-only">
                    {v.etiqueta} en {etiqueta}
                  </span>
                  <span
                    aria-hidden
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[11px] font-bold text-body-color dark:text-body-color-dark"
                  >
                    {etiqueta}
                  </span>
                  <input
                    className={CAMPO}
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    disabled={bloqueado}
                    value={miles(x[lado])}
                    placeholder="0"
                    onChange={(e) => onValor?.(v.clave, lado, e.target.value.replace(/\D/g, ''))}
                  />
                </label>
              ) : (
                <span
                  key={lado}
                  className={`flex items-baseline justify-between gap-2 sm:justify-end ${principal ? 'font-titulo text-base font-bold' : 'text-sm font-semibold'} tabular-nums text-black dark:text-white`}
                >
                  <span className="text-[11px] font-bold text-body-color sm:hidden dark:text-body-color-dark">
                    {etiqueta}
                  </span>
                  {pendiente ? (
                    <span className="text-xs font-normal text-body-color dark:text-body-color-dark">Pendiente</span>
                  ) : (
                    miles(x[lado]) || '—'
                  )}
                </span>
              );
            })}
          </li>
        );
      })}
    </ul>

    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stroke bg-gray-light/60 px-5 py-3 dark:border-white/10 dark:bg-white/5">
      <span className="inline-flex items-center gap-2 text-xs font-bold text-black dark:text-white">
        <VscArrowSwap className="h-4 w-4 text-primary dark:text-emerald-400" /> Tipo de cambio del día
      </span>
      {modo === 'editar' ? (
        <label className="flex items-center gap-2">
          <span className="sr-only">Tipo de cambio del día</span>
          <input
            className="h-10 w-28 rounded-xl border border-stroke bg-white px-3 text-right text-sm font-bold tabular-nums text-black shadow-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/25 disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/25 dark:bg-[#1c1c1c] dark:text-white"
            type="text"
            inputMode="decimal"
            disabled={bloqueado}
            value={tipoCambio}
            onChange={(e) => onTipoCambio?.(e.target.value.replace(/[^\d.,]/g, ''))}
          />
          <span className="text-[11px] text-body-color dark:text-body-color-dark">Bs./US$</span>
        </label>
      ) : (
        <span className="rounded-full bg-white px-3 py-1 text-xs font-bold tabular-nums text-black shadow-sm dark:bg-white/10 dark:text-white">
          {tipoCambio || '—'} <span className="font-normal text-body-color dark:text-body-color-dark">Bs./US$</span>
        </span>
      )}
    </div>
  </div>
);
