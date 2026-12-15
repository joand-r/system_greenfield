/**
 * Importa el historial de solicitudes de mantenimiento del Excel antiguo (Jotform / Power Automate, 2023-2026).
 *
 *   npm run db:importar-mantenimientos -- --archivo=C:\ruta\solicitudes.json              (solo informe, no escribe nada)
 *   npm run db:importar-mantenimientos -- --archivo=C:\ruta\solicitudes.json --ejecutar   (escribe)
 *
 * Opciones:
 *   --crear-talleres                                    crea un taller por cada texto distinto del Excel (por defecto solo los conocidos; el resto va a "Otro taller (migrado)")
 *   --alias="Hilux BH=1234-ABC;Moto Roja BH=5678-XYZ"   placa del Excel que no es una placa → placa real del sistema
 *   --usuario=ID                                         usuario que figura como autor (por defecto, el primer Administrador)
 *   --forzar                                             permite importar otra vez aunque ya haya filas migradas
 *
 * Qué crea por cada fila del Excel:
 *   · Rechazada            → solicitud RECHAZADA.
 *   · Cualquier otro caso  → solicitud COMPLETADA + actividad de MANTENIMIENTO finalizada y validada (histórico, sin factura).
 *     (Las que decían Aprobado / En el taller / Pendiente se cargan cerradas: casi todas son de meses atrás.)
 *   · Filas repetidas (misma placa, fecha y kilometraje) se unen en una sola: se conserva la más avanzada.
 *   · Quien pidió el servicio: si su nombre coincide con un usuario del sistema, la solicitud queda a su nombre;
 *     si no, queda como solicitud del encargado con el nombre escrito (colaborador_nombre).
 *
 * Durante la carga se apagan dos validaciones que solo tienen sentido para datos nuevos (kilometraje que no retrocede y
 * cruce de fechas entre actividades) y se vuelven a encender en la misma transacción.
 * Todo se hace en una transacción: si algo falla, no se guarda nada.
 */
import fs from 'fs';
import { crearPool, argumento } from '../lib/entorno.mjs';

const MARCA = '[Migrado del Excel 2023-2026]';

// ---------- utilidades ----------
const sinTildes = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const norm = (s) => sinTildes(s).toLowerCase().replace(/[^a-z0-9ñ ]+/g, ' ').replace(/\s+/g, ' ').trim();
const placaClave = (s) => sinTildes(s).toUpperCase().replace(/[^A-Z0-9]/g, '');
const titulo = (s) => String(s).toLowerCase().replace(/(^|\s)(\S)/g, (_, a, b) => a + b.toUpperCase());
const PRIORIDAD = { FINALIZADO: 5, EN_TALLER: 4, APROBADO: 3, PENDIENTE: 2, RECHAZADA: 1 };

const OTRO_TALLER = 'Otro taller (migrado)';
const crearTodos = process.argv.includes('--crear-talleres');
// Talleres conocidos: se crean si no existen. Lo demás (tiendas, textos sueltos…) cae en OTRO_TALLER, salvo con --crear-talleres
const CONOCIDOS = new Set(['Feria del Automóvil', 'Saldias', 'Ferrara', 'Toyosa', 'Tacuné', 'Widman', 'Yuasa', 'Suarez Motors', 'Andrés Lubricantes', 'Taller de motos San Ignacio', 'Taller San Ignacio', 'Truck Globo Wilevol', 'Racing Fashion']);

/** Nombre canónico de un taller a partir de lo que se escribió en el formulario */
const canonicoTaller = (texto) => {
  const n = norm(texto);
  if (!n || /coordinacion/.test(n)) return OTRO_TALLER;
  if (/feria.*auto|feria automovil/.test(n)) return 'Feria del Automóvil';
  if (/^saldias/.test(n)) return 'Saldias';
  if (/^ferrara/.test(n)) return 'Ferrara';
  if (/^toyosa/.test(n)) return 'Toyosa';
  if (/^tacune/.test(n)) return 'Tacuné';
  if (/^widman/.test(n)) return 'Widman';
  if (/^yuasa/.test(n)) return 'Yuasa';
  if (/suarez motors/.test(n)) return 'Suarez Motors';
  if (/lib?ricantes|lubricantes/.test(n)) return 'Andrés Lubricantes';
  if (/san ignacio/.test(n) && /moto/.test(n)) return 'Taller de motos San Ignacio';
  if (/san ignacio/.test(n)) return 'Taller San Ignacio';
  if (/wilevol|globo/.test(n)) return 'Truck Globo Wilevol';
  if (/racing/.test(n)) return 'Racing Fashion';
  return titulo(n);
};

