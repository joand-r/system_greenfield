import api from '../http/api';
import { datoNoNulo } from '../http/dato';

export type UsoFase = 'ENSAYO' | 'COBERTURA' | 'PASTURA';

export interface Campania {
  id: number;
  nombre: string;
  ciclo: 'V' | 'I';
  anio: number;
  fecha_inicio: string | null;
  fecha_fin: string | null;
  estado: 'ACTIVA' | 'CERRADA';
}

export interface CenterTrials {
  id: number;
  nombre: string;
  inicial: string | null;
  zona?: string | null;
  superficie_ha?: number | null;
  suelo?: string | null;
  descripcion?: string | null;
  responsable?: string | null;
  imagen_url: string | null;
  imagen_ancho: number | null;
  imagen_alto: number | null;
  total_lotes?: number;
  total_parcelas?: number;
}

export interface Fase {
  id: number;
  nombre: string;
  franja_desde: number;
  franja_hasta: number;
  uso: UsoFase;
  nota: string | null;
}

export interface Lote {
  id: number;
  center_id: number;
  numero: number;
  nombre: string | null;
  n_franjas: number;
  n_columnas: number;
  eje_franjas: 'X' | 'Y';
  contorno: number[][];
  superficie_ha: number | null;
  estado: 'ACTIVO' | 'INACTIVO';
  fases: Fase[];
  parcelas_total: number;
}

export interface MapaCenter {
  center: CenterTrials;
  campania_id: number | null;
  lotes: Lote[];
}

export interface LoteForm {
  numero: number;
  nombre?: string | null;
  n_franjas: number;
  n_columnas?: number;
  eje_franjas?: 'X' | 'Y';
  contorno: number[][];
  superficie_ha?: number | null;
  estado?: 'ACTIVO' | 'INACTIVO';
}

export interface FaseForm {
  campania_id: number;
  nombre: string;
  franja_desde: number;
  franja_hasta: number;
  uso: UsoFase;
  nota?: string | null;
}

export interface CampaniaForm {
  nombre: string;
  ciclo: 'V' | 'I';
  anio: number;
  fecha_inicio?: string | null;
  fecha_fin?: string | null;
}

type ResultadoId = { id?: number } | null;

export const trialsService = {
  campanias: async (): Promise<Campania[]> => datoNoNulo(await api.get('/trials/campanias')) || [],
  centers: async (): Promise<CenterTrials[]> => datoNoNulo(await api.get('/trials/centers')) || [],
  mapa: async (centerId: number, campaniaId?: number | null): Promise<MapaCenter> =>
    datoNoNulo(await api.get(`/trials/centers/${centerId}/mapa`, { params: { campania_id: campaniaId } })),

  crearCampania: async (f: CampaniaForm) => datoNoNulo(await api.post('/trials/campanias', f)),
  actualizarCampania: async (id: number, f: CampaniaForm) => datoNoNulo(await api.put(`/trials/campanias/${id}`, f)),
  activarCampania: async (id: number) => datoNoNulo(await api.put(`/trials/campanias/${id}/activar`, {})),
  cerrarCampania: async (id: number) => datoNoNulo(await api.put(`/trials/campanias/${id}/cerrar`, {})),
  subirImagen: async (centerId: number, image: string) =>
    datoNoNulo(await api.put(`/trials/centers/${centerId}/imagen`, { image })),
  crearLote: async (centerId: number, f: LoteForm) =>
    datoNoNulo<ResultadoId>(await api.post(`/trials/centers/${centerId}/lotes`, f)),
  actualizarLote: async (id: number, f: LoteForm) => datoNoNulo<ResultadoId>(await api.put(`/trials/lotes/${id}`, f)),
  eliminarLote: async (id: number) => (await api.delete(`/trials/lotes/${id}`)).data,
  crearFase: async (loteId: number, f: FaseForm) => datoNoNulo(await api.post(`/trials/lotes/${loteId}/fases`, f)),
  actualizarFase: async (id: number, f: FaseForm) => datoNoNulo(await api.put(`/trials/fases/${id}`, f)),
  eliminarFase: async (id: number) => (await api.delete(`/trials/fases/${id}`)).data,
  copiarFases: async (loteId: number, desde: number, hacia: number) =>
    datoNoNulo<{ copiadas?: number } | null>(await api.post(`/trials/lotes/${loteId}/fases/copiar`, { desde, hacia })),
};
