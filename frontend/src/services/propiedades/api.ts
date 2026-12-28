import api from '../http/api';
import type { EstadoPropiedades, Resultado } from '../../components/propiedades/types';
import { comoErrorApp } from '../../utils/errores';
import { dato, type RespuestaApi } from '../http/dato';

const intentar = async (f: () => Promise<RespuestaApi>): Promise<Resultado> => {
  try {
    const r = dato<{ id?: number } | null>(await f());
    return { ok: true, id: r?.id };
  } catch (causa) {
    const e = comoErrorApp(causa);
    return { ok: false, error: e?.message || 'No se pudo completar la operación' };
  }
};

const guardar = (base: string, d: { id?: number } & object) =>
  intentar(() => (d.id != null ? api.put(`${base}/${d.id}`, d) : api.post(base, d)));

export const propiedadesApi = {
  estado: async (): Promise<Omit<EstadoPropiedades, 'propiedadActiva'>> => dato(await api.get('/propiedades/estado')),

  crearValor: (lista: string, nombre: string) => intentar(() => api.post('/propiedades/listas', { lista, nombre })),
  renombrarValor: (id: number, nombre: string) => intentar(() => api.put(`/propiedades/listas/${id}`, { nombre })),
  alternarValor: (id: number) => intentar(() => api.put(`/propiedades/listas/${id}/alternar`, {})),
  guardarPersonalPropiedad: (id: number, personalIds: number[]) =>
    intentar(() => api.put(`/propiedades/propiedades/${id}/personal`, { personalIds })),

  guardarPersona: (d: object) => guardar('/propiedades/personas', d),
  alternarPersona: (id: number) => intentar(() => api.put(`/propiedades/personas/${id}/alternar`, {})),

  guardarDeposito: (d: object) => guardar('/propiedades/depositos', d),
  guardarItem: (d: object) => guardar('/propiedades/items', d),
  registrarEntrada: (d: object) => intentar(() => api.post('/propiedades/entradas', d)),
  marcarEntradaPagada: (id: number) => intentar(() => api.put(`/propiedades/entradas/${id}/pagada`, {})),
  registrarSalida: (d: object) => intentar(() => api.post('/propiedades/salidas', d)),
  anularSalida: (id: number, motivo: string) =>
    intentar(() => api.post(`/propiedades/salidas/${id}/anular`, { motivo })),
  devolverItem: (id: number, itemId: number, cantidad: number) =>
    intentar(() => api.post(`/propiedades/salidas/${id}/devolver`, { itemId, cantidad })),
  registrarTraspaso: (d: object) => intentar(() => api.post('/propiedades/traspasos', d)),
  registrarAjuste: (d: object) => intentar(() => api.post('/propiedades/ajustes', d)),
  registrarIncidente: (d: object) => intentar(() => api.post('/propiedades/incidentes', d)),

  abrirConteo: (depositoId: number) => intentar(() => api.post('/propiedades/conteos', { depositoId })),
  anotarConteo: (id: number, itemId: number, contado: number | null) =>
    intentar(() => api.put(`/propiedades/conteos/${id}/linea`, { itemId, contado })),
  cerrarConteo: (id: number) => intentar(() => api.post(`/propiedades/conteos/${id}/cerrar`, {})),

  habilitarEquipo: (d: object) => intentar(() => api.post('/propiedades/equipos', d)),
  guardarEquipo: (q: { id: number } & object) => intentar(() => api.put(`/propiedades/equipos/${q.id}`, q)),
  cambiarEstadoEquipo: (id: number, estado: string) =>
    intentar(() => api.put(`/propiedades/equipos/${id}/estado`, { estado })),
  registrarBitacora: (d: object) => intentar(() => api.post('/propiedades/bitacora', d)),
  guardarTarea: (d: object) => guardar('/propiedades/tareas', d),
  alternarTarea: (id: number) => intentar(() => api.put(`/propiedades/tareas/${id}/alternar`, {})),
  registrarMantenimiento: (d: object) => intentar(() => api.post('/propiedades/mantenimientos', d)),
  crearSolicitud: (d: object) => intentar(() => api.post('/propiedades/solicitudes', d)),
  cancelarSolicitud: (id: number) => intentar(() => api.post(`/propiedades/solicitudes/${id}/cancelar`, {})),
  reenviarSolicitud: (id: number, nota: string) =>
    intentar(() => api.post(`/propiedades/solicitudes/${id}/reenviar`, { nota })),
  resolverSolicitud: (id: number, d: object) => intentar(() => api.post(`/propiedades/solicitudes/${id}/resolver`, d)),
  registrarCarga: (d: object) => intentar(() => api.post('/propiedades/cargas', d)),

  guardarLote: (d: object) => guardar('/propiedades/lotes', d),
  dividirLote: (d: object) => intentar(() => api.post('/propiedades/lotes/dividir', d)),
  guardarCampana: (d: object) => intentar(() => api.post('/propiedades/campanas', d)),
  cerrarCampana: (id: number) => intentar(() => api.post(`/propiedades/campanas/${id}/cerrar`, {})),
  guardarLoteCampana: (d: object) => intentar(() => api.put('/propiedades/lotes-campana', d)),
};
