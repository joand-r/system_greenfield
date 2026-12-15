/**
 * Asigna un vehículo a una persona SIN acta de entrega ("carga inicial").
 *
 * Uso (desde backend/):
 *   node scripts/db/cargar-asignaciones.mjs --placa 5345-RDP --persona "Jose Ernesto"            ← prueba: NO guarda nada
 *   node scripts/db/cargar-asignaciones.mjs --placa 5345-RDP --persona "Jose Ernesto" --aplicar  ← guarda
 *
 * Opciones:
 *   --fecha 2026-01-01   fecha desde la que rige la asignación (por defecto 2026-01-01)
 *
 * La prueba hace todo igual que --aplicar (con todas las validaciones de la base) y al final deshace los cambios.
 * Requiere haber corrido antes: npm run db:migrate  (migración 017).
 */
import { crearPool } from '../lib/entorno.mjs';

const arg = (nombre) => {
  const i = process.argv.indexOf(`--${nombre}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
};
const aplicar = process.argv.includes('--aplicar');
const placaArg = arg('placa');
const personaArg = arg('persona');
const fecha = arg('fecha') || '2026-01-01';

const limpiar = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
const placaNorm = (t) => String(t || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

if (!placaArg || !personaArg) {
  console.error('Faltan datos. Ejemplo: node scripts/db/cargar-asignaciones.mjs --placa 5345-RDP --persona "Jose Ernesto"');
  process.exit(1);
}
if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
  console.error('La fecha debe tener el formato AAAA-MM-DD');
  process.exit(1);
}

const pool = crearPool();
const client = await pool.connect();

const salir = async (codigo, mensaje) => {
  if (mensaje) console.error(mensaje);
  try { await client.query('ROLLBACK'); } catch { /* sin transacción abierta */ }
  client.release();
  await pool.end();
  process.exit(codigo);
};

try {
  // 1. Que la migración 017 esté aplicada
  const col = await client.query(`SELECT 1 FROM information_schema.columns WHERE table_name = 'actividad_entrega' AND column_name = 'origen'`);
  if (col.rowCount === 0) await salir(1, '❌ Falta la migración 017. Ejecuta primero: npm run db:migrate');

  // 2. El vehículo
  const vs = (await client.query('SELECT * FROM v_vehiculos_control')).rows.filter((v) => placaNorm(v.placa) === placaNorm(placaArg));
  if (vs.length === 0) await salir(1, `❌ No hay un vehículo con la placa ${placaArg} en el catálogo. Cárgala primero en Catálogo de vehículos.`);
  if (vs.length > 1) await salir(1, `❌ La placa ${placaArg} está repetida en el catálogo (${vs.length} veces).`);
  const veh = vs[0];

  // 3. La persona: todas las palabras escritas deben estar en el nombre
  const palabras = limpiar(personaArg).split(' ').filter(Boolean);
  const todos = (await client.query(`SELECT id, nombre, cargo, departamento, ci, zona, estado FROM v_personal`)).rows;
  const cands = todos.filter((p) => { const n = limpiar(p.nombre); return palabras.every((w) => n.includes(w)); });
  if (cands.length === 0) await salir(1, `❌ No encontré a "${personaArg}" en Personal. Regístralo primero en Gestión → Personal.`);
  if (cands.length > 1) {
    console.error(`❌ "${personaArg}" coincide con ${cands.length} personas; escribe más del nombre:`);
    cands.forEach((p) => console.error(`   · ${p.nombre} (${p.cargo || 'sin cargo'}, ${p.estado})`));
    await salir(1);
  }
  const per = cands[0];
  if (per.estado !== 'ACTIVO') await salir(1, `❌ ${per.nombre} figura como ${per.estado} en Personal.`);

  console.log('\n📋 Asignación a cargar');
  console.log(`   Vehículo : ${veh.placa} · ${veh.modelo || veh.nombre} · ${veh.anho || 's/año'}  (hoy: ${veh.situacion}${veh.comercial_actual ? `, con ${veh.comercial_actual}` : ''})`);
  console.log(`   Persona  : ${per.nombre} · ${per.cargo || 'sin cargo'} · ${per.departamento || ''}`);
  console.log(`   Desde    : ${fecha}   Kilometraje: ${veh.kilometraje_actual} km (el último registrado)`);
  console.log(`   Modo     : ${aplicar ? 'APLICAR (guarda)' : 'PRUEBA (no guarda)'}\n`);

  // 4. Todo dentro de una transacción: las validaciones de la base corren de verdad
  await client.query('BEGIN');
  const act = await client.query(
    `INSERT INTO actividad_vehicular (tipo, activo_id, personal_id, kilometraje, motivo)
     VALUES ('ENTREGA', $1, $2, $3, 'Asignación inicial (sin acta)') RETURNING id, codigo`,
    [veh.id, per.id, veh.kilometraje_actual],
  );
  const { id, codigo } = act.rows[0];
  const mo = (await client.query('SELECT chasis FROM motorizados WHERE activo_id = $1', [veh.id])).rows[0];
  await client.query(
    `INSERT INTO actividad_entrega
       (actividad_id, fecha, hora, receptor_nombre, receptor_ci, receptor_cargo, receptor_zona,
        veh_placa, veh_modelo, veh_tipo, veh_anho, veh_chasis, capacidad_carga_kg,
        cond_funcionamiento, cond_sin_danos, cond_fotos, observaciones, origen)
     VALUES ($1, $2, '00:00', $3, $4, $5, $6, $7, $8, $9, $10, $11, NULL, TRUE, TRUE, FALSE, $12, 'CARGA_INICIAL')`,
    [id, fecha, per.nombre, per.ci || null, per.cargo || null, per.zona || null,
     veh.placa, veh.modelo ?? null, veh.tipo_vehiculo ?? null, veh.anho ?? null, mo?.chasis ?? null,
     'Asignación cargada sin acta de entrega. Pendiente de regularizar con el acta firmada.'],
  );
  // La bitácora exige un usuario: se registra a nombre del superadmin (o del primer Administrador)
  const admin = (await client.query(
    `SELECT u.id FROM usuario u JOIN roles r ON r.id = u.rol_id
      WHERE r.nombre = 'Administrador'
      ORDER BY (LOWER(u.email) = LOWER($1)) DESC, u.id LIMIT 1`,
    [process.env.SUPERADMIN_EMAIL || 'joandanielrr0@gmail.com'],
  )).rows[0];
  if (admin) {
    await client.query(
      `INSERT INTO bitacora_auditoria (usuario_id, accion, tabla_afectada, registro_id, datos_nuevos)
       VALUES ($1, 'ENTREGA', 'actividad_vehicular', $2, $3)`,
      [admin.id, id, JSON.stringify({ tipo: 'ENTREGA', origen: 'CARGA_INICIAL', activo_id: veh.id, personal_id: per.id, fecha })],
    );
  } else {
    console.log('⚠️  No encontré un usuario Administrador: la asignación se guarda sin registro en la auditoría.');
  }

  // 5. Cómo queda
  const despues = (await client.query('SELECT situacion, comercial_actual, asignado_desde FROM v_vehiculos_control WHERE id = $1', [veh.id])).rows[0];
  console.log(`✅ Se creó la actividad ${codigo}. El vehículo quedaría: ${despues.situacion}, con ${despues.comercial_actual}, desde ${despues.asignado_desde}.`);

  if (aplicar) {
    await client.query('COMMIT');
    console.log('💾 Guardado.');
  } else {
    await client.query('ROLLBACK');
    console.log('↩️  Era una prueba: no se guardó nada. Para guardar agrega --aplicar');
  }
  client.release();
  await pool.end();
} catch (e) {
  await salir(1, `❌ ${e.message}`);
}
