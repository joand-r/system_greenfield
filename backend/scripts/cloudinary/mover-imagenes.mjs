/**
 * Mueve las imágenes que ya están en Cloudinary a la nueva estructura de carpetas
 * y actualiza las URLs guardadas en la base de datos.
 *
 * Uso (desde backend/):
 *   node scripts/cloudinary/mover-imagenes.mjs --desde=<carpeta_actual>            (SIMULACRO, no cambia nada)
 *   node scripts/cloudinary/mover-imagenes.mjs --desde=<carpeta_actual> --ejecutar (aplica los cambios)
 *
 * Opciones:
 *   --desde=PREFIJO   carpeta actual en Cloudinary (ej. activos-greenfield/activos).
 *                     Si las fotos están sueltas en la raíz, usa --desde= (vacío) y revisa bien el
 *                     simulacro: movería TODAS las imágenes de la cuenta, no solo las de activos.
 *   --hacia=CARPETA   destino (por defecto greenfield/activos)
 *
 * Antes de ejecutar: haz un RESPALDO de la base de datos. Cloudinary no conserva el enlace viejo
 * después de renombrar, por eso se actualiza activo.imagen en el mismo proceso.
 */
import { v2 as cloudinary } from 'cloudinary';
import { crearPool, argumento as arg } from '../lib/entorno.mjs';

const ejecutar = process.argv.includes('--ejecutar');
const desde = arg('desde');
const hacia = arg('hacia', 'greenfield/activos').replace(/\/+$/, '');

if (desde === undefined) {
  console.error('Falta --desde=<carpeta actual en Cloudinary>');
  process.exit(1);
}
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

const pool = crearPool();

const listar = async () => {
  const todos = [];
  let cursor;
  do {
    const r = await cloudinary.api.resources({ type: 'upload', resource_type: 'image', prefix: desde, max_results: 500, next_cursor: cursor });
    todos.push(...r.resources);
    cursor = r.next_cursor;
  } while (cursor);
  return todos;
};

const main = async () => {
  console.log(ejecutar ? '>>> MODO EJECUCIÓN' : '>>> SIMULACRO (agrega --ejecutar para aplicar)');
  const imagenes = (await listar()).filter((i) => !i.public_id.startsWith(`${hacia}/`));
  console.log(`Imágenes a mover desde "${desde}" hacia "${hacia}": ${imagenes.length}`);

  let movidas = 0, actualizadas = 0, errores = 0;
  for (const img of imagenes) {
    const nombre = img.public_id.split('/').pop();
    const nuevoId = `${hacia}/${nombre}`;
    console.log(`${img.public_id}  →  ${nuevoId}`);
    if (!ejecutar) continue;
    try {
      const r = await cloudinary.uploader.rename(img.public_id, nuevoId, { overwrite: false, invalidate: true });
      // Si la cuenta usa "dynamic folder mode", además hay que fijar la carpeta del recurso.
      try { await cloudinary.api.update(nuevoId, { asset_folder: hacia }); } catch { /* cuenta en modo fijo: no aplica */ }
      movidas++;
      const res = await pool.query(
        `UPDATE activo SET imagen = $1 WHERE imagen LIKE '%/' || $2 || '.%' OR imagen LIKE '%/' || $2`,
        [r.secure_url, img.public_id],
      );
      actualizadas += res.rowCount || 0;
    } catch (e) {
      errores++;
      console.error(`   ✗ ${img.public_id}: ${e.message || e.error?.message}`);
    }
  }
  console.log(`\nListo. Movidas: ${movidas} · Activos actualizados en BD: ${actualizadas} · Errores: ${errores}`);
  await pool.end();
};

main().catch(async (e) => { console.error(e); await pool.end(); process.exit(1); });


