import api from '../api';
import type { EstadoPropiedades, Resultado } from '../../components/propiedades/types';

/**
 * Propiedades contra el servidor (/propiedades). Cada función devuelve { ok, id?, error? }:
 * los errores del servidor (stock insuficiente, permisos, datos faltantes) llegan como texto para mostrarlos en la pantalla.
 */
const dato = <T,>(r: any): T => (r?.data?.data !== undefined ? r.data.data : r.data) as T;

const intentar = async (f: () => Promise<any>): Promise<Resultado> => {
  try {
    const r = dato<any>(await f());
    return { ok: true, id: r?.id };
  } catch (e: any) {
    return { ok: false, error: e?.message || 'No se pudo completar la operación' };
  }
};

const guardar = (base: string, d: { id?: number } & Record<string, any>) =>
  intentar(() => (d.id != null ? api.put(`${base}/${d.id}`, d) : api.post(base, d)));

export const propiedadesApi = {
  estado: async (): Promise<Omit<EstadoPropiedades, 'propiedadActiva'>> => dato(await api.get('/propiedades/estado')),

  crearValor: (lista: string, nombre: string) => intentar(() => api.post('/propiedades/listas', { lista, nombre })),
  renombrarValor: (id: number, nombre: string) => intentar(() => api.put(`/propiedades/listas/${id}`, { nombre })),
  alternarValor: (id: number) => intentar(() => api.put(`/propiedades/listas/${id}/alternar`, {})),
  guardarPersonalPropiedad: (id: number, personalIds: number[]) => intentar(() => api.put(`/propiedades/propiedades/${id}/personal`, { personalIds })),

  guardarDeposito: (d: any) => guardar('/propiedades/depositos', d),
  guardarItem: (d: any) => guardar('/propiedades/items', d),
  registrarEntrada: (d: any) => intentar(() => api.post('/propiedades/entradas', d)),
  marcarEntradaPagada: (id: number) => intentar(() => api.put(`/propiedades/entradas/${id}/pagada`, {})),
  registrarSalida: (d: any) => intentar(() => api.post('/propiedades/salidas', d)),
  anularSalida: (id: number, motivo: string) => intentar(() => api.post(`/propiedades/salidas/${id}/anular`, { motivo })),
  devolverItem: (id: number, itemId: number, cantidad: number) => intentar(() => api.post(`/propiedades/salidas/${id}/devolver`, { itemId, cantidad })),
  registrarTraspaso: (d: any) => intentar(() => api.post('/propiedades/traspasos', d)),
  registrarAjuste: (d: any) => intentar(() => api.post('/propiedades/ajustes', d)),
  registrarIncidente: (d: any) => intentar(() => api.post('/propiedades/incidentes', d)),

  abrirConteo: (depositoId: number) => intentar(() => api.post('/propiedades/conteos', { depositoId })),
  anotarConteo: (id: number, itemId: number, contado: number | null) => intentar(() => api.put(`/propiedades/conteos/${id}/linea`, { itemId, contado })),
  cerrarConteo: (id: number) => intentar(() => api.post(`/propiedades/conteos/${id}/cerrar`, {})),

  crearPedido: (d: any) => intentar(() => api.post('/propiedades/pedidos', d)),
  resolverPedido: (id: number, aprobar: boolean, motivo?: string) => intentar(() => api.post(`/propiedades/pedidos/${id}/resolver`, { aprobar, motivo })),
  cancelarPedido: (id: number) => intentar(() => api.post(`/propiedades/pedidos/${id}/cancelar`, {})),
  atenderPedido: (id: number, depositoId: number) => intentar(() => api.post(`/propiedades/pedidos/${id}/atender`, { depositoId })),

  habilitarEquipo: (d: any) => intentar(() => api.post('/propiedades/equipos', d)),
  guardarEquipo: (q: { id: number } & Record<string, any>) => intentar(() => api.put(`/propiedades/equipos/${q.id}`, q)),
  cambiarEstadoEquipo: (id: number, estado: string) => intentar(() => api.put(`/propiedades/equipos/${id}/estado`, { estado })),
  registrarBitacora: (d: any) => intentar(() => api.post('/propiedades/bitacora', d)),
  guardarTarea: (d: any) => guardar('/propiedades/tareas', d),
  alternarTarea: (id: number) => intentar(() => api.put(`/propiedades/tareas/${id}/alternar`, {})),
  registrarMantenimiento: (d: any) => intentar(() => api.post('/propiedades/mantenimientos', d)),
  registrarCarga: (d: any) => intentar(() => api.post('/propiedades/cargas', d)),

  guardarLote: (d: any) => guardar('/propiedades/lotes', d),
  dividirLote: (d: any) => intentar(() => api.post('/propiedades/lotes/dividir', d)),
  guardarCampana: (d: any) => intentar(() => api.post('/propiedades/campanas', d)),
  cerrarCampana: (id: number) => intentar(() => api.post(`/propiedades/campanas/${id}/cerrar`, {})),
  guardarLoteCampana: (d: any) => intentar(() => api.put('/propiedades/lotes-campana', d)),
};
