import { CampoBusqueda } from '@/components/ui/CampoBusqueda';
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { EncabezadoPagina } from '../../components/ui/EncabezadoPagina';
import { useLoading } from '../../contexts/LoadingContext';
import { useToast } from '../../contexts/ToastContext';
import { useAuth } from '../../contexts/AuthContext';
import {
  activoService,
  Activo,
  TipoActivo,
  ClasificacionActivo,
  EstadoActivo,
  TipoConstancia,
  getNombreTipoActivo,
  getNombreEstadoActivo,
  getNombreClasificacion,
  CLASIFICACIONES,
  getColorClasificacion,
} from '../../services/activos/activo.service';
import { lugarService, Lugar } from '../../services/activos/lugar.service';
import { marcaService, Marca } from '../../services/activos/marca.service';
import { proveedorService, Proveedor } from '../../services/activos/proveedor.service';
import { uploadService } from '../../services/upload.service';
import { CARPETAS_IMAGEN } from '../../config';
import InfoModal from '../../components/ui/InfoModal';
import { ModalDetalleActivo } from '../../components/activos/modals/ModalDetalleActivo';
import { ModalEditarActivo, EditActivoFormData } from '../../components/activos/modals/ModalEditarActivo';
import { SkeletonTabla } from '../../components/ui/Skeleton';
import {
  VscPackage,
  VscAdd,
  VscEye,
  VscEdit,
  VscTrash,
  VscLocation,
  VscTag,
  VscClose,
} from 'react-icons/vsc';
import { usePaginada } from '../../hooks/usePaginada';

