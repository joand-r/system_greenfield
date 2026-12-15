/**
 * Datos de EJEMPLO del módulo Propiedades, solo para probar en una base LOCAL.
 * Uso (desde backend/):  npm run db:demo-propiedades            (carga si no hay datos de Propiedades)
 *                        npm run db:demo-propiedades -- --reiniciar   (borra TODO lo de Propiedades y vuelve a cargar)
 *
 * Todo es inventado (propiedades "Norte" y "Sur", personal "Demo ·", activos "DEMO-..."). No toca ningún dato real
 * y SE NIEGA a correr contra una base que no sea localhost (Neon, Render...).
 * El usuario Administrador queda enlazado a "Demo · Encargado Norte" (si no tenía persona) y designado en Propiedad Norte.
 */
import { crearPool, esBaseLocal, nombreBaseDatos } from '../lib/entorno.mjs';

if (!esBaseLocal()) {
  console.error('❌ Esta carga es solo para una base local (localhost). Cancelado: no se tocó nada.');
  process.exit(1);
}

const reiniciar = process.argv.includes('--reiniciar');
const pool = crearPool();
const client = await pool.connect();

/** Inserta una fila y devuelve su id */
const ins = async (tabla, fila) => {
  const cols = Object.keys(fila);
  const { rows } = await client.query(
    `INSERT INTO ${tabla} (${cols.join(', ')}) VALUES (${cols.map((_, i) => `$${i + 1}`).join(', ')}) RETURNING id`,
    cols.map((c) => fila[c]),
  );
  return Number(rows[0].id);
};
const una = async (sql, params) => (await client.query(sql, params)).rows[0];

