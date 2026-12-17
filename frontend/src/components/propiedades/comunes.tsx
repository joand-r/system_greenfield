import React from 'react';
import { VscAdd, VscClose, VscInfo, VscLocation } from 'react-icons/vsc';
import type { IconType } from 'react-icons';
import { MODO_DEMO } from '../../config/env';
import { EncabezadoPagina } from '../ui/EncabezadoPagina';
import { CampoFormulario } from '../ui/CampoFormulario';
import SearchableSelect from '../ui/SearchableSelect';
import { usePropiedades } from '../../services/propiedades/usePropiedades';
import { cant } from './format';
import { esCombustible, esTanque } from '../../services/propiedades/store';
import type { Deposito, EstadoPropiedades, Item } from './types';
import { Boton, BotonIcono } from '../ui/Boton';

/** Aviso mientras el módulo usa datos de ejemplo en memoria (antes de conectar el servidor) */
export const AvisoDemo: React.FC = () =>
  MODO_DEMO ? (
    <div className="flex items-start gap-2 rounded-2xl border border-sky-500/20 bg-sky-500/10 p-3 text-[11px] text-sky-800 dark:text-sky-200">
      <VscInfo className="mt-0.5 h-4 w-4 shrink-0" />
      <span>
        <b>Vista de demostración.</b> Los datos son de ejemplo y se pierden al recargar la página; el servidor todavía no está conectado.
      </span>
    </div>
  ) : null;

/** Filtro "Todos los depósitos" para las listas de entradas, salidas y traspasos */
export const FiltroDeposito: React.FC<{ value: string; onChange: (v: string) => void }> = ({ value, onChange }) => {
  const { depositosVisibles, visibles } = usePropiedades();
  const variasPropiedades = visibles.length > 1;
  return (
    <select aria-label="Depósito" value={value} onChange={(ev) => onChange(ev.target.value)} className="campo campo-sm w-auto min-w-[12rem] font-bold">
      <option value="">Todos los depósitos</option>
      {depositosVisibles.map((d) => (
        <option key={d.id} value={d.id}>
          {d.nombre}
          {variasPropiedades ? ` · ${visibles.find((q) => q.id === d.propiedadId)?.nombre ?? ''}` : ''}
        </option>
      ))}
    </select>
  );
};

/** Elige la propiedad que se está trabajando (o "Todas"). Quien solo tiene una no ve selector. */
export const BarraPropiedad: React.FC = () => {
  const { e, a, visibles } = usePropiedades();
  if (visibles.length === 0)
    return (
      <div className="rounded-2xl border border-amber-500/20 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300">
        No estás designado en ninguna propiedad. Pide al administrador que te agregue en Propiedades → Configuración, o que te dé el permiso "Ver todas las propiedades".
      </div>
    );
  if (visibles.length === 1)
    return (
      <p className="flex items-center gap-1.5 text-xs font-bold text-body-color dark:text-body-color-dark">
        <VscLocation className="h-4 w-4" /> {visibles[0].nombre}
      </p>
    );
  return (
    <div className="flex items-center gap-2">
      <VscLocation className="h-4 w-4 text-body-color dark:text-body-color-dark" />
      <select
        aria-label="Propiedad"
        value={String(e.propiedadActiva)}
        onChange={(ev) => a.elegirPropiedad(ev.target.value === 'todas' ? 'todas' : Number(ev.target.value))}
        className="campo campo-sm w-auto min-w-[12rem] font-bold"
      >
        <option value="todas">Todas mis propiedades</option>
        {visibles.map((p) => (
          <option key={p.id} value={p.id}>
            {p.nombre}
          </option>
        ))}
      </select>
    </div>
  );
};

interface PaginaProps {
  titulo: string;
  descripcion?: string;
  icono: IconType;
  acciones?: React.ReactNode;
  meta?: React.ReactNode;
  regresarA?: string | false;
  /** Oculta el selector de propiedad (pantallas que no dependen de ella) */
  sinPropiedad?: boolean;
  children: React.ReactNode;
}

