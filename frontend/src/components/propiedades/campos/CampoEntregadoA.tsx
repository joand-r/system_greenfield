import React, { useEffect, useId, useMemo, useRef, useState } from 'react';

export interface OpcionPersona {
  nombre: string;
  personaId: number | null;
  detalle?: string;
  externo?: boolean;
}

interface Props {
  value: string;
  onChange: (nombre: string, personaId: number | null) => void;
  personal: OpcionPersona[];
  usados: string[];
  maxLength?: number;
}

export const normalizarNombre = (t: string) =>
  t
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

type Fila = {
  clave: string;
  nombre: string;
  personaId: number | null;
  detalle?: string;
  grupo: 'personal' | 'externo' | 'usado' | 'nuevo';
};

export const CampoEntregadoA: React.FC<Props> = ({ value, onChange, personal, usados, maxLength = 80 }) => {
  const [abierto, setAbierto] = useState(false);
  const [activa, setActiva] = useState(0);
  const caja = useRef<HTMLDivElement>(null);
  const idLista = useId();

  const filas = useMemo<Fila[]>(() => {
    const q = normalizarNombre(value);
    const coincide = (n: string) => !q || normalizarNombre(n).includes(q);
    const aFila = (x: OpcionPersona): Fila => ({
      clave: `p-${x.personaId ?? 'd'}-${x.nombre}`,
      nombre: x.nombre,
      personaId: x.personaId,
      detalle: x.detalle,
      grupo: x.externo ? 'externo' : 'personal',
    });
    const delPersonal = personal.filter((x) => !x.externo && coincide(x.nombre)).map(aFila);
    const externos = personal.filter((x) => x.externo && coincide(x.nombre)).map(aFila);
    const yaEsta = new Set(personal.map((x) => normalizarNombre(x.nombre)));
    const deAntes = usados
      .filter((n) => !yaEsta.has(normalizarNombre(n)) && coincide(n))
      .slice(0, 8)
      .map<Fila>((n) => ({ clave: `u-${n}`, nombre: n, personaId: null, grupo: 'usado' }));
    const lista = [...delPersonal, ...externos, ...deAntes];
    const exacto = lista.some((f) => normalizarNombre(f.nombre) === q);
    if (q && !exacto) lista.push({ clave: 'nuevo', nombre: value.trim(), personaId: null, grupo: 'nuevo' });
    return lista;
  }, [value, personal, usados]);

  useEffect(() => setActiva(0), [value, abierto]);

  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: MouseEvent) => {
      if (caja.current && !caja.current.contains(e.target as Node)) setAbierto(false);
    };
    document.addEventListener('mousedown', fuera);
    return () => document.removeEventListener('mousedown', fuera);
  }, [abierto]);

  const elegir = (f: Fila) => {
    onChange(f.nombre, f.personaId);
    setAbierto(false);
  };

  const teclas = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setAbierto(true);
      setActiva((i) => Math.min(i + 1, Math.max(filas.length - 1, 0)));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiva((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter' && abierto && filas[activa]) {
      e.preventDefault();
      elegir(filas[activa]);
    } else if (e.key === 'Escape' && abierto) {
      e.stopPropagation();
      setAbierto(false);
    }
  };

  const titulos: Record<Fila['grupo'], string> = {
    personal: 'Personal de la propiedad',
    externo: 'Externos',
    usado: 'Usados antes',
    nuevo: 'Escribir otro nombre',
  };

  return (
    <div ref={caja} className="relative">
      <input
        type="text"
        role="combobox"
        aria-label="Entregado a"
        aria-expanded={abierto}
        aria-controls={idLista}
        aria-autocomplete="list"
        autoComplete="off"
        value={value}
        maxLength={maxLength}
        onFocus={() => setAbierto(true)}
        onClick={() => setAbierto(true)}
        onChange={(e) => {
          setAbierto(true);
          const igual = personal.find(
            (x) => x.personaId != null && normalizarNombre(x.nombre) === normalizarNombre(e.target.value),
          );
          onChange(e.target.value, igual?.personaId ?? null);
        }}
        onKeyDown={teclas}
        className="campo"
      />
      {abierto && filas.length > 0 && (
        <ul
          id={idLista}
          role="listbox"
          className="absolute z-30 mt-1.5 max-h-56 w-full overflow-auto rounded-2xl border border-stroke bg-white p-1.5 shadow-xl dark:border-stroke-dark dark:bg-gray-dark"
        >
          {filas.map((f, i) => (
            <React.Fragment key={f.clave}>
              {(i === 0 || filas[i - 1].grupo !== f.grupo) && (
                <li
                  role="presentation"
                  className="px-2.5 pb-1 pt-2 text-[10px] font-bold uppercase tracking-wide text-body-color dark:text-body-color-dark"
                >
                  {titulos[f.grupo]}
                </li>
              )}
              <li
                role="option"
                aria-selected={i === activa}
                onMouseEnter={() => setActiva(i)}
                onMouseDown={(e) => {
                  e.preventDefault();
                  elegir(f);
                }}
                className={`cursor-pointer truncate rounded-xl px-2.5 py-2 text-sm font-semibold text-black dark:text-white ${i === activa ? 'bg-primary/10 dark:bg-white/10' : ''}`}
              >
                {f.grupo === 'nuevo' ? (
                  <>Usar «{f.nombre}»</>
                ) : (
                  <span className="flex items-center justify-between gap-2">
                    <span className="truncate">{f.nombre}</span>
                    {f.detalle && (
                      <span className="shrink-0 text-[10px] font-bold uppercase tracking-wide text-body-color dark:text-body-color-dark">
                        {f.detalle}
                      </span>
                    )}
                  </span>
                )}
              </li>
            </React.Fragment>
          ))}
        </ul>
      )}
    </div>
  );
};
