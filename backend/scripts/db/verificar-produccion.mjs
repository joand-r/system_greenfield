/**
 * Verificación previa a subir a producción (Neon). SOLO LEE: no crea, no modifica ni borra nada.
 *
 *   npm run db:verificar                                              (revisa la base a la que apunte backend/.env)
 *   npm run db:verificar -- --archivo=database/datos-privados/solicitudes-mantenimiento.json   (además cruza el Excel de mantenimientos)
 *   ... --alias="Hilux BH=0003PBH;Moto Roja BH=0002PBH"   mismo formato que el importador: texto del Excel → placa real
 *
 * Te dice qué falta y dónde completarlo, con tres tipos de aviso:
 *   ❌  bloquea: hay que resolverlo antes de subir (migraciones pendientes, no hay Administrador…)
 *   ⚠️  falta completar: no rompe nada, pero esa parte del Excel no se importaría (vehículos sin registrar…)
 *   ✅  listo
 * Termina con código 1 si hay algún ❌, por si lo quieres encadenar en un comando.
 */
import fs from 'fs';
import path from 'path';
import { RAIZ_BACKEND, crearPool, cadenaConexion, esBaseLocal, argumento } from '../lib/entorno.mjs';

const MIGRACIONES = path.join(RAIZ_BACKEND, 'database', 'migrations');
const MARCA = '[Migrado del Excel 2023-2026]';
const TIPOS_ESPERADOS = ['Preventivo', 'Cambio de aceite', 'Frenos', 'Llantas', 'Batería', 'Correctivo'];

// ---------- utilidades ----------
const sinTildes = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const norm = (s) => sinTildes(s).toLowerCase().replace(/[^a-z0-9ñ ]+/g, ' ').replace(/\s+/g, ' ').trim();
const placaClave = (s) => sinTildes(s).toUpperCase().replace(/[^A-Z0-9]/g, '');
const parseAlias = (txt) => Object.fromEntries(String(txt || '').split(';').map((p) => p.split('=')).filter((p) => p.length === 2).map(([a, b]) => [placaClave(a), placaClave(b)]));
const parecePlaca = (s) => /^\d{3,4}[A-Z]{3}$/.test(placaClave(s));

const bloqueos = [];
const pendientes = [];
const ok = (m) => console.log(`  ✅ ${m}`);
const bloquea = (m, como) => { bloqueos.push(m); console.log(`  ❌ ${m}${como ? `\n       → ${como}` : ''}`); };
const falta = (m, donde) => { pendientes.push(m); console.log(`  ⚠️  ${m}${donde ? `\n       → ${donde}` : ''}`); };
const info = (m) => console.log(`     ${m}`);
const titulo = (t) => console.log(`\n${t}`);

// ---------- destino (sin mostrar usuario ni clave) ----------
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

