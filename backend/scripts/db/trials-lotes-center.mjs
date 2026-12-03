/**
 * Carga los lotes de un center (trazados sobre su imagen) desde un archivo JSON.
 * Cada lote crea sus parcelas (franjas × columnas) automáticamente. Se puede repetir: actualiza por número de lote.
 *
 * Uso (desde backend/):
 *   npm run db:trials-lotes                                   → San Pedro (database/datos/centers/san-pedro-lotes.json)
 *   npm run db:trials-lotes -- --lugar "Otro" --archivo ruta/lotes.json
 *
 * Requiere haber corrido las migraciones (npm run db:migrate). Conviene haber registrado antes la imagen (npm run db:trials-imagen).
 */
import fs from 'fs';
import path from 'path';
import { RAIZ_BACKEND, crearPool } from '../lib/entorno.mjs';

const arg = (nombre, defecto) => {
  const i = process.argv.indexOf(`--${nombre}`);
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : defecto;
};

const archivo = path.resolve(RAIZ_BACKEND, arg('archivo', path.join('database', 'datos', 'centers', 'san-pedro-lotes.json')));
const pool = crearPool();
const client = await pool.connect();
try {
  if (!fs.existsSync(archivo)) throw new Error(`No existe el archivo: ${archivo}`);
  const datos = JSON.parse(fs.readFileSync(archivo, 'utf-8'));
  const lugar = arg('lugar', datos.center || 'San Pedro');

  const col = await client.query(`SELECT 1 FROM information_schema.tables WHERE table_schema = 'trials' AND table_name = 'lote'`);
  if (!col.rowCount) throw new Error('Faltan las migraciones. Ejecuta primero: npm run db:migrate');

  const centers = await client.query(`SELECT l.id, l.nombre, c.imagen_url FROM center c JOIN lugar l ON l.id = c.lugar_id ORDER BY l.nombre`);
  let hallados = centers.rows.filter((c) => c.nombre.toLowerCase().includes(lugar.toLowerCase()));
  if (!hallados.length && centers.rowCount === 1 && !process.argv.includes('--lugar')) hallados = centers.rows;
  if (hallados.length !== 1) {
    const lista = centers.rows.map((c) => `  - ${c.nombre}`).join('\n') || '  (no hay centers)';
    throw new Error(`${hallados.length ? 'Hay varios centers que coinciden' : `No encontré el center "${lugar}"`}. Centers existentes:\n${lista}\nUsa --lugar "nombre".`);
  }
  const center = hallados[0];

  await client.query('BEGIN');
  for (const l of datos.lotes) {
    const ya = await client.query('SELECT id FROM trials.lote WHERE center_id = $1 AND numero = $2', [center.id, l.numero]);
    if (ya.rowCount) {
      await client.query(
        `UPDATE trials.lote SET nombre = $1, n_franjas = $2, n_columnas = $3, eje_franjas = $4, contorno = $5::jsonb WHERE id = $6`,
        [l.nombre ?? null, l.n_franjas, l.n_columnas ?? 4, l.eje_franjas ?? 'X', JSON.stringify(l.contorno), ya.rows[0].id],
      );
    } else {
      await client.query(
        `INSERT INTO trials.lote (center_id, numero, nombre, n_franjas, n_columnas, eje_franjas, contorno) VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)`,
        [center.id, l.numero, l.nombre ?? null, l.n_franjas, l.n_columnas ?? 4, l.eje_franjas ?? 'X', JSON.stringify(l.contorno)],
      );
    }
  }
  await client.query('COMMIT');

  const r = await client.query(
    `SELECT l.numero, l.n_franjas, l.n_columnas, (SELECT COUNT(*) FROM trials.parcela_campo p WHERE p.lote_id = l.id)::int AS parcelas
       FROM trials.lote l WHERE l.center_id = $1 ORDER BY l.numero`,
    [center.id],
  );
  console.log(`✅ Lotes de "${center.nombre}":`);
  for (const x of r.rows) console.log(`   Lote ${x.numero}: ${x.n_franjas} franjas × ${x.n_columnas} columnas = ${x.parcelas} parcelas`);
  if (!center.imagen_url) console.log('ℹ️  El center aún no tiene imagen: ejecuta npm run db:trials-imagen para verlos en el mapa.');
} catch (e) {
  await client.query('ROLLBACK').catch(() => undefined);
  console.error('❌', e.message);
  process.exitCode = 1;
} finally {
  client.release();
  await pool.end();
}
