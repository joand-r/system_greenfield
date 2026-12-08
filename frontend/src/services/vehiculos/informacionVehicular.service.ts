import api from '../api';
import { limpiarSesion } from '../sesion';
import { API_URL, MODO_DEMO } from '../../config';
import { servidorInformacionDemo as demo } from '../../mocks/informacion.demo';
import type { ActaInfo, DetalleInformacion, DocumentoVehiculo, ResultadoSubida, SubirDocumento, SubirFotos, VehiculoInfo } from '../../components/vehiculos/informacion/types';
import type { Id } from '../../components/vehiculos/types';

/**
 * Servicio de Información Vehicular (documentos PDF de cada vehículo): /informacion-vehicular
 * Con MODO_DEMO usa datos de prueba en memoria (mocks/informacion.demo.ts).
 */
const dato = <T,>(r: any): T => (r?.data?.data !== undefined ? r.data.data : r.data) as T;
const BASE = '/informacion-vehicular';

const cabeceras = (): Record<string, string> => {
  const token = sessionStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

/** Respuesta con error del servidor → Error con su mensaje */
const exigirOk = async (r: Response) => {
  if (r.ok) return r;
  if (r.status === 401) {
    limpiarSesion();
    window.location.href = '/signin';
  }
  const e = await r.json().catch(() => ({}));
  throw new Error(Array.isArray(e.message) ? e.message.join('. ') : e.message || 'Error en la petición');
};

export const informacionVehicularService = {
  vehiculos: async (q = ''): Promise<VehiculoInfo[]> => (MODO_DEMO ? demo.vehiculos(q) : dato(await api.get(`${BASE}/vehiculos`, { params: { q } }))),

  actas: async (): Promise<ActaInfo[]> => (MODO_DEMO ? demo.actas() : dato(await api.get(`${BASE}/actas`))),

  detalle: async (id: Id): Promise<DetalleInformacion> => (MODO_DEMO ? demo.detalle(id) : dato(await api.get(`${BASE}/vehiculos/${id}`))),

  /** Sube el PDF con su nombre (multipart: el navegador arma el encabezado) */
  subir: async (activoId: Id, d: SubirDocumento): Promise<ResultadoSubida> => {
    if (MODO_DEMO) return demo.subir(activoId, d);
    const f = new FormData();
    f.append('nombre', d.nombre);
    if (d.actividad_id) f.append('actividad_id', String(d.actividad_id));
    f.append('archivo', d.archivo);
    const r = await exigirOk(await fetch(`${API_URL}${BASE}/vehiculos/${activoId}/documentos`, { method: 'POST', headers: cabeceras(), body: f }));
    return r.json();
  },

  /** Sube varias fotos: el servidor las junta en un solo PDF, una por página y en este orden */
  subirFotos: async (activoId: Id, d: SubirFotos): Promise<ResultadoSubida> => {
    if (MODO_DEMO) return demo.subir(activoId, { nombre: d.nombre, archivo: d.fotos[0] });
    const f = new FormData();
    f.append('nombre', d.nombre);
    if (d.actividad_id) f.append('actividad_id', String(d.actividad_id));
    d.fotos.forEach((foto) => f.append('fotos', foto));
    const r = await exigirOk(await fetch(`${API_URL}${BASE}/vehiculos/${activoId}/documentos/fotos`, { method: 'POST', headers: cabeceras(), body: f }));
    return r.json();
  },

  eliminar: async (id: Id): Promise<void> => {
    if (MODO_DEMO) await demo.eliminar(id);
    else await api.delete(`${BASE}/documentos/${id}`);
  },

  /** El PDF como archivo en memoria (los PDF no son públicos: se piden con la sesión) */
  archivo: async (id: Id): Promise<Blob> => {
    if (MODO_DEMO) return demo.archivo(id);
    const r = await exigirOk(await fetch(`${API_URL}${BASE}/documentos/${id}/archivo`, { headers: cabeceras() }));
    return r.blob();
  },

  descargar: async (doc: Pick<DocumentoVehiculo, 'id' | 'archivo_nombre'>): Promise<void> => {
    const url = URL.createObjectURL(await informacionVehicularService.archivo(doc.id));
    const a = document.createElement('a');
    a.href = url;
    a.download = doc.archivo_nombre;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  },
};