try {
  // ---------- 1. migraciones ----------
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

  // ---------- 2. tablas y datos base ----------
  titulo('2) Datos base que necesita el sistema');
  const tablasClave = ['activo', 'motorizados', 'usuario', 'roles', 'taller', 'tipo_mantenimiento', 'solicitud_mantenimiento', 'actividad_vehicular', 'lugar', 'personal'];
  const sinTabla = [];
  for (const t of tablasClave) if (!(await existeTabla(t))) sinTabla.push(t);
  if (sinTabla.length) {
    bloquea(`Faltan tablas: ${sinTabla.join(', ')}`, 'Corre: npm run db:migrate');
  } else {
    const admin = Number((await db.query(`SELECT COUNT(*) FROM usuario u JOIN roles r ON r.id = u.rol_id WHERE r.nombre = 'Administrador'`)).rows[0].count);
    if (admin) ok(`Usuario Administrador: ${admin}`);
    else bloquea('No hay ningún usuario con rol Administrador.', 'Crea uno: npm run db:seed  (o desde la app)');

    const usuarios = Number((await db.query('SELECT COUNT(*) FROM usuario')).rows[0].count);
    info(`Usuarios en total: ${usuarios}`);

    const lugares = Number((await db.query('SELECT COUNT(*) FROM lugar')).rows[0].count);
    if (lugares) ok(`Lugares registrados: ${lugares}`); else falta('No hay lugares registrados.', 'Activos → Lugares → crear (los activos y propiedades cuelgan de un lugar).');

    const tipos = new Set((await db.query('SELECT nombre FROM tipo_mantenimiento')).rows.map((r) => norm(r.nombre)));
    const tiposFalta = TIPOS_ESPERADOS.filter((t) => !tipos.has(norm(t)));
    if (!tiposFalta.length) ok(`Tipos de mantenimiento del catálogo: ${tipos.size} (incluye los que usa el Excel)`);
    else falta(`Faltan tipos de mantenimiento: ${tiposFalta.join(', ')}`, 'Vehículos → Catálogos → Tipos de mantenimiento (sin ellos esos servicios quedan solo en observaciones).');

    const nTalleres = Number((await db.query('SELECT COUNT(*) FROM taller')).rows[0].count);
    info(`Talleres: ${nTalleres} (el importador crea los que falten)`);

    const porTipo = (await db.query(`SELECT tipo_activo, COUNT(*) AS n FROM activo GROUP BY 1 ORDER BY 1`)).rows;
    info(`Activos por tipo: ${porTipo.map((r) => `${r.tipo_activo} ${r.n}`).join(' · ') || '(ninguno)'}`);

    const vehiculosSistema = (await db.query(`SELECT mo.placa FROM motorizados mo JOIN activo a ON a.id = mo.activo_id WHERE a.tipo_activo = 'VEHICULO' AND mo.placa IS NOT NULL`)).rows;
    if (vehiculosSistema.length) ok(`Vehículos con placa: ${vehiculosSistema.length}`); else falta('No hay vehículos con placa registrados.', 'Activos → Registrar activo → Vehículo.');

    const migradas = Number((await db.query(`SELECT COUNT(*) FROM solicitud_mantenimiento WHERE observaciones LIKE $1`, [`%${MARCA}%`])).rows[0].count);
    if (migradas) info(`Ya hay ${migradas} solicitudes migradas del Excel: el importador NO las repite sin --forzar.`);

    // ---------- 3. Excel de mantenimientos ----------
    const archivo = argumento('archivo');
    if (archivo) {
      titulo('3) Excel de mantenimientos (cruce con la base)');
      if (!fs.existsSync(archivo)) {
        bloquea(`No existe el archivo: ${archivo}`, 'Revisa la ruta de --archivo=');
      } else {
        const filas = JSON.parse(fs.readFileSync(archivo, 'utf8'));
        info(`Filas del archivo: ${filas.length}`);
        const enSistema = new Set(vehiculosSistema.map((v) => placaClave(v.placa)));
        const alias = parseAlias(argumento('alias', ''));
        const claveReal = (p) => alias[placaClave(p)] || placaClave(p);
        if (Object.keys(alias).length) {
          info(`Alias aplicados: ${Object.keys(alias).length}`);
          for (const [de, a] of Object.entries(alias)) {
            if (!enSistema.has(a)) falta(`El alias apunta a la placa ${a}, que no existe como vehículo en esta base.`, 'Revisa la placa en Activos (o corrige el --alias).');
          }
        }

        const porPlaca = new Map();
        for (const f of filas) {
          const k = String(f.placa ?? '').trim();
          const o = porPlaca.get(k) || { n: 0, nombres: new Set(), ultima: '' };
          o.n++; if (f.nombre) o.nombres.add(f.nombre); if (String(f.fecha_envio) > o.ultima) o.ultima = String(f.fecha_envio);
          porPlaca.set(k, o);
        }
        const faltantes = [...porPlaca].filter(([p]) => !enSistema.has(claveReal(p)));
        const encontradas = porPlaca.size - faltantes.length;
        if (!faltantes.length) ok(`Las ${porPlaca.size} placas del Excel existen como vehículo.`);
        else {
          falta(`${faltantes.length} de ${porPlaca.size} placas del Excel no existen como vehículo (${filas.filter((f) => faltantes.some(([p]) => p === String(f.placa ?? '').trim())).length} filas se omitirían):`, 'Registra cada una en Activos → Registrar activo → Vehículo y vuelve a correr este script.');
          for (const [p, o] of faltantes.sort((a, b) => b[1].n - a[1].n)) {
            const nota = parecePlaca(p) ? '' : '   ← no parece una placa: regístralo con su placa real, o usa --alias="' + p + '=PLACA-REAL" en el importador';
            info(`   ${p.padEnd(14)} ${String(o.n).padStart(4)} fila(s)  última: ${o.ultima}${nota}`);
          }
        }
        info(`Placas que sí están: ${encontradas}`);

        const usuariosNombres = new Set((await db.query('SELECT nombre FROM usuario')).rows.map((r) => norm(r.nombre)));
        const personas = new Set(filas.map((f) => f.nombre).filter(Boolean));
        const sinUsuario = [...personas].filter((n) => !usuariosNombres.has(norm(n)));
        info(`Personas del Excel: ${personas.size} · con usuario en el sistema: ${personas.size - sinUsuario.length} · sin usuario: ${sinUsuario.length}`);
        info('   (las que no tienen usuario no bloquean: su solicitud queda a nombre del Administrador con el nombre escrito)');
      }
    } else {
      info('\n   Para cruzar también el Excel de mantenimientos agrega:');
      info('   npm run db:verificar -- --archivo=database/datos-privados/solicitudes-mantenimiento.json');
    }
  }
} catch (e) {
  console.error(`\n❌ Error durante la verificación: ${e.message}\n`);
  process.exitCode = 1;
} finally {
  db.release();
  await pool.end();
}

// ---------- resumen ----------
titulo('Resumen');
if (!bloqueos.length && !pendientes.length) console.log('  ✅ Todo listo para subir.\n');
else {
  if (bloqueos.length) console.log(`  ❌ ${bloqueos.length} cosa(s) que BLOQUEAN antes de subir.`);
  if (pendientes.length) console.log(`  ⚠️  ${pendientes.length} cosa(s) por completar (no bloquean).`);
  console.log('  Corrige lo indicado y vuelve a correr: npm run db:verificar\n');
}
if (bloqueos.length) process.exitCode = 1;
