export const ACEPTA_FOTO_O_PDF = '.jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf';

export const MAX_PDF_MB = 6;

export const esPdfArchivo = (f: File): boolean => f.type === 'application/pdf' || /\.pdf$/i.test(f.name);

export const esImagenPermitida = (f: File): boolean =>
  /^image\/(jpe?g|png)$/i.test(f.type) || /\.(jpe?g|png)$/i.test(f.name);

export const esPdfUrl = (url?: string | null): boolean =>
  !!url && (/^data:application\/pdf/i.test(url) || /\.pdf(\?|#|$)/i.test(url));

export const archivoABase64 = (f: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = () => reject(new Error('No se pudo leer el archivo.'));
    r.readAsDataURL(f);
  });
