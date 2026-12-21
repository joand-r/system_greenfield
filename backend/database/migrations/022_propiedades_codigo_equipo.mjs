/**
 * 022 · Propiedades: código propio del equipo
 *
 * El código del equipo lo escriben en Propiedades al habilitarlo; NO es el código del activo (Activos maneja el suyo).
 * Los equipos que ya estaban habilitados conservan como código el que tenía su activo, para no romper nada;
 * si dos quedaran iguales, el segundo pasa a `EQ-<id>`. Único sin distinguir mayúsculas. Idempotente.
 */

export async function up(client) {
  await client.query(`
    ALTER TABLE prop_equipo ADD COLUMN IF NOT EXISTS codigo VARCHAR(30);

    UPDATE prop_equipo q
       SET codigo = UPPER(LEFT(TRIM(a.codigo), 30))
      FROM activo a
     WHERE a.id = q.activo_id AND q.codigo IS NULL;

    UPDATE prop_equipo
       SET codigo = 'EQ-' || id
     WHERE id IN (SELECT id FROM (SELECT id, ROW_NUMBER() OVER (PARTITION BY UPPER(codigo) ORDER BY id) AS n FROM prop_equipo) t WHERE n > 1);

    ALTER TABLE prop_equipo ALTER COLUMN codigo SET NOT NULL;
    CREATE UNIQUE INDEX IF NOT EXISTS uq_prop_equipo_codigo ON prop_equipo (UPPER(codigo));
  `);
}

export async function down(client) {
  await client.query(`
    DROP INDEX IF EXISTS uq_prop_equipo_codigo;
    ALTER TABLE prop_equipo DROP COLUMN IF EXISTS codigo;
  `);
}
