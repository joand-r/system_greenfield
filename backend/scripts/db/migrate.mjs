import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';
import { RAIZ_BACKEND, crearPool } from '../lib/entorno.mjs';

const MIGRACIONES = path.join(RAIZ_BACKEND, 'database', 'migrations');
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
  // Las antiguas migraciones 001..016 se unieron en la 001_esquema_base, la 003 y la 014.
  // Se borran del historial las que ya no existen como archivo (así las migraciones vigentes nunca se tocan).
  const existentes = fs.readdirSync(MIGRACIONES).filter((f) => f.endsWith('.mjs')).map((f) => f.replace(/\.mjs$/, ''));
  await client.query(
    `DELETE FROM schema_migrations WHERE version ~ '^0(0[1-9]|1[0-6])_' AND NOT (version = ANY($1::text[]))`,
    [existentes],
  );
}

// Obtener migraciones ya ejecutadas
async function getExecutedMigrations(client) {
  const result = await client.query(`
    SELECT version FROM schema_migrations ORDER BY version
  `);
  return result.rows.map(row => row.version);
}

// Registrar migración ejecutada
async function recordMigration(client, version) {
  await client.query(`
    INSERT INTO schema_migrations (version) VALUES ($1)
  `, [version]);
}

// Eliminar registro de migración
async function removeMigration(client, version) {
  await client.query(`
    DELETE FROM schema_migrations WHERE version = $1
  `, [version]);
}

// Revertir última migración
async function rollbackMigration() {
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
