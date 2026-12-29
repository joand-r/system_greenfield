import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';
import { RAIZ_BACKEND, crearPool } from '../lib/entorno.mjs';

const MIGRACIONES = path.join(RAIZ_BACKEND, 'database', 'migrations');

// Migraciones antiguas que ya se unieron por módulo. Hoy cada módulo tiene UN archivo:
//   015_usuarios_y_permisos · 016_control_vehicular · 017_caja_chica · 019_activos_y_lineas · 020_propiedades
// (y las bases: 001_esquema_base, 003_cargos_y_departamentos, 014_trials_mapa).
// Si alguna sigue como archivo se correría dos veces (con otro nombre), así que se detiene antes de tocar la base.
const MIGRACIONES_UNIDAS = [
  '013_catalogos_clientes', '015_usuarios_comerciales', '016_clave_temporal', '017_asignacion_inicial',
  '018_caja_chica', '019_caja_alertas', '020_caja_recibo_serie', '021_caja_recibo_pago', '022_caja_ver', '023_caja_rendicion',
  '024_solicitud_origen', '025_mantenimiento_detalle_url', '026_solicitud_una_por_vehiculo', '027_entrega_acta_firmada_revision_detalle',
  // 018..026 de la primera versión por módulo (unidas el 2026-12-15 en 018_control_vehicular, 019_activos_y_lineas, 020_propiedades y 021_limpieza_vistas)
  '018_control_vehicular_columnas', '019_control_vehicular_permisos', '020_permisos_por_modulo', '021_permisos_activos_y_lineas',
  '022_activos_diversos', '023_propiedades', '024_propiedades_permisos_orden', '025_propiedades_lotes_sublotes', '026_limpieza_vistas_sin_uso',
  // Segunda unión (2026-12-17): 018 y 022..026 pasaron a 016_control_vehicular, 021 a 019_activos_y_lineas y 025 a 015_usuarios_y_permisos
  '018_control_vehicular', '021_limpieza_vistas', '022_alertas_km_confiables', '023_alertas_aceite_con_rutinario',
  '024_trabajos_extra_mantenimiento', '025_usuario_nombre_de_personal', '026_servicio_menor',
];
// Compactación por módulo (2026-12-28): una migración por módulo. Cada archivo nuevo reúne a los viejos que lista aquí.
// Una base que ya tenía aplicados TODOS los viejos de un archivo recibe el nuevo en su historial sin ejecutarlo (ya tiene todo lo que trae).
const FUSIONES = {
  '002_organizacion': ['003_cargos_y_departamentos'],
  '003_usuarios_permisos': ['015_usuarios_y_permisos', '025_seguridad_sesiones_codigo_activo'],
  '004_trials': ['014_trials_mapa'],
  '005_vehiculos': ['016_control_vehicular'],
  '006_caja_chica': ['017_caja_chica'],
  '007_activos': ['019_activos_y_lineas', '023_activos_estado_reparado', '024_propiedades_salida_destino', '025_seguridad_sesiones_codigo_activo'],
  '008_propiedades': ['020_propiedades', '022_propiedades_codigo_equipo', '024_propiedades_salida_destino'],
  '009_recepcion': ['024_propiedades_salida_destino'],
};
const FUSIONADAS_VIEJAS = [...new Set(Object.values(FUSIONES).flat())];

// Migraciones con fecha que ya se sumaron al archivo de su módulo (2026-12-28 y 2026-12-29). Mismo criterio: producción ya las tenía aplicadas.
const ABSORBIDAS = {
  '005_vehiculos': [
    '20261228_180000_prestamo_observaciones_devolucion',
    '20261228_210000_lectura_km',
    '20261229_100000_vehiculos_de_baja_fuera_de_control',
    '20261229_110000_estado_activo_camionetas_asignadas',
    '20261229_120000_km_unico_por_camioneta',
  ],
  '007_activos': ['20261228_200000_activo_cantidad'],
  '009_recepcion': ['20261228_160000_tipo_personal', '20261228_190000_personal_carnet_vence'],
};
const ABSORBIDAS_PLANAS = Object.values(ABSORBIDAS).flat();

