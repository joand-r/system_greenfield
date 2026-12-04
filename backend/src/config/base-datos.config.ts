import { PoolConfig, types } from 'pg';

/**
 * BIGINT (int8) llega de pg como texto. Los ids y conteos son menores a 2^53, así que se entregan como número:
 * la API y el frontend siguen recibiendo ids numéricos igual que cuando eran INTEGER.
 */
types.setTypeParser(20, (v: string) => Number(v));

/**
 * Configuración de la conexión a PostgreSQL (local o remota como Supabase).
 *  - Si hay DATABASE_PUBLIC_URL o DATABASE_URL se usa esa cadena de conexión.
 *  - Si no, se usan DB_HOST, DB_PORT, DB_USER, DB_PASSWORD y DB_NAME.
 * SSL se activa solo cuando la base NO es local.
 */
export const nombreBaseDatos = (): string => process.env.DB_NAME || 'activos_greenfield';

export const crearConfigPool = (): PoolConfig => {
  let cadena = process.env.DATABASE_PUBLIC_URL || process.env.DATABASE_URL;
  if (cadena) cadena = cadena.replace(/([?&])(sslmode|channel_binding)=[^&]*/gi, '$1').replace(/\?&/, '?').replace(/[?&]+$/, '');

  const host = process.env.DB_HOST || 'localhost';
  // Con cadena de conexión (Neon, Supabase…) manda el host de la cadena; DB_HOST solo aplica sin cadena
  const esLocal = cadena
    ? cadena.includes('localhost') || cadena.includes('127.0.0.1')
    : host === 'localhost' || host === '127.0.0.1';

  return {
    connectionString: cadena,
    ssl: esLocal ? false : { rejectUnauthorized: false },
    host: cadena ? undefined : host,
    port: cadena ? undefined : Number(process.env.DB_PORT || 5432),
    user: cadena ? undefined : process.env.DB_USER || 'postgres',
    password: cadena ? undefined : process.env.DB_PASSWORD,
    database: cadena ? undefined : nombreBaseDatos(),
    max: 20, // Pool persistente 24/7 sin cold starts
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 15000, // Neon tarda unos segundos en despertar tras estar inactiva
    keepAlive: true,
  };
};
