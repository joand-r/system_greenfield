import api from '../api';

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
  /** columna calculada: solo se muestra */
  soloLectura?: boolean;
  opciones?: OpcionCatalogo[];
  /** tipo 'opcion': valores permitidos */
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

/** Una fila: los campos del catálogo, más `<campo>__nombre` (texto de los campos que apuntan a otra tabla) y `n_hijos` */
export type FilaCatalogo = { id: number } & Record<string, any>;

const dato = (res: any) => res.data?.data ?? res.data;

export const catalogosService = {
  definicion: async (clave: string): Promise<DefinicionCatalogo> => dato(await api.get(`/catalogos/${clave}/definicion`)),
  listar: async (clave: string, padreId?: number): Promise<FilaCatalogo[]> => dato(await api.get(`/catalogos/${clave}`, { params: padreId ? { padre_id: padreId } : {} })) || [],
  crear: async (clave: string, body: Record<string, any>): Promise<FilaCatalogo> => dato(await api.post(`/catalogos/${clave}`, body)),
  editar: async (clave: string, id: number, body: Record<string, any>): Promise<FilaCatalogo> => dato(await api.put(`/catalogos/${clave}/${id}`, body)),
  borrar: async (clave: string, id: number): Promise<void> => {
    await api.delete(`/catalogos/${clave}/${id}`);
  },
};