function nombresDeArchivos() {
  return new Set(fs.readdirSync(MIGRACIONES).filter((f) => f.endsWith('.mjs')).map((f) => f.replace(/\.mjs$/, '')));
}

function verificarArchivos() {
  const sobrantes = [...MIGRACIONES_UNIDAS, ...ABSORBIDAS_PLANAS].filter((v) => fs.existsSync(path.join(MIGRACIONES, `${v}.mjs`)));
  if (sobrantes.length) {
    throw new Error(
      `Estas migraciones ya se unieron en los archivos por módulo; borra los archivos de database/migrations antes de migrar (node tools/limpieza/absorber-migraciones.mjs --ejecutar):\n   - ${sobrantes.join('.mjs\n   - ')}.mjs`,
    );
  }
  const archivos = nombresDeArchivos();
  const nuevasPresentes = Object.keys(FUSIONES).some((n) => archivos.has(n));
  const viejasPresentes = FUSIONADAS_VIEJAS.filter((v) => archivos.has(v));
  if (nuevasPresentes && viejasPresentes.length) {
    throw new Error(
      `Las migraciones por módulo (002 a 009) ya están, pero siguen los archivos viejos: ${viejasPresentes.join(', ')}.\n   Ejecuta: node tools/limpieza/compactar-migraciones.mjs --ejecutar`,
    );
  }
}

// Pasa el historial de los archivos viejos a los nuevos por módulo, sin ejecutar nada
async function fusionarHistorial(client) {
  const archivos = nombresDeArchivos();
  const nuevas = Object.keys(FUSIONES).filter((n) => archivos.has(n));
  if (!nuevas.length) return;
  const { rows } = await client.query('SELECT version FROM schema_migrations');
  const aplicadas = new Set(rows.map((r) => r.version));
  if (!FUSIONADAS_VIEJAS.some((v) => aplicadas.has(v))) return;
  const pendientes = nuevas.filter((n) => !aplicadas.has(n));
  const incompletas = pendientes
    .map((n) => ({ n, faltan: FUSIONES[n].filter((v) => !aplicadas.has(v)) }))
    .filter((x) => x.faltan.length);
  if (incompletas.length) {
    throw new Error(
      `La base no tiene aplicadas todas las migraciones anteriores (faltan: ${[...new Set(incompletas.flatMap((x) => x.faltan))].join(', ')}).\n` +
        '   Restaura los archivos anteriores de database/migrations desde git, ejecuta npm run db:migrate y vuelve a compactar.',
    );
  }
  await client.query('BEGIN');
  try {
    for (const n of pendientes) await client.query('INSERT INTO schema_migrations (version) VALUES ($1) ON CONFLICT DO NOTHING', [n]);
    await client.query('DELETE FROM schema_migrations WHERE version = ANY($1::text[])', [FUSIONADAS_VIEJAS]);
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  }
  console.log(`🧩 Historial: ${FUSIONADAS_VIEJAS.length} migraciones viejas pasaron a las ${nuevas.length} nuevas por módulo (sin ejecutar nada).\n`);
}

// Los módulos que ya estaban aplicados antes de sumarles cambios con fecha se ejecutan otra vez (todo es idempotente) para recibirlos.
// Producción ya tenía aplicadas esas migraciones con fecha: allí no se ejecuta nada.
async function absorberFechadas(client) {
  const { rows } = await client.query('SELECT version FROM schema_migrations');
  const aplicadas = new Set(rows.map((r) => r.version));
  const repetir = Object.entries(ABSORBIDAS)
    .filter(([modulo, lista]) => aplicadas.has(modulo) && lista.some((v) => !aplicadas.has(v)))
    .map(([modulo]) => modulo);
  if (!repetir.length) return;
  await client.query('BEGIN');
  try {
    await client.query('DELETE FROM schema_migrations WHERE version = ANY($1::text[])', [repetir]);
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  }
  console.log(`🔁 Se ejecutan de nuevo (les faltaban cambios con fecha): ${repetir.join(', ')}\n`);
}
const pool = crearPool();

