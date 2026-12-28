/**
 * 009 · Recepción
 *
 * Parte de Recepción de la antigua 024: schema `recepcion` (contactos, documentos, inventario de oficina), ficha ampliada de `personal`
 * y los permisos `rec_*` (solo para el Administrador). Además:
 *   · tipo de personal (GREENFIELD, EXTERNO y FAMILIA) con su permiso `rec_personal_familia`. Va aquí y no en Organización porque
 *     sus disparadores recorren todas las tablas que apuntan a `personal`, y estas ya existen;
 *   · vencimiento del carnet (`personal.carnet_vence`).
 * Al bajar se quitan los permisos, las columnas de `personal` y el schema. Idempotente.
 */

const P024rec = (() => {
/** Recepción: contactos, ficha del personal y sus permisos (todo nace solo para el Administrador) */
const PERMISOS_REC = [
  ['rec_contactos', 'Ver contactos', 'Ver el directorio de contactos: proveedores, clientes, instituciones y otros.', '/admin/recepcion/contactos', 60],
  ['rec_contactos_registrar', 'Registrar contactos', 'Crear y editar contactos, y activarlos o desactivarlos. Necesita ver contactos.', '/admin/recepcion/contactos', 61],
  ['rec_personal', 'Ver personal (ficha)', 'Ver la ficha del personal: nacimiento, celulares, contacto de emergencia y vencimiento de la licencia.', '/admin/recepcion/personal', 62],
  ['rec_personal_editar', 'Editar ficha del personal', 'Completar y corregir la ficha del personal. Necesita ver el personal.', '/admin/recepcion/personal', 63],
  ['rec_personal_documentos', 'Carnet y licencia (PDF)', 'Ver, subir y quitar los PDF del carnet y de la licencia. Dato sensible: darlo con cuidado. Necesita editar la ficha.', '/admin/recepcion/personal', 64],
  ['rec_documentos', 'Ver documentos', 'Ver los documentos recibidos y enviados, con sus fotos o PDF.', '/admin/recepcion/documentos', 65],
  ['rec_documentos_registrar', 'Registrar documentos', 'Registrar lo que se envía y se recibe, con sus PDF o fotos. Necesita ver documentos.', '/admin/recepcion/documentos', 66],
  ['rec_inventario', 'Ver inventario de oficina', 'Ver el stock, los ítems, las entradas y las salidas de materiales de oficina.', '/admin/recepcion/inventario', 67],
  ['rec_inventario_registrar', 'Registrar inventario de oficina', 'Crear ítems y registrar entradas y salidas de materiales; anular registros. Necesita ver el inventario.', '/admin/recepcion/inventario', 68],
  ['rec_reportes', 'Ver reportes de Recepción', 'Reportes de documentos, inventario de oficina, personal y contactos por fechas, con Excel y PDF.', '/admin/recepcion/reportes', 69],
];

async function up(client) {
  // Lo que se crea aquí queda en `recepcion`; `public` sigue a la vista para las llaves foráneas (usuario, personal…)
  await client.query(`SELECT set_config('search_path', 'recepcion, public', true)`);
  await client.query(`
    CREATE TABLE IF NOT EXISTS rec_contacto (
      id         BIGSERIAL PRIMARY KEY,
      nombre     VARCHAR(120) NOT NULL,
      empresa    VARCHAR(120),
      cargo      VARCHAR(80),
      categoria  VARCHAR(12)  NOT NULL DEFAULT 'otro' CHECK (categoria IN ('proveedor', 'cliente', 'institucion', 'otro')),
      telefono   VARCHAR(30),
      telefono2  VARCHAR(30),
      email      VARCHAR(120),
      direccion  VARCHAR(200),
      nota       TEXT,
      activo     BOOLEAN      NOT NULL DEFAULT TRUE,
      creado_por BIGINT       NOT NULL REFERENCES public.usuario(id),
      created_at TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT ck_rec_contacto_dato CHECK (telefono IS NOT NULL OR telefono2 IS NOT NULL OR email IS NOT NULL)
    );
    CREATE INDEX IF NOT EXISTS idx_rec_contacto_creado_por ON rec_contacto (creado_por);
    CREATE INDEX IF NOT EXISTS idx_rec_contacto_categoria ON rec_contacto (categoria, activo);

    ALTER TABLE public.personal
      ADD COLUMN IF NOT EXISTS fecha_nacimiento    DATE,
      ADD COLUMN IF NOT EXISTS celular_personal    VARCHAR(30),
      ADD COLUMN IF NOT EXISTS celular_corporativo VARCHAR(30),
      ADD COLUMN IF NOT EXISTS emergencia_nombre   VARCHAR(120),
      ADD COLUMN IF NOT EXISTS emergencia_telefono VARCHAR(30),
      ADD COLUMN IF NOT EXISTS licencia_vence      DATE,
      ADD COLUMN IF NOT EXISTS carnet_pdf_id       VARCHAR(255),
      ADD COLUMN IF NOT EXISTS licencia_pdf_id     VARCHAR(255);

    -- ── Documentos: lo que se envía y lo que se recibe (solo registro, con foto o PDF) ──
    -- Enviado: ubicación de envío y a quién va dirigido. Recibido: quién lo mandó (nombre o empresa), quién lo recibió y para quién es.
    CREATE TABLE IF NOT EXISTS rec_documento (
      id               BIGSERIAL PRIMARY KEY,
      direccion        VARCHAR(8)   NOT NULL CHECK (direccion IN ('recibido', 'enviado')),
      fecha            DATE         NOT NULL DEFAULT CURRENT_DATE,
      hora             TIME         NOT NULL DEFAULT CURRENT_TIME,
      ubicacion        VARCHAR(200),
      destinatario     VARCHAR(120),
      remitente        VARCHAR(120),
      recibido_por_id  BIGINT       REFERENCES public.personal(id),
      dirigido_a_id    BIGINT       REFERENCES public.personal(id),
      registrado_por   BIGINT       NOT NULL REFERENCES public.usuario(id),
      created_at       TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT ck_rec_documento_enviado CHECK (direccion <> 'enviado' OR (ubicacion IS NOT NULL AND destinatario IS NOT NULL)),
      CONSTRAINT ck_rec_documento_recibido CHECK (direccion <> 'recibido' OR (remitente IS NOT NULL AND recibido_por_id IS NOT NULL AND dirigido_a_id IS NOT NULL))
    );
    CREATE INDEX IF NOT EXISTS idx_rec_documento_fecha ON rec_documento (fecha DESC, id DESC);
    CREATE INDEX IF NOT EXISTS idx_rec_documento_recibido_por ON rec_documento (recibido_por_id);
    CREATE INDEX IF NOT EXISTS idx_rec_documento_dirigido_a ON rec_documento (dirigido_a_id);
    CREATE INDEX IF NOT EXISTS idx_rec_documento_registrado_por ON rec_documento (registrado_por);

    -- url: dirección del PDF o la foto que ya subió el componente común de archivos (Cloudinary)
    CREATE TABLE IF NOT EXISTS rec_documento_adjunto (
      id           BIGSERIAL PRIMARY KEY,
      documento_id BIGINT       NOT NULL REFERENCES rec_documento(id) ON DELETE CASCADE,
      url          VARCHAR(500) NOT NULL,
      created_at   TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_rec_documento_adjunto_documento ON rec_documento_adjunto (documento_id);

    -- ── Inventario de oficina: un solo almacén, sin costos ──
    CREATE TABLE IF NOT EXISTS rec_item (
      id           BIGSERIAL PRIMARY KEY,
      codigo       VARCHAR(12)   GENERATED ALWAYS AS ('MO-' || LPAD(id::text, 4, '0')) STORED,
      nombre       VARCHAR(120)  NOT NULL,
      categoria    VARCHAR(60),
      unidad       VARCHAR(20)   NOT NULL DEFAULT 'unidad',
      stock_minimo NUMERIC(14,3) NOT NULL DEFAULT 0 CHECK (stock_minimo >= 0),
      activo       BOOLEAN       NOT NULL DEFAULT TRUE,
      creado_por   BIGINT        NOT NULL REFERENCES public.usuario(id),
      created_at   TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at   TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE UNIQUE INDEX IF NOT EXISTS uq_rec_item_nombre ON rec_item (LOWER(nombre));
    CREATE INDEX IF NOT EXISTS idx_rec_item_creado_por ON rec_item (creado_por);

    CREATE TABLE IF NOT EXISTS rec_entrada (
      id               BIGSERIAL PRIMARY KEY,
      numero           VARCHAR(12)  GENERATED ALWAYS AS ('EN-' || LPAD(id::text, 4, '0')) STORED,
      fecha            DATE         NOT NULL DEFAULT CURRENT_DATE,
      contacto_id      BIGINT       REFERENCES rec_contacto(id),
      referencia       VARCHAR(80),
      nota             TEXT,
      anulada          BOOLEAN      NOT NULL DEFAULT FALSE,
      motivo_anulacion TEXT,
      anulada_por      BIGINT       REFERENCES public.usuario(id),
      anulada_en       TIMESTAMPTZ,
      registrado_por   BIGINT       NOT NULL REFERENCES public.usuario(id),
      created_at       TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT ck_rec_entrada_anulada CHECK (NOT anulada OR (motivo_anulacion IS NOT NULL AND anulada_por IS NOT NULL))
    );
    CREATE INDEX IF NOT EXISTS idx_rec_entrada_fecha ON rec_entrada (fecha DESC, id DESC);
    CREATE INDEX IF NOT EXISTS idx_rec_entrada_contacto ON rec_entrada (contacto_id);
    CREATE INDEX IF NOT EXISTS idx_rec_entrada_anulada_por ON rec_entrada (anulada_por);
    CREATE INDEX IF NOT EXISTS idx_rec_entrada_registrado_por ON rec_entrada (registrado_por);

    CREATE TABLE IF NOT EXISTS rec_entrada_item (
      entrada_id BIGINT        NOT NULL REFERENCES rec_entrada(id) ON DELETE CASCADE,
      item_id    BIGINT        NOT NULL REFERENCES rec_item(id),
      cantidad   NUMERIC(14,3) NOT NULL CHECK (cantidad > 0),
      PRIMARY KEY (entrada_id, item_id)
    );
    CREATE INDEX IF NOT EXISTS idx_rec_entrada_item_item ON rec_entrada_item (item_id);

    CREATE TABLE IF NOT EXISTS rec_salida (
      id               BIGSERIAL PRIMARY KEY,
      numero           VARCHAR(12)  GENERATED ALWAYS AS ('SA-' || LPAD(id::text, 4, '0')) STORED,
      fecha            DATE         NOT NULL DEFAULT CURRENT_DATE,
      personal_id      BIGINT       NOT NULL REFERENCES public.personal(id),
      motivo           VARCHAR(200),
      anulada          BOOLEAN      NOT NULL DEFAULT FALSE,
      motivo_anulacion TEXT,
      anulada_por      BIGINT       REFERENCES public.usuario(id),
      anulada_en       TIMESTAMPTZ,
      registrado_por   BIGINT       NOT NULL REFERENCES public.usuario(id),
      created_at       TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT ck_rec_salida_anulada CHECK (NOT anulada OR (motivo_anulacion IS NOT NULL AND anulada_por IS NOT NULL))
    );
    CREATE INDEX IF NOT EXISTS idx_rec_salida_fecha ON rec_salida (fecha DESC, id DESC);
    CREATE INDEX IF NOT EXISTS idx_rec_salida_personal ON rec_salida (personal_id);
    CREATE INDEX IF NOT EXISTS idx_rec_salida_anulada_por ON rec_salida (anulada_por);
    CREATE INDEX IF NOT EXISTS idx_rec_salida_registrado_por ON rec_salida (registrado_por);

    CREATE TABLE IF NOT EXISTS rec_salida_item (
      salida_id BIGINT        NOT NULL REFERENCES rec_salida(id) ON DELETE CASCADE,
      item_id   BIGINT        NOT NULL REFERENCES rec_item(id),
      cantidad  NUMERIC(14,3) NOT NULL CHECK (cantidad > 0),
      PRIMARY KEY (salida_id, item_id)
    );
    CREATE INDEX IF NOT EXISTS idx_rec_salida_item_item ON rec_salida_item (item_id);

    -- Existencias: entradas − salidas (las anuladas no cuentan). No se guarda: así no puede quedar descuadrado.
    CREATE OR REPLACE VIEW rec_stock AS
      SELECT i.id AS item_id,
             COALESCE((SELECT SUM(ei.cantidad) FROM rec_entrada_item ei JOIN rec_entrada e ON e.id = ei.entrada_id WHERE ei.item_id = i.id AND NOT e.anulada), 0)
           - COALESCE((SELECT SUM(si.cantidad) FROM rec_salida_item si JOIN rec_salida s ON s.id = si.salida_id WHERE si.item_id = i.id AND NOT s.anulada), 0) AS stock
        FROM rec_item i;
  `);

  for (const [clave, nombre, descripcion, ruta, orden] of PERMISOS_REC) {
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
}


async function down(client) {
  // Recepción primero: permisos, columnas nuevas de personal y el schema completo
  await client.query(`DELETE FROM modulo WHERE clave LIKE 'rec\\_%'`);
  await client.query(`
    ALTER TABLE public.personal
      DROP COLUMN IF EXISTS fecha_nacimiento, DROP COLUMN IF EXISTS celular_personal, DROP COLUMN IF EXISTS celular_corporativo,
      DROP COLUMN IF EXISTS emergencia_nombre, DROP COLUMN IF EXISTS emergencia_telefono, DROP COLUMN IF EXISTS licencia_vence,
      DROP COLUMN IF EXISTS carnet_pdf_id, DROP COLUMN IF EXISTS licencia_pdf_id;
  `);
  await client.query(`DROP SCHEMA IF EXISTS recepcion CASCADE`);
}

return { up, down };
})();

const Ptipo = (() => {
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

async function up(client) {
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

async function down(client) {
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

return { up, down };
})();

const PARTES = [
  { nombre: '024_recepcion', ...P024rec },
  { nombre: 'tipo_personal', ...Ptipo },
  {
    nombre: 'personal_carnet_vence',
    async up(client) {
      await client.query(`ALTER TABLE personal ADD COLUMN IF NOT EXISTS carnet_vence date`);
    },
    async down(client) {
      await client.query(`ALTER TABLE personal DROP COLUMN IF EXISTS carnet_vence`);
    },
  },
];

const RUTA_NORMAL = `SELECT set_config('search_path', 'public', true)`;

export async function up(client) {
  for (const parte of PARTES) {
    await client.query(RUTA_NORMAL);
    await parte.up(client);
  }
}

export async function down(client) {
  for (const parte of [...PARTES].reverse()) {
    await client.query(RUTA_NORMAL);
    await parte.down(client);
  }
}