try {
  console.log(`🌱 Datos demo de Propiedades en la base "${nombreBaseDatos()}"…`);
  await client.query('BEGIN');

  const hay = Number((await una(`SELECT COUNT(*) AS n FROM prop_item`)).n);
  if (hay > 0 && !reiniciar) {
    console.log('ℹ️  Ya hay datos de Propiedades. Usa --reiniciar para borrarlos y cargar de nuevo. No se cambió nada.');
    await client.query('ROLLBACK');
    process.exit(0);
  }
  if (reiniciar) {
    await client.query(`
      TRUNCATE prop_carga_combustible, prop_mantenimiento_tarea, prop_mantenimiento, prop_plan_tarea_kit, prop_plan_tarea,
        prop_bitacora_equipo, prop_incidente, prop_ajuste, prop_conteo_item, prop_conteo, prop_traspaso_item, prop_traspaso,
        prop_salida_item, prop_salida, prop_entrada_item, prop_entrada, prop_pedido_item, prop_pedido,
        prop_item_compat_equipo, prop_item_compat_clase, prop_equipo, prop_item_envase, prop_item, prop_deposito,
        lote_campana, campana, lote, lugar_personal RESTART IDENTITY CASCADE;
      DELETE FROM listas_valores_unicos WHERE NOT sistema;
      DELETE FROM activo WHERE codigo LIKE 'DEMO-%';
      DELETE FROM taller WHERE nombre LIKE 'Demo · %';
      DELETE FROM proveedor WHERE nombre LIKE 'Demo · %';
      DELETE FROM lugar WHERE nombre IN ('Propiedad Norte', 'Propiedad Sur');
    `);
  }

  // ── Listas de valores ──
  const L = {};
  const lista = async (clave, nombres) => {
    for (const nombre of nombres) {
      const r = await una(
        `INSERT INTO listas_valores_unicos (lista, nombre) VALUES ($1, $2)
         ON CONFLICT (lista, LOWER(nombre)) DO UPDATE SET nombre = listas_valores_unicos.nombre RETURNING id`,
        [clave, nombre],
      );
      L[`${clave}:${nombre}`] = Number(r.id);
    }
  };
  await lista('cat_consumible', ['Combustibles', 'Lubricantes', 'Agroquímicos', 'Fertilizantes', 'Semillas', 'Repuestos', 'Seguridad']);
  await lista('cat_herramienta', ['Manuales', 'Eléctricas', 'Medición']);
  await lista('clase_equipo', ['Tractor', 'Cosechadora', 'Pulverizadora', 'Sembradora', 'Camioneta', 'Generador']);
  await lista('tipo_deposito', ['Almacén', 'Taller', 'Tanque de combustible']);
  await lista('unidad_medida', ['Unidad', 'Litro', 'Kilo']);
  await lista('unidad_compra', ['Bidón', 'Saco', 'Tambor', 'Bolsa', 'Caja']);
  await lista('uso_lote', ['Producción', 'Ensayo', 'Descanso']);
  await lista('cultivo', ['Soja', 'Maíz', 'Trigo', 'Girasol', 'Sorgo', 'Pastura']);
  await lista('labor', ['Siembra', 'Fumigación', 'Cosecha', 'Arada', 'Fertilización']);
  await lista('motivo_ajuste', ['Merma', 'Rotura', 'Pérdida', 'Robo', 'Vencimiento', 'Error de conteo', 'Donación']);
  const l = (clave, nombre) => L[`${clave}:${nombre}`];

  // ── Propiedades, personal, proveedores, talleres ──
  const norte = await una(`INSERT INTO lugar (nombre, inicial, tipo) VALUES ('Propiedad Norte', 'N', 'PROPIEDAD') RETURNING id`);
  const sur = await una(`INSERT INTO lugar (nombre, inicial, tipo) VALUES ('Propiedad Sur', 'S', 'PROPIEDAD') RETURNING id`);
  const N = Number(norte.id);
  const S = Number(sur.id);

  const dpto = await una(
    `INSERT INTO departamento (nombre) VALUES ('Demo Propiedades') ON CONFLICT (lower(nombre)) DO UPDATE SET nombre = departamento.nombre RETURNING id`,
  );
  const cargo = async (nombre) =>
    Number((await una(`INSERT INTO cargo (departamento_id, nombre) VALUES ($1, $2) ON CONFLICT (departamento_id, lower(nombre)) DO UPDATE SET nombre = cargo.nombre RETURNING id`, [dpto.id, nombre])).id);
  const cEnc = await cargo('Encargado');
  const cOp = await cargo('Operador');
  // El personal no se borra (se conserva el historial): si ya existe de una carga anterior, se reutiliza
  const per = async (nombre, cargoId) => {
    const ya = await una(`SELECT id FROM personal WHERE nombre = $1`, [`Demo · ${nombre}`]);
    return ya ? Number(ya.id) : ins('personal', { nombre: `Demo · ${nombre}`, cargo_id: cargoId });
  };
  const P = {
    encN: await per('Encargado Norte', cEnc),
    op1: await per('Operador Norte 1', cOp),
    op2: await per('Operador Norte 2', cOp),
    encS: await per('Encargado Sur', cEnc),
    opS: await per('Operador Sur', cOp),
    cont: await per('Contabilidad', cEnc),
  };
  for (const [lugar, ids] of [[N, [P.encN, P.op1, P.op2]], [S, [P.encS, P.opS]]]) {
    for (const p of ids) await client.query(`INSERT INTO lugar_personal (lugar_id, personal_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [lugar, p]);
  }

  // El Administrador queda designado en Propiedad Norte (así la pantalla propone esa propiedad)
  const admin = await una(`SELECT u.id, u.personal_id FROM usuario u JOIN roles r ON r.id = u.rol_id WHERE r.nombre = 'Administrador' ORDER BY u.id LIMIT 1`);
  if (admin) {
    if (admin.personal_id) await client.query(`INSERT INTO lugar_personal (lugar_id, personal_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [N, admin.personal_id]);
    else await client.query(`UPDATE usuario SET personal_id = $1 WHERE id = $2`, [P.encN, admin.id]);
  }
  const uid = admin ? Number(admin.id) : null;
  if (!uid) throw new Error('No hay un usuario Administrador. Ejecuta primero: npm run db:seed');

  const prov = async (nombre, nit) => ins('proveedor', { nombre: `Demo · ${nombre}`, nit });
  const V = {
    agro: await prov('Agro Insumos S.R.L.', '1000001'),
    comb: await prov('Combustibles del Este', '1000002'),
    ferr: await prov('Ferretería Central', '1000003'),
    sem: await prov('Semillas del Valle', '1000004'),
  };
  const T1 = await ins('taller', { nombre: 'Demo · Taller Mecánico Central', direccion: 'Av. Principal 123' });
  await ins('taller', { nombre: 'Demo · Lubricentro del Norte', direccion: 'Calle Comercio 45' });

  // ── Depósitos ──
  const dep = async (lugar, codigo, nombre, tipo, resp, cap = null) =>
    ins('prop_deposito', { lugar_id: lugar, codigo, nombre, tipo_id: l('tipo_deposito', tipo), responsable_id: resp, capacidad_l: cap });
  const D = {
    almN: await dep(N, 'DEP-N1', 'Almacén Norte', 'Almacén', P.encN),
    talN: await dep(N, 'DEP-N2', 'Taller Norte', 'Taller', P.op1),
    tanN: await dep(N, 'DEP-N3', 'Tanque diésel Norte', 'Tanque de combustible', P.encN, 10000),
    almS: await dep(S, 'DEP-S1', 'Almacén Sur', 'Almacén', P.encS),
    tanS: await dep(S, 'DEP-S2', 'Tanque diésel Sur', 'Tanque de combustible', P.encS, 5000),
  };

  // ── Ítems ──
  const it = async (n, nombre, clase, cat, uni, min, extra = {}) => {
    const id = await ins('prop_item', {
      codigo: `IT-${String(n).padStart(4, '0')}`, nombre, clase,
      categoria_id: l(clase === 'consumible' ? 'cat_consumible' : 'cat_herramienta', cat), unidad_id: l('unidad_medida', uni), stock_minimo: min,
      deposito_habitual_id: extra.dep ?? null, ubicacion: extra.ubic ?? null, descripcion: extra.desc ?? null,
    });
    if (extra.envase) await client.query(`INSERT INTO prop_item_envase (item_id, unidad_compra_id, contenido, seguir_envases) VALUES ($1,$2,$3,TRUE)`, [id, l('unidad_compra', extra.envase[0]), extra.envase[1]]);
    return id;
  };
  const I = {
    diesel: await it(1, 'Diésel', 'consumible', 'Combustibles', 'Litro', 2000),
    aceite: await it(2, 'Aceite 15W40', 'consumible', 'Lubricantes', 'Litro', 100, { envase: ['Tambor', 200] }),
    fAceite: await it(3, 'Filtro de aceite', 'consumible', 'Repuestos', 'Unidad', 5, { dep: D.talN, ubic: 'Estante B2', desc: 'Código de parte: DEMO-1234' }),
    fComb: await it(4, 'Filtro de combustible', 'consumible', 'Repuestos', 'Unidad', 5, { dep: D.talN, ubic: 'Estante B2' }),
    glifo: await it(5, 'Glifosato', 'consumible', 'Agroquímicos', 'Litro', 100, { envase: ['Bidón', 20] }),
    urea: await it(6, 'Urea', 'consumible', 'Fertilizantes', 'Kilo', 500, { envase: ['Saco', 50] }),
    soja: await it(7, 'Semilla de soja', 'consumible', 'Semillas', 'Kilo', 800, { envase: ['Bolsa', 40] }),
    grasa: await it(8, 'Grasa multiuso', 'consumible', 'Lubricantes', 'Kilo', 40),
    llave: await it(9, 'Llave inglesa', 'herramienta', 'Manuales', 'Unidad', 4, { dep: D.talN }),
    taladro: await it(10, 'Taladro', 'herramienta', 'Eléctricas', 'Unidad', 1, { dep: D.talN }),
    calib: await it(11, 'Calibrador', 'herramienta', 'Medición', 'Unidad', 1),
    guantes: await it(12, 'Guantes de trabajo', 'consumible', 'Seguridad', 'Unidad', 80),
  };

  // ── Equipos (activos de ejemplo) ──
  const activo = async (codigo, nombre, tipo, lugar, serie) =>
    ins('activo', { codigo, nombre, tipo_activo: tipo, lugar_id: lugar, serie, estado: 'DISPONIBLE', clasificacion: 'FIJO' });
  const eq = async (a, lugar, clase, medidor, lectura, resp, consumo, estado = 'operativo') =>
    ins('prop_equipo', { activo_id: a, lugar_id: lugar, clase_id: l('clase_equipo', clase), tipo_medidor: medidor, lectura_inicial: lectura, combustible_item_id: I.diesel, consumo_ref: consumo, responsable_id: resp, estado });
  const aTractor = await activo('DEMO-MQ-0001', 'Tractor 150 HP', 'MAQUINARIA', N, 'TR-6150-01');
  const aCosech = await activo('DEMO-MQ-0002', 'Cosechadora', 'MAQUINARIA', S, 'CS-09-33');
  const aCamio = await activo('DEMO-VH-0010', 'Camioneta de campo', 'VEHICULO', N, 'DEMO-123');
  await client.query(`INSERT INTO motorizados (activo_id, tipo_vehiculo, placa, modelo, anho) VALUES ($1, 'Camioneta', 'DEMO-123', 'Pick-up', 2022)`, [aCamio]);
  const aPulve = await activo('DEMO-MQ-0003', 'Pulverizadora autopropulsada', 'MAQUINARIA', N, 'PU-30-05');
  // Activos que todavía NO son equipos (para probar "Habilitar equipo")
  await activo('DEMO-MQ-0004', 'Sembradora 12 líneas', 'MAQUINARIA', N, 'SB-12-77');
  await activo('DEMO-MQ-0005', 'Generador 50 kVA', 'MAQUINARIA', S, 'GN-50-12');
  const Q = {
    tractor: await eq(aTractor, N, 'Tractor', 'horas', 1400, P.op1, 9),
    cosech: await eq(aCosech, S, 'Cosechadora', 'horas', 850, P.opS, 38),
    camio: await eq(aCamio, N, 'Camioneta', 'km', 45000, P.op2, 12),
    pulve: await eq(aPulve, N, 'Pulverizadora', 'horas', 300, P.op1, 14, 'mantenimiento'),
  };
  await client.query(`INSERT INTO prop_item_compat_equipo (item_id, equipo_id) VALUES ($1, $2)`, [I.fAceite, Q.tractor]);

  // ── Lotes y campañas ──
  const lote = (lugar, codigo, nombre, ha, uso) => ins('lote', { lugar_id: lugar, codigo, nombre, superficie_ha: ha, uso_id: l('uso_lote', uso) });
  const LT = {
    n1: await lote(N, 'L-01', 'Lote Norte 1', 120, 'Producción'),
    n2: await lote(N, 'L-02', 'Lote Norte 2', 85, 'Producción'),
    s1: await lote(S, 'L-01', 'Lote Sur 1', 200, 'Producción'),
    ens: await lote(N, 'L-03', 'Lote Norte Ensayo', 10, 'Ensayo'),
  };
  const cVer = await ins('campana', { nombre: 'Verano 2026/27', tipo: 'verano', inicio: '2026-10-15', estado: 'abierta' });
  const cInv = await ins('campana', { nombre: 'Invierno 2026', tipo: 'invierno', inicio: '2026-04-01', fin: '2026-09-30', estado: 'cerrada' });
  const lc = (lote_id, campana_id, cultivo, siembra, cosecha = null) =>
    ins('lote_campana', { lote_id, campana_id, cultivo_id: l('cultivo', cultivo), siembra, cosecha });
  await lc(LT.n1, cVer, 'Soja', '2026-11-20');
  await lc(LT.n2, cVer, 'Maíz', '2026-11-25');
  await lc(LT.s1, cVer, 'Soja', '2026-11-22');
  await lc(LT.n1, cInv, 'Trigo', '2026-05-10', '2026-09-20');

  // ── Entradas ──
  const entrada = async (deposito_id, proveedor_id, fecha, nro_documento, condicion, pagada, vence, items) => {
    const id = await ins('prop_entrada', { deposito_id, proveedor_id, fecha, nro_documento, condicion, pagada, vence, registrado_por: uid });
    for (const [item_id, cantidad, costo_unit] of items) await client.query(`INSERT INTO prop_entrada_item (entrada_id, item_id, cantidad, costo_unit) VALUES ($1,$2,$3,$4)`, [id, item_id, cantidad, costo_unit]);
    return id;
  };
  await entrada(D.tanN, V.comb, '2026-11-02', 'F-1001', 'contado', true, null, [[I.diesel, 8000, 3.72]]);
  await entrada(D.almN, V.agro, '2026-11-05', 'F-221', 'credito', false, '2026-12-20', [[I.glifo, 400, 38], [I.urea, 2000, 5.2]]);
  await entrada(D.almN, V.sem, '2026-11-08', 'F-77', 'contado', true, null, [[I.soja, 3000, 11.5]]);
  await entrada(D.talN, V.ferr, '2026-11-10', 'F-5120', 'contado', true, null, [[I.fAceite, 12, 85], [I.fComb, 10, 70], [I.llave, 4, 120], [I.taladro, 2, 650], [I.calib, 2, 180], [I.aceite, 600, 27.5], [I.grasa, 40, 22]]);
  await entrada(D.tanS, V.comb, '2026-11-12', 'F-1033', 'contado', true, null, [[I.diesel, 4000, 3.72]]);
  await entrada(D.almS, V.agro, '2026-11-14', 'F-230', 'credito', false, '2026-12-14', [[I.glifo, 200, 38], [I.urea, 1000, 5.2], [I.guantes, 60, 15]]);

  // ── Salidas ──
  const salida = async (deposito_id, fecha, responsable_id, equipo_id, lote_id, labor, estado, motivo, items) => {
    const id = await ins('prop_salida', { deposito_id, fecha, responsable_id, equipo_id, lote_id, labor, estado, motivo_anulacion: motivo, registrado_por: uid });
    for (const [item_id, cantidad, devuelto = 0] of items) await client.query(`INSERT INTO prop_salida_item (salida_id, item_id, cantidad, devuelto) VALUES ($1,$2,$3,$4)`, [id, item_id, cantidad, devuelto]);
    return id;
  };
  await salida(D.almN, '2026-11-15', P.op1, null, LT.n1, 'Fumigación', 'emitida', null, [[I.glifo, 80]]);
  await salida(D.almN, '2026-11-18', P.op2, null, LT.n2, 'Fertilización', 'emitida', null, [[I.urea, 600]]);
  await salida(D.talN, '2026-11-20', P.op1, Q.tractor, null, 'Mantenimiento', 'emitida', null, [[I.fAceite, 1], [I.fComb, 1], [I.aceite, 30], [I.grasa, 2]]);
  await salida(D.talN, '2026-11-22', P.op2, null, null, 'Reparación', 'emitida', null, [[I.llave, 1], [I.taladro, 1, 1]]);
  await salida(D.almN, '2026-11-25', P.op1, null, LT.n1, 'Siembra', 'anulada', 'Se cargó en el depósito equivocado', [[I.soja, 500]]);

  // ── Traspaso, conteo y ajustes ──
  const tr = await ins('prop_traspaso', { origen_id: D.talN, destino_id: D.almN, fecha: '2026-11-26', nota: 'Grasa para el almacén', registrado_por: uid });
  await client.query(`INSERT INTO prop_traspaso_item (traspaso_id, item_id, cantidad) VALUES ($1,$2,5)`, [tr, I.grasa]);
  const conteo = await ins('prop_conteo', { deposito_id: D.almS, fecha: '2026-11-28', estado: 'cerrada', registrado_por: uid });
  for (const [item_id, sistema, contado] of [[I.glifo, 200, 200], [I.urea, 1000, 1000], [I.guantes, 60, 62]]) {
    await client.query(`INSERT INTO prop_conteo_item (conteo_id, item_id, sistema, contado) VALUES ($1,$2,$3,$4)`, [conteo, item_id, sistema, contado]);
  }
  const ajuste = (deposito_id, item_id, fecha, cantidad, motivo, nota, conteo_id = null) =>
    ins('prop_ajuste', { deposito_id, item_id, fecha, cantidad, motivo_id: l('motivo_ajuste', motivo), nota, conteo_id, registrado_por: uid });
  await ajuste(D.almN, I.urea, '2026-11-28', -20, 'Merma', 'Saco roto');
  await ajuste(D.almS, I.guantes, '2026-11-28', 2, 'Error de conteo', 'Diferencia del conteo', conteo);

  // ── Solicitudes de insumos ──
  const pedido = async (lugar_id, solicitante_id, fecha, fecha_necesaria, estado, labor, equipo_id, lote_id, nota, motivo_rechazo, items) => {
    const id = await ins('prop_pedido', { lugar_id, solicitante_id, fecha, fecha_necesaria, estado, labor, equipo_id, lote_id, nota, motivo_rechazo, registrado_por: uid });
    for (const [item_id, cantidad, detalle = null] of items) await client.query(`INSERT INTO prop_pedido_item (pedido_id, item_id, cantidad, detalle) VALUES ($1,$2,$3,$4)`, [id, item_id, cantidad, detalle]);
  };
  await pedido(N, P.op1, '2026-12-05', '2026-12-12', 'pendiente', 'Fumigación', Q.tractor, LT.n1, 'Para la segunda aplicación', null, [[I.glifo, 40, 'Para la segunda aplicación'], [I.urea, 200]]);
  await pedido(N, P.op2, '2026-12-03', '2026-12-10', 'aprobada', 'Siembra', null, LT.n2, null, null, [[I.soja, 300]]);
  await pedido(N, P.op1, '2026-11-28', '2026-11-30', 'atendida', 'Mantenimiento', null, null, null, null, [[I.fAceite, 2]]);
  await pedido(S, P.opS, '2026-12-07', '2026-12-15', 'pendiente', null, null, null, 'Reponer guantes', null, [[I.guantes, 10]]);
  await pedido(N, P.op2, '2026-11-20', '2026-11-25', 'rechazada', 'Cosecha', null, null, null, 'Todavía hay stock suficiente', [[I.fComb, 8]]);

  // ── Hoja de vida ──
  const bit = (equipo_id, fecha, operador_id, origen, destino, lote_id, labor, li, lf, nota) =>
    ins('prop_bitacora_equipo', { equipo_id, fecha, operador_id, origen, destino, lote_id, labor, lectura_inicial: li, lectura_final: lf, nota, registrado_por: uid });
  await bit(Q.tractor, '2026-11-16', P.op1, 'Taller', 'Lote Norte 1', LT.n1, 'Arada', 1500, 1520, null);
  await bit(Q.tractor, '2026-11-23', P.op1, 'Almacén', 'Lote Norte 2', LT.n2, 'Fertilización', 1520, 1535, null);
  await bit(Q.camio, '2026-11-20', P.op2, 'Almacén Norte', 'Lote Norte 2', LT.n2, null, 45175, 45230, 'Traslado de insumos');
  await bit(Q.cosech, '2026-11-26', P.opS, 'Galpón', 'Lote Sur 1', LT.s1, 'Cosecha', 860, 880, null);

  const tarea = async (equipo_id, nombre, cada_valor, cada_dias, kit) => {
    const id = await ins('prop_plan_tarea', { equipo_id, nombre, cada_valor, cada_dias });
    for (const [item_id, cantidad] of kit) await client.query(`INSERT INTO prop_plan_tarea_kit (tarea_id, item_id, cantidad) VALUES ($1,$2,$3)`, [id, item_id, cantidad]);
    return id;
  };
  const TA = {
    aceite: await tarea(Q.tractor, 'Cambio de aceite de motor', 250, null, [[I.aceite, 12], [I.fAceite, 1]]),
    filtros: await tarea(Q.tractor, 'Cambio de filtros', 500, null, [[I.fAceite, 1], [I.fComb, 1]]),
    engrase: await tarea(Q.tractor, 'Engrase general', 50, null, [[I.grasa, 1]]),
    aceiteC: await tarea(Q.camio, 'Cambio de aceite', 5000, 180, [[I.aceite, 8], [I.fAceite, 1]]),
  };
  await tarea(Q.camio, 'Rotación de neumáticos', 10000, null, []);
  await tarea(Q.cosech, 'Revisión general', 200, null, []);
  await tarea(Q.pulve, 'Calibración de picos', null, 30, []);

  const mant = async (equipo_id, fecha, tipo, lectura, taller_id, descripcion, costo, tareas) => {
    const id = await ins('prop_mantenimiento', { equipo_id, fecha, tipo, lectura, taller_id, descripcion, costo_mano_obra: costo, registrado_por: uid });
    for (const t of tareas) await client.query(`INSERT INTO prop_mantenimiento_tarea (mantenimiento_id, tarea_id) VALUES ($1,$2)`, [id, t]);
  };
  await mant(Q.tractor, '2026-10-20', 'preventivo', 1450, T1, 'Cambio de aceite y engrase', 350, [TA.aceite, TA.engrase]);
  await mant(Q.camio, '2026-09-15', 'preventivo', 41200, T1, 'Cambio de aceite', 200, [TA.aceiteC]);
  await mant(Q.pulve, '2026-12-01', 'correctivo', 320, null, 'Reparación de la bomba', 1200, []);

  // ── Combustible ──
  const carga = (equipo_id, deposito_id, fecha, litros, lectura, operador_id, lote_id, labor) =>
    ins('prop_carga_combustible', { equipo_id, deposito_id, item_id: I.diesel, fecha, litros, lectura, tanque_lleno: true, operador_id, lote_id, labor, registrado_por: uid });
  await carga(Q.tractor, D.tanN, '2026-11-16', 120, 1520, P.op1, LT.n1, 'Siembra');
  await carga(Q.tractor, D.tanN, '2026-11-23', 140, 1535, P.op1, LT.n2, 'Arada');
  await carga(Q.camio, D.tanN, '2026-11-20', 55, 45230, P.op2, null, null);
  await carga(Q.cosech, D.tanS, '2026-11-26', 300, 880, P.opS, LT.s1, 'Cosecha');

  await client.query('COMMIT');
  console.log('✅ Listo: 2 propiedades, 5 depósitos, 12 ítems, 4 equipos, 4 lotes, movimientos, solicitudes, plan y mantenimientos de ejemplo.');
  console.log('   Entra con tu usuario Administrador y abre Propiedades.');
} catch (e) {
  await client.query('ROLLBACK').catch(() => {});
  console.error('❌ No se pudo cargar (se deshizo todo):', e.message);
  process.exitCode = 1;
} finally {
  client.release();
  await pool.end();
}
