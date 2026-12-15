import React, { useEffect, useRef, useState } from 'react';
import { VscInfo } from 'react-icons/vsc';
import { bs } from './format';

type Color = 'red' | 'amber' | 'emerald';

const PUNTO: Record<Color, string> = { red: 'bg-red-500', amber: 'bg-amber-500', emerald: 'bg-emerald-500' };
const TEXTO: Record<Color, string> = {
  red: 'text-red-700 dark:text-red-300',
  amber: 'text-amber-700 dark:text-amber-400',
  emerald: 'text-emerald-700 dark:text-emerald-300',
};

interface Props {
  /** Gasto mayor a este monto se marca en rojo */
  limite: number;
  /** Saldo menor a este monto avisa en ámbar */
  saldoMinimo: number;
}

/** Icono de información junto al título: abre la leyenda con todas las alertas y su color */
export const LeyendaAlertas: React.FC<Props> = ({ limite, saldoMinimo }) => {
  const [abierta, setAbierta] = useState(false);
  const caja = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!abierta) return;
    const fuera = (e: MouseEvent) => {
      if (caja.current && !caja.current.contains(e.target as Node)) setAbierta(false);
    };
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setAbierta(false);
    document.addEventListener('mousedown', fuera);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', fuera);
      document.removeEventListener('keydown', esc);
    };
  }, [abierta]);

  const grupos: { color: Color; nombre: string; items: { titulo: string; texto: string }[] }[] = [
    {
      color: 'red',
      nombre: 'Rojo',
      items: [
        { titulo: 'Saldo en contra', texto: 'La caja gastó más de lo que tiene: el saldo al cierre del mes es negativo.' },
        { titulo: `Gasto mayor a ${bs(limite)}`, texto: 'Un gasto supera el límite de aprobación.' },
      ],
    },
    {
      color: 'amber',
      nombre: 'Ámbar',
      items: [
        { titulo: `Saldo menor a ${bs(saldoMinimo)}`, texto: 'A la caja le queda poco. Si el saldo es negativo, avisa "en contra".' },
        { titulo: 'Posible compra de activo', texto: 'El detalle se parece a un activo del catálogo; conviene revisar si va como activo.' },
        { titulo: 'Compra repetida', texto: 'El mismo ítem se compró 2 o más veces en el mes.' },
        { titulo: 'Compra de todos los meses', texto: 'El ítem se compra este mes y en los 2 anteriores.' },
      ],
    },
    {
      color: 'emerald',
      nombre: 'Verde',
      items: [{ titulo: 'Sobra saldo', texto: 'La caja tiene saldo a favor y ninguna alerta.' }],
    },
  ];

  return (
    <div ref={caja} className="relative">
      <button
        type="button"
        onClick={() => setAbierta((v) => !v)}
        aria-expanded={abierta}
        aria-label="Qué significa cada alerta"
        title="Qué significa cada alerta"
        className="flex h-7 w-7 items-center justify-center rounded-full text-body-color transition hover:bg-primary/10 hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 dark:text-body-color-dark dark:hover:bg-white/10 dark:hover:text-white"
      >
        <VscInfo className="h-5 w-5" />
      </button>

      {abierta && (
        <div role="dialog" aria-label="Tipos de alerta" className="absolute left-0 top-9 z-30 w-[min(22rem,calc(100vw-2rem))] space-y-3 rounded-2xl border border-black/10 bg-white p-4 shadow-xl dark:border-white/10 dark:bg-gray-dark">
          <p className="font-titulo text-sm font-bold text-black dark:text-white">Alertas de la caja chica</p>
          {grupos.map((g) => (
            <section key={g.nombre} className="space-y-1.5">
              <h3 className={`flex items-center gap-2 text-[11px] font-bold uppercase ${TEXTO[g.color]}`}>
                <span className={`h-2.5 w-2.5 rounded-full ${PUNTO[g.color]}`} aria-hidden />
                {g.nombre}
              </h3>
              <ul className="space-y-1.5">
                {g.items.map((i) => (
                  <li key={i.titulo} className="text-xs">
                    <span className="font-bold text-black dark:text-white">{i.titulo}</span>
                    <span className="block text-body-color dark:text-body-color-dark">{i.texto}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
};
