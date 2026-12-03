import React, { useCallback, useEffect, useRef, useState } from 'react';
import { VscChevronDown, VscChevronLeft, VscChevronRight } from 'react-icons/vsc';
import { TabItem } from './panel.types';

interface Props {
  tabs: TabItem[];
  activa: string;
  onChange: (key: string) => void;
  etiqueta: string;
}

/**
 * Pestañas (lugares o planes). Si no caben en una fila:
 *  - se desplazan con las flechas, la rueda del mouse o el dedo;
 *  - el botón "Ver todos" abre la lista completa para elegir directo.
 */
export const TabsBar: React.FC<Props> = ({ tabs, activa, onChange, etiqueta }) => {
  const franja = useRef<HTMLDivElement>(null);
  const [puedeIzq, setPuedeIzq] = useState(false);
  const [puedeDer, setPuedeDer] = useState(false);
  const [lista, setLista] = useState(false);

  const medir = useCallback(() => {
    const el = franja.current;
    if (!el) return;
    setPuedeIzq(el.scrollLeft > 4);
    setPuedeDer(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    medir();
    const el = franja.current;
    if (!el) return;
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, [tabs, medir]);

  // Mantiene visible la pestaña elegida
  useEffect(() => {
    const el = franja.current?.querySelector<HTMLElement>('[aria-selected="true"]');
    el?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  }, [activa]);

  const mover = (dir: 1 | -1) => franja.current?.scrollBy({ left: dir * 280, behavior: 'smooth' });

  const alRodar = (e: React.WheelEvent) => {
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) franja.current?.scrollBy({ left: e.deltaY });
  };

  const hayDesborde = puedeIzq || puedeDer;
  const flecha =
    'absolute top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-stroke bg-white text-black shadow-md transition hover:bg-gray-light dark:border-white/15 dark:bg-[#333333] dark:text-white dark:hover:bg-white/10';

  return (
    <div className="relative border-t border-dashed border-black/10 dark:border-white/10">
      <div className="flex items-center">
        <div className="relative min-w-0 flex-1">
          {puedeIzq && (
            <button type="button" aria-label="Anteriores" onClick={() => mover(-1)} className={`${flecha} left-1`}>
              <VscChevronLeft />
            </button>
          )}
          {puedeIzq && <span className="pointer-events-none absolute inset-y-0 left-0 z-[5] w-12 bg-gradient-to-r from-white to-transparent dark:from-[#2C2C2C]" />}
          <div
            ref={franja}
            onScroll={medir}
            onWheel={alRodar}
            role="tablist"
            aria-label={etiqueta}
            className="flex gap-1 overflow-x-auto px-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {/* mx-auto centra cuando caben todas; si no caben, empieza desde la izquierda */}
            <div className="mx-auto flex gap-1">
              {tabs.map((t) => {
                const sel = t.key === activa;
                return (
                  <button
                    key={t.key}
                    type="button"
                    role="tab"
                    aria-selected={sel}
                    onClick={() => onChange(t.key)}
                    className={`relative shrink-0 whitespace-nowrap px-4 py-3.5 text-sm font-semibold transition-colors focus:outline-none focus-visible:text-black dark:focus-visible:text-white ${
                      sel ? 'text-primary dark:text-white' : 'text-black/50 hover:text-black/80 dark:text-white/50 dark:hover:text-white/80'
                    }`}
                  >
                    {t.label}
                    <span className={`ml-1.5 text-[11px] ${sel ? 'text-primary/70 dark:text-white/70' : 'text-black/30 dark:text-white/30'}`}>{t.count}</span>
                    {sel && <span className="absolute inset-x-3 top-0 h-0.5 rounded-full bg-primary dark:bg-white" />}
                  </button>
                );
              })}
            </div>
          </div>
          {puedeDer && <span className="pointer-events-none absolute inset-y-0 right-0 z-[5] w-12 bg-gradient-to-l from-white to-transparent dark:from-[#2C2C2C]" />}
          {puedeDer && (
            <button type="button" aria-label="Siguientes" onClick={() => mover(1)} className={`${flecha} right-1`}>
              <VscChevronRight />
            </button>
          )}
        </div>

        {hayDesborde && (
          <div className="relative shrink-0 border-l border-black/10 px-2 dark:border-white/10">
            <button
              type="button"
              onClick={() => setLista((v) => !v)}
              aria-expanded={lista}
              className="flex items-center gap-1 rounded-lg px-3 py-2 text-xs font-bold text-primary hover:bg-primary/10 dark:text-white dark:hover:bg-white/10"
            >
              Ver todos ({tabs.length}) <VscChevronDown className={`transition-transform ${lista ? 'rotate-180' : ''}`} />
            </button>
            {lista && (
              <>
                <div className="fixed inset-0 z-20" onClick={() => setLista(false)} />
                <ul className="absolute right-2 top-full z-30 mt-1 max-h-80 w-64 overflow-y-auto rounded-xl border border-stroke bg-white p-1 shadow-xl dark:border-white/10 dark:bg-[#333333]">
                  {tabs.map((t) => (
                    <li key={t.key}>
                      <button
                        type="button"
                        onClick={() => {
                          onChange(t.key);
                          setLista(false);
                        }}
                        className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm font-semibold ${
                          t.key === activa ? 'bg-primary/10 text-primary dark:bg-white/10 dark:text-white' : 'text-black/70 hover:bg-black/5 dark:text-white/70 dark:hover:bg-white/5'
                        }`}
                      >
                        <span className="truncate">{t.label}</span>
                        <span className="ml-2 text-[11px] text-black/40 dark:text-white/40">{t.count}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
