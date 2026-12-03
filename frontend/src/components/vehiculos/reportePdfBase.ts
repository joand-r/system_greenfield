/** Piezas comunes de los PDF de camioneta: colores y carga de imágenes */

export const VERDE: [number, number, number] = [6, 64, 43];
export const GRIS_CAJA: [number, number, number] = [236, 237, 240];
export const TEXTO: [number, number, number] = [30, 30, 34];
export const SUAVE: [number, number, number] = [90, 92, 100];

export interface ImagenCargada {
  data: string;
  ancho: number;
  alto: number;
}

/** Descarga una imagen y la reduce (lado mayor `max` px) para que el PDF no pese demasiado. null si falla */
export const cargarImagen = (src: string, max = 1400, formato: 'png' | 'jpeg' = 'png'): Promise<string | null> =>
  cargarImagenConTamano(src, max, formato).then((r) => r?.data ?? null);

export const cargarImagenConTamano = (src: string, max = 1400, formato: 'png' | 'jpeg' = 'png'): Promise<ImagenCargada | null> =>
  new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const ancho = Math.round(img.naturalWidth * k);
      const alto = Math.round(img.naturalHeight * k);
      const c = document.createElement('canvas');
      c.width = ancho;
      c.height = alto;
      const ctx = c.getContext('2d');
      if (!ctx) return resolve(null);
      if (formato === 'jpeg') {
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, ancho, alto);
      }
      ctx.drawImage(img, 0, 0, ancho, alto);
      try {
        resolve({ data: c.toDataURL(formato === 'jpeg' ? 'image/jpeg' : 'image/png', 0.85), ancho, alto });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });

export const km = (n?: number | null) => (n == null ? '—' : `${Number(n).toLocaleString('es-BO').replace(/\./g, ' ')} km`);
