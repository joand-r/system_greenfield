import pg from 'pg';

const { Pool } = pg;

declare global {
  var pgPool: pg.Pool | undefined;
}

let pool: pg.Pool;

const rawConnStr = process.env.DATABASE_PUBLIC_URL || process.env.DATABASE_URL;
let connStr = rawConnStr;
if (connStr && connStr.includes('sslmode=')) {
  connStr = connStr.replace(/[?&]sslmode=[^&]+/i, '');
  if (connStr.endsWith('?')) {
    connStr = connStr.slice(0, -1);
  }
}
const hostValue = process.env.DB_HOST || 'localhost';

const isLocalDb = () => {
  const isLocalHost = hostValue === 'localhost' || hostValue === '127.0.0.1';
  const isLocalUrl = connStr ? (connStr.includes('localhost') || connStr.includes('127.0.0.1')) : false;
  return isLocalHost || isLocalUrl;
};

const connectionConfig = {
  connectionString: connStr,
  ssl: !isLocalDb() ? {
    rejectUnauthorized: false
  } : false,
  host: connStr ? undefined : hostValue,
  port: connStr ? undefined : Number(process.env.DB_PORT || 5432),
  user: connStr ? undefined : (process.env.DB_USER || 'postgres'),
  password: connStr ? undefined : process.env.DB_PASSWORD,
  database: connStr ? undefined : (process.env.DB_NAME || 'activos_greenfield'),
  max: 20, // Soporte para múltiples consultas paralelas (Promise.all)
  idleTimeoutMillis: 30000, // Mantener conexiones calientes
  connectionTimeoutMillis: 5000,
  keepAlive: true,
};

if (process.env.NODE_ENV === 'production') {
  pool = new Pool(connectionConfig);
} else {
  if (!global.pgPool) {
    global.pgPool = new Pool(connectionConfig);
  }
  pool = global.pgPool;
}

pool.on('error', (err) => {
  console.error('❌ Error inesperado en PostgreSQL:', err);
});

export const query = async (text: string, params?: any[]) => {
  const start = Date.now();
  try {
    const res = await pool.query(text, params);
    const duration = Date.now() - start;
    if (process.env.NODE_ENV !== 'production') {
      console.log('Query ejecutado:', { text, duration, rows: res.rowCount });
    }
    return res;
  } catch (error) {
    console.error('Error en query:', error);
    throw error;
  }
};

let schemaEnsured = false;
let schemaPromise: Promise<void> | null = null;

