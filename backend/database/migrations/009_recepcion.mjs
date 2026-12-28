/**
 * 009 · Recepción
 *
 * Parte de Recepción de la antigua 024: schema `recepcion` (contactos, documentos, inventario de oficina), ficha ampliada de `personal`
 * y los permisos `rec_*` (solo para el Administrador). Al bajar se quitan los permisos, las columnas de `personal` y el schema.
 * Idempotente.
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

const PARTES = [
  { nombre: '024_recepcion', ...P024rec },
];

export async function up(client) {
  for (const parte of PARTES) await parte.up(client);
}

export async function down(client) {
  for (const parte of [...PARTES].reverse()) await parte.down(client);
}
