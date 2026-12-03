/**
 * Registra la imagen de un center de Trials (una por center, para siempre).
 * Sube el archivo a Cloudinary (carpeta greenfield/trials/centers) y la guarda en el center.
 *
 * Uso (desde backend/):
 *   npm run db:trials-imagen                        → San Pedro con database/datos/centers/san-pedro.jpg
 *   npm run db:trials-imagen -- --lugar "Otro center" --archivo ruta/a/imagen.png
 *
 * Requiere haber corrido las migraciones (npm run db:migrate) y las variables CLOUDINARY_* en backend/.env.
 * Se puede repetir: reemplaza la imagen del center (los lotes se guardan en proporción, no se pierden).
 */
import fs from 'fs';
import path from 'path';
import { v2 as cloudinary } from 'cloudinary';
import { RAIZ_BACKEND, crearPool } from '../lib/entorno.mjs';

const arg = (nombre, defecto) => {
  const i = process.argv.indexOf(`--${nombre}`);
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : defecto;
};

const lugar = arg('lugar', 'San Pedro');
const archivo = path.resolve(RAIZ_BACKEND, arg('archivo', path.join('database', 'datos', 'centers', 'san-pedro.jpg')));
const CARPETA = 'greenfield/trials/centers';

const pool = crearPool();
try {
  if (!fs.existsSync(archivo)) throw new Error(`No existe el archivo: ${archivo}`);
  if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
    throw new Error('Faltan las variables CLOUDINARY_* en backend/.env');
  }

  const col = await pool.query(`SELECT 1 FROM information_schema.columns WHERE table_name = 'center' AND column_name = 'imagen_url'`);
  if (!col.rowCount) throw new Error('Faltan las migraciones. Ejecuta primero: npm run db:migrate');

  const centers = await pool.query(`SELECT l.id, l.nombre, l.inicial FROM center c JOIN lugar l ON l.id = c.lugar_id ORDER BY l.nombre`);
  const patron = lugar.toLowerCase();
  let hallados = centers.rows.filter((c) => c.nombre.toLowerCase().includes(patron));
  // si no se indicó --lugar y solo hay un center, es ese
  if (!hallados.length && centers.rowCount === 1 && !process.argv.includes('--lugar')) hallados = centers.rows;
  if (hallados.length !== 1) {
    const lista = centers.rows.map((c) => `  - ${c.nombre}`).join('\n') || '  (no hay centers: crea un lugar de tipo CENTER en Gestión › Lugares)';
    throw new Error(`${hallados.length ? 'Hay varios centers que coinciden' : `No encontré el center "${lugar}"`}. Centers existentes:\n${lista}\nUsa --lugar "nombre".`);
  }
  const center = hallados[0];

  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
  console.log(`Subiendo ${path.basename(archivo)} para "${center.nombre}"…`);
  const r = await cloudinary.uploader.upload(archivo, {
    folder: CARPETA,
    resource_type: 'image',
    transformation: [{ width: 4096, height: 4096, crop: 'limit' }, { quality: 'auto', fetch_format: 'auto' }],
  });

  await pool.query(`UPDATE center SET imagen_url = $1, imagen_ancho = $2, imagen_alto = $3 WHERE lugar_id = $4`, [r.secure_url, r.width, r.height, center.id]);
  console.log(`✅ Imagen registrada en "${center.nombre}": ${r.width}×${r.height}px`);
  console.log(r.secure_url);
} catch (e) {
  console.error('❌', e.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
