/**
 * Datos de EJEMPLO del módulo Recepción, solo para probar en una base LOCAL.
 * Uso (desde backend/):  npm run db:demo-recepcion            (carga si no hay datos de Recepción)
 *                        npm run db:demo-recepcion -- --reiniciar   (borra TODO lo de Recepción y vuelve a cargar)
 *
 * Todo es inventado (contactos y personal "Demo ·", materiales de oficina). Las fechas son relativas a HOY para que
 * el Inicio y los reportes se vean con movimiento. No sube fotos ni PDF (eso va a Cloudinary).
 * SE NIEGA a correr contra una base que no sea localhost (Neon, Render...).
 * Con --reiniciar NO se borra el personal (conserva su historial): solo se rellena su ficha.
 */
import { crearPool, esBaseLocal, nombreBaseDatos } from '../lib/entorno.mjs';

if (!esBaseLocal()) {
  console.error('❌ Esta carga es solo para una base local (localhost). Cancelado: no se tocó nada.');
  process.exit(1);
}

const reiniciar = process.argv.includes('--reiniciar');
const pool = crearPool();
const client = await pool.connect();

/** Fecha ISO (YYYY-MM-DD) de hoy + n días */
const dia = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
/** Cumpleaños: dentro de n días a partir de hoy, con un año de nacimiento inventado */
const nacimiento = (n, anio) => `${anio}-${dia(n).slice(5)}`;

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
  console.log(`🌱 Datos demo de Recepción en la base "${nombreBaseDatos()}"…`);
  await client.query('BEGIN');
  await client.query(`SET LOCAL search_path TO public, propiedades, recepcion`);

  const existe = await una(`SELECT to_regclass('recepcion.rec_item') AS t`);
  if (!existe.t) throw new Error('Falta el schema de Recepción. Ejecuta primero: npm run db:migrate');

  const hay = Number((await una(`SELECT (SELECT COUNT(*) FROM rec_item) + (SELECT COUNT(*) FROM rec_documento) AS n`)).n);
  if (hay > 0 && !reiniciar) {
    console.log('ℹ️  Ya hay datos de Recepción. Usa --reiniciar para borrarlos y cargar de nuevo. No se cambió nada.');
    await client.query('ROLLBACK');
    process.exit(0);
  }
  if (reiniciar) {
    await client.query(`
      TRUNCATE rec_documento_adjunto, rec_documento, rec_entrada_item, rec_entrada, rec_salida_item, rec_salida, rec_item, rec_contacto
        RESTART IDENTITY CASCADE;
    `);
  }

  const admin = await una(`SELECT u.id FROM usuario u JOIN roles r ON r.id = u.rol_id WHERE r.nombre = 'Administrador' ORDER BY u.id LIMIT 1`);
  if (!admin) throw new Error('No hay un usuario Administrador. Ejecuta primero: npm run db:seed');
  const uid = Number(admin.id);

  // ── Personal (con ficha) ──
  const dpto = await una(
    `INSERT INTO departamento (nombre) VALUES ('Demo Recepción') ON CONFLICT (lower(nombre)) DO UPDATE SET nombre = departamento.nombre RETURNING id`,
  );
  const cargo = async (nombre) =>
    Number((await una(`INSERT INTO cargo (departamento_id, nombre) VALUES ($1, $2) ON CONFLICT (departamento_id, lower(nombre)) DO UPDATE SET nombre = cargo.nombre RETURNING id`, [dpto.id, nombre])).id);
  const cRec = await cargo('Recepcionista');
  const cAdm = await cargo('Administrativo');
  const cCho = await cargo('Chofer');
  const per = async (nombre, cargoId) => {
    const ya = await una(`SELECT id FROM personal WHERE nombre = $1`, [`Demo · ${nombre}`]);
    return ya ? Number(ya.id) : ins('personal', { nombre: `Demo · ${nombre}`, cargo_id: cargoId });
  };
  const P = {
    rec: await per('Recepcionista', cRec),
    adm: await per('Administrativo', cAdm),
    cont: await per('Contabilidad', cAdm),
    cho: await per('Chofer', cCho),
  };

  // Ficha de todo el personal "Demo ·": cumpleaños y licencias repartidos para que el Inicio tenga avisos
  const fichas = [
    { cumple: 5, anio: 1990, lic: -10 }, // cumpleaños en 5 días · licencia vencida
    { cumple: 12, anio: 1988, lic: 15 }, // por vencer
    { cumple: 25, anio: 1993, lic: 200 },
    { cumple: -3, anio: 1985, lic: null },
    { cumple: 120, anio: 1992, lic: 28 },
    { cumple: 200, anio: 1995, lic: null },
    { cumple: 60, anio: 1987, lic: 400 },
    { cumple: 3, anio: 1991, lic: null },
  ];
  const demo = (await client.query(`SELECT id FROM personal WHERE nombre LIKE 'Demo · %' ORDER BY id`)).rows;
  let n = 0;
  for (const [i, r] of demo.entries()) {
    const f = fichas[i % fichas.length];
    await client.query(
      `UPDATE personal SET fecha_nacimiento = $2, celular_personal = $3, celular_corporativo = $4,
              emergencia_nombre = $5, emergencia_telefono = $6, licencia_vence = $7 WHERE id = $1`,
      [r.id, nacimiento(f.cumple, f.anio), `7000${String(1000 + i * 7).padStart(4, '0')}`, i % 2 ? `7100${String(2000 + i * 3).padStart(4, '0')}` : null,
        `Contacto Demo ${i + 1}`, `7200${String(3000 + i * 11).padStart(4, '0')}`, f.lic == null ? null : dia(f.lic)],
    );
    n++;
  }

  // ── Contactos ──
  const contacto = (nombre, empresa, cargoC, categoria, telefono, email, direccion) =>
    ins('rec_contacto', { nombre: `Demo · ${nombre}`, empresa, cargo: cargoC, categoria, telefono, email, direccion, creado_por: uid });
  const C = {
    papeleria: await contacto('Papelería Central', 'Papelería Central S.R.L.', 'Ventas', 'proveedor', '70010001', 'ventas@papeleria-demo.example', 'Av. Principal 100'),
    limpieza: await contacto('Distribuidora de Limpieza', 'Limpieza Total', 'Atención al cliente', 'proveedor', '70010002', null, 'Calle Comercio 25'),
    ministerio: await contacto('Ministerio de Desarrollo Rural', 'Ministerio de Desarrollo Rural', 'Ventanilla única', 'institucion', '70010003', 'info@ministerio-demo.example', null),
    banco: await contacto('Banco Ejemplo', 'Banco Ejemplo S.A.', 'Ejecutivo de cuenta', 'institucion', '70010004', 'cuentas@banco-demo.example', 'Plaza Central'),
    cliente: await contacto('Cliente Agroexport', 'Agroexport Demo', 'Compras', 'cliente', '70010005', 'compras@agroexport-demo.example', null),
    transporte: await contacto('Transportes Rápidos', 'Transportes Rápidos Ltda.', 'Despacho', 'proveedor', '70010006', null, 'Carretera Norte km 4'),
    laboratorio: await contacto('Laboratorio Agro Análisis', 'Agro Análisis', 'Recepción de muestras', 'proveedor', '70010007', 'muestras@laboratorio-demo.example', null),
    otro: await contacto('Vecino de la oficina', null, null, 'otro', '70010008', null, null),
  };
  await client.query(`UPDATE rec_contacto SET activo = FALSE WHERE id = $1`, [C.otro]);

  // ── Documentos ──
  const doc = (direccion, fechaDoc, hora, f) => ins('rec_documento', { direccion, fecha: fechaDoc, hora, ...f, registrado_por: uid });
  const enviado = (d, h, ubicacion, destinatario) => doc('enviado', dia(d), h, { ubicacion, destinatario });
  const recibido = (d, h, remitente, recibido_por_id, dirigido_a_id) => doc('recibido', dia(d), h, { remitente, recibido_por_id, dirigido_a_id });
  await recibido(-24, '09:15', 'Ministerio de Desarrollo Rural (Demo)', P.rec, P.adm);
  await recibido(-22, '10:40', 'Papelería Central (Demo)', P.rec, P.cont);
  await enviado(-20, '11:05', 'Oficina de Agroexport, Av. Principal 100', 'Departamento de Compras (Demo)');
  await recibido(-18, '08:50', 'Banco Ejemplo (Demo)', P.rec, P.cont);
  await enviado(-15, '15:20', 'Ministerio de Desarrollo Rural, ventanilla única', 'Director de Producción (Demo)');
  await recibido(-12, '09:30', 'Transportes Rápidos (Demo)', P.cho, P.adm);
  await recibido(-9, '12:10', 'Limpieza Total (Demo)', P.rec, P.adm);
  await enviado(-7, '16:00', 'Agroexport, Calle Comercio 25', 'Gerencia Comercial (Demo)');
  await recibido(-5, '10:25', 'Laboratorio Agro Análisis (Demo)', P.rec, P.adm);
  await enviado(-4, '14:45', 'Junta de vecinos, Plaza Central', 'Presidente de la junta (Demo)');
  await recibido(-2, '09:05', 'Ministerio de Desarrollo Rural (Demo)', P.rec, P.adm);
  await enviado(-1, '11:30', 'Banco Ejemplo, sucursal Central', 'Ejecutivo de cuenta (Demo)');
  await recibido(0, '08:40', 'Banco Ejemplo (Demo)', P.rec, P.cont);

  // ── Inventario de oficina ──
  const item = (nombre, categoria, unidad, stock_minimo) => ins('rec_item', { nombre, categoria, unidad, stock_minimo, creado_por: uid });
  const I = {
    carta: await item('Papel bond carta', 'Papelería', 'resma', 10),
    oficio: await item('Papel bond oficio', 'Papelería', 'resma', 5),
    azul: await item('Bolígrafo azul', 'Escritura', 'unidad', 24),
    negro: await item('Bolígrafo negro', 'Escritura', 'unidad', 12),
    marcador: await item('Marcador permanente', 'Escritura', 'unidad', 10),
    folder: await item('Folder manila', 'Archivo', 'unidad', 50),
    sobre: await item('Sobre manila', 'Archivo', 'unidad', 40),
    cinta: await item('Cinta adhesiva', 'Papelería', 'unidad', 6),
    grapas: await item('Grapas (caja)', 'Papelería', 'caja', 3),
    tinta: await item('Cartucho de tinta negra', 'Impresión', 'unidad', 3),
    cafe: await item('Café molido', 'Cafetería', 'kg', 2),
    azucar: await item('Azúcar', 'Cafetería', 'kg', 3),
    higienico: await item('Papel higiénico', 'Limpieza', 'paquete', 6),
    jabon: await item('Jabón líquido', 'Limpieza', 'litro', 4),
  };

  const entrada = async (fechaE, contacto_id, referencia, lineas, anulada = false) => {
    const id = await ins('rec_entrada', {
      fecha: fechaE, contacto_id, referencia, anulada,
      motivo_anulacion: anulada ? 'Se registró por error' : null, anulada_por: anulada ? uid : null, anulada_en: anulada ? new Date() : null,
      registrado_por: uid,
    });
    for (const [item_id, cantidad] of lineas) await client.query(`INSERT INTO rec_entrada_item (entrada_id, item_id, cantidad) VALUES ($1, $2, $3)`, [id, item_id, cantidad]);
  };
  const salida = async (fechaS, personal_id, motivo, lineas, anulada = false) => {
    const id = await ins('rec_salida', {
      fecha: fechaS, personal_id, motivo, anulada,
      motivo_anulacion: anulada ? 'Cantidad equivocada' : null, anulada_por: anulada ? uid : null, anulada_en: anulada ? new Date() : null,
      registrado_por: uid,
    });
    for (const [item_id, cantidad] of lineas) await client.query(`INSERT INTO rec_salida_item (salida_id, item_id, cantidad) VALUES ($1, $2, $3)`, [id, item_id, cantidad]);
  };

  await entrada(dia(-25), C.papeleria, 'F-1180', [[I.carta, 30], [I.oficio, 15], [I.azul, 60], [I.negro, 40], [I.folder, 100], [I.sobre, 100], [I.cinta, 20], [I.grapas, 12], [I.tinta, 6]]);
  await entrada(dia(-12), C.limpieza, 'F-0330', [[I.higienico, 24], [I.jabon, 10], [I.cafe, 5], [I.azucar, 10]]);
  await entrada(dia(-3), C.papeleria, 'F-1201', [[I.carta, 20], [I.tinta, 2]]);
  await entrada(dia(-8), C.papeleria, 'F-1190', [[I.marcador, 50]], true);

  await salida(dia(-20), P.rec, 'Uso diario de recepción', [[I.carta, 10], [I.azul, 12], [I.folder, 20]]);
  await salida(dia(-15), P.cont, 'Cierre contable', [[I.carta, 12], [I.oficio, 10], [I.tinta, 3], [I.grapas, 4]]);
  await salida(dia(-10), P.adm, 'Reposición de escritorios', [[I.azul, 40], [I.folder, 70], [I.cinta, 8]]);
  await salida(dia(-6), P.rec, 'Cafetería', [[I.cafe, 4], [I.azucar, 6], [I.higienico, 6]]);
  await salida(dia(-2), P.cont, 'Impresión de informes', [[I.carta, 25], [I.tinta, 2]]);
  await salida(dia(-5), P.adm, 'Envío de correspondencia', [[I.sobre, 20]], true);

  await client.query('COMMIT');
  console.log(`✅ Listo: 8 contactos, 13 documentos, 14 ítems, 4 entradas y 6 salidas de ejemplo; ficha completada a ${n} personas "Demo ·".`);
  console.log('   Entra con tu usuario Administrador y abre Recepción.');
} catch (e) {
  await client.query('ROLLBACK').catch(() => {});
  console.error('❌ No se pudo cargar (se deshizo todo):', e.message);
  process.exitCode = 1;
} finally {
  client.release();
  await pool.end();
}
