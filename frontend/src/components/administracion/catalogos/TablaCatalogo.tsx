import React from 'react';
import { VscCircleSlash, VscEdit, VscPass, VscTrash } from 'react-icons/vsc';
import { DefinicionCatalogo, FilaCatalogo } from '../../../services/administracion/catalogos.service';
import { usePaginada } from '../../../hooks/usePaginada';

interface Props {
  def: DefinicionCatalogo;
  filas: FilaCatalogo[];
  /** título de la columna con la cantidad de registros hijos (si el catálogo tiene hijo) */
  tituloHijos?: string;
  seleccionadoId?: number | null;
  onSeleccionar?: (f: FilaCatalogo) => void;
  onEditar: (f: FilaCatalogo) => void;
  onBorrar: (f: FilaCatalogo) => void;
  onEstado: (f: FilaCatalogo) => void;
}

const numero = (v: any, dec?: number) => (v === null || v === undefined || v === '' ? '—' : Number(v).toLocaleString('es-BO', { minimumFractionDigits: dec ?? 0, maximumFractionDigits: dec ?? 6 }));

/** Tabla de un catálogo: las columnas salen de sus campos */
export const TablaCatalogo: React.FC<Props> = ({ def, filas, tituloHijos, seleccionadoId, onSeleccionar, onEditar, onBorrar, onEstado }) => {
  const columnas = def.campos.filter((c) => !c.soloFormulario && c.tipo !== 'estado');
  // con muchas columnas (productos, variables) se achica el relleno para que Acciones no quede fuera de la vista
  const px = columnas.length + (tituloHijos ? 1 : 0) + (def.tieneEstado ? 1 : 0) >= 5 ? 'px-3' : 'px-5';
  const pag = usePaginada(filas, 10, 'registros');

  return (
    <>
    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead className="border-b border-stroke bg-gray-light/50 font-bold uppercase tracking-wider text-body-color dark:border-stroke-dark dark:bg-gray-dark/50 dark:text-body-color-dark">
          <tr>
            {columnas.map((c) => (
              <th key={c.campo} className={`${px} py-3.5`}>
                {c.etiqueta}
              </th>
            ))}
            {tituloHijos && <th className={`${px} py-3.5`}>{tituloHijos}</th>}
            {def.tieneEstado && <th className={`${px} py-3.5`}>Estado</th>}
            <th className={`${px} py-3.5 text-right`}>Acciones</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-stroke dark:divide-stroke-dark">
          {pag.visibles.map((f) => {
            const inactivo = f.estado === 'INACTIVO';
            const activa = seleccionadoId === f.id;
            return (
              <tr
                key={f.id}
                onClick={onSeleccionar ? () => onSeleccionar(f) : undefined}
                className={`transition-colors ${onSeleccionar ? 'cursor-pointer' : ''} ${activa ? 'bg-primary/10 dark:bg-white/10' : 'hover:bg-gray-light/30 dark:hover:bg-gray-dark/30'} ${inactivo ? 'opacity-60' : ''}`}
              >
                {columnas.map((c, i) => (
                  <td key={c.campo} className={`${px} py-3.5 ${c.soloLectura ? 'min-w-[9rem] max-w-[22rem]' : ''} ${i === 0 ? 'font-bold text-primary dark:text-white' : 'text-body-color dark:text-body-color-dark'}`}>
                    {c.tipo === 'ref' ? f[`${c.campo}__nombre`] || '—' : c.tipo === 'opcion' ? c.valores?.find((o) => o.valor === f[c.campo])?.etiqueta ?? '—' : c.tipo === 'numero' ? numero(f[c.campo], c.decimales) : f[c.campo] || '—'}
                  </td>
                ))}
                {tituloHijos && <td className={`${px} py-3.5 font-bold text-body-color dark:text-body-color-dark`}>{f.n_hijos ?? 0}</td>}
                {def.tieneEstado && (
                  <td className={`${px} py-3.5`}>
                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${inactivo ? 'bg-black/10 text-black/60 dark:bg-white/10 dark:text-white/60' : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'}`}>{inactivo ? 'Inactivo' : 'Activo'}</span>
                  </td>
                )}
                <td className={`${px} py-3.5 text-right`} onClick={(e) => e.stopPropagation()}>
                  <div className="flex items-center justify-end gap-1">
                    <button type="button" onClick={() => onEditar(f)} className="rounded-lg p-1.5 text-amber-500 transition-colors hover:bg-amber-500/10" title={`Editar ${def.singular}`} aria-label={`Editar ${def.singular}`}>
                      <VscEdit className="h-4 w-4" />
                    </button>
                    {def.tieneEstado && (
                      <button type="button" onClick={() => onEstado(f)} className="rounded-lg p-1.5 text-sky-600 transition-colors hover:bg-sky-500/10" title={inactivo ? 'Activar' : 'Desactivar'} aria-label={inactivo ? 'Activar' : 'Desactivar'}>
                        {inactivo ? <VscPass className="h-4 w-4" /> : <VscCircleSlash className="h-4 w-4" />}
                      </button>
                    )}
                    <button type="button" onClick={() => onBorrar(f)} className="rounded-lg p-1.5 text-red-500 transition-colors hover:bg-red-500/10" title={`Borrar ${def.singular}`} aria-label={`Borrar ${def.singular}`}>
                      <VscTrash className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
    {pag.pie}
    </>
  );
};
