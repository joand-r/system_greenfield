import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { VscCheck, VscChevronDown, VscSearch } from 'react-icons/vsc';
import { BotonLibre } from './Controles';

export interface OpcionMultiple {
  valor: string;
  texto: string;
}

interface Props {
  etiqueta: string;
  todos: string;
  opciones: OpcionMultiple[];
  valor: string[];
  onChange: (valor: string[]) => void;
  unica?: boolean;
  className?: string;
}

export const SelectorMultiple: React.FC<Props> = ({
  etiqueta,
  todos,
  opciones,
  valor,
  onChange,
  unica = false,
  className = '',
}) => {
  const [abierto, setAbierto] = useState(false);
  const [busca, setBusca] = useState('');
  const caja = useRef<HTMLDivElement>(null);
  const lista = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; width: number; top?: number; bottom?: number } | null>(null);

  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: MouseEvent) => {
      const t = e.target as Node;
      if (caja.current?.contains(t) || lista.current?.contains(t)) return;
      setAbierto(false);
    };
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && setAbierto(false);
    document.addEventListener('mousedown', fuera);
    document.addEventListener('keydown', tecla);
    return () => {
      document.removeEventListener('mousedown', fuera);
      document.removeEventListener('keydown', tecla);
    };
  }, [abierto]);

  useLayoutEffect(() => {
    if (!abierto) return;
    const calcular = () => {
      const r = caja.current?.getBoundingClientRect();
      if (!r) return;
      const abajo = window.innerHeight - r.bottom;
      const arriba = abajo < 300 && r.top > abajo;
      const ancho = Math.max(r.width, 240);
      const left = Math.min(r.left, Math.max(8, window.innerWidth - ancho - 8));
      setPos(
        arriba
          ? { left, width: ancho, bottom: window.innerHeight - r.top + 6 }
          : { left, width: ancho, top: r.bottom + 6 },
      );
    };
    calcular();
    window.addEventListener('resize', calcular);
    window.addEventListener('scroll', calcular, true);
    return () => {
      window.removeEventListener('resize', calcular);
      window.removeEventListener('scroll', calcular, true);
    };
  }, [abierto]);

  const elegidos = useMemo(() => new Set(valor), [valor]);
  const visibles = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return q ? opciones.filter((o) => o.texto.toLowerCase().includes(q)) : opciones;
  }, [opciones, busca]);

  const resumen = useMemo(() => {
    if (!valor.length) return todos;
    const nombres = valor.map((v) => opciones.find((o) => o.valor === v)?.texto).filter((x): x is string => !!x);
    if (!nombres.length) return todos;
    return nombres.length <= 2 ? nombres.join(', ') : `${nombres.length} ${etiqueta.toLowerCase()}`;
  }, [valor, opciones, todos, etiqueta]);

  const alternar = (v: string) => {
    if (unica) {
      onChange(elegidos.has(v) ? [] : [v]);
      setAbierto(false);
      return;
    }
    onChange(elegidos.has(v) ? valor.filter((x) => x !== v) : [...valor, v]);
  };
  const cerrar = () => {
    setAbierto(false);
    setBusca('');
  };

  return (
    <div ref={caja} className={`relative min-w-0 sm:min-w-[11rem] sm:flex-none ${className}`}>
      <span className="mb-1 block text-[11px] font-bold text-body-color dark:text-body-color-dark">{etiqueta}</span>
      <BotonLibre
        aria-haspopup="listbox"
        aria-expanded={abierto}
        aria-label={`${etiqueta}: ${resumen}`}
        onClick={() => (abierto ? cerrar() : setAbierto(true))}
        className={`campo campo-sm flex w-full items-center justify-between gap-2 text-left font-bold ${valor.length ? 'border-primary/60 text-primary dark:text-white' : ''}`}
      >
        <span className="truncate">{resumen}</span>
        <VscChevronDown
          className={`h-4 w-4 shrink-0 text-body-color transition-transform ${abierto ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </BotonLibre>

      {abierto &&
        pos &&
        createPortal(
          <div
            ref={lista}
            role="listbox"
            aria-multiselectable={!unica}
            aria-label={etiqueta}
            style={{ position: 'fixed', left: pos.left, width: pos.width, top: pos.top, bottom: pos.bottom }}
            className="z-[100000] overflow-hidden rounded-xl border border-black/10 bg-white font-fruitela shadow-xl dark:border-white/10 dark:bg-gray-dark"
          >
            {opciones.length > 7 && (
              <div className="border-b border-black/5 p-2 dark:border-white/10">
                <div className="relative">
                  <VscSearch
                    className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-body-color"
                    aria-hidden="true"
                  />
                  <input
                    aria-label="Buscar..."
                    autoFocus
                    type="text"
                    value={busca}
                    onChange={(e) => setBusca(e.target.value)}
                    placeholder="Buscar..."
                    className="campo campo-sm pl-8"
                  />
                </div>
              </div>
            )}
            {!unica && (
              <div className="flex items-center justify-between border-b border-black/5 px-3 py-1.5 text-[11px] font-bold dark:border-white/10">
                <span className="text-body-color dark:text-body-color-dark">
                  {valor.length ? `${valor.length} elegido${valor.length === 1 ? '' : 's'}` : todos}
                </span>
                <span className="flex gap-3">
                  <BotonLibre
                    className="text-primary hover:underline dark:text-white"
                    onClick={() => onChange(visibles.map((o) => o.valor))}
                  >
                    Todos
                  </BotonLibre>
                  <BotonLibre
                    className="text-primary hover:underline disabled:opacity-40 dark:text-white"
                    disabled={!valor.length}
                    onClick={() => onChange([])}
                  >
                    Ninguno
                  </BotonLibre>
                </span>
              </div>
            )}
            <ul className="max-h-60 overflow-y-auto py-1">
              {visibles.length === 0 && (
                <li className="px-4 py-3 text-center text-xs italic text-body-color">Sin resultados</li>
              )}
              {visibles.map((o) => {
                const on = elegidos.has(o.valor);
                return (
                  <li key={o.valor}>
                    <BotonLibre
                      role="option"
                      aria-selected={on}
                      onClick={() => alternar(o.valor)}
                      className={`flex w-full items-center gap-2.5 px-3 py-2 text-left text-xs transition-colors hover:bg-primary/5 dark:hover:bg-white/5 ${on ? 'font-bold text-primary dark:text-white' : 'text-black dark:text-gray-200'}`}
                    >
                      <span
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${unica ? 'rounded-full' : ''} ${on ? 'border-primary bg-primary text-white' : 'border-stroke bg-white dark:border-stroke-dark dark:bg-transparent'}`}
                      >
                        {on && <VscCheck className="h-3 w-3" aria-hidden="true" />}
                      </span>
                      <span className="min-w-0 flex-1 truncate">{o.texto}</span>
                    </BotonLibre>
                  </li>
                );
              })}
            </ul>
          </div>,
          document.body,
        )}
    </div>
  );
};