/** Taller que se usará: el conocido, el que ya existe en el sistema, o el genérico */
const resolverTaller = (texto, existentes) => {
  const canon = canonicoTaller(texto);
  if (CONOCIDOS.has(canon) || existentes.has(norm(canon)) || crearTodos) return canon;
  return OTRO_TALLER;
};

/** Tipos del catálogo (por nombre) que corresponden a cada servicio del formulario */
const tipoDeServicio = (servicio) => {
  const n = norm(servicio);
  if (/rutinario|preventivo/.test(n)) return 'Preventivo';
  if (/aceite/.test(n)) return 'Cambio de aceite';
  if (/freno|balata|disco/.test(n)) return 'Frenos';
  if (/llanta/.test(n)) return 'Llantas';
  if (/bateria/.test(n)) return 'Batería';
  if (/reparaci|correctivo/.test(n)) return 'Correctivo';
  return null;
};

const parseAlias = (txt) => Object.fromEntries(String(txt || '').split(';').map((p) => p.split('=')).filter((p) => p.length === 2).map(([a, b]) => [placaClave(a), placaClave(b)]));
const hora = (t, def) => (t && /^\d{2}:\d{2}$/.test(t) ? t : def);
const sumarMin = (t, min) => { const [h, m] = t.split(':').map(Number); const x = Math.min(h * 60 + m + min, 23 * 60 + 59); return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`; };

// ---------- lectura y unión de filas repetidas ----------
const archivo = argumento('archivo');
if (!archivo || !fs.existsSync(archivo)) { console.error('Indica el archivo: --archivo=C:\\ruta\\solicitudes.json'); process.exit(1); }
const ejecutar = process.argv.includes('--ejecutar');
const forzar = process.argv.includes('--forzar');
const alias = parseAlias(argumento('alias', ''));

const filas = JSON.parse(fs.readFileSync(archivo, 'utf8'));
const grupos = new Map();
for (const f of filas) {
  const k = `${placaClave(f.placa)}|${f.fecha_envio}|${f.km}`;
  if (!grupos.has(k)) grupos.set(k, []);
  grupos.get(k).push(f);
}
let unidas = 0;
const registros = [...grupos.values()].map((g) => {
  g.sort((a, b) => PRIORIDAD[b.estado] - PRIORIDAD[a.estado] || a.fila - b.fila);
  const base = { ...g[0], filas: g.map((x) => x.fila) };
  if (g.length > 1) {
    unidas += g.length - 1;
    base.servicios = [...new Set(g.flatMap((x) => x.servicios))];
    base.proveedores = [...new Set(g.flatMap((x) => x.proveedores))];
    base.observaciones = [...new Set(g.map((x) => x.observaciones).filter(Boolean))].join('\n') || null;
  }
  return base;
}).sort((a, b) => a.fecha_envio.localeCompare(b.fecha_envio) || a.fila - b.fila);

// ---------- datos del sistema ----------
const pool = crearPool();
const db = await pool.connect();
try {
  const vehiculos = new Map((await db.query(`SELECT mo.activo_id, mo.placa FROM motorizados mo JOIN activo a ON a.id = mo.activo_id WHERE a.tipo_activo = 'VEHICULO' AND mo.placa IS NOT NULL`)).rows.map((r) => [placaClave(r.placa), Number(r.activo_id)]));
  const talleres = new Map((await db.query(`SELECT id, nombre FROM taller`)).rows.map((r) => [norm(r.nombre), { id: Number(r.id), nombre: r.nombre }]));
  const tipos = new Map((await db.query(`SELECT id, nombre FROM tipo_mantenimiento`)).rows.map((r) => [norm(r.nombre), Number(r.id)]));
  const usuarios = new Map((await db.query(`SELECT id, nombre, personal_id FROM usuario`)).rows.map((r) => [norm(r.nombre), { id: Number(r.id), personal_id: r.personal_id ? Number(r.personal_id) : null }]));
  const personal = new Map((await db.query(`SELECT id, nombre FROM personal`)).rows.map((r) => [norm(r.nombre), Number(r.id)]));
  const autorId = argumento('usuario')
    ? Number(argumento('usuario'))
    : Number((await db.query(`SELECT u.id FROM usuario u JOIN roles r ON r.id = u.rol_id WHERE r.nombre = 'Administrador' ORDER BY u.id LIMIT 1`)).rows[0]?.id);
  if (!autorId) throw new Error('No hay un usuario Administrador: indica uno con --usuario=ID');

  const yaMigradas = Number((await db.query(`SELECT COUNT(*) FROM solicitud_mantenimiento WHERE observaciones LIKE $1`, [`%${MARCA}%`])).rows[0].count);

  // ---------- plan ----------
  const sinVehiculo = new Map(); // placa → filas
  const talleresNuevos = new Map(); // nombre canónico → cantidad
  const textosOtro = new Map(); // textos que cayeron en el taller genérico
  const tallerExcel = new Map(); // texto del Excel → canónico
  const personasSinUsuario = new Map();
  const serviciosSinTipo = new Map();
  const plan = [];
  for (const r of registros) {
    const clave = placaClave(r.placa);
    const activoId = vehiculos.get(alias[clave] || clave);
    if (!activoId) { sinVehiculo.set(r.placa, [...(sinVehiculo.get(r.placa) || []), ...r.filas]); continue; }

    const canon = resolverTaller(r.proveedores[0], talleres);
    tallerExcel.set(r.proveedores[0] || '(vacío)', canon);
    if (canon === OTRO_TALLER && r.proveedores[0]) textosOtro.set(r.proveedores[0], (textosOtro.get(r.proveedores[0]) || 0) + 1);
    const tallerExistente = talleres.get(norm(canon));
    if (!tallerExistente) talleresNuevos.set(canon, (talleresNuevos.get(canon) || 0) + 1);

    const u = usuarios.get(norm(r.nombre));
    if (!u) personasSinUsuario.set(r.nombre, (personasSinUsuario.get(r.nombre) || 0) + 1);

    const tiposIds = [];
    for (const s of r.servicios) {
      const t = tipoDeServicio(s);
      const id = t ? tipos.get(norm(t)) : null;
      if (id) tiposIds.push(id); else serviciosSinTipo.set(s, (serviciosSinTipo.get(s) || 0) + 1);
    }
    plan.push({ r, activoId, canon, tallerExistente, usuario: u, personalId: u?.personal_id ?? personal.get(norm(r.nombre)) ?? null, tiposIds: [...new Set(tiposIds)] });
  }

  // ---------- informe ----------
  const cuenta = (m) => [...m.entries()].sort((a, b) => b[1] - a[1]);
  const estados = {};
  for (const p of plan) estados[p.r.estado] = (estados[p.r.estado] || 0) + 1;
  console.log(`\nExcel: ${filas.length} filas → ${registros.length} registros (${unidas} repetidos unidos)`);
  console.log(`Se importarían: ${plan.length}  ·  Sin vehículo en el sistema: ${registros.length - plan.length}`);
  console.log('Por estado del Excel:', estados, '→ todo cerrado salvo RECHAZADA');
  if (sinVehiculo.size) {
    console.log('\nPLACAS SIN VEHÍCULO (se omiten; usa --alias="placa del Excel=placa real" o registra el vehículo):');
    for (const [p, fs_] of sinVehiculo) console.log(`  ${p.padEnd(16)} ${fs_.length} fila(s)`);
  }
  console.log('\nTALLERES (texto del Excel → taller del sistema):');
  const porTaller = new Map();
  for (const p of plan) porTaller.set(p.canon, (porTaller.get(p.canon) || 0) + 1);
  for (const [c, n] of cuenta(porTaller)) console.log(`  ${c.padEnd(32)} ${String(n).padStart(4)} solicitudes  ${talleres.has(norm(c)) ? 'ya existe' : 'SE CREARÁ'}`);
  if (talleresNuevos.size) console.log(`  → ${talleresNuevos.size} taller(es) nuevo(s), con dirección "Sin dirección (migrado)"`);
  if (textosOtro.size) {
    console.log(`\nTEXTOS que no son un taller conocido (van a "${OTRO_TALLER}"; el texto original queda en las observaciones). Con --crear-talleres se crearía un taller por cada uno:`);
    for (const [t, c] of cuenta(textosOtro).slice(0, 15)) console.log(`  ${String(c).padStart(4)}  ${t.slice(0, 60)}`);
    if (textosOtro.size > 15) console.log(`  … y ${textosOtro.size - 15} más`);
  }
  console.log(`\nPERSONAS: ${plan.filter((p) => p.usuario).length} solicitudes con usuario del sistema; ${plan.filter((p) => !p.usuario).length} quedan como "solicitud del encargado" con el nombre escrito:`);
  for (const [n, c] of cuenta(personasSinUsuario).slice(0, 40)) console.log(`  ${n.padEnd(28)} ${c}`);
  console.log(`\nSERVICIOS sin tipo del catálogo (quedan en las observaciones): ${serviciosSinTipo.size}`);
  for (const [s, c] of cuenta(serviciosSinTipo).slice(0, 12)) console.log(`  ${String(c).padStart(4)}  ${s.slice(0, 70)}`);
  console.log(`\nKilometraje en 0 o vacío: ${plan.filter((p) => p.r.km === 0).length} · Autor de la carga: usuario ${autorId}`);
  if (yaMigradas) console.log(`\n⚠️  Ya hay ${yaMigradas} solicitudes migradas antes. ${forzar ? 'Se importará otra vez (--forzar).' : 'No se importa de nuevo sin --forzar.'}`);

  if (!ejecutar) { console.log('\n(Solo informe: no se escribió nada. Para cargar, agrega --ejecutar)\n'); process.exit(0); }
  if (yaMigradas && !forzar) { console.error('\nAbortado: ya existen solicitudes migradas.'); process.exit(1); }

  // ---------- carga ----------
  await db.query('BEGIN');
  await db.query('ALTER TABLE actividad_vehicular DISABLE TRIGGER trg_actvehic_km');
  await db.query('ALTER TABLE actividad_mantenimiento DISABLE TRIGGER trg_mant_cruce');

  const idTaller = new Map([...talleres.entries()].map(([k, v]) => [k, v.id]));
  for (const nombre of talleresNuevos.keys()) {
    const { rows } = await db.query(`INSERT INTO taller (nombre, direccion) VALUES ($1, 'Sin dirección (migrado)') RETURNING id`, [nombre]);
    idTaller.set(norm(nombre), Number(rows[0].id));
  }

  let nSol = 0, nAct = 0, nRech = 0;
  for (const p of plan) {
    const r = p.r;
    const tallerId = idTaller.get(norm(p.canon));
    const rutinario = r.servicios.some((s) => /rutinario|preventivo/i.test(sinTildes(s)));
    const reparacion = !rutinario || r.servicios.some((s) => !/rutinario|preventivo/i.test(sinTildes(s)));
    const otros = r.proveedores.slice(1);
    const tallerTexto = p.canon === OTRO_TALLER && r.proveedores[0] ? `Taller indicado en el formulario: ${r.proveedores[0]}` : null;
    const obs = [
      r.observaciones,
      r.servicios.length ? `Servicios pedidos: ${r.servicios.join(', ')}` : null,
      tallerTexto,
      otros.length ? `Otros talleres consultados: ${otros.join(', ')}` : null,
      `${MARCA} (fila${r.filas.length > 1 ? 's' : ''} ${r.filas.join(', ')})`,
    ].filter(Boolean).join('\n');

    const fechaServicio = r.fecha_real || r.agenda_fecha || r.fecha_envio;
    const horaIni = hora(r.agenda_inicio, '08:00');
    const horaFin = hora(r.agenda_fin, sumarMin(horaIni, 30));
    const envioTs = `${r.fecha_envio} 08:00:00`;
    const aprobTs = `${r.fecha_aprobacion || r.fecha_envio} 12:00:00`;
    const rechazada = r.estado === 'RECHAZADA';

    let actividadId = null;
    if (!rechazada) {
      const a = await db.query(
        `INSERT INTO actividad_vehicular (tipo, activo_id, kilometraje, motivo, estado, usuario_id, personal_id, created_at, updated_at)
         VALUES ('MANTENIMIENTO', $1, $2, $3, 'FINALIZADA', $4, $5, $6, $6) RETURNING id`,
        [p.activoId, r.km, r.servicios.join(', ') || null, autorId, p.personalId, `${fechaServicio} ${horaIni}:00`],
      );
      actividadId = Number(a.rows[0].id);
      await db.query(
        `INSERT INTO actividad_mantenimiento (actividad_id, fecha_inicio, hora_inicio, fecha_fin, hora_fin, observacion, taller_id, validacion, validacion_nota, validado_por, validado_at)
         VALUES ($1, $2, $3, $2, $4, $5, $6, 'VALIDADO', 'Histórico migrado desde el Excel (sin factura)', $7, $8)`,
        [actividadId, fechaServicio, horaIni, horaFin > horaIni ? horaFin : '23:59', r.observaciones, tallerId, autorId, `${fechaServicio} ${horaFin}:00`],
      );
      for (const t of p.tiposIds) await db.query(`INSERT INTO mantenimiento_detalle (mantenimiento_id, tipo_mantenimiento_id, realizado) VALUES ($1, $2, TRUE) ON CONFLICT DO NOTHING`, [actividadId, t]);
      nAct++;
    }

    const esDeUsuario = !!p.usuario;
    const s = await db.query(
      `INSERT INTO solicitud_mantenimiento
         (activo_id, estado, kilometraje, es_rutinario, es_reparacion, taller_id, observaciones, fecha_agenda, hora_agenda_inicio, hora_agenda_fin,
          firmada_at, reservada_at, motivo_rechazo, actividad_id, created_at, updated_at, comercial_id, origen, creada_por, colaborador_nombre)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $15, $16, $17, $18, $19) RETURNING id`,
      [
        p.activoId, rechazada ? 'RECHAZADA' : 'COMPLETADA', r.km, rutinario, reparacion, tallerId, obs,
        r.agenda_fecha || (rechazada ? null : fechaServicio), r.agenda_inicio ? horaIni : null, r.agenda_inicio ? (horaFin > horaIni ? horaFin : null) : null,
        rechazada ? null : aprobTs, rechazada ? null : aprobTs, rechazada ? (r.observaciones || 'Rechazada (migrado desde el Excel)') : null, actividadId, envioTs,
        esDeUsuario ? p.usuario.id : autorId, esDeUsuario ? 'COMERCIAL' : 'ENCARGADO', esDeUsuario ? null : autorId, esDeUsuario ? null : r.nombre,
      ],
    );
    const solId = Number(s.rows[0].id);
    for (const t of p.tiposIds) await db.query(`INSERT INTO solicitud_mantenimiento_detalle (solicitud_id, tipo_mantenimiento_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [solId, t]);
    nSol++; if (rechazada) nRech++;
  }

  await db.query('ALTER TABLE actividad_vehicular ENABLE TRIGGER trg_actvehic_km');
  await db.query('ALTER TABLE actividad_mantenimiento ENABLE TRIGGER trg_mant_cruce');
  await db.query('COMMIT');
  console.log(`\n✅ Listo: ${nSol} solicitudes (${nRech} rechazadas) y ${nAct} mantenimientos finalizados. Talleres nuevos: ${talleresNuevos.size}.\n`);
} catch (e) {
  await db.query('ROLLBACK').catch(() => {});
  console.error('\n❌ No se guardó nada:', e.message, '\n');
  process.exitCode = 1;
} finally {
  db.release();
  await pool.end();
}
