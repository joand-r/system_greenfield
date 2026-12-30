export type FormatoImagen = 'jpg' | 'png' | 'webp' | 'gif';

const DATA_IMAGEN = /^data:image\/(jpeg|png|webp|gif);base64,([A-Za-z0-9+/]+={0,2})$/;

export function formatoImagen(archivo: unknown): FormatoImagen | null {
  if (typeof archivo !== 'string') return null;
  const m = DATA_IMAGEN.exec(archivo);
  if (!m) return null;
  const cabecera = Buffer.from(m[2].slice(0, 24), 'base64');
  switch (m[1]) {
    case 'jpeg':
      return cabecera[0] === 0xff && cabecera[1] === 0xd8 && cabecera[2] === 0xff ? 'jpg' : null;
    case 'png':
      return cabecera.toString('latin1', 1, 4) === 'PNG' ? 'png' : null;
    case 'webp':
      return cabecera.toString('latin1', 0, 4) === 'RIFF' && cabecera.toString('latin1', 8, 12) === 'WEBP'
        ? 'webp'
        : null;
    default:
      return cabecera.toString('latin1', 0, 4) === 'GIF8' ? 'gif' : null;
  }
}

export type FormatoPrivado = 'pdf' | 'jpg' | 'png';

export const FORMATOS_PRIVADOS: readonly FormatoPrivado[] = ['pdf', 'jpg', 'png'];

export const PREFIJO_PRIVADO = 'greenfield/recepcion/';

export const CARPETA_DOCUMENTOS_VEHICULO = 'greenfield/vehiculos/documentos';

const PREFIJOS_PRIVADOS: readonly string[] = [PREFIJO_PRIVADO, `${CARPETA_DOCUMENTOS_VEHICULO}/`];

export const esRutaPrivada = (ruta: string): boolean => PREFIJOS_PRIVADOS.some((prefijo) => ruta.startsWith(prefijo));

const DATA_PRIVADO = /^data:(application\/pdf|image\/jpeg|image\/png);base64,([A-Za-z0-9+/]+={0,2})$/;

export function formatoPrivado(archivo: unknown): FormatoPrivado | null {
  if (typeof archivo !== 'string') return null;
  const m = DATA_PRIVADO.exec(archivo);
  if (!m) return null;
  const cabecera = Buffer.from(m[2].slice(0, 24), 'base64');
  switch (m[1]) {
    case 'application/pdf':
      return cabecera.toString('latin1', 0, 4) === '%PDF' ? 'pdf' : null;
    case 'image/jpeg':
      return cabecera[0] === 0xff && cabecera[1] === 0xd8 && cabecera[2] === 0xff ? 'jpg' : null;
    default:
      return cabecera.toString('latin1', 1, 4) === 'PNG' ? 'png' : null;
  }
}