export const ensureDatabaseSchema = async (): Promise<void> => {
  if (schemaEnsured) return;
  if (schemaPromise) return schemaPromise;

  schemaPromise = (async () => {
    try {
      const client = await pool.connect();
      try {
        await client.query(`
          -- 1. Ampliar tipo_evento en historial_linea a VARCHAR(50) y actualizar constraint
          DO $$
          BEGIN
            IF EXISTS (
              SELECT 1 FROM information_schema.columns 
              WHERE table_name = 'historial_linea' AND column_name = 'tipo_evento'
            ) THEN
              ALTER TABLE historial_linea ALTER COLUMN tipo_evento TYPE VARCHAR(50);
              ALTER TABLE historial_linea DROP CONSTRAINT IF EXISTS historial_linea_tipo_evento_check;
              ALTER TABLE historial_linea ADD CONSTRAINT historial_linea_tipo_evento_check 
                CHECK (tipo_evento IN ('ASIGNACION', 'TRANSFERENCIA', 'CAMBIO_PLAN', 'CAMBIO_EQUIPO', 'EDICION', 'BAJA', 'REACTIVACION'));
            END IF;
          END $$;

          -- 2. Asegurar columnas de activo_id en linea y historial_linea
          ALTER TABLE linea ADD COLUMN IF NOT EXISTS activo_id BIGINT REFERENCES activo(id) ON DELETE SET NULL;
          CREATE INDEX IF NOT EXISTS idx_linea_activo_id ON linea(activo_id);

          ALTER TABLE historial_linea ADD COLUMN IF NOT EXISTS activo_anterior_id BIGINT REFERENCES activo(id) ON DELETE SET NULL;
          ALTER TABLE historial_linea ADD COLUMN IF NOT EXISTS activo_nuevo_id BIGINT REFERENCES activo(id) ON DELETE SET NULL;

          -- 3. Asegurar tablas para nuevos tipos de activos (con atributos ajustados)
          CREATE TABLE IF NOT EXISTS contenedores (
            activo_id BIGINT PRIMARY KEY REFERENCES activo(id) ON DELETE CASCADE,
            tipo_contenedor VARCHAR(100),
            dimensiones VARCHAR(100),
            codigo_identificador VARCHAR(100)
          );
          CREATE INDEX IF NOT EXISTS idx_contenedores_codigo_identificador ON contenedores(codigo_identificador);
          ALTER TABLE contenedores DROP COLUMN IF EXISTS capacidad;
          ALTER TABLE contenedores DROP COLUMN IF EXISTS material;
          ALTER TABLE contenedores DROP COLUMN IF EXISTS estado_estructura;

          CREATE TABLE IF NOT EXISTS equipamiento_estacion_servicio (
            activo_id BIGINT PRIMARY KEY REFERENCES activo(id) ON DELETE CASCADE,
            tipo_equipamiento VARCHAR(100)
          );
          CREATE INDEX IF NOT EXISTS idx_equip_estacion_tipo ON equipamiento_estacion_servicio(tipo_equipamiento);
          ALTER TABLE equipamiento_estacion_servicio DROP COLUMN IF EXISTS modelo;
          ALTER TABLE equipamiento_estacion_servicio DROP COLUMN IF EXISTS nro_mangueras;
          ALTER TABLE equipamiento_estacion_servicio DROP COLUMN IF EXISTS capacidad_flujo;
          ALTER TABLE equipamiento_estacion_servicio DROP COLUMN IF EXISTS tipo_combustible;
          ALTER TABLE equipamiento_estacion_servicio DROP COLUMN IF EXISTS voltaje_fase;
          ALTER TABLE equipamiento_estacion_servicio DROP COLUMN IF EXISTS nro_calibracion;

          CREATE TABLE IF NOT EXISTS equipamiento_vehiculos (
            activo_id BIGINT PRIMARY KEY REFERENCES activo(id) ON DELETE CASCADE,
            tipo_equipamiento VARCHAR(100)
          );
          DROP INDEX IF EXISTS idx_equip_vehiculos_imei;
          DROP INDEX IF EXISTS idx_equip_vehiculos_serie;
          ALTER TABLE equipamiento_vehiculos DROP COLUMN IF EXISTS modelo;
          ALTER TABLE equipamiento_vehiculos DROP COLUMN IF EXISTS nro_serie_dispositivo;
          ALTER TABLE equipamiento_vehiculos DROP COLUMN IF EXISTS imei;
          ALTER TABLE equipamiento_vehiculos DROP COLUMN IF EXISTS voltaje_operacion;
          ALTER TABLE equipamiento_vehiculos DROP COLUMN IF EXISTS vehiculo_asignado;

          -- 4. Asegurar separación de modelo y anho en motorizados
          ALTER TABLE motorizados ADD COLUMN IF NOT EXISTS modelo VARCHAR(100);
          ALTER TABLE motorizados ADD COLUMN IF NOT EXISTS anho INT;
          DO $$
          BEGIN
            IF EXISTS (
              SELECT 1 FROM information_schema.columns 
              WHERE table_name = 'motorizados' AND column_name = 'anho_modelo'
            ) THEN
              UPDATE motorizados SET anho = anho_modelo WHERE anho IS NULL AND anho_modelo IS NOT NULL;
              ALTER TABLE motorizados DROP COLUMN anho_modelo;
            END IF;
          END $$;
        `);
        schemaEnsured = true;
      } finally {
        client.release();
      }
    } catch (error) {
      console.error('⚠️ Error asegurando esquema de BD:', error);
    } finally {
      schemaPromise = null;
    }
  })();

  return schemaPromise;
};

export const getClient = () => pool.connect();

export { pool };

export default pool;
