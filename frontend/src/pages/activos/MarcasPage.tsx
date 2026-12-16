import React, { useState, useEffect } from 'react';
import { EncabezadoPagina } from '../../components/ui/EncabezadoPagina';
import { useLoading } from '../../contexts/LoadingContext';
import { useToast } from '../../contexts/ToastContext';
import { marcaService, Marca } from '../../services/activos/marca.service';
import InfoModal from '../../components/ui/InfoModal';
import { ModalCrearEditarMarca } from '../../components/activos/modals/ModalCrearEditarMarca';
import { useModalState } from '../../hooks';
import { TablaDatos, BotonFila } from '../../components/ui/TablaDatos';
import { VscTag, VscAdd, VscEdit, VscTrash } from 'react-icons/vsc';
import { Boton } from '../../components/ui/Boton';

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
        meta={<>Total marcas: {marcas.length}</>}
        acciones={
            <Boton
              onClick={() => modalRegistro.open()}
            >
              <VscAdd className="h-4 w-4" />
              <span>Nueva Marca</span>
            </Boton>
        }
      />

      {error && (
        <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-xs text-red-600 dark:text-red-400">
          {error}
        </div>
      )}

      <TablaDatos
        filas={marcas}
        cargando={cargando}
        clave={(m) => m.id}
        busqueda={(m) => `${m.nombre} ${m.descripcion ?? ''}`}
        placeholder="Buscar marca o fabricante..."
        iconoVacio={VscTag}
        vacio="No se encontraron marcas"
        nombre="marcas"
        columnas={[
          { titulo: 'Nombre de la Marca', render: (m) => <span className="font-bold text-primary dark:text-white">{m.nombre}</span> },
          { titulo: 'Descripción', render: (m) => <span className="text-body-color dark:text-body-color-dark">{m.descripcion || 'Sin descripción'}</span> },
        ]}
        acciones={(m) => (
          <>
            <BotonFila icono={VscEdit} titulo="Editar Marca" tono="aviso" onClick={() => abrirModalEditar(m)} />
            <BotonFila icono={VscTrash} titulo="Eliminar Marca" tono="peligro" onClick={() => modalInfo.open()} />
          </>
        )}
      />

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
