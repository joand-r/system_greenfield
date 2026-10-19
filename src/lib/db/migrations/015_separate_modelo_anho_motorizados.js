/**
 * Migración 015: Separar anho_modelo en modelo y anho para la tabla motorizados (Vehículos y Maquinaria)
 */

export async function up(client) {
  await client.query(`
    -- 1. Agregar columnas modelo y anho
    ALTER TABLE motorizados ADD COLUMN IF NOT EXISTS modelo VARCHAR(100);
    ALTER TABLE motorizados ADD COLUMN IF NOT EXISTS anho INT;

    -- 2. Migrar datos existentes de anho_modelo hacia anho si existen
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
}

export async function down(client) {
  await client.query(`
    -- Revertir: volver a crear anho_modelo y migrar datos
    ALTER TABLE motorizados ADD COLUMN IF NOT EXISTS anho_modelo INT;

    UPDATE motorizados SET anho_modelo = anho WHERE anho_modelo IS NULL AND anho IS NOT NULL;

    ALTER TABLE motorizados DROP COLUMN IF EXISTS anho;
    ALTER TABLE motorizados DROP COLUMN IF EXISTS modelo;
  `);
}
