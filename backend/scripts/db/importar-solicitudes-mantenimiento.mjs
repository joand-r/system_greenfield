/**
 * Importa el historial de solicitudes de mantenimiento del Excel antiguo (Jotform / Power Automate, 2023-2026).
 *
 *   npm run db:importar-mantenimientos -- --archivo=C:\ruta\solicitudes.json              (solo informe, no escribe nada)
 *   npm run db:importar-mantenimientos -- --archivo=C:\ruta\solicitudes.json --ejecutar   (escribe)
 *
 * Opciones:
 *   --crear-talleres                                    crea un taller por cada texto distinto del Excel (por defecto solo los conocidos; el resto va a "Otro taller (migrado)")
 *   --alias="Hilux BH=1234-ABC;Moto Roja BH=5678-XYZ"   placa del Excel que no es una placa → placa real del sistema
 *   --persona="MAYRA CADIMA=MAIRA CADIMA"                nombre del Excel mal escrito → nombre real en Personal (varios, separados por ;)
 *   --usuario=ID                                         usuario que figura como autor (por defecto, el primer Administrador)
 *   --forzar                                             permite importar otra vez aunque ya haya filas migradas
 *
 * Cambio de aceite: solo el aceite de MOTOR usa el tipo «Cambio de aceite». El de caja, corona, dirección, transmisión o roster
 * no se asigna a ningún tipo por ahora (queda en las observaciones) hasta que esos tipos existan en el catálogo.
 *
 * Tipos de mantenimiento: además de los 6 del catálogo, si el Excel trae Alineamiento y balanceo, Aire acondicionado,
 * Chaperío y pintura o Suspensión, esos tipos se CREAN (solo los que falten) y se asignan a cada mantenimiento.
 *
 * Qué crea por cada fila del Excel:
 *   · Rechazada            → solicitud RECHAZADA.
 *   · Cualquier otro caso  → solicitud COMPLETADA + actividad de MANTENIMIENTO finalizada y validada (histórico, sin factura).
 *     (Las que decían Aprobado / En el taller / Pendiente se cargan cerradas: casi todas son de meses atrás.)
 *   · Filas repetidas (misma placa, fecha y kilometraje) se unen en una sola: se conserva la más avanzada.
 *   · Quien pidió el servicio: se busca su nombre en PERSONAL (aunque esté inactivo) y de ahí su usuario (usuario.personal_id).
 *     Con usuario → la solicitud queda a su nombre. Sin usuario (ya no está en la empresa, p. ej.) → solicitud del encargado
 *     con su nombre guardado (colaborador_nombre), así el historial no pierde quién la pidió.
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

/** Tipos que no están en el catálogo base: el importador los crea si el Excel los usa */
const TIPOS_NUEVOS = ['Alineamiento y balanceo', 'Aire acondicionado', 'Chaperío y pintura', 'Suspensión'];

/**
 * ¿Es un cambio de aceite de MOTOR? (el único que cuenta para la alerta de aceite)
 * No cuentan: el aceite de caja, corona, dirección hidráulica, transmisión o roster (se agregarán como tipos aparte),
 * ni "bomba de aceite" (es una reparación) ni "aumento de aceite" (solo se completó el nivel).
 */
const esAceiteMotor = (n) =>
  /aceite/.test(n) &&
  !/bomba de aceite|aumento de aceite|aumentar aceite/.test(n) &&
  (!/caja|corona|direccion|transmision|roster|hidraul/.test(n) || /aceite (de )?motor(?! de caja)/.test(n));