/**
 * 🗄️ SISTEMA DE MIGRACIONES VERSIONADAS
 * 
 * Ejecuta migraciones de forma automática y controlada.
 * Solo ejecuta las migraciones que aún no se han aplicado.
 */

// Crear tabla de tracking de migraciones
async function createMigrationsTable(client) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id SERIAL PRIMARY KEY,
      version VARCHAR(255) UNIQUE NOT NULL,
      executed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);
  await fusionarHistorial(client);
  await absorberFechadas(client);
  // Las migraciones antiguas se unieron por módulo (001 base, 003 organización, 014 trials, 015 usuarios y permisos,
  // 016 control vehicular, 017 caja chica). Se borran del historial las de la serie 000..027 que ya no existen como archivo:
  // las vigentes nunca se tocan y las nuevas se ejecutan una sola vez (son idempotentes: no pierden ni duplican datos).
  const existentes = fs.readdirSync(MIGRACIONES).filter((f) => f.endsWith('.mjs')).map((f) => f.replace(/\.mjs$/, ''));
  const { rowCount } = await client.query(
    `DELETE FROM schema_migrations WHERE version ~ '^0([01][0-9]|2[0-7])_' AND NOT (version = ANY($1::text[]))`,
    [existentes],
  );
  if (rowCount) console.log(`🧹 Historial: ${rowCount} migración(es) antigua(s) unidas en las nuevas por módulo.\n`);
}

// Obtener migraciones ya ejecutadas
async function getExecutedMigrations(client) {
  const result = await client.query(`
    SELECT version FROM schema_migrations ORDER BY version
  `);
  return result.rows.map(row => row.version).filter((version) => !ABSORBIDAS_PLANAS.includes(version));
}

// Registrar migración ejecutada
async function recordMigration(client, version) {
  await client.query(`
    INSERT INTO schema_migrations (version) VALUES ($1)
  `, [version]);
  for (const absorbida of ABSORBIDAS[version] ?? []) {
    await client.query('INSERT INTO schema_migrations (version) VALUES ($1) ON CONFLICT DO NOTHING', [absorbida]);
  }
}

// Eliminar registro de migración
async function removeMigration(client, version) {
  await client.query(`
    DELETE FROM schema_migrations WHERE version = $1
  `, [version]);
  if (ABSORBIDAS[version]) {
    await client.query('DELETE FROM schema_migrations WHERE version = ANY($1::text[])', [ABSORBIDAS[version]]);
  }
}

