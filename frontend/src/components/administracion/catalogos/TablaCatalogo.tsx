import React from 'react';
import { VscCircleSlash, VscEdit, VscPass, VscTrash } from 'react-icons/vsc';
import { TablaDatos, BotonFila, EstadoPill } from '../../ui/TablaDatos';
import { DefinicionCatalogo, FilaCatalogo } from '../../../services/administracion/catalogos.service';

interface Props {
  def: DefinicionCatalogo;
  filas: FilaCatalogo[];
  tituloHijos?: string;
  seleccionadoId?: number | null;
  onSeleccionar?: (f: FilaCatalogo) => void;
  onEditar: (f: FilaCatalogo) => void;
  onBorrar: (f: FilaCatalogo) => void;
  onEstado: (f: FilaCatalogo) => void;
}

const numero = (v: unknown, dec?: number) =>
  v === null || v === undefined || v === ''
    ? '—'
    : Number(v).toLocaleString('es-BO', { minimumFractionDigits: dec ?? 0, maximumFractionDigits: dec ?? 6 });

export const TablaCatalogo: React.FC<Props> = ({
  def,
  filas,
  tituloHijos,
  seleccionadoId,
  onSeleccionar,
  onEditar,
  onBorrar,
  onEstado,
}) => {
  const campos = def.campos.filter((c) => !c.soloFormulario && c.tipo !== 'estado');

  return (
    <TablaDatos
      sinMarco
      filas={filas}
      clave={(f) => f.id}
      nombre="registros"
      vacio="No hay registros"
      onFila={onSeleccionar}
      colorFila={def.tieneEstado ? (f) => (f.estado === 'INACTIVO' ? 'neutro' : 'ok') : undefined}
      claseFila={(f) =>
        `${seleccionadoId === f.id ? 'bg-primary/10 dark:bg-white/10' : ''} ${f.estado === 'INACTIVO' ? 'opacity-60' : ''}`
      }
      columnas={[
        ...campos.map((c, i) => ({
          titulo: c.etiqueta,
          className: c.soloLectura ? 'min-w-[9rem] max-w-[22rem]' : '',
          render: (f: FilaCatalogo) => (
            <span
              className={
                i === 0 ? 'font-bold text-primary dark:text-white' : 'text-body-color dark:text-body-color-dark'
              }
            >
              {c.tipo === 'ref'
                ? f[`${c.campo}__nombre`] || '—'
                : c.tipo === 'opcion'
                  ? (c.valores?.find((o) => o.valor === f[c.campo])?.etiqueta ?? '—')
                  : c.tipo === 'numero'
                    ? numero(f[c.campo], c.decimales)
                    : f[c.campo] || '—'}
            </span>
          ),
        })),
        ...(tituloHijos
          ? [
              {
                titulo: tituloHijos,
                render: (f: FilaCatalogo) => (
                  <span className="font-bold text-body-color dark:text-body-color-dark">{f.n_hijos ?? 0}</span>
                ),
              },
            ]
          : []),
        ...(def.tieneEstado
          ? [
              {
                titulo: 'Estado',
                render: (f: FilaCatalogo) => (
                  <EstadoPill tono={f.estado === 'INACTIVO' ? 'neutro' : 'ok'}>
                    {f.estado === 'INACTIVO' ? 'Inactivo' : 'Activo'}
                  </EstadoPill>
                ),
              },
            ]
          : []),
      ]}
      acciones={(f) => (
        <>
          <BotonFila icono={VscEdit} titulo={`Editar ${def.singular}`} tono="aviso" onClick={() => onEditar(f)} />
          {def.tieneEstado && (
            <BotonFila
              icono={f.estado === 'INACTIVO' ? VscPass : VscCircleSlash}
              titulo={f.estado === 'INACTIVO' ? 'Activar' : 'Desactivar'}
              tono="info"
              onClick={() => onEstado(f)}
            />
          )}
          <BotonFila icono={VscTrash} titulo={`Borrar ${def.singular}`} tono="peligro" onClick={() => onBorrar(f)} />
        </>
      )}
    />
  );
};
