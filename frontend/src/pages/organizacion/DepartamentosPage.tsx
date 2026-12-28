import React, { useEffect, useState } from 'react';
import { EncabezadoPagina } from '../../components/ui/EncabezadoPagina';
import { useLoading } from '../../contexts/LoadingContext';
import { useToast } from '../../contexts/ToastContext';
import { organizacionService, Departamento, Cargo, EstadoOrg } from '../../services/organizacion/organizacion.service';
import { SkeletonTabla } from '../../components/ui/Skeleton';
import { VscAdd, VscClose, VscOrganization } from 'react-icons/vsc';

import { Boton, BotonIcono, BotonNuevo } from '../../components/ui/Boton';
import { BotonEditar, BotonEliminar } from '../../components/ui/TablaDatos';
import { comoErrorApp } from '../../utils/errores';

type Edicion =
  | { tipo: 'departamento'; id?: number; nombre: string; estado: EstadoOrg }
  | { tipo: 'cargo'; id?: number; departamento_id: number; nombre: string; estado: EstadoOrg };

const Estado: React.FC<{ estado: EstadoOrg }> = ({ estado }) => (
  <span
    className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold border ${
      estado === 'ACTIVO'
        ? 'bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/30 dark:text-emerald-400'
        : 'bg-zinc-100 text-zinc-600 border-zinc-300 dark:bg-zinc-800 dark:text-zinc-400'
    }`}
  >
    {estado === 'ACTIVO' ? 'Activo' : 'Inactivo'}
  </span>
);

export const DepartamentosPage: React.FC = () => {
  const { showLoading, hideLoading } = useLoading();
  const toast = useToast();
  const [departamentos, setDepartamentos] = useState<Departamento[]>([]);
  const [cargando, setCargando] = useState(true);
  const [edicion, setEdicion] = useState<Edicion | null>(null);

  const cargar = async () => {
    try {
      setDepartamentos(await organizacionService.getAll());
    } catch (causa) {
      const e = comoErrorApp(causa);
      toast.error('Error', e.message || 'No se pudo cargar la información');
    } finally {
      setCargando(false);
    }
  };
  useEffect(() => {
    cargar();
  }, []);

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!edicion || !edicion.nombre.trim()) return;
    showLoading();
    try {
      if (edicion.tipo === 'departamento') {
        if (edicion.id) {
          await organizacionService.actualizarDepartamento(edicion.id, edicion.nombre.trim(), edicion.estado);
        } else {
          await organizacionService.crearDepartamento(edicion.nombre.trim());
        }
      } else {
        if (edicion.id) {
          await organizacionService.actualizarCargo(edicion.id, edicion.nombre.trim(), edicion.estado);
        } else {
          await organizacionService.crearCargo(edicion.departamento_id, edicion.nombre.trim());
        }
      }
      toast.success('Guardado', 'Los cambios se guardaron correctamente');
      setEdicion(null);
      await cargar();
    } catch (causa) {
      const err = comoErrorApp(causa);
      toast.error('No se pudo guardar', err.message || 'Error al guardar');
    } finally {
      hideLoading();
    }
  };

  const eliminar = async (tipo: 'departamento' | 'cargo', id: number, nombre: string) => {
    if (!window.confirm(`¿Eliminar ${tipo === 'departamento' ? 'el departamento' : 'el cargo'} "${nombre}"?`)) return;
    showLoading();
    try {
      if (tipo === 'departamento') {
        await organizacionService.eliminarDepartamento(id);
      } else {
        await organizacionService.eliminarCargo(id);
      }
      toast.success('Eliminado', `"${nombre}" fue eliminado`);
      await cargar();
    } catch (causa) {
      const err = comoErrorApp(causa);
      toast.error('No se pudo eliminar', err.message || 'Error al eliminar');
    } finally {
      hideLoading();
    }
  };

  return (
    <div className="space-y-6 font-fruitela">
      <EncabezadoPagina
        icono={VscOrganization}
        titulo="Departamentos y Cargos"
        descripcion="Áreas de la empresa y los cargos disponibles en cada una. Se eligen al registrar personal."
        regresarA="/admin/panel"
        acciones={
          <BotonNuevo onClick={() => setEdicion({ tipo: 'departamento', nombre: '', estado: 'ACTIVO' })}>
            Nuevo departamento
          </BotonNuevo>
        }
      />

      {cargando ? (
        <SkeletonTabla filas={6} columnas={3} />
      ) : departamentos.length === 0 ? (
        <div className="tarjeta p-10 text-center text-xs text-gray-500">Aún no hay departamentos. Crea el primero.</div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {departamentos.map((d) => (
            <div key={d.id} className="tarjeta p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-primary">{d.nombre}</h3>
                  <p className="text-[11px] text-body-color dark:text-gray-400">
                    {d.cargos.length} cargo(s) · {d.total_personal} persona(s)
                    {d.total_externos > 0 && ` · ${d.total_externos} externo(s)`}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <Estado estado={d.estado} />
                  <BotonEditar
                    titulo="Editar departamento"
                    onClick={() => setEdicion({ tipo: 'departamento', id: d.id, nombre: d.nombre, estado: d.estado })}
                  />
                  <BotonEliminar
                    titulo="Eliminar departamento"
                    onClick={() => eliminar('departamento', d.id, d.nombre)}
                  />
                </div>
              </div>

              <ul className="divide-y divide-stroke dark:divide-stroke-dark rounded-xl border border-stroke dark:border-stroke-dark">
                {d.cargos.length === 0 && (
                  <li className="px-3 py-3 text-center text-[11px] text-gray-500">Sin cargos</li>
                )}
                {d.cargos.map((c: Cargo) => (
                  <li key={c.id} className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
                    <span className="font-semibold text-black dark:text-white">
                      {c.nombre}{' '}
                      <span className="font-normal text-body-color">
                        · {c.total_personal}
                        {c.total_externos > 0 && ` + ${c.total_externos} ext.`}
                      </span>
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Estado estado={c.estado} />
                      <BotonEditar
                        titulo="Editar cargo"
                        onClick={() =>
                          setEdicion({
                            tipo: 'cargo',
                            id: c.id,
                            departamento_id: d.id,
                            nombre: c.nombre,
                            estado: c.estado,
                          })
                        }
                      />
                      <BotonEliminar titulo="Eliminar cargo" onClick={() => eliminar('cargo', c.id, c.nombre)} />
                    </span>
                  </li>
                ))}
              </ul>

              <Boton
                variante="secondary"
                tamano="sm"
                className="w-full"
                onClick={() => setEdicion({ tipo: 'cargo', departamento_id: d.id, nombre: '', estado: 'ACTIVO' })}
              >
                <VscAdd className="h-3.5 w-3.5" />
                Agregar cargo
              </Boton>
            </div>
          ))}
        </div>
      )}

      {edicion && (
        <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 font-fruitela">
          <form
            onSubmit={guardar}
            className="w-full max-w-sm rounded-3xl bg-white dark:bg-gray-dark border border-black/10 dark:border-white/10 shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between border-b border-gray-200 dark:border-gray-800 px-6 py-4 bg-gray-50/50 dark:bg-white/5">
              <h3 className="text-base font-bold text-black dark:text-white">
                {edicion.id ? 'Editar' : 'Nuevo'} {edicion.tipo === 'departamento' ? 'departamento' : 'cargo'}
              </h3>
              <BotonIcono type="button" onClick={() => setEdicion(null)} etiqueta="Cerrar">
                <VscClose className="w-5 h-5" />
              </BotonIcono>
            </div>
            <div className="p-6 space-y-4 text-xs">
              <div>
                <label className="block text-xs font-bold text-black dark:text-white mb-1.5">
                  Nombre <span className="text-red-500">*</span>
                </label>
                <input
                  aria-label="Nombre"
                  autoFocus
                  required
                  className="campo"
                  value={edicion.nombre}
                  placeholder={edicion.tipo === 'departamento' ? 'Ej: Gerencia Comercial' : 'Ej: Jefe de Ventas'}
                  onChange={(e) => setEdicion({ ...edicion, nombre: e.target.value })}
                />
              </div>
              {edicion.id && (
                <div>
                  <label className="block text-xs font-bold text-black dark:text-white mb-1.5">Estado</label>
                  <select
                    aria-label="Estado"
                    className="campo"
                    value={edicion.estado}
                    onChange={(e) => setEdicion({ ...edicion, estado: e.target.value as EstadoOrg })}
                  >
                    <option value="ACTIVO">Activo</option>
                    <option value="INACTIVO">Inactivo (ya no se ofrece al registrar personal)</option>
                  </select>
                </div>
              )}
            </div>
            <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-white/5">
              <Boton type="button" onClick={() => setEdicion(null)} variante="secondary">
                Cancelar
              </Boton>
              <Boton type="submit">Guardar</Boton>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default DepartamentosPage;