export const ActivosPage: React.FC = () => {
  const { showLoading, hideLoading } = useLoading();
  const toast = useToast();
  const { tienePermiso } = useAuth();
  const puedeRegistrar = tienePermiso('activos_registrar');

  const [activos, setActivos] = useState<Activo[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [filtroTipo, setFiltroTipo] = useState<TipoActivo | ''>('');
  const [filtroClasificacion, setFiltroClasificacion] = useState<ClasificacionActivo | ''>('');
  const [vista, setVista] = useState<'servicio' | 'bajas' | 'transferidos' | 'todos'>('servicio');
  const [error, setError] = useState('');

  const [modalAbierto, setModalAbierto] = useState(false);
  const [activoSeleccionado, setActivoSeleccionado] = useState<Activo | null>(null);
  const [modalInfo, setModalInfo] = useState(false);
  const [imagenFullscreen, setImagenFullscreen] = useState(false);

  // Modo Edición
  const [modoEditar, setModoEditar] = useState(false);
  const [cargandoEdit, setCargandoEdit] = useState(false);
  const [editLugares, setEditLugares] = useState<Lugar[]>([]);
  const [editMarcas, setEditMarcas] = useState<Marca[]>([]);
  const [editProveedores, setEditProveedores] = useState<Proveedor[]>([]);
  const [editFormData, setEditFormData] = useState<EditActivoFormData>({
    nombre: '',
    clasificacion: 'FIJO',
    imagen: '',
    estado: 'DISPONIBLE',
    descripcion: '',
    fecha_adquision: '',
    costo_adquision: '',
    tipo_constancia: '',
    nro_constancia: '',
    lugar_id: '',
    marca_id: '',
    proveedor_id: '',
  });
  const [editImagenPreview, setEditImagenPreview] = useState('');
  const [editSubiendoImagen, setEditSubiendoImagen] = useState(false);
  const [editCamposEquipoTec, setEditCamposEquipoTec] = useState({ modelo: '', procesador: '', memoria: '', capacidad_disco: '' });
  const [editCamposCelular, setEditCamposCelular] = useState({ modelo: '', procesador: '', memoria: '', capacidad_disco: '', imei_1: '', imei_2: '' });
  const [editCamposMotorizado, setEditCamposMotorizado] = useState({ tipo_vehiculo: '', modelo: '', anho: '', motor: '', chasis: '', color: '', placa: '' });
  const [editCamposTerreno, setEditCamposTerreno] = useState({ folio: '', nro_registro: '', area: '', ubicacion: '' });
  const [editCamposContenedor, setEditCamposContenedor] = useState({ tipo_contenedor: '', dimensiones: '', codigo_identificador: '' });
  const [editCamposEquipamientoEstacion, setEditCamposEquipamientoEstacion] = useState({ tipo_equipamiento: '' });
  const [editCamposEquipamientoVehiculo, setEditCamposEquipamientoVehiculo] = useState({ tipo_equipamiento: '' });

  const cargarActivos = async (v: 'servicio' | 'bajas' | 'transferidos' | 'todos' = 'servicio') => {
    setCargando(true);
    try {
      const data = await activoService.getAll({ vista: v });
      setActivos(data || []);
    } catch (err: any) {
      console.error('Error al cargar activos:', err);
      setError(err.message || 'Error al cargar los activos');
      setActivos([]);
    } finally {
      setCargando(false);
    }
  };

  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    document.title = 'Inventario de Activos';
    cargarActivos('servicio');
  }, []);

  const cambiarVista = (v: 'servicio' | 'bajas' | 'transferidos' | 'todos') => {
    setVista(v);
    setBusqueda('');
    setFiltroTipo('');
    cargarActivos(v);
  };

  const verDetalle = async (activo: Activo) => {
    setActivoSeleccionado(activo);
    setModalAbierto(true);
    setModoEditar(false);
    try {
      const completo = await activoService.getById(activo.id);
      setActivoSeleccionado(completo);
    } catch {
      // fallback to partial
    }
  };

  const cerrarModal = () => {
    setModalAbierto(false);
    setActivoSeleccionado(null);
    setImagenFullscreen(false);
    setModoEditar(false);
    setEditImagenPreview('');
  };

  /**
   * Recibe el activo a editar: no se puede leer de `activoSeleccionado` porque, al hacer clic en el lápiz de una fila,
   * ese estado todavía tiene el activo ANTERIOR (React lo actualiza después) y el formulario se llenaba con datos ajenos.
   */
  const iniciarEdicion = async (objetivo: Activo | null) => {
    if (!objetivo) return;
    setActivoSeleccionado(objetivo);
    // Sin restos del activo editado antes: el formulario arranca limpio mientras carga
    setEditFormData((prev) => ({ ...prev, imagen: '' }));
    setEditImagenPreview('');
    setCargandoEdit(true);
    setModoEditar(true);
    try {
      const activo = await activoService.getById(objetivo.id);
      setEditFormData({
        codigo: activo.codigo || '',
        nombre: activo.nombre || '',
        clasificacion: (activo.clasificacion || 'FIJO') as ClasificacionActivo,
        imagen: activo.imagen || '',
        estado: activo.estado || 'DISPONIBLE',
        descripcion: activo.descripcion || '',
        fecha_adquision: activo.fecha_adquision ? String(activo.fecha_adquision).split('T')[0] : '',
        costo_adquision: activo.costo_adquision?.toString() || '',
        tipo_constancia: activo.tipo_constancia || '',
        nro_constancia: activo.nro_constancia || '',
        lugar_id: activo.lugar_id?.toString() || '',
        marca_id: activo.marca_id?.toString() || '',
        proveedor_id: activo.proveedor_id?.toString() || '',
      });
      setEditImagenPreview(activo.imagen || '');

      if (activo.datos_especificos) {
        const d = activo.datos_especificos as any;
        if (activo.tipo_activo === 'EQUIPO_TECNOLOGICO') {
          setEditCamposEquipoTec({ modelo: d.modelo || '', procesador: d.procesador || '', memoria: d.memoria || '', capacidad_disco: d.capacidad_disco || '' });
        } else if (activo.tipo_activo === 'CELULAR') {
          setEditCamposCelular({
            modelo: d.modelo || '',
            procesador: d.procesador || '',
            memoria: d.memoria || '',
            capacidad_disco: d.capacidad_disco || '',
            imei_1: d.imei_1 || '',
            imei_2: d.imei_2 || '',
          });
        } else if (activo.tipo_activo === 'VEHICULO' || activo.tipo_activo === 'MAQUINARIA') {
          setEditCamposMotorizado({ tipo_vehiculo: d.tipo_vehiculo || '', modelo: d.modelo || '', anho: d.anho?.toString() || '', motor: d.motor || '', chasis: d.chasis || '', color: d.color || '', placa: d.placa || '' });
        } else if (activo.tipo_activo === 'TERRENO') {
          setEditCamposTerreno({ folio: d.folio || '', nro_registro: d.nro_registro || '', area: d.area?.toString() || '', ubicacion: d.ubicacion || '' });
        } else if (activo.tipo_activo === 'CONTENEDOR') {
          setEditCamposContenedor({
            tipo_contenedor: d.tipo_contenedor || '',
            dimensiones: d.dimensiones || '',
            codigo_identificador: d.codigo_identificador || '',
          });
        } else if (activo.tipo_activo === 'EQUIPAMIENTO_ESTACION_SERVICIO') {
          setEditCamposEquipamientoEstacion({ tipo_equipamiento: d.tipo_equipamiento || '' });
        } else if (activo.tipo_activo === 'EQUIPAMIENTO_VEHICULO') {
          setEditCamposEquipamientoVehiculo({ tipo_equipamiento: d.tipo_equipamiento || '' });
        }
      }

      if (editLugares.length === 0) {
        const [lug, mar, prov] = await Promise.all([lugarService.getAll(), marcaService.getAll(), proveedorService.getAll()]);
        setEditLugares(lug || []);
        setEditMarcas(mar || []);
        setEditProveedores(prov || []);
      }
    } catch {
      toast.error('Error', 'No se pudo cargar el activo para editar');
      setModoEditar(false);
    } finally {
      setCargandoEdit(false);
    }
  };

  const handleEditImagenChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = input.files?.[0];
    input.value = ''; // permite volver a elegir el mismo archivo si falló
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Archivo inválido', 'Selecciona una imagen válida');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Archivo muy grande', 'La imagen no debe superar 5MB');
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => setEditImagenPreview(reader.result as string);
    reader.readAsDataURL(file);

    setEditSubiendoImagen(true);
    try {
      const { compressImage } = await import('../../utils/image');
      const base64 = await compressImage(file);
      const result = await uploadService.uploadImage(base64, CARPETAS_IMAGEN.ACTIVOS);
      setEditFormData(prev => ({ ...prev, imagen: result.url }));
      toast.success('Imagen subida', 'La imagen se ha subido correctamente');
    } catch (err: any) {
      toast.error('Error al subir', err.message || 'No se pudo subir la imagen');
      setEditImagenPreview('');
    } finally {
      setEditSubiendoImagen(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activoSeleccionado) return;
    if (editSubiendoImagen) {
      toast.error('Espera', 'La imagen aún se está subiendo, por favor espera');
      return;
    }
    showLoading();
    try {
      const tipo = activoSeleccionado.tipo_activo;
      let datos_especificos: any = null;
      if (tipo === 'EQUIPO_TECNOLOGICO') {
        datos_especificos = {
          modelo: editCamposEquipoTec.modelo || null,
          procesador: editCamposEquipoTec.procesador || null,
          memoria: editCamposEquipoTec.memoria || null,
          capacidad_disco: editCamposEquipoTec.capacidad_disco || null,
        };
      } else if (tipo === 'CELULAR') {
        datos_especificos = {
          modelo: editCamposCelular.modelo || null,
          procesador: editCamposCelular.procesador || null,
          memoria: editCamposCelular.memoria || null,
          capacidad_disco: editCamposCelular.capacidad_disco || null,
          imei_1: editCamposCelular.imei_1 || null,
          imei_2: editCamposCelular.imei_2 || null,
        };
      } else if (tipo === 'VEHICULO' || tipo === 'MAQUINARIA') {
        datos_especificos = {
          tipo_vehiculo: editCamposMotorizado.tipo_vehiculo || null,
          modelo: editCamposMotorizado.modelo || null,
          anho: editCamposMotorizado.anho ? parseInt(editCamposMotorizado.anho) : null,
          motor: editCamposMotorizado.motor || null,
          chasis: editCamposMotorizado.chasis || null,
          color: editCamposMotorizado.color || null,
          placa: editCamposMotorizado.placa || null,
        };
      } else if (tipo === 'TERRENO') {
        datos_especificos = {
          folio: editCamposTerreno.folio || null,
          nro_registro: editCamposTerreno.nro_registro || null,
          area: editCamposTerreno.area ? parseFloat(editCamposTerreno.area) : null,
          ubicacion: editCamposTerreno.ubicacion || null,
        };
      } else if (tipo === 'CONTENEDOR') {
        datos_especificos = {
          tipo_contenedor: editCamposContenedor.tipo_contenedor || null,
          dimensiones: editCamposContenedor.dimensiones || null,
          codigo_identificador: editCamposContenedor.codigo_identificador || null,
        };
      } else if (tipo === 'EQUIPAMIENTO_ESTACION_SERVICIO') {
        datos_especificos = {
          tipo_equipamiento: editCamposEquipamientoEstacion.tipo_equipamiento || null,
        };
      } else if (tipo === 'EQUIPAMIENTO_VEHICULO') {
        datos_especificos = {
          tipo_equipamiento: editCamposEquipamientoVehiculo.tipo_equipamiento || null,
        };
      }

      await activoService.update(activoSeleccionado.id, {
        codigo: tipo === 'MAQUINARIA' ? (editFormData.codigo ?? '').trim() : undefined,
        nombre: editFormData.nombre,
        clasificacion: editFormData.clasificacion,
        imagen: editFormData.imagen || undefined,
        estado: (editFormData.estado as EstadoActivo) || undefined,
        descripcion: editFormData.descripcion || undefined,
        fecha_adquision: editFormData.fecha_adquision || undefined,
        costo_adquision: editFormData.costo_adquision ? parseFloat(editFormData.costo_adquision) : undefined,
        tipo_constancia: (editFormData.tipo_constancia as TipoConstancia) || undefined,
        nro_constancia: editFormData.nro_constancia || undefined,
        lugar_id: parseInt(editFormData.lugar_id),
        marca_id: editFormData.marca_id ? parseInt(editFormData.marca_id) : undefined,
        proveedor_id: editFormData.proveedor_id ? parseInt(editFormData.proveedor_id) : undefined,
        datos_especificos,
      });

      hideLoading();
      toast.success('Activo actualizado', 'El activo ha sido actualizado exitosamente');
      setModoEditar(false);
      const actualizado = await activoService.getById(activoSeleccionado.id);
      setActivoSeleccionado(actualizado);
      cargarActivos(vista);
    } catch (err: any) {
      hideLoading();
      toast.error('Error al actualizar', err.message || 'No se pudo actualizar el activo');
    }
  };

  const getColorEstado = (estado: string) => {
    switch (estado) {
      case 'NUEVO': return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400';
      case 'USADO': return 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400';
      case 'DISPONIBLE': return 'bg-teal-100 text-teal-800 dark:bg-teal-500/20 dark:text-teal-300';
      case 'DANADO': return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400';
      case 'DONADO': return 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400';
      case 'VENDIDO': return 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400';
      case 'TRANSFERIR': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const tiposActivos: TipoActivo[] = [
    'EDIFICACION',
    'ELECTRODOMESTICO',
    'EQUIPO_CAMPO',
    'HERRAMIENTA',
    'MUEBLES_OFICINA',
    'MUEBLES_HOGAR',
    'UTENSILIO_EQUIPAMIENTO',
    'EQUIPO_TECNOLOGICO',
    'CELULAR',
    'VEHICULO',
    'MAQUINARIA',
    'TERRENO',
    'CONTENEDOR',
    'EQUIPAMIENTO_ESTACION_SERVICIO',
    'EQUIPAMIENTO_VEHICULO',
  ];

  const activosFiltrados = (activos || []).filter((activo) => {
    const cumpleBusqueda =
      activo.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
      activo.codigo.toLowerCase().includes(busqueda.toLowerCase()) ||
      (activo.placa || '').toLowerCase().includes(busqueda.toLowerCase());
    const cumpleTipo = filtroTipo === '' || activo.tipo_activo === filtroTipo;
    const cumpleClasificacion = filtroClasificacion === '' || activo.clasificacion === filtroClasificacion;
    return cumpleBusqueda && cumpleTipo && cumpleClasificacion;
  });

  const pag = usePaginada(activosFiltrados, 10, 'activos');

  return (
    <div className="space-y-6 font-fruitela">
      <EncabezadoPagina
        icono={VscPackage}
        titulo="Inventario de Activos"
        descripcion="Gestiona el inventario de activos de la empresa"
        regresarA="/admin/panel"
        meta={<>Total registrados: {activosFiltrados.length}</>}
        acciones={puedeRegistrar ?
            <Link
              to="/admin/activos/registrar"
              className="btn btn-md btn-primary"
            >
              <VscAdd className="h-4 w-4" />
              <span>Registrar Nuevo Activo</span>
            </Link>
            : undefined
        }
      />

      {error && (
        <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-xs text-red-600 dark:text-red-400">
          {error}
        </div>
      )}
      <CampoBusqueda tamano="grande" value={busqueda} onChange={setBusqueda} placeholder="Buscar por código, nombre o placa..." />


      {/* Pestañas de Vista */}
      <div className="flex flex-col gap-3 tarjeta p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5 rounded-xl bg-gray-light p-1 dark:bg-gray-dark">
          {[
            { id: 'servicio', label: 'En Servicio' },
            { id: 'transferidos', label: 'Transferidos' },
            { id: 'bajas', label: 'Bajas' },
            { id: 'todos', label: 'Todos' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => cambiarVista(tab.id as any)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                vista === tab.id
                  ? 'bg-white text-primary shadow-sm dark:bg-dark dark:text-white'
                  : 'text-body-color hover:text-black dark:text-body-color-dark dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={filtroTipo}
            onChange={(e) => setFiltroTipo(e.target.value as TipoActivo | '')}
            className="campo campo-sm"
          >
            <option value="">Todos los tipos</option>
            {tiposActivos.map((tipo) => (
              <option key={tipo} value={tipo}>
                {getNombreTipoActivo(tipo)}
              </option>
            ))}
          </select>

          <select
            value={filtroClasificacion}
            onChange={(e) => setFiltroClasificacion(e.target.value as ClasificacionActivo | '')}
            className="campo campo-sm"
          >
            <option value="">Todas las clasificaciones</option>
            {CLASIFICACIONES.map((op) => (
              <option key={op.valor} value={op.valor}>{op.nombre}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Tabla de Activos */}
      <div className="overflow-hidden tarjeta">
        {cargando ? (
          <SkeletonTabla sinMarco filas={8} columnas={7} />
        ) : activosFiltrados.length === 0 ? (
          <div className="flex h-64 flex-col items-center justify-center gap-2 text-body-color">
            <VscPackage className="h-10 w-10 stroke-1" />
            <p className="text-sm font-semibold">No se encontraron activos para los criterios seleccionados</p>
          </div>
        ) : (
          <>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-stroke bg-gray-light/50 font-bold uppercase tracking-wider text-body-color dark:border-stroke-dark dark:bg-gray-dark/50 dark:text-body-color-dark">
                <tr>
                  <th className="px-6 py-4">Código</th>
                  <th className="px-6 py-4">Nombre</th>
                  {filtroTipo === 'VEHICULO' && <th className="px-6 py-4">Placa</th>}
                  <th className="px-6 py-4">Tipo</th>
                  <th className="px-6 py-4">Clasificación</th>
                  <th className="px-6 py-4">Ubicación</th>
                  <th className="px-6 py-4">Marca</th>
                  <th className="px-6 py-4">Estado</th>
                  <th className="px-6 py-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stroke dark:divide-stroke-dark">
                {pag.visibles.map((activo) => (
                  <tr
                    key={activo.id}
                    className="transition-colors hover:bg-gray-light/30 dark:hover:bg-gray-dark/30"
                  >
                    <td className="px-6 py-4 font-mono font-bold text-primary dark:text-white">
                      {activo.codigo}
                    </td>
                    <td className="px-6 py-4 font-semibold text-black dark:text-white">
                      {activo.nombre}
                      {filtroTipo !== 'VEHICULO' && activo.placa && (
                        <span className="ml-2 whitespace-nowrap rounded border border-black/15 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-body-color dark:border-white/20 dark:text-body-color-dark">
                          {activo.placa}
                        </span>
                      )}
                    </td>
                    {filtroTipo === 'VEHICULO' && (
                      <td className="px-6 py-4">
                        {activo.placa ? (
                          <span className="whitespace-nowrap rounded-md border border-black/15 bg-white px-2 py-0.5 font-mono text-xs font-bold uppercase tracking-wider text-black dark:border-white/20 dark:bg-white/10 dark:text-white">
                            {activo.placa}
                          </span>
                        ) : (
                          <span className="text-body-color/50 dark:text-body-color-dark/50">—</span>
                        )}
                      </td>
                    )}
                    <td className="px-6 py-4">
                      <span className="rounded-md bg-primary/10 px-2 py-0.5 text-[11px] font-bold text-primary dark:bg-primary/20 dark:text-white">
                        {getNombreTipoActivo(activo.tipo_activo)}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold border ${getColorClasificacion(activo.clasificacion)}`}>
                        {getNombreClasificacion(activo.clasificacion)}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-body-color dark:text-body-color-dark">
                      <div className="flex items-center gap-1.5">
                        <VscLocation className="h-3.5 w-3.5 text-primary" />
                        <span>{activo.lugar_nombre || 'Sin asignar'}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-body-color dark:text-body-color-dark">
                      <div className="flex items-center gap-1.5">
                        <VscTag className="h-3.5 w-3.5" />
                        <span>{activo.marca_nombre || 'N/A'}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center rounded-xl px-2.5 py-0.5 text-[11px] font-bold ${getColorEstado(activo.estado || '')}`}>
                        {getNombreEstadoActivo(activo.estado || '')}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => verDetalle(activo)}
                          className="rounded-lg p-1.5 text-primary hover:bg-primary/10 transition-colors cursor-pointer"
                          title="Ver Detalle"
                        >
                          <VscEye className="h-4 w-4" />
                        </button>
                        {puedeRegistrar && <button
                          onClick={() => iniciarEdicion(activo)}
                          className="rounded-lg p-1.5 text-amber-500 hover:bg-amber-500/10 transition-colors cursor-pointer"
                          title="Editar Activo"
                        >
                          <VscEdit className="h-4 w-4" />
                        </button>}
                        {puedeRegistrar && <button
                          onClick={() => setModalInfo(true)}
                          className="rounded-lg p-1.5 text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
                          title="Eliminar Activo"
                        >
                          <VscTrash className="h-4 w-4" />
                        </button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {pag.pie}
          </>
        )}
      </div>

      {/* Modal Detalle Activo */}
      <ModalDetalleActivo
        isOpen={modalAbierto && !modoEditar}
        onClose={cerrarModal}
        activo={activoSeleccionado}
        onEditar={puedeRegistrar ? () => iniciarEdicion(activoSeleccionado) : undefined}
        onVerImagenFullscreen={() => setImagenFullscreen(true)}
      />

      {/* Modal Editar Activo */}
      <ModalEditarActivo
        isOpen={modoEditar}
        activo={activoSeleccionado}
        cargando={cargandoEdit}
        formData={editFormData}
        setFormData={setEditFormData}
        lugares={editLugares}
        marcas={editMarcas}
        proveedores={editProveedores}
        imagenPreview={editImagenPreview}
        setImagenPreview={setEditImagenPreview}
        subiendoImagen={editSubiendoImagen}
        onImagenChange={handleEditImagenChange}
        camposEquipoTec={editCamposEquipoTec}
        setCamposEquipoTec={setEditCamposEquipoTec}
        camposCelular={editCamposCelular}
        setCamposCelular={setEditCamposCelular}
        camposMotorizado={editCamposMotorizado}
        setCamposMotorizado={setEditCamposMotorizado}
        camposTerreno={editCamposTerreno}
        setCamposTerreno={setEditCamposTerreno}
        camposContenedor={editCamposContenedor}
        setCamposContenedor={setEditCamposContenedor}
        camposEquipamientoEstacion={editCamposEquipamientoEstacion}
        setCamposEquipamientoEstacion={setEditCamposEquipamientoEstacion}
        camposEquipamientoVehiculo={editCamposEquipamientoVehiculo}
        setCamposEquipamientoVehiculo={setEditCamposEquipamientoVehiculo}
        onSubmit={handleEditSubmit}
        onClose={cerrarModal}
      />

      {/* Modal Info Eliminación */}
      <InfoModal
        isOpen={modalInfo}
        onClose={() => setModalInfo(false)}
        title="Acción no permitida"
        message="Por políticas de auditoría interna y trazabilidad contable, los activos registrados no pueden ser eliminados permanentemente del sistema. Si un activo ya no está operativo, por favor utiliza el módulo de Movimientos para darlo de baja."
      />

      {/* Modal Imagen Pantalla Completa */}
      {imagenFullscreen && activoSeleccionado?.imagen && (
        <div
          className="fixed inset-0 z-[999999] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-scaleIn"
          onClick={() => setImagenFullscreen(false)}
        >
          <div className="relative max-w-4xl max-h-[90vh] flex flex-col items-center">
            <button
              onClick={() => setImagenFullscreen(false)}
              className="absolute -top-10 right-0 text-white hover:text-gray-300 transition-colors p-2 cursor-pointer"
            >
              <VscClose className="w-6 h-6" />
            </button>
            <img
              src={activoSeleccionado.imagen}
              alt={activoSeleccionado.nombre}
              className="max-h-[85vh] max-w-full rounded-2xl object-contain shadow-2xl"
            />
          </div>
        </div>
      )}
    </div>
  );
};
