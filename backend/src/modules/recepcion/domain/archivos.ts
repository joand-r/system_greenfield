import type { FormatoPrivado } from '../../upload/services/formatos';

export const CARPETA_DOCUMENTOS = 'greenfield/recepcion/documentos';

const PRIVADA = /^privado:\/\/(greenfield\/recepcion\/documentos\/[A-Za-z0-9_-]+)\.(pdf|jpg|png)$/;
const PUBLICA = /^https:\/\/res\.cloudinary\.com\/([A-Za-z0-9_-]+)\/[^\s]+$/;

export interface ReferenciaArchivo {
  privado: boolean;
  publicId?: string;
  formato: FormatoPrivado | null;
}

export const referenciaPrivada = (publicId: string, formato: FormatoPrivado): string =>
  `privado://${publicId}.${formato}`;

export function leerReferencia(ref: unknown, nube: string | undefined): ReferenciaArchivo | null {
  if (typeof ref !== 'string' || ref.length > 500) return null;
  const p = PRIVADA.exec(ref);
  if (p) return { privado: true, publicId: p[1], formato: p[2] as FormatoPrivado };
  const u = PUBLICA.exec(ref);
  if (!u || u[1] !== nube) return null;
  return { privado: false, formato: /\.pdf(\?|#|$)/i.test(ref) ? 'pdf' : null };
}
