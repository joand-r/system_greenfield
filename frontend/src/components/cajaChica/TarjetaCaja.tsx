import React from 'react';
import { VscCreditCard, VscLocation, VscPerson } from 'react-icons/vsc';
import type { Caja } from './types';
import { bs } from './format';

interface Props {
  caja: Caja;
  /** Resaltada (la caja elegida) */
  activa?: boolean;
  onClick?: () => void;
}

/** Resumen de una caja: nombre, lugar, responsable, saldo y fondo (sin alertas: esas están en la pantalla Alertas) */
export const TarjetaCaja: React.FC<Props> = ({ caja, activa, onClick }) => {
  const negativo = caja.saldo < 0;
  const ratio = caja.fondo > 0 ? Math.max(0, Math.min(1, caja.saldo / caja.fondo)) : 0;
  const barra = negativo ? 'bg-red-500' : ratio <= 0.25 ? 'bg-amber-500' : 'bg-primary';
  const Contenedor: React.ElementType = onClick ? 'button' : 'div';

  return (
    <Contenedor
      {...(onClick ? { type: 'button', onClick } : {})}
      className={`tarjeta flex w-full flex-col gap-3 p-5 text-left transition-all ${
        onClick ? 'cursor-pointer hover:-translate-y-0.5 hover:shadow-lg' : ''
      } ${activa ? 'ring-2 ring-primary' : ''}`}
    >
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-white">
          <VscCreditCard className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-titulo text-base font-bold text-black dark:text-white">{caja.nombre}</p>
          <p className="flex items-center gap-1 truncate text-[11px] text-body-color dark:text-body-color-dark">
            <VscLocation className="h-3.5 w-3.5 shrink-0" /> {caja.lugar}
          </p>
          <p className="flex items-center gap-1 truncate text-[11px] text-body-color dark:text-body-color-dark">
            <VscPerson className="h-3.5 w-3.5 shrink-0" /> {caja.responsable}
          </p>
        </div>
      </div>

      <div>
        <p className="text-[11px] font-bold uppercase tracking-wider text-body-color dark:text-body-color-dark">Saldo</p>
        <p className={`font-titulo text-2xl font-bold ${negativo ? 'text-red-600 dark:text-red-400' : 'text-black dark:text-white'}`}>{bs(caja.saldo)}</p>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-gray-light dark:bg-white/10" role="img" aria-label={`Saldo ${bs(caja.saldo)} de un fondo de ${bs(caja.fondo)}`}>
          <div className={`h-full rounded-full transition-all ${barra}`} style={{ width: `${ratio * 100}%` }} />
        </div>
        <p className="mt-1 text-[11px] text-body-color dark:text-body-color-dark">Fondo: {bs(caja.fondo)}</p>
      </div>
    </Contenedor>
  );
};
