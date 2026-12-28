import api from '../http/api';
import { dato } from '../http/dato';

export type Direccion = 'recibido' | 'enviado';

export interface Documento {
  id: number;
  direccion: Direccion;
  fecha: string;
  hora: string;
  ubicacion: string | null;
  destinatario: string | null;
  remitente: string | null;
  recibidoPorId: number | null;
  recibidoPor: string | null;
  dirigidoAId: number | null;
  dirigidoA: string | null;
  registradoPor: string | null;
  adjuntos: string[];
}

export interface ListaDocumentos {
  desde: string;
  hasta: string;
  total: number;
  recibidos: number;
  enviados: number;
  filas: Documento[];
}

export interface OpcionesDocumento {
  personal: { id: number; nombre: string }[];
}

export interface DatosDocumento {
  direccion: Direccion;
  fecha: string;
  hora: string;
  ubicacion?: string;
  destinatario?: string;
  remitente?: string;
  recibidoPorId?: number | null;
  dirigidoAId?: number | null;
  adjuntos: string[];
}

export const contraparte = (d: Pick<Documento, 'direccion' | 'destinatario' | 'remitente'>): string | null =>
  d.direccion === 'enviado' ? d.destinatario : d.remitente;

export const documentoService = {
  listar: async (desde: string, hasta: string): Promise<ListaDocumentos> =>
    dato(await api.get('/recepcion/documentos', { params: { desde, hasta, porPagina: 100 } })),
  opciones: async (): Promise<OpcionesDocumento> => dato(await api.get('/recepcion/documentos/opciones')),
  crear: async (d: DatosDocumento): Promise<{ id: number }> => dato(await api.post('/recepcion/documentos', d)),
};
