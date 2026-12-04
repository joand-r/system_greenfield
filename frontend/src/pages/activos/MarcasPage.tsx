import { CampoBusqueda } from '@/components/ui/CampoBusqueda';
import React, { useState, useEffect } from 'react';
import { EncabezadoPagina } from '../../components/ui/EncabezadoPagina';
import { useLoading } from '../../contexts/LoadingContext';
import { useToast } from '../../contexts/ToastContext';
import { marcaService, Marca } from '../../services/activos/marca.service';
import InfoModal from '../../components/ui/InfoModal';
import { ModalCrearEditarMarca } from '../../components/activos/modals/ModalCrearEditarMarca';
import { useModalState, useDataTable } from '../../hooks';
import { PaginationControl } from '../../components/ui/PaginationControl';
import { VscTag, VscAdd, VscEdit, VscTrash } from 'react-icons/vsc';
import { SkeletonTabla } from '../../components/ui/Skeleton';

export const MarcasPage: React.FC = () => {
  const { showLoading, hideLoading } = useLoading();
  const toast = useToast();

  const [marcas, setMarcas] = useState<Marca[]>([]);
  const [error, setError] = useState('');

  // Modales gestionados con useModalState
  const modalEdicion = useModalState<Marca>();
  const modalRegistro = useModalState();
  const modalInfo = useModalState();

  // Estados de formulario
  const [datosEdicion, setDatosEdicion] = useState({
    nombre: '',
    descripcion: '',
  });

  const [datosRegistro, setDatosRegistro] = useState({
    nombre: '',
    descripcion: '',
  });

  const {
    searchTerm: busqueda,
    setSearchTerm: setBusqueda,
    paginatedData: marcasPaginadas,
    totalFiltered,
    pagination,
  } = useDataTable<Marca>({
    data: marcas,
    searchFields: ['nombre', 'descripcion'],
    pageSize: 10,
  });

  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    document.title = 'Lista de Marcas';
    cargarMarcas();
  }, []);

  const cargarMarcas = async () => {
    setCargando(true);
    try {
      const data = await marcaService.getAll();
      setMarcas(data || []);
    } catch (err: any) {
      console.error('Error al cargar marcas:', err);
      setError(err.message || 'Error al cargar las marcas');
      setMarcas([]);
    } finally {
      setCargando(false);
    }
  };

  const abrirModalEditar = (marca: Marca) => {
    setDatosEdicion({
      nombre: marca.nombre,
      descripcion: marca.descripcion || '',
    });
    modalEdicion.open(marca);
  };

  const handleCrear = async (e: React.FormEvent) => {
    e.preventDefault();
    showLoading();
    try {
      await marcaService.create({
        nombre: datosRegistro.nombre,
        descripcion: datosRegistro.descripcion || undefined,
      });

      toast.success('Marca creada', 'La marca se ha creado correctamente');
      modalRegistro.close();
      setDatosRegistro({ nombre: '', descripcion: '' });
      cargarMarcas();
    } catch (err: any) {
      toast.error('Error al crear', err.message || 'No se pudo crear la marca');
    } finally {
      hideLoading();
    }
  };

  const handleEditar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalEdicion.data) return;

    showLoading();
    try {
      await marcaService.update(modalEdicion.data.id, {
        nombre: datosEdicion.nombre,
        descripcion: datosEdicion.descripcion || undefined,
      });

      toast.success('Marca actualizada', 'La marca se ha actualizado correctamente');
      modalEdicion.close();
      cargarMarcas();
    } catch (err: any) {
      toast.error('Error al actualizar', err.message || 'No se pudo actualizar la marca');
    } finally {
      hideLoading();
    }
  };

  return (
    <div className="space-y-6 font-fruitela">
      <EncabezadoPagina
        icono={VscTag}
        titulo="Marcas y Fabricantes"
        descripcion="Catálogo de marcas registradas asociadas al equipamiento corporativo"
        regresarA="/admin/panel"
        meta={<>Total marcas: {totalFiltered}</>}
        acciones={
            <button
              onClick={() => modalRegistro.open()}
              className="btn btn-md btn-primary"
            >
              <VscAdd className="h-4 w-4" />
              <span>Nueva Marca</span>
            </button>
        }
      />

      {error && (
        <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-xs text-red-600 dark:text-red-400">
          {error}
        </div>
      )}

      {/* Buscador */}
      <CampoBusqueda tamano="grande" value={busqueda} onChange={setBusqueda} placeholder="Buscar marca o fabricante..." />

      {/* Tabla de Marcas */}
      <div className="overflow-hidden tarjeta">
        {cargando ? (
          <SkeletonTabla sinMarco filas={8} columnas={4} />
        ) : marcasPaginadas.length === 0 ? (
          <div className="flex h-64 flex-col items-center justify-center gap-2 text-body-color">
            <VscTag className="h-10 w-10 stroke-1" />
            <p className="text-sm font-semibold">No se encontraron marcas</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-stroke bg-gray-light/50 font-bold uppercase tracking-wider text-body-color dark:border-stroke-dark dark:bg-gray-dark/50 dark:text-body-color-dark">
                <tr>
                  <th className="px-6 py-4">Nombre de la Marca</th>
                  <th className="px-6 py-4">Descripción</th>
                  <th className="px-6 py-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stroke dark:divide-stroke-dark">
                {marcasPaginadas.map((marca) => (
                  <tr
                    key={marca.id}
                    className="transition-colors hover:bg-gray-light/30 dark:hover:bg-gray-dark/30"
                  >
                    <td className="px-6 py-4 font-bold text-primary dark:text-white">
                      {marca.nombre}
                    </td>
                    <td className="px-6 py-4 text-body-color dark:text-body-color-dark">
                      {marca.descripcion || 'Sin descripción'}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => abrirModalEditar(marca)}
                          className="rounded-lg p-1.5 text-amber-500 hover:bg-amber-500/10 transition-colors cursor-pointer"
                          title="Editar Marca"
                        >
                          <VscEdit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => modalInfo.open()}
                          className="rounded-lg p-1.5 text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
                          title="Eliminar Marca"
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
      <ModalCrearEditarMarca
        isOpen={modalRegistro.isOpen}
        onClose={modalRegistro.close}
        onSubmit={handleCrear}
        formData={datosRegistro}
        setFormData={setDatosRegistro}
        modoEdicion={false}
      />

      <ModalCrearEditarMarca
        isOpen={modalEdicion.isOpen}
        onClose={modalEdicion.close}
        onSubmit={handleEditar}
        formData={datosEdicion}
        setFormData={setDatosEdicion}
        modoEdicion={true}
        marca={modalEdicion.data}
      />

      <InfoModal
        isOpen={modalInfo.isOpen}
        onClose={modalInfo.close}
        title="Acción no permitida"
        message="Por políticas de integridad referencial, las marcas asociadas a activos existentes no pueden ser eliminadas del sistema."
      />
    </div>
  );
};
