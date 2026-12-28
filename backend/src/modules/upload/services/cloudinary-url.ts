export function publicIdDeUrl(url: string | null | undefined, cuenta: string | null | undefined): string | null {
  if (!url || !cuenta) return null;
  const m = /^https:\/\/res\.cloudinary\.com\/([^/]+)\/image\/upload\/([^?#]+)/.exec(url.trim());
  if (!m || m[1] !== cuenta) return null;

  const tramos = m[2].split('/');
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