/** Marco común de las pantallas de Propiedades: encabezado, aviso de demostración y selector de propiedad */
export const PaginaProp: React.FC<PaginaProps> = ({ titulo, descripcion, icono, acciones, meta, regresarA = '/admin/propiedades', sinPropiedad, children }) => {
  const { listo, carga, recargar } = usePropiedades();
  return (
    <div className="mx-auto w-full max-w-7xl space-y-5 font-fruitela">
      <EncabezadoPagina titulo={titulo} descripcion={descripcion} icono={icono} regresarA={regresarA} acciones={listo ? acciones : undefined} meta={meta} />
      <AvisoDemo />
      {!listo ? (
        <div className="tarjeta flex flex-col items-center gap-3 p-8 text-center text-sm text-body-color dark:text-body-color-dark" role="status">
          {carga.error ? (
            <>
              <p className="font-bold text-red-600">No se pudo cargar Propiedades</p>
              <p className="max-w-md text-xs">{carga.error}</p>
              <Boton type="button" onClick={() => void recargar()}>
                Reintentar
              </Boton>
            </>
          ) : (
            <p className="animate-pulse font-bold">Cargando Propiedades…</p>
          )}
        </div>
      ) : (
        <>
          {!sinPropiedad && <BarraPropiedad />}
          {children}
        </>
      )}
    </div>
  );
};

/** Estado vacío con icono y una frase */
export const Vacio: React.FC<{ icono: IconType; titulo: string; texto?: string }> = ({ icono: Icono, titulo, texto }) => (
  <div className="flex flex-col items-center gap-2 p-6 text-center text-body-color dark:text-body-color-dark">
    <Icono className="h-10 w-10 stroke-1" />
    <p className="text-sm font-bold text-black dark:text-white">{titulo}</p>
    {texto && <p className="max-w-md text-xs">{texto}</p>}
  </div>
);

