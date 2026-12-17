import { compressImage } from '../../utils/image';
import { archivoABase64, esImagenPermitida, esPdfArchivo, MAX_PDF_MB } from '../../utils/archivo';
import api from '../api';
import { uploadService } from '../upload.service';
import { CARPETAS_IMAGEN, MODO_DEMO } from '../../config';
import { servidorDemo } from '../../mocks/vehiculos.demo';
import { contarAbiertas } from '../../mocks/solicitudes.demo';
import type {
  ActividadDetalle, ActividadResumen, CerrarActividad, CrearBaja, CrearIncidencia, CrearEntrega, CrearMantenimiento, CrearPrestamo, CrearRevision, CrearSiniestro, 
  Id, OpcionesFormulario, TipoActividad, ValidarMantenimiento, VehiculoControl,
} from '../../components/vehiculos/types';

/**
 * Servicio de Control Vehicular.
 * Con MODO_DEMO (config/env.ts) usa los datos de prueba en memoria (mocks/vehiculos.demo.ts).
 */
export { MODO_DEMO };

const dato = <T,>(r: any): T => (r?.data?.data !== undefined ? r.data.data : r.data) as T;

/** Lee una foto o un PDF y devuelve su URL. En demo usa la vista previa local; en real lo sube al servidor. */
const subirFoto = async (archivo: File, carpeta: string = CARPETAS_IMAGEN.ACTIVIDAD_VEHICULAR): Promise<string> => {
  if (esPdfArchivo(archivo)) {
    if (archivo.size > MAX_PDF_MB * 1024 * 1024) throw new Error(`El PDF pesa más de ${MAX_PDF_MB} MB. Comprímelo o sube uno más liviano.`);
    const pdf = await archivoABase64(archivo);
    if (MODO_DEMO) return pdf;
    const r = await uploadService.uploadDocumento(pdf, carpeta);
    return r.secure_url || r.url;
  }
  if (!esImagenPermitida(archivo)) throw new Error('Solo se aceptan archivos JPG, PNG o PDF.');
  // Se reduce en el navegador (máx. 1000 px, JPEG): una foto de celular de 5 MB sube como ~150 KB
  const base64 = await compressImage(archivo, 1000, 1000, 0.75);
  if (MODO_DEMO) return base64;
  const r = await uploadService.uploadImage(base64, carpeta);
  return r.secure_url || r.url;
};

export const vehiculoService = {
  buscarVehiculos: async (q = ''): Promise<VehiculoControl[]> =>
    MODO_DEMO ? (await servidorDemo.buscarVehiculos(q)).map((v) => ({ ...v, solicitudes_abiertas: contarAbiertas(v.id) })) : dato(await api.get('/control-vehicular/vehiculos', { params: { q } })),

  obtenerVehiculo: async (id: Id): Promise<VehiculoControl> =>
    MODO_DEMO ? { ...(await servidorDemo.obtenerVehiculo(id)), solicitudes_abiertas: contarAbiertas(id) } : dato(await api.get(`/control-vehicular/vehiculos/${id}`)),

  opciones: async (): Promise<OpcionesFormulario> =>
    MODO_DEMO ? servidorDemo.opciones() : dato(await api.get('/control-vehicular/opciones')),

  listarActividades: async (f: { activo_id?: Id; tipo?: TipoActividad; estado?: string; limite?: number } = {}): Promise<ActividadResumen[]> =>
    MODO_DEMO ? servidorDemo.listarActividades(f) : dato(await api.get('/control-vehicular/actividades', { params: f })),

  obtenerActividad: async (id: Id): Promise<ActividadDetalle> =>
    MODO_DEMO ? servidorDemo.obtenerActividad(id) : dato(await api.get(`/control-vehicular/actividades/${id}`)),

  crearPrestamo: async (d: CrearPrestamo): Promise<ActividadDetalle> =>
    MODO_DEMO ? servidorDemo.crearPrestamo(d) : dato(await api.post('/control-vehicular/prestamos', d)),

  /** Sube la foto o PDF del acta de entrega ya firmada */
  subirActaFirmada: async (id: Id, url: string): Promise<ActividadDetalle> =>
    MODO_DEMO ? servidorDemo.subirActaFirmada(id, url) : dato(await api.put(`/control-vehicular/entregas/${id}/acta-firmada`, { url })),

  /** Acta de entrega: asigna el vehículo a una persona */
  crearEntrega: async (d: CrearEntrega): Promise<ActividadDetalle> =>
    MODO_DEMO ? servidorDemo.crearEntrega(d) : dato(await api.post('/control-vehicular/entregas', d)),

  /** Baja: devuelve el vehículo y termina la asignación */
  crearBaja: async (d: CrearBaja): Promise<ActividadDetalle> =>
    MODO_DEMO ? servidorDemo.crearBaja(d) : dato(await api.post('/control-vehicular/bajas', d)),

  crearSiniestro: async (d: CrearSiniestro): Promise<ActividadDetalle> =>
    MODO_DEMO ? servidorDemo.crearSiniestro(d) : dato(await api.post('/control-vehicular/siniestros', d)),
  /** Incidencia: lo que se ve de una camioneta (mal uso, llaves, etc.) */
  crearIncidencia: async (d: CrearIncidencia): Promise<ActividadDetalle> =>
    MODO_DEMO ? servidorDemo.crearIncidencia(d) : dato(await api.post('/control-vehicular/incidencias', d)),
  crearRevision: async (d: CrearRevision): Promise<ActividadDetalle> =>
    MODO_DEMO ? servidorDemo.crearRevision(d) : dato(await api.post('/control-vehicular/revisiones', d)),

  crearMantenimiento: async (d: CrearMantenimiento): Promise<ActividadDetalle> =>
    MODO_DEMO ? servidorDemo.crearMantenimiento(d) : dato(await api.post('/control-vehicular/mantenimientos', d)),

  /** Devolución (préstamo), cierre del traspaso o retorno del mantenimiento */
  cerrar: async (id: Id, d: CerrarActividad): Promise<ActividadDetalle> =>
    MODO_DEMO ? servidorDemo.cerrar(id, d) : dato(await api.put(`/control-vehicular/actividades/${id}/cierre`, d)),

  validarMantenimiento: async (id: Id, d: ValidarMantenimiento): Promise<ActividadDetalle> =>
    MODO_DEMO ? servidorDemo.validarMantenimiento(id, d) : dato(await api.post(`/control-vehicular/mantenimientos/${id}/validar`, d)),

  anular: async (id: Id): Promise<ActividadDetalle> =>
    MODO_DEMO ? servidorDemo.anular(id) : dato(await api.put(`/control-vehicular/actividades/${id}/anular`, {})),

  subirFoto,
};

export default vehiculoService;
