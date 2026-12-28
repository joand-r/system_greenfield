export const MAX_MB_ORIGINAL = 25;

export const MAX_BYTES_SUBIDA = 4 * 1024 * 1024;

const bytesDeDataUrl = (dataUrl: string): number => Math.floor(((dataUrl.length - dataUrl.indexOf(',') - 1) * 3) / 4);

const cargarImagen = (file: File): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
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
