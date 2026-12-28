/**
 * Tipos de personal: GREENFIELD (en planilla), EXTERNO (igual, sin planilla) y FAMILIA (familia de gerencia).
 *
 *   - `personal.tipo` (CHECK, por defecto GREENFIELD: todos los que ya existen quedan así).
 *   - `cargo_id` ya no es obligatorio para FAMILIA; Greenfield y Externo siguen exigiéndolo.
 *   - `v_personal` pasa a LEFT JOIN y entrega `tipo`.
 *   - La familia no se puede elegir en ningún lado salvo en las líneas (Telefonía): un disparador por cada columna que apunta
 *     a `personal` (menos `linea` y `historial_linea`), y otro en `personal` que impide pasar a FAMILIA a quien ya está asignado.
 *     Una tabla nueva que apunte a `personal` debe agregar su disparador `trg_personal_sin_familia(<columna>)`.
 *   - Permiso nuevo y sensible `rec_personal_familia`: sin él no se ve ni se edita a la familia en Recepción.
 */

const VISTA_NUEVA = `
  CREATE OR REPLACE VIEW v_personal AS
  SELECT p.id, p.nombre, d.nombre AS departamento, c.nombre AS cargo, p.estado, p.ci, p.zona,
         p.cargo_id, c.departamento_id, p.created_at, p.updated_at, p.tipo
    FROM personal p
    LEFT JOIN cargo c        ON c.id = p.cargo_id
    LEFT JOIN departamento d ON d.id = c.departamento_id
`;

const VISTA_ANTERIOR = `
  CREATE VIEW v_personal AS
  SELECT p.id, p.nombre, d.nombre AS departamento, c.nombre AS cargo, p.estado, p.ci, p.zona,
         p.cargo_id, c.departamento_id, p.created_at, p.updated_at
    FROM personal p
    JOIN cargo c        ON c.id = p.cargo_id
    JOIN departamento d ON d.id = c.departamento_id
`;

const CON_FAMILIA = ['linea', 'historial_linea'];

const FUNCION_ELEGIR = `
  CREATE OR REPLACE FUNCTION trg_personal_sin_familia() RETURNS trigger AS $$
  DECLARE v_nuevo BIGINT; v_antes BIGINT;
  BEGIN
    v_nuevo := (to_jsonb(NEW) ->> TG_ARGV[0])::bigint;
    IF TG_OP = 'UPDATE' THEN v_antes := (to_jsonb(OLD) ->> TG_ARGV[0])::bigint; END IF;
    IF v_nuevo IS NOT NULL AND v_nuevo IS DISTINCT FROM v_antes
       AND EXISTS (SELECT 1 FROM personal WHERE id = v_nuevo AND tipo = 'FAMILIA') THEN
      RAISE EXCEPTION 'Esa persona es de la familia: no se puede elegir en este lugar';
    END IF;
    RETURN NEW;
  END $$ LANGUAGE plpgsql
`;

async function referencias(client) {
  const { rows } = await client.query(`
    SELECT DISTINCT c.conrelid::regclass::text AS tabla, cl.relname AS nombre, a.attname AS columna
      FROM pg_constraint c
      JOIN pg_class cl ON cl.oid = c.conrelid
      JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = ANY (c.conkey)
     WHERE c.contype = 'f' AND c.confrelid = 'public.personal'::regclass AND NOT (cl.relname = ANY ($1::text[]))
     ORDER BY 1, 3`, [CON_FAMILIA]);
  return rows;
}

const PERMISO = [
  'rec_personal_familia',
  'Personal de la familia',
  'Ver y editar a la familia de gerencia en Recepción → Personal. Dato sensible: darlo con cuidado. Necesita ver el personal.',
  '/admin/recepcion/personal',
  70,
];