/** Tipos del catálogo (por nombre) que corresponden a cada servicio del formulario (puede ser más de uno) */
const tiposDeServicio = (servicio) => {
  const n = norm(servicio);
  if (/rutinario|preventivo/.test(n)) return esAceiteMotor(n) ? ['Preventivo', 'Cambio de aceite'] : ['Preventivo'];
  if (/aceite/.test(n)) return esAceiteMotor(n) ? ['Cambio de aceite'] : [];
  if (/freno|balata|disco/.test(n)) return ['Frenos'];
  if (/llanta/.test(n)) return ['Llantas'];
  if (/bateria/.test(n)) return ['Batería'];
  if (/reparaci|correctivo/.test(n)) return ['Correctivo'];
  if (/alinea|balanceo/.test(n)) return ['Alineamiento y balanceo'];
  if (/aire acond/.test(n)) return ['Aire acondicionado'];
  if (/chaper|pintur/.test(n)) return ['Chaperío y pintura'];
  if (/suspension/.test(n)) return ['Suspensión'];
  return [];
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
const aliasPersona = Object.fromEntries(String(argumento('persona', '')).split(';').map((p) => p.split('=')).filter((p) => p.length === 2).map(([a, b]) => [norm(a), b.trim()]));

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
  const filasUsuario = (await db.query(`SELECT id, nombre, personal_id FROM usuario ORDER BY id`)).rows;
  const usuarioPorNombre = new Map(filasUsuario.map((r) => [norm(r.nombre), { id: Number(r.id), personal_id: r.personal_id ? Number(r.personal_id) : null }]));
  const usuarioPorPersonal = new Map();
  for (const r of filasUsuario) if (r.personal_id && !usuarioPorPersonal.has(Number(r.personal_id))) usuarioPorPersonal.set(Number(r.personal_id), { id: Number(r.id), personal_id: Number(r.personal_id) });
  const tokens = (x) => norm(x).split(' ').filter(Boolean);
  const personalRows = (await db.query(`SELECT id, nombre, estado FROM personal`)).rows.map((r) => ({ id: Number(r.id), nombre: r.nombre, estado: r.estado, n: norm(r.nombre), t: tokens(r.nombre) }));

  /** Busca a la persona en Personal: nombre igual, o (si tiene 2+ palabras) uno contenido en el otro. Si hay varias, prefiere la única ACTIVA. */
  const buscarPersonal = (nombre) => {
    const n = norm(nombre);
    let cand = personalRows.filter((p) => p.n === n);
    if (!cand.length) {
      const t = tokens(nombre);
      if (t.length < 2) return {};
      cand = personalRows.filter((p) => p.t.length >= 2 && (t.every((x) => p.t.includes(x)) || p.t.every((x) => t.includes(x))));
    }
    if (cand.length > 1) { const act = cand.filter((p) => p.estado === 'ACTIVO'); if (act.length === 1) cand = act; }
    if (cand.length === 1) return { p: cand[0] };
    return cand.length ? { ambiguo: cand } : {};
  };
  const personaCache = new Map();
  const resolverPersona = (nombreExcel) => {
    if (personaCache.has(nombreExcel)) return personaCache.get(nombreExcel);
    const nombre = aliasPersona[norm(nombreExcel)] || nombreExcel;
    const { p, ambiguo } = buscarPersonal(nombre);
    const usuario = (p && usuarioPorPersonal.get(p.id)) || usuarioPorNombre.get(norm(nombre)) || null;
    const res = { nombreMostrar: p?.nombre || nombre, personalId: p?.id ?? usuario?.personal_id ?? null, usuario, enPersonal: !!p, estado: p?.estado, ambiguo };
    personaCache.set(nombreExcel, res);
    return res;
  };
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

    const persona = resolverPersona(r.nombre);
    const u = persona.usuario;

    const tiposNombres = [];
    for (const s of r.servicios) {
      const validos = tiposDeServicio(s).filter((t) => tipos.has(norm(t)) || TIPOS_NUEVOS.includes(t));
      if (validos.length) tiposNombres.push(...validos);
      else serviciosSinTipo.set(s, (serviciosSinTipo.get(s) || 0) + 1);
    }
    plan.push({ r, activoId, canon, tallerExistente, usuario: u, personalId: persona.personalId, nombreMostrar: persona.nombreMostrar, tiposNombres: [...new Set(tiposNombres)] });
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
  const porTipo = new Map();
  for (const p of plan) for (const t of p.tiposNombres) porTipo.set(t, (porTipo.get(t) || 0) + 1);
  const tiposPorCrear = TIPOS_NUEVOS.filter((t) => !tipos.has(norm(t)) && porTipo.has(t));
  console.log('\nTIPOS DE MANTENIMIENTO que se asignan:');
  for (const [t, n] of cuenta(porTipo)) console.log(`  ${t.padEnd(26)} ${String(n).padStart(4)} solicitudes  ${tipos.has(norm(t)) ? 'ya existe' : 'SE CREARÁ'}`);

  const solicitudesDe = new Map();
  for (const p of plan) solicitudesDe.set(p.r.nombre, (solicitudesDe.get(p.r.nombre) || 0) + 1);
  const grupos2 = { conUsuario: [], sinUsuario: [], noEstan: [], ambiguas: [] };
  for (const [nombre, n] of solicitudesDe) {
    const pe = resolverPersona(nombre);
    const fila = { nombre, n, pe };
    if (pe.ambiguo) grupos2.ambiguas.push(fila);
    else if (pe.usuario) grupos2.conUsuario.push(fila);
    else if (pe.enPersonal) grupos2.sinUsuario.push(fila);
    else grupos2.noEstan.push(fila);
  }
  const suma = (a) => a.reduce((t, f) => t + f.n, 0);
  console.log(`\nPERSONAS (${solicitudesDe.size} nombres en el Excel; se buscan en Personal y de ahí su usuario):`);
  console.log(`  ✅ Con usuario:                         ${String(grupos2.conUsuario.length).padStart(3)} personas · ${suma(grupos2.conUsuario)} solicitudes (quedan a su nombre)`);
  console.log(`  🕘 En Personal, sin usuario:            ${String(grupos2.sinUsuario.length).padStart(3)} personas · ${suma(grupos2.sinUsuario)} solicitudes (se guarda su nombre en el historial)`);
  for (const f of grupos2.sinUsuario.sort((a, b) => b.n - a.n)) console.log(`       ${f.nombre.padEnd(28)} ${String(f.n).padStart(3)}  → ${f.pe.nombreMostrar} (${f.pe.estado})`);
  if (grupos2.noEstan.length) {
    console.log(`  ⚠️  NO están en Personal:                ${String(grupos2.noEstan.length).padStart(3)} personas · ${suma(grupos2.noEstan)} solicitudes (se guarda el nombre escrito en el Excel)`);
    for (const f of grupos2.noEstan.sort((a, b) => b.n - a.n)) console.log(`       ${f.nombre.padEnd(28)} ${String(f.n).padStart(3)}   (si es un error de escritura: --persona="${f.nombre}=NOMBRE EN PERSONAL")`);
  }
  if (grupos2.ambiguas.length) {
    console.log(`  ⚠️  Coinciden con VARIAS personas:        ${String(grupos2.ambiguas.length).padStart(3)}`);
    for (const f of grupos2.ambiguas) console.log(`       ${f.nombre.padEnd(28)} ${String(f.n).padStart(3)}  → ${f.pe.ambiguo.map((x) => `${x.nombre} (${x.estado})`).join(' | ')}`);
  }
  console.log(`\nSERVICIOS sin tipo del catálogo (quedan en las observaciones): ${serviciosSinTipo.size}`);
  for (const [s, c] of cuenta(serviciosSinTipo).slice(0, 12)) console.log(`  ${String(c).padStart(4)}  ${s.slice(0, 70)}`);
  console.log(`\nKilometraje en 0 o vacío: ${plan.filter((p) => p.r.km === 0).length} · Autor de la carga: usuario ${autorId}`);
  if (yaMigradas) console.log(`\n⚠️  Ya hay ${yaMigradas} solicitudes migradas antes. ${forzar ? 'Se importará otra vez (--forzar).' : 'No se importa de nuevo sin --forzar.'}`);

  if (!ejecutar) { console.log('\n(Solo informe: no se escribió nada. Para cargar, agrega --ejecutar)\n'); process.exit(0); }
  if (yaMigradas && !forzar) { console.error('\nAbortado: ya existen solicitudes migradas.'); process.exit(1); }

  // ---------- carga ----------
  // Todo en una transacción. Si otra conexión tiene bloqueadas las tablas, falla a los 20 s en vez de quedarse esperando.
  console.log('\nGuardando (una sola transacción: si algo falla, no se guarda nada)…');
  await db.query('BEGIN');
  await db.query(`SET LOCAL lock_timeout = '20s'`);
  await db.query('ALTER TABLE actividad_vehicular DISABLE TRIGGER trg_actvehic_km');
  await db.query('ALTER TABLE actividad_mantenimiento DISABLE TRIGGER trg_mant_cruce');

  const idTaller = new Map([...talleres.entries()].map(([k, v]) => [k, v.id]));
  for (const nombre of talleresNuevos.keys()) {
    const { rows } = await db.query(`INSERT INTO taller (nombre, direccion) VALUES ($1, 'Sin dirección (migrado)') RETURNING id`, [nombre]);
    idTaller.set(norm(nombre), Number(rows[0].id));
  }

  const idTipo = new Map(tipos);
  for (const nombre of tiposPorCrear) {
    const { rows } = await db.query(`INSERT INTO tipo_mantenimiento (nombre, detalle) VALUES ($1, 'Creado al migrar el Excel 2023-2026') RETURNING id`, [nombre]);
    idTipo.set(norm(nombre), Number(rows[0].id));
  }

  // Se arma todo en memoria y se escribe en bloques: unas 15 consultas en vez de miles (clave cuando la base es remota).
  const idsDe = async (tabla, n) => {
    if (!n) return [];
    const { rows } = await db.query(`SELECT nextval(pg_get_serial_sequence($1, 'id')) AS id FROM generate_series(1, $2::int)`, [tabla, n]);
    const ids = rows.map((x) => Number(x.id)).sort((a, b) => a - b);
    if (ids.length !== n || ids.some((x) => !Number.isFinite(x))) throw new Error(`No se pudieron reservar ids para ${tabla}`);
    return ids;
  };
  const idsAct = await idsDe('actividad_vehicular', plan.filter((p) => p.r.estado !== 'RECHAZADA').length);
  const idsSol = await idsDe('solicitud_mantenimiento', plan.length);

  const acts = [], mants = [], mdet = [], sols = [], sdet = [];
  let iAct = 0, iSol = 0, nSol = 0, nAct = 0, nRech = 0;
  for (const p of plan) {
    const r = p.r;
    const tallerId = idTaller.get(norm(p.canon));
    const tiposIds = p.tiposNombres.map((n) => idTipo.get(norm(n)));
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
      actividadId = idsAct[iAct++];
      const creado = `${fechaServicio} ${horaIni}:00`;
      acts.push({ id: actividadId, tipo: 'MANTENIMIENTO', activo_id: p.activoId, kilometraje: r.km, motivo: r.servicios.join(', ') || null, estado: 'FINALIZADA', usuario_id: autorId, personal_id: p.personalId, created_at: creado, updated_at: creado });
      mants.push({ actividad_id: actividadId, fecha_inicio: fechaServicio, hora_inicio: horaIni, fecha_fin: fechaServicio, hora_fin: horaFin > horaIni ? horaFin : '23:59', observacion: r.observaciones ?? null, taller_id: tallerId, validacion: 'VALIDADO', validacion_nota: 'Histórico migrado desde el Excel (sin factura)', validado_por: autorId, validado_at: `${fechaServicio} ${horaFin}:00` });
      for (const t of tiposIds) mdet.push({ mantenimiento_id: actividadId, tipo_mantenimiento_id: t, realizado: true });
      nAct++;
    }

    const esDeUsuario = !!p.usuario;
    const solId = idsSol[iSol++];
    sols.push({
      id: solId, activo_id: p.activoId, estado: rechazada ? 'RECHAZADA' : 'COMPLETADA', kilometraje: r.km, es_rutinario: rutinario, es_reparacion: reparacion, taller_id: tallerId, observaciones: obs,
      fecha_agenda: r.agenda_fecha || (rechazada ? null : fechaServicio), hora_agenda_inicio: r.agenda_inicio ? horaIni : null, hora_agenda_fin: r.agenda_inicio ? (horaFin > horaIni ? horaFin : null) : null,
      firmada_at: rechazada ? null : aprobTs, reservada_at: rechazada ? null : aprobTs, motivo_rechazo: rechazada ? (r.observaciones || 'Rechazada (migrado desde el Excel)') : null, actividad_id: actividadId,
      created_at: envioTs, updated_at: envioTs, comercial_id: esDeUsuario ? p.usuario.id : autorId, origen: esDeUsuario ? 'COMERCIAL' : 'ENCARGADO',
      creada_por: esDeUsuario ? null : autorId, colaborador_nombre: esDeUsuario ? null : p.nombreMostrar,
    });
    for (const t of tiposIds) sdet.push({ solicitud_id: solId, tipo_mantenimiento_id: t });
    nSol++; if (rechazada) nRech++;
  }

  /** Inserta las filas en trozos; json_populate_recordset convierte cada valor al tipo real de la columna (enum, fecha, hora…) */
  const escribir = async (etiqueta, tabla, columnas, filas, sufijo = '') => {
    const cols = columnas.join(', ');
    for (let k = 0; k < filas.length; k += 250) {
      await db.query(`INSERT INTO ${tabla} (${cols}) SELECT ${cols} FROM json_populate_recordset(NULL::${tabla}, $1::json) ${sufijo}`, [JSON.stringify(filas.slice(k, k + 250))]);
      console.log(`  · ${etiqueta}: ${Math.min(k + 250, filas.length)}/${filas.length}`);
    }
  };
  await escribir('Actividades', 'actividad_vehicular', ['id', 'tipo', 'activo_id', 'kilometraje', 'motivo', 'estado', 'usuario_id', 'personal_id', 'created_at', 'updated_at'], acts);
  await escribir('Mantenimientos', 'actividad_mantenimiento', ['actividad_id', 'fecha_inicio', 'hora_inicio', 'fecha_fin', 'hora_fin', 'observacion', 'taller_id', 'validacion', 'validacion_nota', 'validado_por', 'validado_at'], mants);
  await escribir('Tipos de los mantenimientos', 'mantenimiento_detalle', ['mantenimiento_id', 'tipo_mantenimiento_id', 'realizado'], mdet, 'ON CONFLICT DO NOTHING');
  await escribir('Solicitudes', 'solicitud_mantenimiento', ['id', 'activo_id', 'estado', 'kilometraje', 'es_rutinario', 'es_reparacion', 'taller_id', 'observaciones', 'fecha_agenda', 'hora_agenda_inicio', 'hora_agenda_fin', 'firmada_at', 'reservada_at', 'motivo_rechazo', 'actividad_id', 'created_at', 'updated_at', 'comercial_id', 'origen', 'creada_por', 'colaborador_nombre'], sols);
  await escribir('Tipos de las solicitudes', 'solicitud_mantenimiento_detalle', ['solicitud_id', 'tipo_mantenimiento_id'], sdet, 'ON CONFLICT DO NOTHING');
  console.log('  · Reactivando validaciones y confirmando…');

  await db.query('ALTER TABLE actividad_vehicular ENABLE TRIGGER trg_actvehic_km');
  await db.query('ALTER TABLE actividad_mantenimiento ENABLE TRIGGER trg_mant_cruce');
  await db.query('COMMIT');
  console.log(`\n✅ Listo: ${nSol} solicitudes (${nRech} rechazadas) y ${nAct} mantenimientos finalizados. Talleres nuevos: ${talleresNuevos.size}. Tipos nuevos: ${tiposPorCrear.length}.\n`);
} catch (e) {
  await db.query('ROLLBACK').catch(() => {});
  console.error('\n❌ No se guardó nada:', e.message);
  if (e.code === '55P03') console.error('   Otra conexión tiene bloqueadas las tablas de vehículos (¿otra copia del importador abierta?). Ciérrala y vuelve a intentar.');
  console.error('');
  process.exitCode = 1;
} finally {
  db.release();
  await pool.end();
}
