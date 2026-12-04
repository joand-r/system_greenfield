/**
 * Utilidades comunes de los scripts (scripts/**): carga del .env y conexión a PostgreSQL.
 * Es la versión para scripts de src/config/ (que es TypeScript y solo lo usa el servidor).
 */
import pg from 'pg';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

export const RAIZ_BACKEND = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

// Lee backend/.env sin pisar variables que ya vengan definidas (p. ej. Railway CLI)
dotenv.config({ path: path.join(RAIZ_BACKEND, '.env') });

export const nombreBaseDatos = () => process.env.DB_NAME || 'activos_greenfield';

/** Cadena de conexión remota (Supabase, Railway…) o undefined si se usa DB_* local */
export const cadenaConexion = () => {
  const c = process.env.DATABASE_PUBLIC_URL || process.env.DATABASE_URL;
  return c ? c.replace(/([?&])(sslmode|channel_binding)=[^&]*/gi, '$1').replace(/\?&/, '?').replace(/[?&]+$/, '') : undefined;
};

export const esBaseLocal = () => {
  const c = cadenaConexion();
  // Con cadena de conexión (Neon, Supabase…) manda el host de la cadena; DB_HOST solo aplica sin cadena
  if (c) return /localhost|127\.0\.0\.1/.test(c);
  const host = process.env.DB_HOST || 'localhost';
  return host === 'localhost' || host === '127.0.0.1';
};

export const crearPool = () => {
  const c = cadenaConexion();
  return new pg.Pool({
    connectionString: c,
    ssl: esBaseLocal() ? false : { rejectUnauthorized: false },
    host: c ? undefined : process.env.DB_HOST || 'localhost',
    port: c ? undefined : Number(process.env.DB_PORT || 5432),
    user: c ? undefined : process.env.DB_USER || 'postgres',
    password: c ? undefined : process.env.DB_PASSWORD,
    database: c ? undefined : nombreBaseDatos(),
  });
};

/** Lee argumentos --nombre=valor */
export const argumento = (nombre, defecto) => {
  const a = process.argv.find((x) => x.startsWith(`--${nombre}=`));
  return a ? a.slice(nombre.length + 3) : defecto;
};
