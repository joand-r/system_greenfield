import React, { useEffect, useState } from 'react';
import { VscAdd, VscCheck, VscClose, VscDebugRestart, VscEdit, VscLock, VscSettingsGear } from 'react-icons/vsc';
import { PaginaProp } from '../../components/propiedades/comunes';
import { useToast } from '../../contexts/ToastContext';
import { usePropiedades, type DatosPropiedades } from '../../services/propiedades/usePropiedades';
import { DEFINICIONES_LISTAS, type DefinicionLista, type ListaValor } from '../../components/propiedades/types';

/** Cuántos registros usan un valor de lista (para avisar antes de desactivarlo) */
const enUso = (p: DatosPropiedades, v: ListaValor): number => {
  const e = p.e;
  switch (v.lista) {
    case 'cat_consumible':
    case 'cat_herramienta':
      return e.items.filter((i) => i.categoriaId === v.id).length;
    case 'unidad_medida':
      return e.items.filter((i) => i.unidadId === v.id).length;
    case 'unidad_compra':
      return e.items.filter((i) => i.envase?.unidadCompraId === v.id).length;
    case 'tipo_deposito':
      return e.depositos.filter((d) => d.tipoId === v.id).length;
    case 'clase_equipo':
      return e.equipos.filter((q) => q.claseId === v.id).length;
    case 'cultivo':
      return e.lotesCampana.filter((x) => x.cultivoId === v.id).length;
    case 'uso_lote':
      return e.lotes.filter((l) => l.usoId === v.id).length;
    case 'motivo_ajuste':
      return e.ajustes.filter((a) => a.motivoId === v.id).length;
    case 'labor':
      return e.salidas.filter((s) => s.labor === v.nombre).length + e.pedidos.filter((x) => x.labor === v.nombre).length + e.bitacora.filter((b) => b.labor === v.nombre).length;
  }
};

const TarjetaLista: React.FC<{ def: DefinicionLista }> = ({ def }) => {
  const p = usePropiedades();
  const toast = useToast();
  const [nuevo, setNuevo] = useState('');
  const [editando, setEditando] = useState<{ id: number; nombre: string } | null>(null);
  const valores = p.e.listas.filter((l) => l.lista === def.clave);

  const agregar = async (ev: React.FormEvent) => {
    ev.preventDefault();
    const r = await p.a.crearValor(def.clave, nuevo);
    if (!r.ok) return toast.warning('No se pudo agregar', r.error);
    setNuevo('');
  };

  return (
    <section className="tarjeta flex flex-col gap-3 p-5">
      <div>
        <h2 className="font-titulo text-base font-bold text-black dark:text-white">{def.titulo}</h2>
        <p className="text-[11px] text-body-color dark:text-body-color-dark">{def.ayuda}</p>
      </div>
      <ul className="flex-1 divide-y divide-stroke text-xs dark:divide-stroke-dark">
        {valores.length === 0 && <li className="py-3 text-body-color dark:text-body-color-dark">Todavía no hay valores.</li>}
        {valores.map((v) => {
          const usos = enUso(p, v);
          return (
            <li key={v.id} className="flex items-center justify-between gap-2 py-2">
              {editando?.id === v.id ? (
                <form
                  className="flex flex-1 items-center gap-1.5"
                  onSubmit={async (ev) => {
                    ev.preventDefault();
                    const r = await p.a.renombrarValor(v.id, editando.nombre);
                    if (!r.ok) return toast.warning('No se pudo renombrar', r.error);
                    setEditando(null);
                  }}
                >
                  <input autoFocus value={editando.nombre} onChange={(e) => setEditando({ id: v.id, nombre: e.target.value })} className="campo campo-sm" aria-label="Nuevo nombre" />
                  <button type="submit" aria-label="Guardar nombre" className="cursor-pointer rounded-lg p-1.5 text-primary hover:bg-primary/10 dark:text-white"><VscCheck className="h-4 w-4" /></button>
                  <button type="button" aria-label="Cancelar" onClick={() => setEditando(null)} className="cursor-pointer rounded-lg p-1.5 text-body-color hover:bg-gray-light dark:hover:bg-white/10"><VscClose className="h-4 w-4" /></button>
                </form>
              ) : (
                <>
                  <span className={`flex min-w-0 items-center gap-1.5 ${v.activo ? 'text-black dark:text-white' : 'text-body-color line-through dark:text-body-color-dark'}`}>
                    <span className="truncate font-bold">{v.nombre}</span>
                    {v.sistema && <VscLock className="h-3.5 w-3.5 shrink-0 text-body-color" title="Valor del sistema" aria-label="Valor del sistema" />}
                    <span className="shrink-0 rounded-full bg-gray-light px-2 py-0.5 text-[10px] font-bold text-body-color dark:bg-white/10 dark:text-body-color-dark">{usos} en uso</span>
                  </span>
                  {!v.sistema && (
                    <span className="flex shrink-0 items-center">
                      <button type="button" onClick={() => setEditando({ id: v.id, nombre: v.nombre })} title="Renombrar" aria-label={`Renombrar ${v.nombre}`} className="cursor-pointer rounded-lg p-1.5 text-amber-500 transition-colors hover:bg-amber-500/10"><VscEdit className="h-4 w-4" /></button>
                      <button
                        type="button"
                        onClick={async () => { const r = await p.a.alternarValor(v.id); if (!r.ok) toast.error('No se pudo cambiar', r.error); }}
                        title={v.activo ? (usos ? 'Desactivar (los registros que lo usan se conservan)' : 'Desactivar') : 'Volver a activar'}
                        aria-label={`${v.activo ? 'Desactivar' : 'Activar'} ${v.nombre}`}
                        className={`cursor-pointer rounded-lg p-1.5 transition-colors ${v.activo ? 'text-red-500 hover:bg-red-500/10' : 'text-primary hover:bg-primary/10 dark:text-white'}`}
                      >
                        {v.activo ? <VscClose className="h-4 w-4" /> : <VscDebugRestart className="h-4 w-4" />}
                      </button>
                    </span>
                  )}
                </>
              )}
            </li>
          );
        })}
      </ul>
      <form onSubmit={agregar} className="flex gap-2">
        <input type="text" value={nuevo} maxLength={60} onChange={(e) => setNuevo(e.target.value)} placeholder="Nuevo valor…" aria-label={`Nuevo valor de ${def.titulo}`} className="campo campo-sm" />
        <button type="submit" disabled={!nuevo.trim()} className="btn btn-sm btn-soft shrink-0"><VscAdd className="h-4 w-4" /> Agregar</button>
      </form>
    </section>
  );
};

/** Configuración: las listas de valores que se eligen en los formularios (el personal por propiedad tiene su propia pantalla) */
export const ConfiguracionPage: React.FC = () => {
  useEffect(() => {
    document.title = 'Listas de valores | Propiedades';
  }, []);

  return (
    <PaginaProp titulo="Listas de valores" descripcion="Las listas que se eligen en los formularios de Propiedades." icono={VscSettingsGear} sinPropiedad>
      <p className="text-xs text-body-color dark:text-body-color-dark">Cambiar el nombre de un valor lo cambia en todos los registros. Un valor en uso no se borra: se desactiva y deja de ofrecerse.</p>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {DEFINICIONES_LISTAS.map((d) => (
          <TarjetaLista key={d.clave} def={d} />
        ))}
      </div>
    </PaginaProp>
  );
};

export default ConfiguracionPage;
