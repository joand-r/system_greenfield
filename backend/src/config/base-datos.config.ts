import { PoolConfig, types } from 'pg';

types.setTypeParser(20, (v: string) => Number(v));

export const nombreBaseDatos = (): string => process.env.DB_NAME || 'activos_greenfield';

export const debeVerificarCertificado = (cadena: string | undefined, host: string): boolean => {
  const forzado = process.env.DB_SSL_VERIFICAR;
  if (forzado !== undefined && forzado !== '') return forzado.toLowerCase() === 'true';
  let anfitrion = host;
  if (cadena) {
    try {
      anfitrion = new URL(cadena).hostname;
    } catch {
      anfitrion = host;
    }
  }
  return /(^|\.)neon\.tech$/i.test(anfitrion);
};

export const crearConfigPool = (): PoolConfig => {
  let cadena = process.env.DATABASE_PUBLIC_URL || process.env.DATABASE_URL;
  if (cadena)
    cadena = cadena
      .replace(/([?&])(sslmode|channel_binding)=[^&]*/gi, '$1')
      .replace(/\?&/, '?')
      .replace(/[?&]+$/, '');

  const host = process.env.DB_HOST || 'localhost';
  const esLocal = cadena
    ? cadena.includes('localhost') || cadena.includes('127.0.0.1')
    : host === 'localhost' || host === '127.0.0.1';

  return {
    connectionString: cadena,
    ssl: esLocal ? false : { rejectUnauthorized: debeVerificarCertificado(cadena, host) },
    host: cadena ? undefined : host,
    port: cadena ? undefined : Number(process.env.DB_PORT || 5432),
    user: cadena ? undefined : process.env.DB_USER || 'postgres',
    password: cadena ? undefined : process.env.DB_PASSWORD,
    database: cadena ? undefined : nombreBaseDatos(),
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 15000,
    keepAlive: true,
  };
};
