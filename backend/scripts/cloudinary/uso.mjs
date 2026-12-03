/**
 * Muestra cuánto espacio usa tu cuenta de Cloudinary y cómo se reparte por carpeta.
 * Uso (desde backend/):  npm run img:uso
 */
import { v2 as cloudinary } from 'cloudinary';
import '../lib/entorno.mjs'; // carga backend/.env
if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
  console.error('Faltan las variables CLOUDINARY_* en backend/.env');
  process.exit(1);
}
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

const mb = (b) => `${(b / 1024 / 1024).toFixed(1)} MB`;

const main = async () => {
  const u = await cloudinary.api.usage();
  console.log('=== Uso de la cuenta ===');
  console.log(`Plan: ${u.plan}`);
  console.log(`Créditos usados: ${u.credits?.usage ?? '-'} de ${u.credits?.limit ?? '-'} (${u.credits?.used_percent ?? '-'}%)`);
  console.log(`Almacenamiento: ${mb(u.storage?.usage ?? 0)}`);
  console.log(`Ancho de banda del mes: ${mb(u.bandwidth?.usage ?? 0)}`);
  console.log(`Transformaciones del mes: ${u.transformations?.usage ?? '-'}`);
  console.log(`Imágenes: ${u.resources ?? '-'}`);

  const grupos = new Map();
  let cursor, total = 0;
  do {
    const r = await cloudinary.api.resources({ type: 'upload', resource_type: 'image', max_results: 500, next_cursor: cursor });
    for (const i of r.resources) {
      const partes = i.public_id.split('/');
      const carpeta = partes.length > 1 ? partes.slice(0, Math.min(partes.length - 1, 2)).join('/') : '(raíz)';
      const g = grupos.get(carpeta) || { n: 0, bytes: 0 };
      g.n++; g.bytes += i.bytes || 0; grupos.set(carpeta, g);
      total++;
    }
    cursor = r.next_cursor;
  } while (cursor);

  console.log(`\n=== Por carpeta (${total} imágenes) ===`);
  [...grupos.entries()].sort((a, b) => b[1].bytes - a[1].bytes)
    .forEach(([c, g]) => console.log(`${c.padEnd(40)} ${String(g.n).padStart(6)} fotos  ${mb(g.bytes).padStart(10)}`));
};
main().catch((e) => { console.error(e.message || e.error?.message || e); process.exit(1); });
