import api from '../http/api';
import { datoNoNulo } from '../http/dato';

export interface OpcionCatalogo {
  id: number;
  nombre: string;
}

export interface CampoCatalogo {
  campo: string;
  etiqueta: string;
  tipo: 'texto' | 'numero' | 'email' | 'estado' | 'ref' | 'opcion';
  requerido: boolean;
  max?: number;
  decimales?: number;
  min?: number;
  maxValor?: number;
  ayuda?: string;
  soloFormulario: boolean;
  soloLectura?: boolean;
  opciones?: OpcionCatalogo[];
  valores?: { valor: string; etiqueta: string }[];
}

export interface DefinicionCatalogo {
  clave: string;
  titulo: string;
  singular: string;
  descripcion: string;
  campos: CampoCatalogo[];
  hijo: string | null;
  padre: { clave: string; fk: string } | null;
  tieneEstado: boolean;
  femenino?: boolean;
}

export type ValorCatalogo = string | number | boolean | null | undefined;

export type FilaCatalogo = { id: number; nombre?: string; n_hijos?: number } & Record<string, ValorCatalogo>;

export const catalogosService = {
  definicion: async (clave: string): Promise<DefinicionCatalogo> =>
    datoNoNulo(await api.get(`/catalogos/${clave}/definicion`)),
  listar: async (clave: string, padreId?: number): Promise<FilaCatalogo[]> =>
    datoNoNulo(await api.get(`/catalogos/${clave}`, { params: padreId ? { padre_id: padreId } : {} })) || [],
  crear: async (clave: string, body: Record<string, unknown>): Promise<FilaCatalogo> =>
    datoNoNulo(await api.post(`/catalogos/${clave}`, body)),
  editar: async (clave: string, id: number, body: Record<string, unknown>): Promise<FilaCatalogo> =>
    datoNoNulo(await api.put(`/catalogos/${clave}/${id}`, body)),
  borrar: async (clave: string, id: number): Promise<void> => {
    await api.delete(`/catalogos/${clave}/${id}`);
  },
};