/** Tarjeta con una cifra grande */
export const Kpi: React.FC<{ icono: IconType; etiqueta: string; valor: React.ReactNode; tono?: 'normal' | 'aviso' | 'error'; pie?: string }> = ({ icono: Icono, etiqueta, valor, tono = 'normal', pie }) => {
  const color = tono === 'error' ? 'bg-red-600' : tono === 'aviso' ? 'bg-amber-500' : 'bg-primary';
  return (
    <div className="tarjeta flex items-center gap-4 p-5">
      <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-white ${color}`}>
        <Icono className="h-6 w-6" />
      </span>
      <div className="min-w-0">
        <p className="text-[11px] font-bold uppercase tracking-wider text-body-color dark:text-body-color-dark">{etiqueta}</p>
        <p className="font-titulo text-2xl font-bold text-black dark:text-white">{valor}</p>
        {pie && <p className="text-[11px] text-body-color dark:text-body-color-dark">{pie}</p>}
      </div>
    </div>
  );
};

/** Lista desplegable simple con el estilo de los formularios */
export const Selector: React.FC<{
  value: string | number | null;
  onChange: (v: string) => void;
  opciones: { id: string | number; label: string }[];
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}> = ({ value, onChange, opciones, placeholder = 'Elige...', disabled, className = '' }) => (
  <select value={value ?? ''} onChange={(ev) => onChange(ev.target.value)} disabled={disabled} className={`campo ${className}`}>
    <option value="">{placeholder}</option>
    {opciones.map((o) => (
      <option key={o.id} value={o.id}>
        {o.label}
      </option>
    ))}
  </select>
);

export interface LineaForm {
  itemId: string;
  cantidad: string;
  costo?: string;
  /** Aclaración de la línea (solo solicitudes): marca, medida, para qué parte */
  detalle?: string;
}

interface EditorProps {
  lineas: LineaForm[];
  onChange: (l: LineaForm[]) => void;
  /** Ítems que se pueden elegir (id, nombre y unidad) */
  items: { id: number; nombre: string; unidad: string; sublabel?: string }[];
  conCosto?: boolean;
  /** Agrega un campo "Detalle" por línea (solicitudes) */
  conDetalle?: boolean;
  /** Texto del botón para agregar una línea (por defecto "Agregar ítem") */
  textoAgregar?: string;
  /** Texto que se muestra cuando todavía no hay líneas */
  textoVacio?: string;
  /** Si se da, muestra lo disponible de cada ítem y limita la cantidad */
  disponible?: (itemId: number) => number;
  /** Salidas: en la lista solo aparecen los ítems que el depósito tiene en stock (hace falta `disponible`; sin depósito elegido no hay ítems) */
  soloConStock?: boolean;
  /** Filtro extra de los ítems que se pueden elegir (por ejemplo, según el tipo de depósito) */
  admite?: (itemId: number) => boolean;
  /** Texto cuando todavía no hay depósito elegido (con `soloConStock`) */
  textoSinDeposito?: string;
}

/** ¿Un ítem puede estar en este depósito? Los tanques guardan solo combustible y los demás depósitos, todo lo demás */
export const itemAdmitidoEnDeposito = (e: EstadoPropiedades, item: Item, deposito?: Deposito): boolean => !deposito || esTanque(e, deposito) === esCombustible(e, item);

/** Filas "ítem + cantidad (+ costo)" de entradas, salidas, traspasos y solicitudes */
export const EditorLineas: React.FC<EditorProps> = ({ lineas, onChange, items, conCosto, conDetalle, textoAgregar = 'Agregar ítem', textoVacio, disponible, soloConStock, admite, textoSinDeposito = 'Primero elige el depósito.' }) => {
  const sinDeposito = !!soloConStock && !disponible;
  const elegibles = items.filter((x) => (!admite || admite(x.id)) && (!soloConStock || (disponible ? disponible(x.id) > 0 : false)));
  const poner = (i: number, p: Partial<LineaForm>) => onChange(lineas.map((l, k) => (k === i ? { ...l, ...p } : l)));
  return (
    <div className="space-y-2">
      {sinDeposito ? (
        <p className="text-[11px] text-body-color dark:text-body-color-dark">{textoSinDeposito}</p>
      ) : soloConStock && elegibles.length === 0 ? (
        <p className="rounded-xl bg-amber-500/10 px-3 py-2 text-[11px] font-bold text-amber-700 dark:text-amber-300">Este depósito no tiene ítems con stock.</p>
      ) : (
        lineas.length === 0 && textoVacio && <p className="text-[11px] text-body-color dark:text-body-color-dark">{textoVacio}</p>
      )}
      {lineas.map((l, i) => {
        const it = items.find((x) => String(x.id) === l.itemId);
        const disp = it && disponible ? disponible(it.id) : null;
        const pasa = disp != null && Number(l.cantidad) > disp;
        return (
          <div key={i} className="bloque">
            <div className={`grid items-end gap-2 ${conDetalle ? 'sm:grid-cols-[1fr_7rem_1fr_auto]' : 'sm:grid-cols-[1fr_7rem_7rem_auto]'}`}>
              <SearchableSelect
                placeholder="Ítem"
                value={l.itemId}
                options={items.filter((x) => String(x.id) === l.itemId || (elegibles.some((y) => y.id === x.id) && !lineas.some((o) => o.itemId === String(x.id)))).map((x) => ({ id: x.id, label: x.nombre, sublabel: x.sublabel }))}
                onChange={(v) => poner(i, { itemId: v })}
              />
              <label className="block">
                <span className="mb-1 block text-[10px] font-bold uppercase text-body-color">Cantidad{it ? ` (${it.unidad})` : ''}</span>
                <input type="number" min="0" step="any" value={l.cantidad} onChange={(ev) => poner(i, { cantidad: ev.target.value })} className={`campo campo-sm ${pasa ? 'border-red-500' : ''}`} />
              </label>
              {conDetalle ? (
                <label className="block">
                  <span className="mb-1 block text-[10px] font-bold uppercase text-body-color">Detalle</span>
                  <input type="text" value={l.detalle ?? ''} maxLength={80} onChange={(ev) => poner(i, { detalle: ev.target.value })} className="campo campo-sm" placeholder="Marca, medida..." />
                </label>
              ) : conCosto ? (
                <label className="block">
                  <span className="mb-1 block text-[10px] font-bold uppercase text-body-color">Costo unit. (Bs)</span>
                  <input type="number" min="0" step="any" value={l.costo ?? ''} onChange={(ev) => poner(i, { costo: ev.target.value })} className="campo campo-sm" />
                </label>
              ) : (
                <span className="hidden sm:block" />
              )}
              <BotonIcono type="button" onClick={() => onChange(lineas.filter((_, k) => k !== i))} etiqueta="Quitar ítem" tono="peligro" tamano="lg">
                <VscClose className="h-4 w-4" />
              </BotonIcono>
            </div>
            {disp != null && it && (
              <p className={`mt-1.5 text-[11px] ${pasa ? 'font-bold text-red-600 dark:text-red-400' : 'text-body-color dark:text-body-color-dark'}`}>
                Disponible: {cant(disp)} {it.unidad}
                {pasa ? ' — la cantidad supera lo disponible' : ''}
              </p>
            )}
          </div>
        );
      })}
      <Boton type="button" disabled={!!soloConStock && (sinDeposito || elegibles.length === 0)} onClick={() => onChange([...lineas, { itemId: '', cantidad: '', costo: '', detalle: '' }])} variante="soft" tamano="sm">
        <VscAdd className="h-4 w-4" /> {textoAgregar}
      </Boton>
    </div>
  );
};

/** Convierte las filas del formulario en líneas válidas (ítem elegido y cantidad > 0) */
export const lineasValidas = (l: LineaForm[]) =>
  l.filter((x) => x.itemId && Number(x.cantidad) > 0).map((x) => ({ itemId: Number(x.itemId), cantidad: Number(x.cantidad), costoUnit: Number(x.costo) || 0, detalle: (x.detalle ?? '').trim() }));

/** Campo de nota grande y visible: para que se note que ahí se escribe (observaciones, aclaraciones) */
export const CampoNota: React.FC<{ value: string; onChange: (v: string) => void; etiqueta?: string; requerido?: boolean; placeholder?: string; maxLength?: number; filas?: number; className?: string }> = ({ value, onChange, etiqueta = 'Nota', requerido, placeholder = 'Escribe aquí lo que quieras aclarar...', maxLength = 300, filas = 4, className }) => (
  <CampoFormulario etiqueta={etiqueta} requerido={requerido} className={className}>
    <textarea value={value} rows={filas} maxLength={maxLength} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="campo min-h-[7rem] resize-y leading-relaxed" />
    <span className="mt-1 block text-right text-[10px] text-body-color dark:text-body-color-dark">{value.length}/{maxLength}</span>
  </CampoFormulario>
);

/** Botones del pie de los modales (Cancelar / Guardar) */
export const PieModal: React.FC<{ onCancelar: () => void; texto?: string; textoCancelar?: string; deshabilitado?: boolean }> = ({ onCancelar, texto = 'Guardar', textoCancelar = 'Cancelar', deshabilitado }) => (
  <>
    <Boton type="button" onClick={onCancelar} variante="secondary">
      {textoCancelar}
    </Boton>
    <Boton type="submit" disabled={deshabilitado}>
      {texto}
    </Boton>
  </>
);

/** Fila "etiqueta: valor" de los detalles */
export const Dato: React.FC<{ etiqueta: string; children: React.ReactNode }> = ({ etiqueta, children }) => (
  <div className="rounded-xl border border-stroke bg-gray-light/50 px-3 py-2.5 dark:border-white/15 dark:bg-white/[0.06]">
    <p className="text-[10px] font-bold uppercase tracking-wider text-body-color dark:text-gray-300">{etiqueta}</p>
    <p className="mt-0.5 text-sm font-bold text-black dark:text-white">{children}</p>
  </div>
);
