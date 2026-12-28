import fs from 'fs';
import path from 'path';
import { RAIZ_BACKEND, crearPool, cadenaConexion, esBaseLocal } from '../lib/entorno.mjs';

const MIGRACIONES = path.join(RAIZ_BACKEND, 'database', 'migrations');

const bloqueos = [];
const pendientes = [];
const ok = (m) => console.log(`  ✅ ${m}`);
const bloquea = (m, como) => { bloqueos.push(m); console.log(`  ❌ ${m}${como ? `\n       → ${como}` : ''}`); };
const falta = (m, donde) => { pendientes.push(m); console.log(`  ⚠️  ${m}${donde ? `\n       → ${donde}` : ''}`); };
const info = (m) => console.log(`     ${m}`);
const titulo = (t) => console.log(`\n${t}`);

const cadena = cadenaConexion();
let destino;
if (cadena) {
  try { const u = new URL(cadena); destino = { host: u.hostname, base: u.pathname.replace(/^\//, '') }; } catch { destino = { host: '(cadena no válida)', base: '?' }; }
} else {
  destino = { host: process.env.DB_HOST || 'localhost', base: process.env.DB_NAME || 'activos_greenfield' };
}
const local = esBaseLocal();

console.log('\n🔎 Verificación previa a producción (solo lectura)');
console.log(`   Base:  ${destino.base}`);
console.log(`   Host:  ${destino.host}  →  ${local ? 'LOCAL (tu PC)' : 'REMOTA (producción)'}`);
if (!local && /-pooler/.test(destino.host)) console.log('   ⚠️  El host tiene "-pooler": para migrar usa la cadena DIRECTA de Neon (sin -pooler).');

const pool = crearPool();
let db;
try {
  db = await pool.connect();
  await db.query('SET default_transaction_read_only = on');
} catch (e) {
  console.error(`\n❌ No se pudo conectar: ${e.message}\n   Revisa DATABASE_URL en backend/.env (cadena directa de Neon).\n`);
  await pool.end().catch(() => {});
  process.exit(1);
}

const existeTabla = async (t) => (await db.query(`SELECT to_regclass($1) AS r`, [`public.${t}`])).rows[0].r !== null;
const contar = async (sql) => Number((await db.query(sql)).rows[0].count);

try {
  titulo('1) Migraciones');
  const archivos = fs.readdirSync(MIGRACIONES).filter((f) => f.endsWith('.mjs')).map((f) => f.replace(/\.mjs$/, '')).sort();
  const prefijos = new Map();
  for (const a of archivos) { const n = a.slice(0, 3); prefijos.set(n, [...(prefijos.get(n) || []), a]); }
  const repetidos = [...prefijos.values()].filter((v) => v.length > 1);
  if (repetidos.length) bloquea(`Hay números de migración repetidos: ${repetidos.map((v) => v.join(' + ')).join(' | ')}`, 'Quedó un archivo viejo en database/migrations: bórralo a mano.');

  const hayHistorial = await existeTabla('schema_migrations');
  const hechas = hayHistorial ? (await db.query('SELECT version FROM schema_migrations ORDER BY version')).rows.map((r) => r.version) : [];
  const pend = archivos.filter((a) => !hechas.includes(a));
  const sinArchivo = hechas.filter((h) => !archivos.includes(h));
  info(`Archivos: ${archivos.length}  ·  Ejecutadas en esta base: ${hechas.length}`);
  if (!hayHistorial) bloquea('La base no tiene historial de migraciones (¿base vacía?)', 'Corre: npm run db:migrate');
  else if (pend.length) bloquea(`Faltan ${pend.length} migración(es): ${pend.join(', ')}`, 'Corre: npm run db:migrate  (ANTES del git push)');
  else ok('Todas las migraciones están aplicadas.');
  if (sinArchivo.length) info(`Historial con nombres sin archivo (el migrate los limpia solo si son de la serie antigua): ${sinArchivo.join(', ')}`);

  titulo('2) Datos base que necesita el sistema');
  const tablasClave = ['activo', 'motorizados', 'usuario', 'roles', 'taller', 'tipo_mantenimiento', 'solicitud_mantenimiento', 'actividad_vehicular', 'lugar', 'personal'];
  const sinTabla = [];
  for (const t of tablasClave) if (!(await existeTabla(t))) sinTabla.push(t);
  if (sinTabla.length) {
    bloquea(`Faltan tablas: ${sinTabla.join(', ')}`, 'Corre: npm run db:migrate');
  } else {
    const admin = await contar(`SELECT COUNT(*) FROM usuario u JOIN roles r ON r.id = u.rol_id WHERE r.nombre = 'Administrador'`);
    if (admin) ok(`Usuario Administrador: ${admin}`);
    else bloquea('No hay ningún usuario con rol Administrador.', 'Crea uno: npm run db:seed  (o desde la app)');

    info(`Usuarios en total: ${await contar('SELECT COUNT(*) FROM usuario')}`);

    const lugares = await contar('SELECT COUNT(*) FROM lugar');
    if (lugares) ok(`Lugares registrados: ${lugares}`);
    else falta('No hay lugares registrados.', 'Activos → Lugares → crear (los activos y propiedades cuelgan de un lugar).');

    const tipos = await contar('SELECT COUNT(*) FROM tipo_mantenimiento');
    if (tipos) ok(`Tipos de mantenimiento: ${tipos}`);
    else falta('No hay tipos de mantenimiento.', 'Vehículos → Catálogos → Tipos de mantenimiento.');

    info(`Talleres: ${await contar('SELECT COUNT(*) FROM taller')}`);

    const porTipo = (await db.query(`SELECT tipo_activo, COUNT(*) AS n FROM activo GROUP BY 1 ORDER BY 1`)).rows;
    info(`Activos por tipo: ${porTipo.map((r) => `${r.tipo_activo} ${r.n}`).join(' · ') || '(ninguno)'}`);

    const vehiculos = await contar(`SELECT COUNT(*) FROM motorizados mo JOIN activo a ON a.id = mo.activo_id WHERE a.tipo_activo = 'VEHICULO' AND mo.placa IS NOT NULL`);
    if (vehiculos) ok(`Vehículos con placa: ${vehiculos}`);
    else falta('No hay vehículos con placa registrados.', 'Activos → Registrar activo → Vehículo.');
  }
} catch (e) {
  console.error(`\n❌ Error durante la verificación: ${e.message}\n`);
  process.exitCode = 1;
} finally {
  db.release();
  await pool.end();
}

titulo('Resumen');
if (!bloqueos.length && !pendientes.length) console.log('  ✅ Todo listo para subir.\n');
else {
  if (bloqueos.length) console.log(`  ❌ ${bloqueos.length} cosa(s) que BLOQUEAN antes de subir.`);
  if (pendientes.length) console.log(`  ⚠️  ${pendientes.length} cosa(s) por completar (no bloquean).`);
  console.log('  Corrige lo indicado y vuelve a correr: npm run db:verificar\n');
}
if (bloqueos.length) process.exitCode = 1;
