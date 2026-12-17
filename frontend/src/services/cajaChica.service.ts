import api from './api';
import type {
  Alertas, Aprobador, Caja, CajaConAprobadores, CrearGasto, Dashboard, Gasto, OpcionesCaja, OpcionesConfig, Rendicion, Reposicion, ResultadoReposicion, TipoGasto,
} from '../components/cajaChica/types';

/**
 * Caja chica. Cuatro grupos de endpoints (cada uno con su permiso en la matriz):
 *  · /caja-chica     responsable: registrar gastos y ver sus cajas (solo las suyas)
 *  · /caja-reposicion Caja: reponer a fin de mes (ve todas las cajas)
 *  · /caja-config    Gestión: cajas, aprobadores, tipos de gasto y límite de aprobación
 *  · /caja-alertas   Auxiliar contable: cajas con demasiadas reposiciones en el mes
 * No tiene modo demo: siempre usa el servidor.
 */
const dato = <T,>(r: any): T => (r?.data?.data !== undefined ? r.data.data : r.data) as T;

export const cajaChicaService = {
  cajas: async (): Promise<Caja[]> => dato(await api.get('/caja-chica/cajas')),
  /** Inicio: estadísticas de las cajas que ves; `meses` = 3, 6 o 12 */
  dashboard: async (meses = 6): Promise<Dashboard> => dato(await api.get('/caja-chica/dashboard', { params: { meses } })),
  opciones: async (): Promise<OpcionesCaja> => dato(await api.get('/caja-chica/opciones')),
  aprobadores: async (cajaId: number): Promise<Aprobador[]> => dato(await api.get(`/caja-chica/cajas/${cajaId}/aprobadores`)),
  gastos: async (cajaId: number, f: { desde?: string; hasta?: string; estado?: string } = {}): Promise<Gasto[]> =>
    dato(await api.get('/caja-chica/gastos', { params: { caja_id: cajaId, ...f } })),
  crearGasto: async (d: CrearGasto): Promise<Gasto> => dato(await api.post('/caja-chica/gastos', d)),
  anularGasto: async (id: number, motivo: string): Promise<Gasto> => dato(await api.put(`/caja-chica/gastos/${id}/anular`, { motivo })),
  /** Rendición de un mes (`mes` AAAA-MM) o de un período (`desde` / `hasta`) */
  rendicion: async (cajaId: number, f: { mes?: string; desde?: string; hasta?: string }): Promise<Rendicion> =>
    dato(await api.get('/caja-chica/rendicion', { params: { caja_id: cajaId, ...f } })),
};

export const reposicionService = {
  cajas: async (): Promise<Caja[]> => dato(await api.get('/caja-reposicion/cajas')),
  pendientes: async (cajaId: number, periodo?: string): Promise<Gasto[]> =>
    dato(await api.get('/caja-reposicion/pendientes', { params: { caja_id: cajaId, periodo } })),
  historial: async (cajaId: number): Promise<Reposicion[]> => dato(await api.get('/caja-reposicion/historial', { params: { caja_id: cajaId } })),
  reponer: async (d: { caja_id: number; periodo: string; monto?: number; nota?: string }): Promise<ResultadoReposicion> =>
    dato(await api.post('/caja-reposicion', d)),
};

export const alertasService = {
  alertas: async (mes?: string): Promise<Alertas> => dato(await api.get('/caja-alertas', { params: { mes } })),
};

export interface DatosCaja {
  nombre: string;
  lugar_id: number;
  responsable_id: number;
  fondo: number;
}

export const cajaConfigService = {
  opciones: async (): Promise<OpcionesConfig> => dato(await api.get('/caja-config/opciones')),
  cajas: async (): Promise<CajaConAprobadores[]> => dato(await api.get('/caja-config/cajas')),
  crearCaja: async (d: DatosCaja): Promise<Caja> => dato(await api.post('/caja-config/cajas', d)),
  actualizarCaja: async (id: number, d: DatosCaja & { activa: boolean }): Promise<Caja> => dato(await api.put(`/caja-config/cajas/${id}`, d)),
  agregarAprobador: async (cajaId: number, personalId: number): Promise<Aprobador[]> =>
    dato(await api.post(`/caja-config/cajas/${cajaId}/aprobadores`, { personal_id: personalId })),
  fijarAprobador: async (id: number, activo: boolean): Promise<Aprobador[]> => dato(await api.put(`/caja-config/aprobadores/${id}`, { activo })),
  tiposGasto: async (): Promise<TipoGasto[]> => dato(await api.get('/caja-config/tipos-gasto')),
  crearTipoGasto: async (d: { nombre: string; pide_origen_destino: boolean; orden?: number }): Promise<TipoGasto> =>
    dato(await api.post('/caja-config/tipos-gasto', d)),
  actualizarTipoGasto: async (id: number, d: { nombre: string; pide_origen_destino: boolean; activo: boolean; orden?: number }): Promise<TipoGasto> =>
    dato(await api.put(`/caja-config/tipos-gasto/${id}`, d)),
  montoAprobacion: async (): Promise<{ valor: number }> => dato(await api.get('/caja-config/monto-aprobacion')),
  fijarMontoAprobacion: async (valor: number): Promise<{ valor: number }> => dato(await api.put('/caja-config/monto-aprobacion', { valor })),
};
