import { createHmac } from 'node:crypto';

const CABECERA_BASE64 = /^data:[^;,]+;base64,/;

export function huellaDeArchivo(archivo: unknown, carpeta: string, clave: string | undefined): string | null {
  if (typeof archivo !== 'string' || !clave) return null;
  const cabecera = CABECERA_BASE64.exec(archivo);
  if (!cabecera) return null;
  const contenido = Buffer.from(archivo.slice(cabecera[0].length), 'base64');
  if (contenido.length === 0) return null;
  return createHmac('sha256', clave).update(carpeta).update('\0').update(contenido).digest('hex');
}
