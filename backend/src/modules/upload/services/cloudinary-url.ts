/**
 * Saca el `public_id` de una URL de Cloudinary de NUESTRA cuenta.
 *   https://res.cloudinary.com/<cuenta>/image/upload/[transformaciones/][v123/]greenfield/activos/foto.jpg
 *   → greenfield/activos/foto
 * Devuelve null si la URL no es de Cloudinary, es de otra cuenta o no se puede interpretar:
 * en ese caso nunca se borra nada.
 */
export function publicIdDeUrl(url: string | null | undefined, cuenta: string | null | undefined): string | null {
  if (!url || !cuenta) return null;
  const m = /^https:\/\/res\.cloudinary\.com\/([^/]+)\/image\/upload\/([^?#]+)/.exec(url.trim());
  if (!m || m[1] !== cuenta) return null;

  const tramos = m[2].split('/');
  // Con versión (v1712345678/...) lo que sigue es el public_id; las transformaciones, si las hay, van antes
  const iVersion = tramos.findIndex((t) => /^v\d+$/.test(t));
  const ruta = iVersion >= 0 ? tramos.slice(iVersion + 1) : tramos;
  if (ruta.length === 0) return null;

  const ultimo = ruta[ruta.length - 1];
  const punto = ultimo.lastIndexOf('.');
  ruta[ruta.length - 1] = punto > 0 ? ultimo.slice(0, punto) : ultimo;
  try {
    return decodeURIComponent(ruta.join('/'));
  } catch {
    return null;
  }
}