export async function up(client) {
  await client.query(`
    ALTER TABLE personal ADD COLUMN IF NOT EXISTS tipo VARCHAR(12) NOT NULL DEFAULT 'GREENFIELD';
    ALTER TABLE personal DROP CONSTRAINT IF EXISTS personal_tipo_check;
    ALTER TABLE personal ADD CONSTRAINT personal_tipo_check CHECK (tipo IN ('GREENFIELD', 'EXTERNO', 'FAMILIA'));
    ALTER TABLE personal ALTER COLUMN cargo_id DROP NOT NULL;
    ALTER TABLE personal DROP CONSTRAINT IF EXISTS personal_cargo_segun_tipo;
    ALTER TABLE personal ADD CONSTRAINT personal_cargo_segun_tipo CHECK (tipo = 'FAMILIA' OR cargo_id IS NOT NULL);
    CREATE INDEX IF NOT EXISTS idx_personal_tipo ON personal (tipo);
  `);
  await client.query(VISTA_NUEVA);

  await client.query(FUNCION_ELEGIR);
  const refs = await referencias(client);
  for (const r of refs) {
    await client.query(`
      DROP TRIGGER IF EXISTS trg_${r.nombre}_${r.columna}_sin_familia ON ${r.tabla};
      CREATE TRIGGER trg_${r.nombre}_${r.columna}_sin_familia BEFORE INSERT OR UPDATE OF ${r.columna} ON ${r.tabla}
        FOR EACH ROW EXECUTE FUNCTION trg_personal_sin_familia('${r.columna}')`);
  }
  const revisiones = refs
    .map((r) => `IF EXISTS (SELECT 1 FROM ${r.tabla} WHERE ${r.columna} = NEW.id) THEN
        RAISE EXCEPTION 'Esa persona está asignada en % y no puede pasar a Familia', '${r.nombre}'; END IF;`)
    .join('\n      ');
  await client.query(`
    CREATE OR REPLACE FUNCTION trg_personal_familia_libre() RETURNS trigger AS $$
    BEGIN
      IF NEW.tipo = 'FAMILIA' AND OLD.tipo <> 'FAMILIA' THEN
      ${revisiones}
      END IF;
      RETURN NEW;
    END $$ LANGUAGE plpgsql;
    DROP TRIGGER IF EXISTS trg_personal_familia_libre ON personal;
    CREATE TRIGGER trg_personal_familia_libre BEFORE UPDATE OF tipo ON personal
      FOR EACH ROW EXECUTE FUNCTION trg_personal_familia_libre()`);

  const [clave, nombre, descripcion, ruta, orden] = PERMISO;
  const { rows } = await client.query(
    `INSERT INTO modulo (clave, nombre, descripcion, ruta, grupo, orden) VALUES ($1, $2, $3, $4, 'Recepción', $5)
     ON CONFLICT (clave) DO UPDATE SET nombre = EXCLUDED.nombre, descripcion = EXCLUDED.descripcion, ruta = EXCLUDED.ruta, grupo = EXCLUDED.grupo, orden = EXCLUDED.orden
     RETURNING (xmax = 0) AS nuevo`,
    [clave, nombre, descripcion, ruta, orden],
  );
  if (rows[0].nuevo) {
    await client.query(
      `UPDATE rol_modulo rm SET acceso = TRUE
         FROM roles r, modulo m
        WHERE rm.rol_id = r.id AND rm.modulo_id = m.id AND m.clave = $1 AND r.nombre = 'Administrador'`,
      [clave],
    );
  }
}

export async function down(client) {
  await client.query('DROP TRIGGER IF EXISTS trg_personal_familia_libre ON personal');
  for (const r of await referencias(client)) {
    await client.query(`DROP TRIGGER IF EXISTS trg_${r.nombre}_${r.columna}_sin_familia ON ${r.tabla}`);
  }
  await client.query('DROP FUNCTION IF EXISTS trg_personal_familia_libre()');
  await client.query('DROP FUNCTION IF EXISTS trg_personal_sin_familia()');
  await client.query(`DELETE FROM modulo WHERE clave = $1`, [PERMISO[0]]);
  await client.query('DROP VIEW v_personal');
  await client.query(`
    UPDATE personal SET cargo_id = (SELECT MIN(id) FROM cargo) WHERE cargo_id IS NULL;
    ALTER TABLE personal DROP CONSTRAINT IF EXISTS personal_cargo_segun_tipo;
    ALTER TABLE personal DROP CONSTRAINT IF EXISTS personal_tipo_check;
    DROP INDEX IF EXISTS idx_personal_tipo;
    ALTER TABLE personal ALTER COLUMN cargo_id SET NOT NULL;
    ALTER TABLE personal DROP COLUMN IF EXISTS tipo;
  `);
  await client.query(VISTA_ANTERIOR);
}
