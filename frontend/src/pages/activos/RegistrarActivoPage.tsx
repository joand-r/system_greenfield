import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { VscAdd } from 'react-icons/vsc';
import { EncabezadoPagina } from '@/components/ui/EncabezadoPagina';
import { useLoading } from '../../contexts/LoadingContext';
import { useToast } from '../../contexts/ToastContext';
import {
  activoService,
  TipoActivo,
  ClasificacionActivo,
  EstadoActivo,
  TipoConstancia,
} from '../../services/activos/activo.service';
import { lugarService, Lugar } from '../../services/activos/lugar.service';
import { marcaService, Marca } from '../../services/activos/marca.service';
import { proveedorService, Proveedor } from '../../services/activos/proveedor.service';
import { uploadService } from '../../services/upload.service';
import { CARPETAS_IMAGEN } from '../../config';
import { SkeletonFormulario } from '../../components/ui/Skeleton';
import {
  TipoClasificacionSection,
  InformacionBasicaSection,
  CamposEspecificosSection,
} from '../../components/activos';
import { Boton } from '../../components/ui/Boton';

export const RegistrarActivoPage: React.FC = () => {
  const navigate = useNavigate();
  const { showLoading, hideLoading } = useLoading();
  const toast = useToast();

  useEffect(() => {
    document.title = 'Registro de Activo';
    cargarDatosSelects();
  }, []);

  const [lugares, setLugares] = useState<Lugar[]>([]);
  const [marcas, setMarcas] = useState<Marca[]>([]);
  const [proveedores, setProveedores] = useState<Proveedor[]>([]);

  const [codigoProximo, setCodigoProximo] = useState<string>('');
  const [cargandoCodigo, setCargandoCodigo] = useState(false);
  // Solo la primera carga de catálogos muestra skeleton (las recargas tras crear un catálogo no deben ocultar el formulario)
  const [cargando, setCargando] = useState(true);

  const [tipoActivo, setTipoActivo] = useState<TipoActivo | ''>('');
  const [clasificacion, setClasificacion] = useState<ClasificacionActivo>('FIJO');
  const [formData, setFormData] = useState({
    codigo: '',
    nombre: '',
    serie: '',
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

  const [imagenPreview, setImagenPreview] = useState<string>('');
  const [subiendoImagen, setSubiendoImagen] = useState(false);
  const enviandoRef = useRef(false);

  const [camposEquipoTecnologico, setCamposEquipoTecnologico] = useState({
    modelo: '',
    procesador: '',
    memoria: '',
    capacidad_disco: '',
  });

  const [camposCelular, setCamposCelular] = useState({
    modelo: '',
    procesador: '',
    memoria: '',
    capacidad_disco: '',
    imei_1: '',
    imei_2: '',
  });

  const [camposMotorizado, setCamposMotorizado] = useState({
    tipo_vehiculo: '',
    modelo: '',
    anho: '',
    motor: '',
    chasis: '',
    color: '',
    placa: '',
  });

  const [camposTerreno, setCamposTerreno] = useState({
    folio: '',
    nro_registro: '',
    area: '',
    ubicacion: '',
  });

  const [camposContenedor, setCamposContenedor] = useState({
    tipo_contenedor: '',
    dimensiones: '',
    codigo_identificador: '',
  });

  const [camposEquipamientoEstacion, setCamposEquipamientoEstacion] = useState({
    tipo_equipamiento: '',
  });

  const [camposEquipamientoVehiculo, setCamposEquipamientoVehiculo] = useState({
    tipo_equipamiento: '',
  });

  const cargarDatosSelects = async () => {
    try {
      const [lugaresData, marcasData, proveedoresData] = await Promise.all([
        lugarService.getAll(),
        marcaService.getAll(),
        proveedorService.getAll(),
      ]);
      setLugares(lugaresData || []);
      setMarcas(marcasData || []);
      setProveedores(proveedoresData || []);
    } catch (error: any) {
      console.error('Error al cargar datos:', error);
      toast.error('Error al cargar', 'No se pudieron cargar los datos necesarios');
      setLugares([]);
      setMarcas([]);
      setProveedores([]);
    } finally {
      setCargando(false);
    }
  };

  const cargarCodigoProximo = async (lugarId: string) => {
    // Solo pedimos el código si el id del lugar es un entero válido
    if (!lugarId || !Number.isInteger(Number(lugarId))) {
      setCodigoProximo('');
      return;
    }

    setCargandoCodigo(true);
    try {
      const codigo = await activoService.getProximoCodigo(parseInt(lugarId));
      setCodigoProximo(codigo);
    } catch (error: any) {
      console.error('Error al cargar código próximo:', error);
      setCodigoProximo('');
    } finally {
      setCargandoCodigo(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    if (name === 'lugar_id') {
      cargarCodigoProximo(value);
    }
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleTipoChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const nuevoTipo = e.target.value as TipoActivo | '';
    setTipoActivo(nuevoTipo);

    if (nuevoTipo === 'TERRENO') {
      setFormData((prev) => ({
        ...prev,
        marca_id: '',
        proveedor_id: '',
      }));
    }
  };

  const handleImagenChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = input.files?.[0];
    input.value = ''; // permite volver a elegir el mismo archivo si falló
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Archivo inválido', 'Por favor selecciona una imagen válida');
      return;
    }

    const { compressImage, MAX_MB_ORIGINAL } = await import('../../utils/image');
    if (file.size > MAX_MB_ORIGINAL * 1024 * 1024) {
      toast.error('Archivo muy grande', `La imagen no debe superar los ${MAX_MB_ORIGINAL} MB`);
      return;
    }

    setSubiendoImagen(true);
    try {
      const base64 = await compressImage(file); // se reduce en el navegador (máx. 4 MB) antes de subir
      setImagenPreview(base64);
      const result = await uploadService.uploadImage(base64, CARPETAS_IMAGEN.ACTIVOS);

      setFormData((prev) => ({
        ...prev,
        imagen: result.url,
      }));

      toast.success('Imagen subida', 'La imagen se ha subido correctamente');
    } catch (error: any) {
      console.error('Error al subir imagen:', error);
      toast.error('Error al subir', error.message || 'No se pudo subir la imagen');
      setImagenPreview('');
    } finally {
      setSubiendoImagen(false);
    }
  };

  const eliminarImagen = () => {
    setImagenPreview('');
    setFormData((prev) => ({
      ...prev,
      imagen: '',
    }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!tipoActivo) {
      toast.error('Campo requerido', 'Debe seleccionar un tipo de activo');
      return;
    }

    if (tipoActivo === 'MAQUINARIA' && !formData.codigo.trim()) {
      toast.error('Campo requerido', 'Escribe el código del equipo');
      return;
    }

    if (subiendoImagen) {
      toast.error('Espera', 'La imagen aún se está subiendo, por favor espera');
      return;
    }

    if (enviandoRef.current) return; // evita registrar dos veces con doble clic / Enter
    enviandoRef.current = true;
    showLoading();

    try {
      let datos_especificos: any = null;

      if (tipoActivo === 'EQUIPO_TECNOLOGICO') {
        datos_especificos = {
          modelo: camposEquipoTecnologico.modelo || null,
          procesador: camposEquipoTecnologico.procesador || null,
          memoria: camposEquipoTecnologico.memoria || null,
          capacidad_disco: camposEquipoTecnologico.capacidad_disco || null,
        };
      } else if (tipoActivo === 'CELULAR') {
        datos_especificos = {
          modelo: camposCelular.modelo || null,
          procesador: camposCelular.procesador || null,
          memoria: camposCelular.memoria || null,
          capacidad_disco: camposCelular.capacidad_disco || null,
          imei_1: camposCelular.imei_1 || null,
          imei_2: camposCelular.imei_2 || null,
        };
      } else if (tipoActivo === 'VEHICULO' || tipoActivo === 'MAQUINARIA') {
        datos_especificos = {
          tipo_vehiculo: camposMotorizado.tipo_vehiculo || null,
          modelo: camposMotorizado.modelo || null,
          anho: camposMotorizado.anho ? parseInt(camposMotorizado.anho) : null,
          motor: camposMotorizado.motor || null,
          chasis: camposMotorizado.chasis || null,
          color: camposMotorizado.color || null,
          placa: camposMotorizado.placa || null,
        };
      } else if (tipoActivo === 'TERRENO') {
        datos_especificos = {
          folio: camposTerreno.folio || null,
          nro_registro: camposTerreno.nro_registro || null,
          area: camposTerreno.area ? parseFloat(camposTerreno.area) : null,
          ubicacion: camposTerreno.ubicacion || null,
        };
      } else if (tipoActivo === 'CONTENEDOR') {
        datos_especificos = {
          tipo_contenedor: camposContenedor.tipo_contenedor || null,
          dimensiones: camposContenedor.dimensiones || null,
          codigo_identificador: camposContenedor.codigo_identificador || null,
        };
      } else if (tipoActivo === 'EQUIPAMIENTO_ESTACION_SERVICIO') {
        datos_especificos = {
          tipo_equipamiento: camposEquipamientoEstacion.tipo_equipamiento || null,
        };
      } else if (tipoActivo === 'EQUIPAMIENTO_VEHICULO') {
        datos_especificos = {
          tipo_equipamiento: camposEquipamientoVehiculo.tipo_equipamiento || null,
        };
      }

      const datosCreacion = {
        nombre: formData.nombre,
        tipo_activo: tipoActivo,
        clasificacion,
        codigo: tipoActivo === 'MAQUINARIA' ? formData.codigo.trim() : undefined,
        serie: formData.serie || undefined,
        imagen: formData.imagen || undefined,
        estado: formData.estado as EstadoActivo,
        descripcion: formData.descripcion || undefined,
        fecha_adquision: formData.fecha_adquision || undefined,
        costo_adquision: formData.costo_adquision ? parseFloat(formData.costo_adquision) : undefined,
        tipo_constancia: (formData.tipo_constancia as TipoConstancia) || undefined,
        nro_constancia: formData.nro_constancia || undefined,
        lugar_id: parseInt(formData.lugar_id),
        marca_id: formData.marca_id ? parseInt(formData.marca_id) : undefined,
        proveedor_id: formData.proveedor_id ? parseInt(formData.proveedor_id) : undefined,
        datos_especificos,
      };

      const resultado = await activoService.create(datosCreacion);

      hideLoading();
      toast.success(
        'Activo registrado',
        `El activo ha sido registrado exitosamente con el código: ${resultado.codigo}`
      );

      navigate('/admin/activos');
    } catch (error: any) {
      hideLoading();
      enviandoRef.current = false;
      console.error('Error al registrar activo:', error);
      toast.error('Error al registrar', error.message || 'No se pudo registrar el activo');
    }
  };

  return (
    <div className="space-y-6 font-fruitela">
      <EncabezadoPagina icono={VscAdd} titulo="Registrar Nuevo Activo" descripcion="Ingresa los datos del nuevo activo que formará parte del inventario institucional" regresarA="/admin/activos" />

      <div className="tarjeta p-6">
        {cargando ? (
          <SkeletonFormulario campos={8} />
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            <TipoClasificacionSection
              tipoActivo={tipoActivo}
              clasificacion={clasificacion}
              onTipoChange={handleTipoChange}
              onClasificacionChange={setClasificacion}
            />

            <InformacionBasicaSection
              formData={formData}
              onChange={handleChange}
              onLugarChange={(id) => {
                cargarCodigoProximo(id);
                setFormData((prev) => ({ ...prev, lugar_id: id }));
              }}
              onMarcaChange={(id) => setFormData((prev) => ({ ...prev, marca_id: id }))}
              onProveedorChange={(id) => setFormData((prev) => ({ ...prev, proveedor_id: id }))}
              onReloadSelects={cargarDatosSelects}
              mostrarMarcaProveedor={tipoActivo !== 'TERRENO'}
              lugares={lugares}
              marcas={marcas}
              proveedores={proveedores}
              codigoManual={tipoActivo === 'MAQUINARIA'}
              codigoProximo={codigoProximo}
              cargandoCodigo={cargandoCodigo}
              imagenPreview={imagenPreview}
              subiendoImagen={subiendoImagen}
              onImagenChange={handleImagenChange}
              onEliminarImagen={eliminarImagen}
            />

            {tipoActivo && (
              <CamposEspecificosSection
                tipoActivo={tipoActivo}
                camposEquipoTecnologico={camposEquipoTecnologico}
                setCamposEquipoTecnologico={setCamposEquipoTecnologico}
                camposCelular={camposCelular}
                setCamposCelular={setCamposCelular}
                camposMotorizado={camposMotorizado}
                setCamposMotorizado={setCamposMotorizado}
                camposTerreno={camposTerreno}
                setCamposTerreno={setCamposTerreno}
                camposContenedor={camposContenedor}
                setCamposContenedor={setCamposContenedor}
                camposEquipamientoEstacion={camposEquipamientoEstacion}
                setCamposEquipamientoEstacion={setCamposEquipamientoEstacion}
                camposEquipamientoVehiculo={camposEquipamientoVehiculo}
                setCamposEquipamientoVehiculo={setCamposEquipamientoVehiculo}
              />
            )}

            <div className="flex justify-end gap-3 border-t border-stroke pt-4 dark:border-stroke-dark">
              <Boton
                type="button"
                onClick={() => navigate('/admin/activos')}
                variante="secondary"
              >
                Cancelar
              </Boton>
              <Boton
                type="submit"
                cargando={subiendoImagen}
              >
                Guardar Activo
              </Boton>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
