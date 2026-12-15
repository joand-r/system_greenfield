/** Archivos que se pueden subir en el módulo de vehículos: fotos (JPG/JPEG/PNG) y documentos PDF */

/** Valor del atributo `accept` del selector de archivos */
export const ACEPTA_FOTO_O_PDF = '.jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf';

/** Tamaño máximo de un PDF (el servidor recibe hasta 10 MB y el base64 pesa un tercio más) */
export const MAX_PDF_MB = 6;

export const esPdfArchivo = (f: File): boolean => f.type === 'application/pdf' || /\.pdf$/i.test(f.name);

export const esImagenPermitida = (f: File): boolean => /^image\/(jpe?g|png)$/i.test(f.type) || /\.(jpe?g|png)$/i.test(f.name);

/** ¿La dirección apunta a un PDF? (en la nube termina en .pdf; en modo demo es un data URL) */
export const esPdfUrl = (url?: string | null): boolean => !!url && (/^data:application\/pdf/i.test(url) || /\.pdf(\?|#|$)/i.test(url));

/** Lee un archivo como data URL (base64) para enviarlo al servidor */
export const archivoABase64 = (f: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = () => reject(new Error('No se pudo leer el archivo.'));
    r.readAsDataURL(f);
  });
