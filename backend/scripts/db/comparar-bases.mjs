import pg from 'pg';

const ESQUEMAS = ['public', 'propiedades', 'recepcion', 'trials'];
const origenUrl = process.env.BD_ORIGEN;
const restauradaUrl = process.env.BD_RESTAURADA;

if (!origenUrl || !restauradaUrl) {
  console.error('Faltan las variables BD_ORIGEN y BD_RESTAURADA (cadenas de conexión).');
  process.exit(1);
}
if (origenUrl === restauradaUrl) {
  console.error('BD_ORIGEN y BD_RESTAURADA son la misma base: no se compara nada.');
  process.exit(1);
}

const ssl = (url) => (/localhost|127\.0\.0\.1/.test(url) ? false : { rejectUnauthorized: false });
const abrir = async (url) => {
  const cliente = new pg.Client({ connectionString: url.replace(/([?&])(sslmode|channel_binding)=[^&]*/gi, '$1').replace(/\?&/, '?').replace(/[?&]+$/, ''), ssl: ssl(url) });
  await cliente.connect();
  await cliente.query('SET default_transaction_read_only = on');
  return cliente;
};

const tablas = async (cliente) => {
  const { rows } = await cliente.query(
    `SELECT schemaname AS esquema, tablename AS tabla FROM pg_tables WHERE schemaname = ANY($1::text[]) ORDER BY 1, 2`,
    [ESQUEMAS],
  );
  const filas = new Map();
  for (const { esquema, tabla } of rows) {
    const r = await cliente.query(`SELECT count(*)::bigint AS total FROM ${pg.escapeIdentifier(esquema)}.${pg.escapeIdentifier(tabla)}`);
    filas.set(`${esquema}.${tabla}`, Number(r.rows[0].total));
  }
  return filas;
};

const objetos = async (cliente) => {
  const consultas = {
    vistas: `SELECT count(*) FROM pg_views WHERE schemaname = ANY($1::text[])`,
    indices: `SELECT count(*) FROM pg_indexes WHERE schemaname = ANY($1::text[])`,
    disparadores: `SELECT count(*) FROM pg_trigger t JOIN pg_class c ON c.oid = t.tgrelid JOIN pg_namespace n ON n.oid = c.relnamespace WHERE NOT t.tgisinternal AND n.nspname = ANY($1::text[])`,
    funciones: `SELECT count(*) FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace WHERE n.nspname = ANY($1::text[])`,
    migraciones: `SELECT count(*) FROM schema_migrations`,
  };
  const salida = {};
  for (const [nombre, sql] of Object.entries(consultas)) {
    const r = await cliente.query(sql, nombre === 'migraciones' ? [] : [ESQUEMAS]);
    salida[nombre] = Number(r.rows[0].count);
  }
  return salida;
};

const origen = await abrir(origenUrl);
const restaurada = await abrir(restauradaUrl);

try {
  const [filasOrigen, filasRestaurada] = [await tablas(origen), await tablas(restaurada)];
  const [objOrigen, objRestaurada] = [await objetos(origen), await objetos(restaurada)];

  let faltantes = 0;
  let distintas = 0;
  const lineas = [];
  for (const [tabla, total] of filasOrigen) {
    if (!filasRestaurada.has(tabla)) {
      faltantes += 1;
      lineas.push(`❌ ${tabla}: no existe en la restaurada`);
      continue;
    }
    const otro = filasRestaurada.get(tabla);
    if (otro !== total) {
      distintas += 1;
      lineas.push(`⚠️  ${tabla}: origen ${total} · restaurada ${otro} (${otro - total >= 0 ? '+' : ''}${otro - total})`);
    }
  }
  for (const tabla of filasRestaurada.keys()) {
    if (!filasOrigen.has(tabla)) lineas.push(`ℹ️  ${tabla}: solo existe en la restaurada`);
  }

  const totalOrigen = [...filasOrigen.values()].reduce((a, b) => a + b, 0);
  const totalRestaurada = [...filasRestaurada.values()].reduce((a, b) => a + b, 0);

  console.log(`\nTablas: origen ${filasOrigen.size} · restaurada ${filasRestaurada.size}`);
  console.log(`Filas:  origen ${totalOrigen} · restaurada ${totalRestaurada}\n`);
  console.log('Objeto         origen  restaurada');
  let objetosDistintos = 0;
  for (const nombre of Object.keys(objOrigen)) {
    const igual = objOrigen[nombre] === objRestaurada[nombre];
    if (!igual) objetosDistintos += 1;
    console.log(`${igual ? '✅' : '❌'} ${nombre.padEnd(12)} ${String(objOrigen[nombre]).padStart(6)}  ${String(objRestaurada[nombre]).padStart(10)}`);
  }
  if (lineas.length) console.log(`\nDiferencias por tabla:\n${lineas.join('\n')}`);

  const correcta = faltantes === 0 && objetosDistintos === 0;
  console.log(
    correcta
      ? distintas === 0
        ? '\n✅ La restauración es idéntica al origen.'
        : '\n✅ Estructura completa. Las filas distintas son normales si hubo actividad entre el respaldo y hoy.'
      : '\n❌ La restauración está incompleta: revisa los ❌ de arriba.',
  );
  process.exitCode = correcta ? 0 : 1;
} finally {
  await origen.end();
  await restaurada.end();
}
