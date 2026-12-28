import api from '../http/api';
import { dato } from '../http/dato';

export type CategoriaContacto = 'proveedor' | 'cliente' | 'institucion' | 'otro';

export interface Contacto {
  id: number;
  nombre: string;
  empresa: string | null;
  cargo: string | null;
  categoria: CategoriaContacto;
  telefono: string | null;
  telefono2: string | null;
  email: string | null;
  direccion: string | null;
  nota: string | null;
  activo: boolean;
  creadoEn: string;
}

export type DatosContacto = Omit<Contacto, 'id' | 'activo' | 'creadoEn'> & { id?: number };

export const contactoService = {
  listar: async (): Promise<Contacto[]> => dato(await api.get('/recepcion/contactos')),
  guardar: async (d: DatosContacto): Promise<{ id: number }> =>
    dato(d.id != null ? await api.put(`/recepcion/contactos/${d.id}`, d) : await api.post('/recepcion/contactos', d)),
  alternar: async (id: number): Promise<{ id: number }> =>
    dato(await api.put(`/recepcion/contactos/${id}/alternar`, {})),
};
