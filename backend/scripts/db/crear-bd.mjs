/**
 * Crea la base de datos (DB_NAME) en el servidor PostgreSQL local si no existe.
 * Usa las variables DB_* de backend/.env. Luego aparece en pgAdmin4 (clic derecho en
 * "Databases" -> Refresh).
 *
 * Uso: npm run db:create   (desde la carpeta backend)
 */
import pg from 'pg';
import { nombreBaseDatos } from '../lib/entorno.mjs';

if (process.env.DATABASE_URL || process.env.DATABASE_PUBLIC_URL) {
  console.log('ℹ️  DATABASE_URL definida (BD remota): no se crea nada, la BD ya debe existir.');
  process.exit(0);
}

const dbName = nombreBaseDatos();
if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(dbName)) {
  console.error(`❌ DB_NAME inválido: "${dbName}" (usa letras, números y _)`);
  process.exit(1);
}

const admin = new pg.Client({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 5432),
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD,
  database: 'postgres', // BD de mantenimiento
});

try {
  await admin.connect();
  const { rowCount } = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [dbName]);
  if (rowCount > 0) {
    console.log(`ℹ️  La base de datos "${dbName}" ya existe.`);
  } else {
    await admin.query(`CREATE DATABASE "${dbName}" ENCODING 'UTF8'`);
    console.log(`✅ Base de datos "${dbName}" creada.`);
  }
} catch (error) {
  console.error('❌ No se pudo crear la base de datos:', error.message);
  if (error.code === '28P01') console.error('   → Revisa DB_PASSWORD en backend/.env (contraseña del usuario postgres).');
  if (error.code === 'ECONNREFUSED') console.error('   → PostgreSQL no está corriendo o el puerto DB_PORT es otro.');
  process.exit(1);
} finally {
  await admin.end().catch(() => {});
}
