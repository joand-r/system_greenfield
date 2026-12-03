import React, { useCallback, useEffect, useState } from 'react';
import { VscAdd, VscEdit, VscTrash } from 'react-icons/vsc';
import { EncabezadoPagina } from '../../components/ui/EncabezadoPagina';
import { CampoBusqueda } from '../../components/ui/CampoBusqueda';
import { PaginationControl } from '../../components/ui/PaginationControl';
import { SkeletonTabla } from '../../components/ui/Skeleton';
import ConfirmModal from '../../components/ui/ConfirmModal';
import { CATALOGOS, ModalCatalogo } from '../../components/vehiculos/catalogos';
import type { ItemCatalogo } from '../../components/vehiculos';
import { useDataTable, useModalState } from '../../hooks';
import { useLoading } from '../../contexts/LoadingContext';
import { useToast } from '../../contexts/ToastContext';

/** Página única de los catálogos de Control Vehicular (accesorios, tipos de mantenimiento y talleres) */
export const CatalogoVehiculoPage: React.FC<{ catalogo: keyof typeof CATALOGOS }> = ({ catalogo }) => {
  const config = CATALOGOS[catalogo];
  const Icono = config.icono;
  const { showLoading, hideLoading } = useLoading();
  const toast = useToast();
  const [items, setItems] = useState<ItemCatalogo[]>([]);
  const [cargando, setCargando] = useState(true);
  const modal = useModalState<ItemCatalogo | null>();
  const borrar = useModalState<ItemCatalogo>();

  const { searchTerm, setSearchTerm, paginatedData, totalFiltered, pagination } = useDataTable<ItemCatalogo>({
    data: items,
    searchFields: config.buscar as (keyof ItemCatalogo)[],
    pageSize: 10,
  });

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      setItems((await config.servicio.getAll()) || []);
    } catch (e: any) {
      toast.error('Error', e.message || 'No se pudo cargar el catálogo');
      setItems([]);
    } finally {
      setCargando(false);
    }
  }, [config]);

  useEffect(() => {
    document.title = `${config.titulo} | Control Vehicular`;
    cargar();
  }, [cargar]);

  const guardar = async (datos: Partial<ItemCatalogo>) => {
    const editando = modal.data;
    showLoading('Guardando');
    try {
      if (editando) await config.servicio.update(editando.id, datos);
      else await config.servicio.create(datos);
      toast.success(editando ? 'Cambios guardados' : 'Registrado', `Se ${editando ? 'actualizó' : 'creó'} el ${config.singular}`);
      modal.close();
      cargar();
    } catch (e: any) {
      toast.error('No se pudo guardar', e.message || 'Revisa los datos');
    } finally {
      hideLoading();
    }
  };

  const eliminar = async () => {
    const item = borrar.data;
    if (!item) return;
    borrar.close();
    showLoading('Eliminando');
    try {
      await config.servicio.delete(item.id);
      toast.success('Eliminado', `Se eliminó el ${config.singular}`);
      cargar();
    } catch (e: any) {
      toast.error('No se pudo eliminar', e.message || 'Puede estar en uso: cámbialo a Inactivo');
    } finally {
      hideLoading();
    }
  };

  const columnas = config.campos.filter((c) => c.columna);

  return (
    <div className="space-y-6 font-fruitela">
      <EncabezadoPagina
        icono={Icono}
        titulo={config.titulo}
        descripcion={config.descripcion}
        regresarA="/admin/panel"
        meta={<>Total: {totalFiltered}</>}
        acciones={
          <button onClick={() => modal.open(null)} className="btn btn-md btn-primary">
            <VscAdd className="h-4 w-4" />
            <span>Nuevo {config.singular}</span>
          </button>
        }
      />

      <CampoBusqueda tamano="grande" value={searchTerm} onChange={setSearchTerm} placeholder={`Buscar ${config.titulo.toLowerCase()}...`} />

      <div className="tarjeta overflow-hidden">
        {cargando ? (
          <SkeletonTabla sinMarco filas={8} columnas={columnas.length + 2} />
        ) : paginatedData.length === 0 ? (
          <div className="flex h-64 flex-col items-center justify-center gap-2 text-body-color">
            <Icono className="h-10 w-10 stroke-1" />
            <p className="text-sm font-semibold">No se encontraron resultados</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-stroke bg-gray-light/50 font-bold uppercase tracking-wider text-body-color dark:border-stroke-dark dark:bg-gray-dark/50 dark:text-body-color-dark">
                <tr>
                  {columnas.map((c) => <th key={c.clave} className="px-6 py-4">{c.etiqueta}</th>)}
                  <th className="px-6 py-4">Estado</th>
                  <th className="px-6 py-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stroke dark:divide-stroke-dark">
                {paginatedData.map((it) => (
                  <tr key={it.id} className="transition-colors hover:bg-gray-light/30 dark:hover:bg-gray-dark/30">
                    {columnas.map((c, i) => (
                      <td key={c.clave} className={`px-6 py-4 ${i === 0 ? 'font-bold text-primary dark:text-white' : 'text-body-color dark:text-body-color-dark'}`}>
                        {(it[c.clave] as string) || (c.clave === 'tipo_vehiculo' ? 'Todos' : '—')}
                      </td>
                    ))}
                    <td className="px-6 py-4">
                      <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${it.estado === 'ACTIVO' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400' : 'bg-gray-200 text-gray-600 dark:bg-white/10 dark:text-gray-300'}`}>
                        {it.estado === 'ACTIVO' ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button onClick={() => modal.open(it)} className="cursor-pointer rounded-lg p-1.5 text-amber-500 transition-colors hover:bg-amber-500/10" title="Editar" aria-label="Editar">
                          <VscEdit className="h-4 w-4" />
                        </button>
                        <button onClick={() => borrar.open(it)} className="cursor-pointer rounded-lg p-1.5 text-red-500 transition-colors hover:bg-red-500/10" title="Eliminar" aria-label="Eliminar">
                          <VscTrash className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {!cargando && <PaginationControl pagination={pagination} totalItems={totalFiltered} />}

      <ModalCatalogo isOpen={modal.isOpen} config={config} item={modal.data ?? null} onClose={modal.close} onGuardar={guardar} />
      <ConfirmModal
        isOpen={borrar.isOpen}
        title={`Eliminar ${config.singular}`}
        message={`¿Eliminar "${borrar.data?.nombre ?? ''}"? Si ya se usó en alguna actividad no se podrá eliminar; en ese caso márcalo como Inactivo.`}
        confirmText="Eliminar"
        onConfirm={eliminar}
        onCancel={borrar.close}
      />
    </div>
  );
};

export default CatalogoVehiculoPage;
