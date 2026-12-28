/**
 * 002 · Organización: departamento → cargo → personal
 *
 * Reúne la antigua 003_cargos_y_departamentos. Cada parte conserva su texto original y se ejecuta en orden;
 * `down` las revierte en orden inverso. Idempotente.
 */

const P003 = (() => {
/**
 * Migración 003 — CARGOS Y DEPARTAMENTOS (personal normalizado)
 *
 *   `personal` es la única fuente de personas (operadores, comerciales, asesores técnicos, responsables…).
 *   Lo que hace a una persona "comercial" o "asesor técnico" es su CARGO, y cada cargo pertenece a un
 *   DEPARTAMENTO:
 *
 *     departamento ──< cargo ──< personal
 *
 *   - Se crean `departamento` y `cargo` a partir de los textos que ya tenía `personal` (sin perder datos).
 *   - `personal.departamento` y `personal.cargo` (texto) se reemplazan por `personal.cargo_id`.
 *   - `v_personal` sigue entregando `cargo` y `departamento` como nombre, así las pantallas y reportes
 *     actuales no cambian. `v_lineas_detalle` se vuelve a crear apoyada en ella.
 *   - `fn_cargo_id(departamento, cargo)` busca o crea el cargo por nombre (sin distinguir mayúsculas),
 *     para guardar personal desde el formulario actual sin tener que elegir ids.
 *
 *   Además alinea dos columnas que apuntaban a un id BIGINT siendo INTEGER:
 *   documento_vehiculo.actividad_id e historial_linea.usuario_id.
 *
 *   El personal ya no se puede borrar (trigger): su historial se conserva y, si deja de estar, pasa a INACTIVO.
 *
 * Idempotente.
 */

async function up(client) {
  await client.query(`
    ALTER TABLE documento_vehiculo ALTER COLUMN actividad_id TYPE BIGINT;
    ALTER TABLE historial_linea    ALTER COLUMN usuario_id   TYPE BIGINT;

    CREATE TABLE IF NOT EXISTS departamento (
      id      BIGSERIAL PRIMARY KEY,
      nombre  VARCHAR(60) NOT NULL,
      estado  VARCHAR(10) NOT NULL DEFAULT 'ACTIVO' CHECK (estado IN ('ACTIVO', 'INACTIVO'))
    );
    CREATE UNIQUE INDEX IF NOT EXISTS uq_departamento_nombre ON departamento (LOWER(nombre));

    CREATE TABLE IF NOT EXISTS cargo (
      id               BIGSERIAL PRIMARY KEY,
      departamento_id  BIGINT NOT NULL REFERENCES departamento(id) ON DELETE RESTRICT,
      nombre           VARCHAR(100) NOT NULL,
      estado           VARCHAR(10) NOT NULL DEFAULT 'ACTIVO' CHECK (estado IN ('ACTIVO', 'INACTIVO'))
    );
    CREATE UNIQUE INDEX IF NOT EXISTS uq_cargo_nombre ON cargo (departamento_id, LOWER(nombre));

    -- Busca o crea el cargo (y su departamento) por nombre
    CREATE OR REPLACE FUNCTION fn_cargo_id(p_departamento VARCHAR, p_cargo VARCHAR) RETURNS BIGINT AS $$
    DECLARE
      v_dep BIGINT;
      v_car BIGINT;
    BEGIN
      INSERT INTO departamento (nombre) VALUES (BTRIM(p_departamento)) ON CONFLICT (LOWER(nombre)) DO NOTHING;
      SELECT id INTO v_dep FROM departamento WHERE LOWER(nombre) = LOWER(BTRIM(p_departamento));
      INSERT INTO cargo (departamento_id, nombre) VALUES (v_dep, BTRIM(p_cargo)) ON CONFLICT (departamento_id, LOWER(nombre)) DO NOTHING;
      SELECT id INTO v_car FROM cargo WHERE departamento_id = v_dep AND LOWER(nombre) = LOWER(BTRIM(p_cargo));
      RETURN v_car;
    END;
    $$ LANGUAGE plpgsql;
  `);

  // ¿Personal todavía tiene los textos antiguos? (así la migración se puede repetir sin problema)
  const { rows } = await client.query(`
    SELECT 1 FROM information_schema.columns
     WHERE table_schema = 'public' AND table_name = 'personal' AND column_name = 'cargo'
  `);
  if (rows.length) {
    // La vista de líneas depende de personal.cargo / departamento: se guarda su definición y se recrea después
    const vista = (await client.query(`SELECT pg_get_viewdef('v_lineas_detalle'::regclass) AS def`)).rows[0].def;
    await client.query('DROP VIEW v_lineas_detalle');

    await client.query(`
      ALTER TABLE personal ADD COLUMN IF NOT EXISTS cargo_id BIGINT REFERENCES cargo(id) ON DELETE RESTRICT;

      -- Los textos que ya existían pasan a ser filas de los catálogos
      INSERT INTO departamento (nombre)
      SELECT DISTINCT ON (LOWER(BTRIM(departamento))) BTRIM(departamento)
        FROM personal ORDER BY LOWER(BTRIM(departamento)), BTRIM(departamento)
      ON CONFLICT (LOWER(nombre)) DO NOTHING;

      INSERT INTO cargo (departamento_id, nombre)
      SELECT DISTINCT ON (d.id, LOWER(BTRIM(p.cargo))) d.id, BTRIM(p.cargo)
        FROM personal p JOIN departamento d ON LOWER(d.nombre) = LOWER(BTRIM(p.departamento))
       ORDER BY d.id, LOWER(BTRIM(p.cargo)), BTRIM(p.cargo)
      ON CONFLICT (departamento_id, LOWER(nombre)) DO NOTHING;

      UPDATE personal p SET cargo_id = c.id
        FROM cargo c JOIN departamento d ON d.id = c.departamento_id
       WHERE LOWER(d.nombre) = LOWER(BTRIM(p.departamento)) AND LOWER(c.nombre) = LOWER(BTRIM(p.cargo));

      ALTER TABLE personal ALTER COLUMN cargo_id SET NOT NULL;
      DROP INDEX IF EXISTS idx_personal_departamento;
      ALTER TABLE personal DROP COLUMN departamento;
      ALTER TABLE personal DROP COLUMN cargo;
    `);

    await client.query(VISTA_PERSONAL);
    await client.query(`CREATE VIEW v_lineas_detalle AS ${vista.replace(/LEFT JOIN personal pe\b/, 'LEFT JOIN v_personal pe')}`);
  } else {
    await client.query(VISTA_PERSONAL);
  }

  await client.query(`
    CREATE INDEX IF NOT EXISTS idx_personal_cargo ON personal (cargo_id);

    -- El personal nunca se borra: se conserva el historial y, si ya no trabaja, pasa a estado INACTIVO (No disponible)
    CREATE OR REPLACE FUNCTION trg_personal_no_borrar() RETURNS TRIGGER AS $$
    BEGIN
      RAISE EXCEPTION 'El personal no se elimina para conservar el historial: cámbialo a estado INACTIVO';
    END;
    $$ LANGUAGE plpgsql;
    DROP TRIGGER IF EXISTS trg_personal_borrado ON personal;
    CREATE TRIGGER trg_personal_borrado BEFORE DELETE ON personal
      FOR EACH ROW EXECUTE FUNCTION trg_personal_no_borrar();
    CREATE INDEX IF NOT EXISTS idx_cargo_departamento ON cargo (departamento_id);
  `);
}

/** Personal con el cargo y el departamento como nombre (lo que las pantallas esperan) */
const VISTA_PERSONAL = `
  CREATE OR REPLACE VIEW v_personal AS
  SELECT p.id, p.nombre, d.nombre AS departamento, c.nombre AS cargo, p.estado, p.ci, p.zona,
         p.cargo_id, c.departamento_id, p.created_at, p.updated_at
    FROM personal p
    JOIN cargo c        ON c.id = p.cargo_id
    JOIN departamento d ON d.id = c.departamento_id;
`;

async function down(client) {
  const vista = (await client.query(`SELECT pg_get_viewdef('v_lineas_detalle'::regclass) AS def`)).rows[0].def;
  await client.query('DROP VIEW v_lineas_detalle');
  await client.query(`
    ALTER TABLE personal ADD COLUMN IF NOT EXISTS departamento VARCHAR(30);
    ALTER TABLE personal ADD COLUMN IF NOT EXISTS cargo VARCHAR(80);
    UPDATE personal p SET cargo = c.nombre, departamento = d.nombre
      FROM cargo c JOIN departamento d ON d.id = c.departamento_id WHERE c.id = p.cargo_id;
    ALTER TABLE personal ALTER COLUMN departamento SET NOT NULL;
    ALTER TABLE personal ALTER COLUMN cargo SET NOT NULL;
    CREATE INDEX IF NOT EXISTS idx_personal_departamento ON personal (departamento);
  `);
  await client.query(`CREATE VIEW v_lineas_detalle AS ${vista.replace(/LEFT JOIN v_personal pe\b/, 'LEFT JOIN personal pe')}`);
  await client.query(`
    DROP TRIGGER IF EXISTS trg_personal_borrado ON personal;
    DROP FUNCTION IF EXISTS trg_personal_no_borrar();
    DROP VIEW IF EXISTS v_personal;
    ALTER TABLE personal DROP COLUMN IF EXISTS cargo_id;
    DROP FUNCTION IF EXISTS fn_cargo_id(VARCHAR, VARCHAR);
    DROP TABLE IF EXISTS cargo;
    DROP TABLE IF EXISTS departamento;
  `);
}

return { up, down };
})();

const PARTES = [
  { nombre: '003_cargos_y_departamentos', ...P003 },
];

export async function up(client) {
  for (const parte of PARTES) await parte.up(client);
}

export async function down(client) {
  for (const parte of [...PARTES].reverse()) await parte.down(client);
}
