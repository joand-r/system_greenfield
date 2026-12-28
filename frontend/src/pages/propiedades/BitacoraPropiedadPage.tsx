import React, { useEffect, useMemo, useState } from 'react';
import {
  VscAdd,
  VscChevronDown,
  VscChevronRight,
  VscCircleSlash,
  VscEdit,
  VscFlag,
  VscHistory,
  VscSearch,
} from 'react-icons/vsc';
import type { IconType } from 'react-icons';
import { PaginaProp, Vacio } from '../../components/propiedades/comunes';
import { Insignia } from '../../components/ui/Insignia';
import { SegmentedSwitch } from '../../components/ui/SegmentedSwitch';
import { usePropiedades } from '../../services/propiedades/usePropiedades';
import { leerBitacora, type RespuestaBitacora } from '../../services/propiedades/bitacora';
import { hoyISO } from '../../utils/fecha';
import {
  calcularMarcas,
  diaBolivia,
  etiquetaDia,
  horaDe,
  INFO_MARCA,
  MODULOS_BITACORA,
  moduloDe,
  resumenPorUsuario,
  textoValor,
  tipoAccion,
  tituloModulo,
  type Marca,
  type RegistroBitacora,
  type TipoAccion,
} from '../../components/propiedades/dominio/bitacora';
import { type ErrorApp } from '../../utils/errores';

const DE_A_LA_VEZ = 40;

type Periodo = 'hoy' | '7' | '30' | 'fechas';

const haceDias = (n: number): string => {
  const d = new Date(`${hoyISO()}T12:00:00`);
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
};

