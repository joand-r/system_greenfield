/** Lo más pesado que se deja elegir (una foto de celular moderno pesa entre 3 y 12 MB). Se reduce antes de subir. */
export const MAX_MB_ORIGINAL = 25;

/** Lo más pesado que se envía al servidor: el JSON del backend admite 10 MB y el base64 pesa un tercio más. */
export const MAX_BYTES_SUBIDA = 4 * 1024 * 1024;

/** Bytes reales de un data URL (base64) */
const bytesDeDataUrl = (dataUrl: string): number => Math.floor(((dataUrl.length - dataUrl.indexOf(',') - 1) * 3) / 4);

const cargarImagen = (file: File): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file); // sin copiar el archivo a un texto base64 gigante
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('No se pudo leer la imagen. Si es HEIC/HEIF (iPhone), usa JPG o PNG.'));
    };
    img.src = url;
  });

/**
 * Comprime una imagen en el navegador con HTML5 Canvas y la devuelve como data URL JPEG.
 *  - Reduce la resolución proporcionalmente si supera maxWidth × maxHeight.
 *  - Si aun así pesa más de `maxBytes` (4 MB por defecto), baja la calidad (hasta 0.5) y luego el tamaño, hasta que quepa.
 *  - Los PNG con fondo transparente se pintan sobre blanco (en JPEG el transparente saldría negro).
 */
export const compressImage = async (
  file: File,
  maxWidth = 1200,
  maxHeight = 1200,
  quality = 0.7,
  maxBytes = MAX_BYTES_SUBIDA,
): Promise<string> => {
  const img = await cargarImagen(file);
  const escala = Math.min(1, maxWidth / img.width, maxHeight / img.height);
  let width = Math.max(1, Math.round(img.width * escala));
  let height = Math.max(1, Math.round(img.height * escala));

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No se pudo inicializar el contexto de Canvas 2D');

  const codificar = (q: number): string => {
    canvas.width = width;
    canvas.height = height;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, width, height);
    return canvas.toDataURL('image/jpeg', q);
  };

  let q = quality;
  let dataUrl = codificar(q);
  for (let intento = 0; bytesDeDataUrl(dataUrl) > maxBytes && intento < 10; intento++) {
    if (q > 0.5) q = Math.max(0.5, q - 0.1);
    else {
      width = Math.max(1, Math.round(width * 0.8));
      height = Math.max(1, Math.round(height * 0.8));
    }
    dataUrl = codificar(q);
  }
  return dataUrl;
};
