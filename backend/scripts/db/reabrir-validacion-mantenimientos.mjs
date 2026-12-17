/**
 * Vuelve a "por validar" los mantenimientos que el importador del Excel dejó validados, para poder subirles
 * la factura y el detalle. Solo toca los importados (nota "Histórico migrado…") desde la fecha indicada;
 * los anteriores se quedan finalizados y validados, y los que validó una persona no se tocan.
 *
 *   npm run db:reabrir-validacion                          (solo informe, no escribe nada)
 *   npm run db:reabrir-validacion -- --ejecutar            (escribe)
 *
 * Opciones:
 *   --desde=2026-01-01   fecha de inicio del servicio desde la cual se reabren (por defecto, 1 de enero de 2026)
 *
 * Qué cambia en cada mantenimiento reabierto: validación → PENDIENTE y se limpian validado_por, validado_at y la nota.
 * La actividad sigue FINALIZADA (el vehículo ya volvió); solo queda esperando su factura y detalle.
 * Todo va en una transacción. Se puede correr otra vez sin problema (ya no encuentra nada que reabrir).
 */
import { crearPool, argumento } from '../lib/entorno.mjs';

const desde = argumento('desde', '2026-01-01');
const ejecutar = process.argv.includes('--ejecutar');
if (!/^\d{4}-\d{2}-\d{2}$/.test(desde)) { console.error('La fecha de --desde debe ser AAAA-MM-DD'); process.exit(1); }

const FILTRO = `m.validacion = 'VALIDADO'
  AND m.validacion_nota LIKE 'Histórico migrado%'
  AND m.fecha_inicio >= $1::date
  AND av.estado::text <> 'ANULADA'`;

const pool = crearPool();
const db = await pool.connect();
try {
  const { rows: [r] } = await db.query(
    `SELECT COUNT(*)::int AS n, MIN(m.fecha_inicio)::text AS primero, MAX(m.fecha_inicio)::text AS ultimo,
            COUNT(DISTINCT av.activo_id)::int AS vehiculos
       FROM actividad_mantenimiento m JOIN actividad_vehicular av ON av.id = m.actividad_id
      WHERE ${FILTRO}`, [desde]);
  const { rows: [t] } = await db.query(
    `SELECT COUNT(*) FILTER (WHERE m.validacion = 'VALIDADO' AND m.validacion_nota LIKE 'Histórico migrado%')::int AS migrados_validados,
            COUNT(*) FILTER (WHERE m.validacion = 'VALIDADO' AND m.validacion_nota LIKE 'Histórico migrado%' AND m.fecha_inicio < $1::date)::int AS anteriores
       FROM actividad_mantenimiento m JOIN actividad_vehicular av ON av.id = m.actividad_id
      WHERE av.estado::text <> 'ANULADA'`, [desde]);

  console.log(`\nMantenimientos importados y validados: ${t.migrados_validados}`);
  console.log(`  · anteriores al ${desde} (se quedan finalizados): ${t.anteriores}`);
  console.log(`  · desde el ${desde} (pasan a "por validar"): ${r.n}${r.n ? `  [${r.primero} a ${r.ultimo}, ${r.vehiculos} vehículos]` : ''}`);

  if (!ejecutar) { console.log('\n(Solo informe: no se escribió nada. Para aplicar, agrega --ejecutar)\n'); process.exit(0); }
  if (!r.n) { console.log('\nNo hay nada que reabrir.\n'); process.exit(0); }

  await db.query('BEGIN');
  const res = await db.query(
    `UPDATE actividad_mantenimiento m
        SET validacion = 'PENDIENTE', validado_por = NULL, validado_at = NULL, validacion_nota = NULL
       FROM actividad_vehicular av
      WHERE av.id = m.actividad_id AND ${FILTRO}`, [desde]);
  if (res.rowCount !== r.n) throw new Error(`Se esperaba reabrir ${r.n} y se reabrieron ${res.rowCount}`);
  await db.query('COMMIT');
  console.log(`\nListo: ${res.rowCount} mantenimientos quedaron por validar.\n`);
} catch (e) {
  await db.query('ROLLBACK').catch(() => {});
  console.error('\nNo se guardó nada:', e.message);
  process.exitCode = 1;
} finally {
  db.release();
  await pool.end();
}
