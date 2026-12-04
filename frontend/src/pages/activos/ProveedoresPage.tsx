import { CampoBusqueda } from '@/components/ui/CampoBusqueda';
import React, { useState, useEffect } from 'react';
import { EncabezadoPagina } from '../../components/ui/EncabezadoPagina';
import { useLoading } from '../../contexts/LoadingContext';
import { useToast } from '../../contexts/ToastContext';
import { proveedorService, Proveedor } from '../../services/activos/proveedor.service';
import InfoModal from '../../components/ui/InfoModal';
import { ModalCrearEditarProveedor, DatosProveedor } from '../../components/activos/modals/ModalCrearEditarProveedor';
import { useModalState, useDataTable } from '../../hooks';
import { PaginationControl } from '../../components/ui/PaginationControl';
import { VscOrganization, VscAdd, VscEdit, VscTrash } from 'react-icons/vsc';
import { SkeletonTabla } from '../../components/ui/Skeleton';

export const ProveedoresPage: React.FC = () => {
  const { showLoading, hideLoading } = useLoading();
  const toast = useToast();

  const [proveedores, setProveedores] = useState<Proveedor[]>([]);
  const [error, setError] = useState('');

  // Modales gestionados con useModalState
  const modalEdicion = useModalState<Proveedor>();
  const modalRegistro = useModalState();
  const modalInfo = useModalState();

  // Estados de formulario
  const datosVacios: DatosProveedor = { nombre: '', nit: '', es_fabricante: false, es_comercializador: false };
  const [datosEdicion, setDatosEdicion] = useState<DatosProveedor>(datosVacios);
  const [datosRegistro, setDatosRegistro] = useState<DatosProveedor>(datosVacios);

  const {
    searchTerm: busqueda,
    setSearchTerm: setBusqueda,
    paginatedData: proveedoresPaginados,
    totalFiltered,
    pagination,
  } = useDataTable<Proveedor>({
    data: proveedores,
    searchFields: ['nombre', 'nit'],
    pageSize: 10,
  });

  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    document.title = 'Lista de Proveedores';
    cargarProveedores();
  }, []);

  const cargarProveedores = async () => {
    setCargando(true);
    try {
      const data = await proveedorService.getAll();
      setProveedores(data || []);
    } catch (err: any) {
      console.error('Error al cargar proveedores:', err);
      setError(err.message || 'Error al cargar los proveedores');
      setProveedores([]);
    } finally {
      setCargando(false);
    }
  };

  const abrirModalEditar = (proveedor: Proveedor) => {
    setDatosEdicion({
      nombre: proveedor.nombre,
      nit: proveedor.nit || '',
      es_fabricante: !!proveedor.es_fabricante,
      es_comercializador: !!proveedor.es_comercializador,
    });
    modalEdicion.open(proveedor);
  };

  const handleCrear = async (e: React.FormEvent) => {
    e.preventDefault();
    showLoading();
    try {
      await proveedorService.create({
        nombre: datosRegistro.nombre,
        nit: datosRegistro.nit || undefined,
        es_fabricante: datosRegistro.es_fabricante,
        es_comercializador: datosRegistro.es_comercializador,
      });

      toast.success('Proveedor creado', 'El proveedor se ha registrado correctamente');
      modalRegistro.close();
      setDatosRegistro(datosVacios);
      cargarProveedores();
    } catch (err: any) {
      toast.error('Error al crear', err.message || 'No se pudo crear el proveedor');
    } finally {
      hideLoading();
    }
  };

  const handleEditar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalEdicion.data) return;

    showLoading();
    try {
      await proveedorService.update(modalEdicion.data.id, {
        nombre: datosEdicion.nombre,
        nit: datosEdicion.nit || undefined,
        es_fabricante: datosEdicion.es_fabricante,
        es_comercializador: datosEdicion.es_comercializador,
      });

      toast.success('Proveedor actualizado', 'El proveedor se ha actualizado correctamente');
      modalEdicion.close();
      cargarProveedores();
    } catch (err: any) {
      toast.error('Error al actualizar', err.message || 'No se pudo actualizar el proveedor');
    } finally {
      hideLoading();
    }
  };

  return (
    <div className="space-y-6 font-fruitela">
      <EncabezadoPagina
        icono={VscOrganization}
        titulo="Proveedores y Empresas"
        descripcion="Directorio corporativo de proveedores comerciales y prestadores de servicios"
        regresarA="/admin/panel"
        meta={<>Total proveedores: {totalFiltered}</>}
        acciones={
            <button
              onClick={() => modalRegistro.open()}
              className="btn btn-md btn-primary"
            >
              <VscAdd className="h-4 w-4" />
              <span>Nuevo Proveedor</span>
            </button>
        }
      />

      {error && (
        <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-xs text-red-600 dark:text-red-400">
          {error}
        </div>
      )}

      {/* Buscador */}
      <CampoBusqueda tamano="grande" value={busqueda} onChange={setBusqueda} placeholder="Buscar por razón social o NIT..." />

      {/* Tabla de Proveedores */}
      <div className="overflow-hidden tarjeta">
        {cargando ? (
          <SkeletonTabla sinMarco filas={8} columnas={4} />
        ) : proveedoresPaginados.length === 0 ? (
          <div className="flex h-64 flex-col items-center justify-center gap-2 text-body-color">
            <VscOrganization className="h-10 w-10 stroke-1" />
            <p className="text-sm font-semibold">No se encontraron proveedores</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-stroke bg-gray-light/50 font-bold uppercase tracking-wider text-body-color dark:border-stroke-dark dark:bg-gray-dark/50 dark:text-body-color-dark">
                <tr>
                  <th className="px-6 py-4">Razón Social / Nombre</th>
                  <th className="px-6 py-4">NIT / Identificación Tributaria</th>
                  <th className="px-6 py-4">Tipo</th>
                  <th className="px-6 py-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stroke dark:divide-stroke-dark">
                {proveedoresPaginados.map((prov) => (
                  <tr
                    key={prov.id}
                    className="transition-colors hover:bg-gray-light/30 dark:hover:bg-gray-dark/30"
                  >
                    <td className="px-6 py-4 font-bold text-black dark:text-white">
                      {prov.nombre}
                    </td>
                    <td className="px-6 py-4 font-mono font-semibold text-primary dark:text-white">
                      {prov.nit || 'Sin NIT'}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-wrap gap-1.5">
                        {prov.es_fabricante && <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 font-bold text-emerald-600">Fabricante</span>}
                        {prov.es_comercializador && <span className="rounded-full bg-sky-500/10 px-2 py-0.5 font-bold text-sky-600">Comercializador</span>}
                        {!prov.es_fabricante && !prov.es_comercializador && <span className="text-body-color">—</span>}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => abrirModalEditar(prov)}
                          className="rounded-lg p-1.5 text-amber-500 hover:bg-amber-500/10 transition-colors cursor-pointer"
                          title="Editar Proveedor"
                        >
                          <VscEdit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => modalInfo.open()}
                          className="rounded-lg p-1.5 text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
                          title="Eliminar Proveedor"
                        >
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

      {/* Paginación */}
      {!cargando && <PaginationControl pagination={pagination} totalItems={totalFiltered} />}

      {/* Modales */}
      <ModalCrearEditarProveedor
        isOpen={modalRegistro.isOpen}
        onClose={modalRegistro.close}
        onSubmit={handleCrear}
        formData={datosRegistro}
        setFormData={setDatosRegistro}
        modoEdicion={false}
      />

      <ModalCrearEditarProveedor
        isOpen={modalEdicion.isOpen}
        onClose={modalEdicion.close}
        onSubmit={handleEditar}
        formData={datosEdicion}
        setFormData={setDatosEdicion}
        modoEdicion={true}
        proveedor={modalEdicion.data}
      />

      <InfoModal
        isOpen={modalInfo.isOpen}
        onClose={modalInfo.close}
        title="Acción no permitida"
        message="Por políticas de integridad referencial, los proveedores vinculados a adquisiciones de activos no pueden ser eliminados del sistema."
      />
    </div>
  );
};