// Revertir última migración
async function rollbackMigration() {
  verificarArchivos();
  const client = await pool.connect();
  
  try {
    console.log('🔄 Sistema de Migraciones - Rollback\n');
    console.log(`📍 Entorno: ${process.env.NODE_ENV || 'development'}\n`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
    
    // Crear tabla de tracking si no existe
    await createMigrationsTable(client);
    
    // Obtener migraciones ejecutadas
    const executedMigrations = await getExecutedMigrations(client);
    
    if (executedMigrations.length === 0) {
      console.log('⚠️  No hay migraciones para revertir.\n');
      return;
    }
    
    // Obtener la última migración
    const lastMigration = executedMigrations[executedMigrations.length - 1];
    console.log(`⚠️  Revirtiendo migración: ${lastMigration}\n`);
    
    const migrationFile = path.join(MIGRACIONES, `${lastMigration}.mjs`);
    
    if (!fs.existsSync(migrationFile)) {
      throw new Error(`Archivo de migración no encontrado: ${lastMigration}.mjs`);
    }
    
    try {
      // Iniciar transacción
      await client.query('BEGIN');
      
      // Importar y ejecutar down
      const migrationModule = await import(pathToFileURL(migrationFile).href);
      
      if (!migrationModule.down) {
        throw new Error(`La migración ${lastMigration} no tiene función down()`);
      }
      
      await migrationModule.down(client);
      
      // Eliminar registro de migración
      await removeMigration(client, lastMigration);
      
      // Commit
      await client.query('COMMIT');
      
      console.log(`\n✅ ${lastMigration} revertida exitosamente\n`);
      
    } catch (error) {
      // Rollback en caso de error
      await client.query('ROLLBACK');
      console.error(`\n❌ Error al revertir ${lastMigration}:`, error.message);
      throw error;
    }
    
  } catch (error) {
    console.error('\n❌ Error en el proceso de rollback:', error.message);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

// Obtener archivos de migración pendientes
async function getPendingMigrations(executedMigrations) {
  const files = fs.readdirSync(MIGRACIONES).filter(file => file.endsWith('.mjs')).sort();

  const pending = [];
  for (const file of files) {
    const version = file.replace(/\.mjs$/, '');
    if (!executedMigrations.includes(version)) {
      pending.push({ version, file: path.join(MIGRACIONES, file) });
    }
  }

  return pending;
}

// Ejecutar migraciones pendientes
async function runMigrations() {
  verificarArchivos();
  const client = await pool.connect();
  
  try {
    console.log('🚀 Sistema de Migraciones - Activos Greenfield\n');
    console.log(`📍 Entorno: ${process.env.NODE_ENV || 'development'}\n`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
    
    // Crear tabla de tracking
    await createMigrationsTable(client);
    
    // Obtener migraciones ejecutadas
    const executedMigrations = await getExecutedMigrations(client);
    console.log(`📊 Migraciones ejecutadas: ${executedMigrations.length}`);
    if (executedMigrations.length > 0) {
      executedMigrations.forEach(version => console.log(`   ✓ ${version}`));
    }
    console.log('');
    
    // Obtener migraciones pendientes
    const pendingMigrations = await getPendingMigrations(executedMigrations);
    
    if (pendingMigrations.length === 0) {
      console.log('✅ No hay migraciones pendientes. Base de datos actualizada.\n');
      return;
    }
    
    console.log(`🔄 Migraciones pendientes: ${pendingMigrations.length}`);
    pendingMigrations.forEach(m => console.log(`   → ${m.version}`));
    console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
    
    // Ejecutar cada migración pendiente
    for (const migration of pendingMigrations) {
      console.log(`▶️  Ejecutando: ${migration.version}`);
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
      
      try {
        // Iniciar transacción
        await client.query('BEGIN');
        
        // Importar y ejecutar migración
        const migrationModule = await import(pathToFileURL(migration.file).href);
        await migrationModule.up(client);
        
        // Registrar migración
        await recordMigration(client, migration.version);
        
        // Commit
        await client.query('COMMIT');
        
        console.log(`\n✅ ${migration.version} completada exitosamente\n`);
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
      } catch (error) {
        // Rollback en caso de error
        await client.query('ROLLBACK');
        console.error(`\n❌ Error en ${migration.version}:`, error.message);
        throw error;
      }
    }
    
    console.log('🎉 Todas las migraciones completadas exitosamente!\n');
    
    // Resumen final
    const allExecuted = await getExecutedMigrations(client);
    console.log('📋 Estado actual de la base de datos:');
    console.log(`   Total de migraciones: ${allExecuted.length}\n`);
    
  } catch (error) {
    console.error('\n❌ Error en el proceso de migración:', error.message);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

// Ejecutar
const command = process.argv[2];

if (command === 'down') {
  rollbackMigration()
    .then(() => {
      console.log('✅ Proceso completado exitosamente\n');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\n❌ Proceso fallido:', error.message);
      process.exit(1);
    });
} else {
  runMigrations()
    .then(() => {
      console.log('✅ Proceso completado exitosamente\n');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\n❌ Proceso fallido:', error.message);
      process.exit(1);
    });
}
