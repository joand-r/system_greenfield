/**
 * 017 · Asignación inicial (sin acta de entrega)
 *
 * Hoy "quién tiene qué vehículo" se deduce de la entrega (acta) abierta. Para cargar las asignaciones que ya existen
 * sin tener el acta firmada, la entrega puede ser de origen CARGA_INICIAL: no exige C.I., cargo, zona ni capacidad de carga.
 * Las entregas normales (origen ACTA, el valor por defecto) siguen exigiéndolos igual que antes.
 *
 * Idempotente.
 */

export async function up(client) {
  await client.query(`
    ALTER TABLE actividad_entrega ADD COLUMN IF NOT EXISTS origen VARCHAR(15) NOT NULL DEFAULT 'ACTA';

    DO $$
    BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ck_entrega_origen') THEN
        ALTER TABLE actividad_entrega ADD CONSTRAINT ck_entrega_origen CHECK (origen IN ('ACTA', 'CARGA_INICIAL'));
      END IF;
    END $$;

    ALTER TABLE actividad_entrega
      ALTER COLUMN receptor_ci DROP NOT NULL,
      ALTER COLUMN receptor_cargo DROP NOT NULL,
      ALTER COLUMN receptor_zona DROP NOT NULL,
      ALTER COLUMN capacidad_carga_kg DROP NOT NULL;

    DO $$
    BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ck_entrega_acta_completa') THEN
        ALTER TABLE actividad_entrega ADD CONSTRAINT ck_entrega_acta_completa CHECK (
          origen <> 'ACTA' OR (receptor_ci IS NOT NULL AND receptor_cargo IS NOT NULL
                               AND receptor_zona IS NOT NULL AND capacidad_carga_kg IS NOT NULL)
        );
      END IF;
    END $$;
  `);
}

export async function down(client) {
  await client.query(`
    ALTER TABLE actividad_entrega DROP CONSTRAINT IF EXISTS ck_entrega_acta_completa;
    UPDATE actividad_entrega SET receptor_ci = COALESCE(receptor_ci, 'S/D'), receptor_cargo = COALESCE(receptor_cargo, 'S/D'),
                                 receptor_zona = COALESCE(receptor_zona, 'S/D'), capacidad_carga_kg = COALESCE(capacidad_carga_kg, 1);
    ALTER TABLE actividad_entrega
      ALTER COLUMN receptor_ci SET NOT NULL,
      ALTER COLUMN receptor_cargo SET NOT NULL,
      ALTER COLUMN receptor_zona SET NOT NULL,
      ALTER COLUMN capacidad_carga_kg SET NOT NULL;
    ALTER TABLE actividad_entrega DROP CONSTRAINT IF EXISTS ck_entrega_origen;
    ALTER TABLE actividad_entrega DROP COLUMN IF EXISTS origen;
  `);
}