const ESTILO_ACCION: Record<TipoAccion, { icono: IconType; clase: string; texto: string }> = {
  registro: { icono: VscAdd, clase: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400', texto: 'Registró' },
  edicion: { icono: VscEdit, clase: 'bg-sky-500/15 text-sky-600 dark:text-sky-400', texto: 'Editó' },
  anulacion: { icono: VscCircleSlash, clase: 'bg-red-500/15 text-red-600 dark:text-red-400', texto: 'Anuló' },
};

const Inicial: React.FC<{ nombre: string; tam?: 'sm' | 'md' }> = ({ nombre, tam = 'sm' }) => (
  <span
    className={`flex shrink-0 items-center justify-center rounded-full bg-primary/10 font-bold text-primary dark:bg-white/10 dark:text-white ${tam === 'sm' ? 'h-5 w-5 text-[10px]' : 'h-7 w-7 text-xs'}`}
  >
    {nombre.slice(0, 1).toUpperCase()}
  </span>
);

const Valor: React.FC<{ v: unknown; clase: string }> = ({ v, clase }) =>
  Array.isArray(v) && v.length > 1 ? (
    <span className="flex flex-wrap gap-1">
      {v.map((x, i) => (
        <span key={i} className={`rounded-lg px-2 py-0.5 text-xs font-semibold ${clase}`}>
          {String(x)}
        </span>
      ))}
    </span>
  ) : (
    <span className={`rounded-lg px-2 py-0.5 text-xs font-semibold ${clase}`}>{textoValor(v)}</span>
  );

const Cambios: React.FC<{ r: RegistroBitacora }> = ({ r }) => {
  const claves = Object.keys(r.despues ?? r.antes ?? {});
  return (
    <div className="border-t border-stroke bg-gray-light/40 px-4 py-3 dark:border-stroke-dark dark:bg-white/[0.03]">
      {claves.length === 0 ? (
        <p className="text-xs text-body-color dark:text-body-color-dark">Este movimiento no guardó datos.</p>
      ) : (
        <ul className="space-y-2">
          {claves.map((k) => (
            <li key={k} className="grid gap-1 sm:grid-cols-[10rem_1fr] sm:items-center sm:gap-3">
              <span className="text-xs font-bold text-black dark:text-white">{k}</span>
              {r.antes ? (
                <span className="flex flex-wrap items-center gap-2">
                  <Valor
                    v={r.antes[k]}
                    clase="bg-red-500/10 text-red-700 line-through decoration-red-400/60 dark:text-red-400"
                  />
                  <span className="text-body-color dark:text-body-color-dark" aria-hidden>
                    →
                  </span>
                  <Valor v={r.despues?.[k]} clase="bg-emerald-500/10 text-emerald-700 dark:text-emerald-400" />
                </span>
              ) : (
                <Valor v={r.despues?.[k]} clase="bg-gray-500/10 text-black dark:text-white" />
              )}
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 text-[10px] text-body-color dark:text-body-color-dark">
        Registro n.º {r.registroId}
        {r.ip ? ` · desde ${r.ip}` : ''}
      </p>
    </div>
  );
};

interface EventoProps {
  r: RegistroBitacora;
  marcas: Marca[];
  abierto: boolean;
  onAlternar: () => void;
  enGrupo?: boolean;
}

const Evento: React.FC<EventoProps> = ({ r, marcas, abierto, onAlternar, enGrupo }) => {
  const t = tipoAccion(r.accion);
  const e = ESTILO_ACCION[t];
  const Icono = e.icono;
  const visibles = marcas.filter((m) => !(enGrupo && m === 'rafaga'));
  const hay = visibles.length > 0;
  return (
    <div
      className={`overflow-hidden rounded-2xl border bg-white dark:bg-[#333] ${hay ? 'border-amber-400/60 dark:border-amber-400/40' : 'border-stroke dark:border-stroke-dark'}`}
    >
      <button
        type="button"
        onClick={onAlternar}
        aria-expanded={abierto}
        className="flex w-full items-start gap-3 p-3 text-left transition-colors hover:bg-gray-light/60 dark:hover:bg-white/5"
      >
        <span
          className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${e.clase}`}
          aria-hidden
        >
          <Icono className="h-4 w-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-bold leading-snug text-black dark:text-white">{r.detalle}</span>
          <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-body-color dark:text-body-color-dark">
            {!enGrupo && (
              <span className="inline-flex items-center gap-1.5 font-semibold text-black dark:text-white">
                <Inicial nombre={r.usuario} />
                {r.usuario}
              </span>
            )}
            {!enGrupo && r.propiedad && (
              <span className="rounded-md bg-primary/5 px-1.5 py-0.5 text-[11px] font-semibold dark:bg-white/5">
                {r.propiedad}
              </span>
            )}
            <span className="rounded-md bg-gray-500/10 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide">
              {tituloModulo(r.tabla)}
            </span>
          </span>
          {hay && (
            <span className="mt-2 flex flex-wrap gap-1.5">
              {visibles.map((m) => (
                <Insignia key={m} tono={INFO_MARCA[m].tono}>
                  {INFO_MARCA[m].titulo}
                </Insignia>
              ))}
            </span>
          )}
        </span>
        <span className="flex shrink-0 items-center gap-1 pt-1 text-xs font-bold text-body-color dark:text-body-color-dark">
          {horaDe(r.fecha)}
          {abierto ? <VscChevronDown className="h-4 w-4" /> : <VscChevronRight className="h-4 w-4" />}
        </span>
      </button>
      {abierto && <Cambios r={r} />}
    </div>
  );
};

type Elemento = { tipo: 'uno'; r: RegistroBitacora } | { tipo: 'grupo'; id: string; items: RegistroBitacora[] };

const agrupar = (lista: RegistroBitacora[], marcas: Map<number, Marca[]>): Elemento[] => {
  const salida: Elemento[] = [];
  lista.forEach((r) => {
    const rafaga = (marcas.get(r.id) ?? []).includes('rafaga');
    const ultimo = salida[salida.length - 1];
    if (rafaga && ultimo?.tipo === 'grupo' && ultimo.items[0].usuarioId === r.usuarioId) ultimo.items.push(r);
    else if (rafaga) salida.push({ tipo: 'grupo', id: `g${r.id}`, items: [r] });
    else salida.push({ tipo: 'uno', r });
  });
  return salida.map((x) => (x.tipo === 'grupo' && x.items.length === 1 ? { tipo: 'uno', r: x.items[0] } : x));
};

const Tarjeta: React.FC<{
  icono: IconType;
  titulo: string;
  cuenta: number;
  clase: string;
  activo: boolean;
  onClick: () => void;
}> = ({ icono: I, titulo, cuenta, clase, activo, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={activo}
    className={`flex items-center gap-3 rounded-2xl border bg-white p-3 text-left transition-all dark:bg-[#333] ${activo ? 'border-primary ring-2 ring-primary/25 dark:border-emerald-400 dark:ring-emerald-400/25' : 'border-stroke hover:border-primary/40 dark:border-stroke-dark'}`}
  >
    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${clase}`}>
      <I className="h-5 w-5" />
    </span>
    <span>
      <span className="block text-2xl font-bold leading-none text-black dark:text-white">{cuenta}</span>
      <span className="mt-1 block text-xs font-semibold text-body-color dark:text-body-color-dark">{titulo}</span>
    </span>
  </button>
);

export const BitacoraPropiedadPage: React.FC = () => {
  const p = usePropiedades();
  const [periodo, setPeriodo] = useState<Periodo>('7');
  const [desdeP, setDesdeP] = useState(haceDias(6));
  const [hastaP, setHastaP] = useState(hoyISO());
  const [propF, setPropF] = useState('');
  const [usuF, setUsuF] = useState<number | null>(null);
  const [modF, setModF] = useState('');
  const [q, setQ] = useState('');
  const [tipo, setTipo] = useState<TipoAccion | 'todos'>('todos');
  const [revisar, setRevisar] = useState(false);
  const [abiertos, setAbiertos] = useState<Set<string | number>>(new Set());
  const [limite, setLimite] = useState(DE_A_LA_VEZ);
  const [datos, setDatos] = useState<RespuestaBitacora | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = 'Bitácora | Propiedades';
  }, []);

  const hoy = hoyISO();
  const desde = periodo === 'hoy' ? hoy : periodo === '7' ? haceDias(6) : periodo === '30' ? haceDias(29) : desdeP;
  const hasta = periodo === 'fechas' ? hastaP : hoy;

  useEffect(() => {
    let vigente = true;
    setCargando(true);
    setError('');
    leerBitacora({ desde, hasta, propiedadId: propF ? Number(propF) : null })
      .then((r) => vigente && setDatos(r))
      .catch((e: ErrorApp) => vigente && setError(e?.message || 'No se pudo leer la bitácora'))
      .finally(() => vigente && setCargando(false));
    return () => {
      vigente = false;
    };
  }, [desde, hasta, propF]);

  useEffect(() => setLimite(DE_A_LA_VEZ), [desde, hasta, propF, usuF, modF, q, tipo, revisar]);

  const todos = datos?.registros ?? [];
  const marcas = useMemo(() => calcularMarcas(todos), [todos]);
  const marcasDe = (r: RegistroBitacora): Marca[] => marcas.get(r.id) ?? [];

  const buscado = q.trim().toLowerCase();
  const base = useMemo(
    () =>
      todos.filter(
        (r) =>
          (!modF || moduloDe(r.tabla) === modF) &&
          (!buscado || `${r.usuario} ${r.detalle} ${r.propiedad}`.toLowerCase().includes(buscado)),
      ),
    [todos, modF, buscado],
  );
  const usuarios = useMemo(() => resumenPorUsuario(base, marcas), [base, marcas]);
  const deUsuario = useMemo(() => base.filter((r) => !usuF || r.usuarioId === usuF), [base, usuF]);

  const cuentaTipo = (t: TipoAccion) => deUsuario.filter((r) => tipoAccion(r.accion) === t).length;
  const marcados = deUsuario.filter((r) => marcasDe(r).length > 0);

  const filas = useMemo(
    () =>
      deUsuario.filter(
        (r) => (tipo === 'todos' || tipoAccion(r.accion) === tipo) && (!revisar || marcasDe(r).length > 0),
      ),
    [deUsuario, tipo, revisar, marcas],
  );
  const visibles = filas.slice(0, limite);
  const dias = useMemo(() => {
    const m = new Map<string, RegistroBitacora[]>();
    visibles.forEach((r) => m.set(diaBolivia(r.fecha), [...(m.get(diaBolivia(r.fecha)) ?? []), r]));
    return [...m.entries()];
  }, [visibles]);

  const alternar = (id: string | number) =>
    setAbiertos((a) => {
      const n = new Set(a);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const elegirTipo = (t: TipoAccion | 'todos') => {
    setRevisar(false);
    setTipo(tipo === t ? 'todos' : t);
  };

  const selectClase = 'campo campo-sm w-full min-w-[9rem] flex-1 font-bold sm:w-auto sm:flex-none';

  return (
    <PaginaProp
      sinPropiedad
      titulo="Bitácora"
      icono={VscHistory}
      meta={cargando ? 'Cargando…' : `${base.length} movimiento${base.length === 1 ? '' : 's'}`}
    >
      <section aria-label="Filtros" className="tarjeta space-y-4 p-4">
        <div className="flex flex-wrap items-center gap-3">
          <SegmentedSwitch<Periodo>
            aria-label="Período"
            value={periodo}
            onChange={setPeriodo}
            options={[
              { value: 'hoy', label: 'Hoy' },
              { value: '7', label: '7 días' },
              { value: '30', label: '30 días' },
              { value: 'fechas', label: 'Fechas' },
            ]}
          />
          {periodo === 'fechas' && (
            <span className="flex items-center gap-2">
              <input
                type="date"
                aria-label="Desde"
                value={desdeP}
                max={hastaP}
                onChange={(e) => e.target.value && setDesdeP(e.target.value)}
                className="campo campo-sm w-auto"
              />
              <span className="text-body-color">a</span>
              <input
                type="date"
                aria-label="Hasta"
                value={hastaP}
                min={desdeP}
                max={hoy}
                onChange={(e) => e.target.value && setHastaP(e.target.value)}
                className="campo campo-sm w-auto"
              />
            </span>
          )}
          <span className="flex w-full flex-wrap items-center gap-2 sm:ml-auto sm:w-auto">
            <select
              aria-label="Propiedad"
              value={propF}
              onChange={(e) => setPropF(e.target.value)}
              className={selectClase}
            >
              <option value="">Todas las propiedades</option>
              {p.e.propiedades.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.nombre}
                </option>
              ))}
            </select>
            <select aria-label="Módulo" value={modF} onChange={(e) => setModF(e.target.value)} className={selectClase}>
              <option value="">Todos los módulos</option>
              {MODULOS_BITACORA.map((m) => (
                <option key={m.valor} value={m.valor}>
                  {m.titulo}
                </option>
              ))}
            </select>
          </span>
        </div>

        <div className="relative">
          <VscSearch
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-body-color"
            aria-hidden
          />
          <input
            type="search"
            aria-label="Buscar"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar por usuario o por lo que hizo…"
            className="campo w-full pl-9"
          />
        </div>

        <div className="flex items-center">
          <div className="-mx-1 flex min-w-0 flex-1 gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label="Usuario">
            <button
              type="button"
              onClick={() => setUsuF(null)}
              aria-pressed={usuF === null}
              className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-bold transition-colors ${usuF === null ? 'border-primary bg-primary text-white' : 'border-stroke text-body-color hover:border-primary/50 dark:border-stroke-dark dark:text-body-color-dark'}`}
            >
              Todos
            </button>
            {usuarios.map((u) => (
              <button
                key={u.usuarioId}
                type="button"
                onClick={() => setUsuF(usuF === u.usuarioId ? null : u.usuarioId)}
                aria-pressed={usuF === u.usuarioId}
                className={`flex shrink-0 items-center gap-2 rounded-full border py-1 pl-1.5 pr-3 text-xs font-bold transition-colors ${usuF === u.usuarioId ? 'border-primary bg-primary text-white' : 'border-stroke text-black hover:border-primary/50 dark:border-stroke-dark dark:text-white'}`}
              >
                <Inicial nombre={u.usuario} />
                {u.usuario}
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] ${usuF === u.usuarioId ? 'bg-white/20' : 'bg-gray-500/10'}`}
                >
                  {u.registros + u.ediciones + u.anulaciones}
                </span>
                {u.marcados > 0 && (
                  <span className="h-2 w-2 rounded-full bg-amber-400" title={`${u.marcados} para revisar`} />
                )}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section aria-label="Resumen" className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Tarjeta
          icono={VscHistory}
          titulo="Movimientos"
          cuenta={deUsuario.length}
          clase="bg-primary/10 text-primary dark:bg-white/10 dark:text-white"
          activo={tipo === 'todos' && !revisar}
          onClick={() => {
            setTipo('todos');
            setRevisar(false);
          }}
        />
        <Tarjeta
          icono={VscAdd}
          titulo="Registros"
          cuenta={cuentaTipo('registro')}
          clase={ESTILO_ACCION.registro.clase}
          activo={tipo === 'registro'}
          onClick={() => elegirTipo('registro')}
        />
        <Tarjeta
          icono={VscEdit}
          titulo="Ediciones"
          cuenta={cuentaTipo('edicion')}
          clase={ESTILO_ACCION.edicion.clase}
          activo={tipo === 'edicion'}
          onClick={() => elegirTipo('edicion')}
        />
        <Tarjeta
          icono={VscCircleSlash}
          titulo="Anulaciones"
          cuenta={cuentaTipo('anulacion')}
          clase={ESTILO_ACCION.anulacion.clase}
          activo={tipo === 'anulacion'}
          onClick={() => elegirTipo('anulacion')}
        />
        <Tarjeta
          icono={VscFlag}
          titulo="Para revisar"
          cuenta={marcados.length}
          clase="bg-amber-500/15 text-amber-600 dark:text-amber-400"
          activo={revisar}
          onClick={() => {
            setTipo('todos');
            setRevisar(!revisar);
          }}
        />
      </section>

      {error ? (
        <div className="tarjeta">
          <Vacio icono={VscHistory} titulo="No se pudo leer la bitácora" texto={error} />
        </div>
      ) : cargando ? (
        <div className="space-y-3" role="status" aria-label="Cargando">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-2xl bg-gray-500/10" />
          ))}
        </div>
      ) : filas.length === 0 ? (
        <div className="tarjeta">
          <Vacio
            icono={VscHistory}
            titulo="Sin movimientos"
            texto="No hay nada con estos filtros en el período elegido."
          />
        </div>
      ) : (
        <div className="space-y-6">
          {dias.map(([dia, lista]) => (
            <section key={dia} aria-label={etiquetaDia(dia, hoy)} className="space-y-2">
              <h2 className="flex items-center gap-3 text-sm font-bold text-black dark:text-white">
                {etiquetaDia(dia, hoy)}
                <span className="rounded-full bg-gray-500/10 px-2 py-0.5 text-[11px] font-bold text-body-color dark:text-body-color-dark">
                  {lista.length}
                </span>
                <span className="h-px flex-1 bg-stroke dark:bg-stroke-dark" />
              </h2>
              {agrupar(lista, marcas).map((el) =>
                el.tipo === 'uno' ? (
                  <Evento
                    key={el.r.id}
                    r={el.r}
                    marcas={marcasDe(el.r)}
                    abierto={abiertos.has(el.r.id)}
                    onAlternar={() => alternar(el.r.id)}
                  />
                ) : (
                  <div
                    key={el.id}
                    className="overflow-hidden rounded-2xl border border-amber-400/60 bg-white dark:border-amber-400/40 dark:bg-[#333]"
                  >
                    <button
                      type="button"
                      onClick={() => alternar(el.id)}
                      aria-expanded={abiertos.has(el.id)}
                      className="flex w-full items-start gap-3 p-3 text-left transition-colors hover:bg-gray-light/60 dark:hover:bg-white/5"
                    >
                      <span
                        className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400"
                        aria-hidden
                      >
                        <VscFlag className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-bold leading-snug text-black dark:text-white">
                          {el.items.length} cambios seguidos en pocos minutos
                        </span>
                        <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-body-color dark:text-body-color-dark">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-black dark:text-white">
                            <Inicial nombre={el.items[0].usuario} />
                            {el.items[0].usuario}
                          </span>
                          <span className="rounded-md bg-primary/5 px-1.5 py-0.5 text-[11px] font-semibold dark:bg-white/5">
                            {el.items[0].propiedad}
                          </span>
                        </span>
                        <span className="mt-2 flex flex-wrap gap-1.5">
                          <Insignia tono="aviso">{INFO_MARCA.rafaga.titulo}</Insignia>
                        </span>
                      </span>
                      <span className="flex shrink-0 items-center gap-1 pt-1 text-xs font-bold text-body-color dark:text-body-color-dark">
                        {horaDe(el.items[el.items.length - 1].fecha)}–{horaDe(el.items[0].fecha)}
                        {abiertos.has(el.id) ? (
                          <VscChevronDown className="h-4 w-4" />
                        ) : (
                          <VscChevronRight className="h-4 w-4" />
                        )}
                      </span>
                    </button>
                    {abiertos.has(el.id) && (
                      <div className="space-y-2 border-t border-stroke bg-gray-light/40 p-3 dark:border-stroke-dark dark:bg-white/[0.03]">
                        {el.items.map((r) => (
                          <Evento
                            key={r.id}
                            r={r}
                            marcas={marcasDe(r)}
                            abierto={abiertos.has(r.id)}
                            onAlternar={() => alternar(r.id)}
                            enGrupo
                          />
                        ))}
                      </div>
                    )}
                  </div>
                ),
              )}
            </section>
          ))}
          {filas.length > visibles.length && (
            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => setLimite((l) => l + DE_A_LA_VEZ)}
                className="rounded-full border border-stroke px-5 py-2 text-sm font-bold text-primary transition-colors hover:border-primary dark:border-stroke-dark dark:text-white"
              >
                Ver más ({filas.length - visibles.length})
              </button>
            </div>
          )}
        </div>
      )}

      <p className="px-1 text-[11px] text-body-color dark:text-body-color-dark">
        Se marca para revisar: anulaciones, pérdidas o ajustes negativos, cambios de lecturas o costos, movimientos
        fuera de horario (de 6:00 a 20:59, lunes a sábado) y ráfagas de ediciones o anulaciones. Hora de Bolivia.
      </p>
    </PaginaProp>
  );
};

export default BitacoraPropiedadPage;
