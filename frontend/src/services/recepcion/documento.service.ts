import api from '../http/api';
import { dato } from '../http/dato';
import { compressImage } from '../../utils/image';
import { archivoABase64, esPdfArchivo, esImagenPermitida, MAX_PDF_MB } from '../../utils/archivo';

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
  archivos: number;
}

export interface ArchivoDocumento {
  url: string;
  pdf: boolean;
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
  archivosDe: async (id: number): Promise<ArchivoDocumento[]> =>
    dato(await api.get(`/recepcion/documentos/${id}/archivos`)),
  subirArchivo: async (archivo: File): Promise<{ url: string; ref: string }> => {
    let base64: string;
    if (esPdfArchivo(archivo)) {
      if (archivo.size > MAX_PDF_MB * 1024 * 1024)
        throw new Error(`El PDF pesa más de ${MAX_PDF_MB} MB. Comprímelo o sube uno más liviano.`);
      base64 = await archivoABase64(archivo);
    } else if (esImagenPermitida(archivo)) {
      base64 = await compressImage(archivo, 1600, 1600, 0.8);
    } else throw new Error('Solo se aceptan archivos JPG, PNG o PDF.');
    const r = dato<{ referencia: string }>(await api.post('/recepcion/documentos/archivo', { file: base64 }));
    return { url: base64, ref: r.referencia };
  },
};
