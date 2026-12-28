import api from '../http/api';
import { dato } from '../http/dato';
import type { TipoPersonal } from '../../utils/tipoPersonal';

export interface Persona {
  id: number;
  nombre: string;
  departamento: string | null;
  cargo: string | null;
  tipo: TipoPersonal;
  estado: 'ACTIVO' | 'INACTIVO';
  ci: string | null;
  zona: string | null;
  fechaNacimiento: string | null;
  celularPersonal: string | null;
  celularCorporativo: string | null;
  emergenciaNombre: string | null;
  emergenciaTelefono: string | null;
  carnetVence: string | null;
  licenciaVence: string | null;
  tieneCarnet: boolean;
  tieneLicencia: boolean;
}

export type TipoDocumento = 'carnet' | 'licencia';

export type DatosFicha = Pick<
  Persona,
  | 'fechaNacimiento'
  | 'celularPersonal'
  | 'celularCorporativo'
  | 'emergenciaNombre'
  | 'emergenciaTelefono'
  | 'carnetVence'
  | 'licenciaVence'
>;

export const personalRecepcionService = {
  listar: async (): Promise<Persona[]> => dato(await api.get('/recepcion/personal')),
  guardarFicha: async (id: number, d: DatosFicha): Promise<{ id: number }> =>
    dato(await api.put(`/recepcion/personal/${id}`, d)),
  urlDocumento: async (id: number, tipo: TipoDocumento): Promise<string> =>
    dato<{ url: string }>(await api.get(`/recepcion/personal/${id}/documento/${tipo}`)).url,
  subirDocumento: async (id: number, tipo: TipoDocumento, pdfBase64: string): Promise<void> => {
    await api.post(`/recepcion/personal/${id}/documento/${tipo}`, { file: pdfBase64 });
  },
  quitarDocumento: async (id: number, tipo: TipoDocumento): Promise<void> => {
    await api.delete(`/recepcion/personal/${id}/documento/${tipo}`);
  },
};
