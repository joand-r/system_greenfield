import React, { useState, useEffect } from 'react';
import { EncabezadoPagina } from '../../components/ui/EncabezadoPagina';
import { useLoading } from '../../contexts/LoadingContext';
import { useToast } from '../../contexts/ToastContext';
import { proveedorService, Proveedor } from '../../services/activos/proveedor.service';
import InfoModal from '../../components/ui/InfoModal';
import { ModalCrearEditarProveedor, DatosProveedor } from '../../components/activos/modals/ModalCrearEditarProveedor';
import { useModalState } from '../../hooks';
import { TablaDatos, BotonFila, EstadoPill } from '../../components/ui/TablaDatos';
import { VscOrganization, VscAdd, VscEdit, VscTrash } from 'react-icons/vsc';
import { Boton } from '../../components/ui/Boton';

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
        meta={<>Total proveedores: {proveedores.length}</>}
        acciones={
            <Boton
              onClick={() => modalRegistro.open()}
            >
              <VscAdd className="h-4 w-4" />
              <span>Nuevo Proveedor</span>
            </Boton>
        }
      />

      {error && (
        <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-xs text-red-600 dark:text-red-400">
          {error}
        </div>
      )}

      <TablaDatos
        filas={proveedores}
        cargando={cargando}
        clave={(pr) => pr.id}
        busqueda={(pr) => `${pr.nombre} ${pr.nit ?? ''}`}
        placeholder="Buscar por razón social o NIT..."
        iconoVacio={VscOrganization}
        vacio="No se encontraron proveedores"
        nombre="proveedores"
        colorFila={(pr) => (pr.es_fabricante ? 'ok' : pr.es_comercializador ? 'info' : 'neutro')}
        columnas={[
          { titulo: 'Razón Social / Nombre', render: (pr) => <span className="font-bold">{pr.nombre}</span> },
          { titulo: 'NIT / Identificación Tributaria', render: (pr) => <span className="font-mono font-semibold text-primary dark:text-white">{pr.nit || 'Sin NIT'}</span> },
          {
            titulo: 'Tipo',
            render: (pr) => (
              <div className="flex flex-wrap justify-end gap-1.5 md:justify-start">
                {pr.es_fabricante && <EstadoPill tono="ok">Fabricante</EstadoPill>}
                {pr.es_comercializador && <EstadoPill tono="info">Comercializador</EstadoPill>}
                {!pr.es_fabricante && !pr.es_comercializador && <span className="text-body-color">—</span>}
              </div>
            ),
          },
        ]}
        acciones={(pr) => (
          <>
            <BotonFila icono={VscEdit} titulo="Editar Proveedor" tono="aviso" onClick={() => abrirModalEditar(pr)} />
            <BotonFila icono={VscTrash} titulo="Eliminar Proveedor" tono="peligro" onClick={() => modalInfo.open()} />
          </>
        )}
      />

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
