/**
 * 006 · Caja chica
 *
 * Reúne la antigua 017_caja_chica. Idempotente.
 */

const P017 = (() => {
/**
 * 017 · Caja chica
 *
 * Une las antiguas 018_caja_chica, 019_caja_alertas, 020_caja_recibo_serie, 021_caja_recibo_pago, 022_caja_ver y 023_caja_rendicion.
 * Las claves foráneas apuntan a `lugar`, `personal` y `usuario`, que ya existen.
 *
 * Tablas:
 *   caja_chica               cada caja: lugar, responsable (personal) y fondo fijo. Varias por lugar; una persona puede tener varias.
 *   caja_aprobador           quiénes están designados para aprobar compras de esa caja.
 *   tipo_gasto               catálogo de tipos de gasto; `pide_origen_destino` decide si el formulario pide origen y destino.
 *   caja_reposicion          reposición mensual que hace Caja.
 *   caja_gasto               cada gasto. Los gastos NO se borran: se anulan. Al entrar en una reposición quedan cerrados.
 *   caja_recibo_comprobante  factura y/o recibo de cada gasto. Si no hay recibo del proveedor, la empresa genera uno (es_generado):
 *                            serie ÚNICA para todas las cajas (`caja_recibo_serie_seq`, 6 dígitos), `concepto` y `pago` (JSON).
 *   caja_aprobacion          quién aprobó el gasto (se exige cuando el monto supera `monto_aprobacion`).
 *   caja_parametro           valores únicos del módulo (monto de aprobación 300 Bs, máximo de reposiciones por mes 3).
 *   caja_rendicion_config    firmas y datos del formulario FOR-CON-01 (revisado por, aprobado por, código, revisión, emisión).
 * Vista `v_caja_saldo`: fondo, gastado, repuesto, pendiente por reponer y saldo de cada caja.
 *
 * Permisos: `caja_chica` (registrar; ve solo sus cajas), `caja_ver` (ve todas, solo lectura), `caja_reposicion` (solo Caja),
 * `caja_alertas` (cajas con demasiadas reposiciones) y `caja_config` (Gestión).
 *
 * Todas las llaves foráneas llevan su índice. Idempotente: los accesos por defecto se dan solo cuando el permiso se crea.
 */

/** Crea o actualiza un permiso. Devuelve true si es NUEVO. */
async function permiso(client, [clave, nombre, descripcion, ruta, grupo, orden]) {
  const { rows } = await client.query(
    `INSERT INTO modulo (clave, nombre, descripcion, ruta, grupo, orden) VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (clave) DO UPDATE SET nombre = EXCLUDED.nombre, descripcion = EXCLUDED.descripcion, ruta = EXCLUDED.ruta,
                                       grupo = EXCLUDED.grupo, orden = EXCLUDED.orden
     RETURNING (xmax = 0) AS nuevo`,
    [clave, nombre, descripcion, ruta, grupo, orden],
  );
  return rows[0].nuevo;
}

/** Da acceso por defecto a los roles que cumplan `condicion` (SQL sobre el rol `r`). */
async function darAcceso(client, clave, condicion) {
  await client.query(
    `UPDATE rol_modulo rm SET acceso = TRUE
       FROM roles r, modulo m
      WHERE rm.rol_id = r.id AND rm.modulo_id = m.id AND m.clave = $1 AND (${condicion})`,
    [clave],
  );
}

async function up(client) {
  await client.query(`

    CREATE TABLE IF NOT EXISTS caja_chica (
      id              BIGSERIAL PRIMARY KEY,
      nombre          VARCHAR(80)   NOT NULL,
      lugar_id        BIGINT        NOT NULL REFERENCES lugar(id),
      responsable_id  BIGINT        NOT NULL REFERENCES personal(id),
      fondo           NUMERIC(12,2) NOT NULL CHECK (fondo >= 0),
      activa          BOOLEAN       NOT NULL DEFAULT TRUE,
      created_at      TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at      TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE UNIQUE INDEX IF NOT EXISTS ux_caja_chica_lugar_nombre ON caja_chica (lugar_id, LOWER(nombre));
    CREATE INDEX IF NOT EXISTS idx_caja_chica_responsable ON caja_chica (responsable_id);

    DROP TRIGGER IF EXISTS trg_caja_chica_updated ON caja_chica;
    CREATE TRIGGER trg_caja_chica_updated BEFORE UPDATE ON caja_chica FOR EACH ROW EXECUTE FUNCTION trg_set_updated_at();

    CREATE TABLE IF NOT EXISTS caja_aprobador (
      id           BIGSERIAL PRIMARY KEY,
      caja_id      BIGINT  NOT NULL REFERENCES caja_chica(id),
      personal_id  BIGINT  NOT NULL REFERENCES personal(id),
      activo       BOOLEAN NOT NULL DEFAULT TRUE,
      UNIQUE (caja_id, personal_id)
    );
    CREATE INDEX IF NOT EXISTS idx_caja_aprobador_personal ON caja_aprobador (personal_id);

    CREATE TABLE IF NOT EXISTS tipo_gasto (
      id                   BIGSERIAL PRIMARY KEY,
      nombre               VARCHAR(80) NOT NULL UNIQUE,
      pide_origen_destino  BOOLEAN     NOT NULL DEFAULT FALSE,
      activo               BOOLEAN     NOT NULL DEFAULT TRUE,
      orden                SMALLINT    NOT NULL DEFAULT 0
    );

    INSERT INTO tipo_gasto (nombre, pide_origen_destino, orden) VALUES
      ('Transporte local',            TRUE,  1),
      ('Logística menor',            TRUE,  2),
      ('Operativo administrativo',    FALSE, 3),
      ('Consumibles y herramientas',  FALSE, 4),
      ('Atención de emergencias',    FALSE, 5)
    ON CONFLICT (nombre) DO NOTHING;

    CREATE TABLE IF NOT EXISTS caja_reposicion (
      id             BIGSERIAL PRIMARY KEY,
      caja_id        BIGINT        NOT NULL REFERENCES caja_chica(id),
      periodo        CHAR(7)       NOT NULL CHECK (periodo ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
      fecha          DATE          NOT NULL DEFAULT CURRENT_DATE,
      monto          NUMERIC(12,2) NOT NULL CHECK (monto > 0),
      nota           TEXT,
      registrado_por BIGINT        NOT NULL REFERENCES usuario(id),
      created_at     TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_caja_reposicion_caja ON caja_reposicion (caja_id, periodo);
    CREATE INDEX IF NOT EXISTS idx_caja_reposicion_registrado_por ON caja_reposicion (registrado_por);

    CREATE TABLE IF NOT EXISTS caja_gasto (
      id                 BIGSERIAL PRIMARY KEY,
      caja_id            BIGINT        NOT NULL REFERENCES caja_chica(id),
      fecha              DATE          NOT NULL,
      tipo_gasto_id      BIGINT        NOT NULL REFERENCES tipo_gasto(id),
      origen             VARCHAR(120),
      destino            VARCHAR(120),
      detalle            TEXT          NOT NULL,
      monto              NUMERIC(12,2) NOT NULL CHECK (monto > 0),
      estado             VARCHAR(10)   NOT NULL DEFAULT 'VIGENTE' CHECK (estado IN ('VIGENTE', 'ANULADO')),
      reposicion_id      BIGINT        REFERENCES caja_reposicion(id),
      registrado_por     BIGINT        NOT NULL REFERENCES usuario(id),
      created_at         TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP,
      motivo_anulacion   TEXT,
      anulado_por        BIGINT        REFERENCES usuario(id),
      anulado_at         TIMESTAMPTZ,
      CONSTRAINT ck_caja_gasto_anulado CHECK (estado <> 'ANULADO' OR (motivo_anulacion IS NOT NULL AND anulado_por IS NOT NULL))
    );
    CREATE INDEX IF NOT EXISTS idx_caja_gasto_caja_fecha ON caja_gasto (caja_id, fecha);
    CREATE INDEX IF NOT EXISTS idx_caja_gasto_reposicion ON caja_gasto (reposicion_id);
    CREATE INDEX IF NOT EXISTS idx_caja_gasto_tipo ON caja_gasto (tipo_gasto_id);
    CREATE INDEX IF NOT EXISTS idx_caja_gasto_registrado_por ON caja_gasto (registrado_por);
    CREATE INDEX IF NOT EXISTS idx_caja_gasto_anulado_por ON caja_gasto (anulado_por);

    CREATE TABLE IF NOT EXISTS caja_recibo_comprobante (
      id           BIGSERIAL PRIMARY KEY,
      gasto_id     BIGINT      NOT NULL REFERENCES caja_gasto(id),
      tipo         VARCHAR(10) NOT NULL CHECK (tipo IN ('FACTURA', 'RECIBO')),
      numero       VARCHAR(40),
      es_generado  BOOLEAN     NOT NULL DEFAULT FALSE,
      concepto     VARCHAR(200),
      serie        INTEGER,
      pago         JSONB,
      UNIQUE (gasto_id, tipo),
      CONSTRAINT ck_comprobante_numero CHECK (es_generado OR numero IS NOT NULL),
      CONSTRAINT ck_comprobante_generado CHECK (NOT es_generado OR tipo = 'RECIBO')
    );

    CREATE TABLE IF NOT EXISTS caja_aprobacion (
      id              BIGSERIAL PRIMARY KEY,
      gasto_id        BIGINT      NOT NULL UNIQUE REFERENCES caja_gasto(id),
      aprobador_id    BIGINT      NOT NULL REFERENCES caja_aprobador(id),
      fecha           TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
      registrado_por  BIGINT      NOT NULL REFERENCES usuario(id)
    );
    CREATE INDEX IF NOT EXISTS idx_caja_aprobacion_aprobador ON caja_aprobacion (aprobador_id);
    CREATE INDEX IF NOT EXISTS idx_caja_aprobacion_registrado_por ON caja_aprobacion (registrado_por);

    CREATE TABLE IF NOT EXISTS caja_parametro (
      clave        VARCHAR(40)   PRIMARY KEY,
      valor        NUMERIC(12,2) NOT NULL,
      descripcion  TEXT
    );
    INSERT INTO caja_parametro (clave, valor, descripcion) VALUES
      ('monto_aprobacion', 300, 'Un gasto MAYOR a este monto (Bs) necesita que se anote quién lo aprobó.'),
      ('max_reposiciones_mes', 3, 'Una caja con MÁS reposiciones que esta cantidad en un mismo mes aparece en Alertas.')
    ON CONFLICT (clave) DO NOTHING;

    -- El aprobador de un gasto debe estar designado en la caja de ese gasto
    CREATE OR REPLACE FUNCTION trg_caja_aprobacion_valida() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      IF (SELECT caja_id FROM caja_aprobador WHERE id = NEW.aprobador_id) IS DISTINCT FROM (SELECT caja_id FROM caja_gasto WHERE id = NEW.gasto_id) THEN
        RAISE EXCEPTION 'El aprobador no está designado en la caja de este gasto';
      END IF;
      RETURN NEW;
    END;
    $$;
    DROP TRIGGER IF EXISTS trg_caja_aprobacion_valida ON caja_aprobacion;
    CREATE TRIGGER trg_caja_aprobacion_valida BEFORE INSERT OR UPDATE ON caja_aprobacion FOR EACH ROW EXECUTE FUNCTION trg_caja_aprobacion_valida();

    -- Los gastos no se borran (se anulan) y, al entrar en una reposición, quedan cerrados
    CREATE OR REPLACE FUNCTION trg_caja_gasto_protegido() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      IF TG_OP = 'DELETE' THEN
        RAISE EXCEPTION 'Los gastos de caja chica no se borran: se anulan';
      END IF;
      IF OLD.reposicion_id IS NOT NULL THEN
        RAISE EXCEPTION 'El gasto % ya fue repuesto y está cerrado: no se puede modificar', OLD.id;
      END IF;
      RETURN NEW;
    END;
    $$;
    DROP TRIGGER IF EXISTS trg_caja_gasto_protegido ON caja_gasto;
    CREATE TRIGGER trg_caja_gasto_protegido BEFORE UPDATE OR DELETE ON caja_gasto FOR EACH ROW EXECUTE FUNCTION trg_caja_gasto_protegido();

    CREATE OR REPLACE VIEW v_caja_saldo AS
      SELECT c.id AS caja_id,
             c.fondo,
             COALESCE(g.gastado, 0)   AS gastado,
             COALESCE(g.pendiente, 0) AS pendiente_reponer,
             COALESCE(r.repuesto, 0)  AS repuesto,
             c.fondo + COALESCE(r.repuesto, 0) - COALESCE(g.gastado, 0) AS saldo
        FROM caja_chica c
        LEFT JOIN (
          SELECT caja_id, SUM(monto) AS gastado, SUM(monto) FILTER (WHERE reposicion_id IS NULL) AS pendiente
            FROM caja_gasto WHERE estado = 'VIGENTE' GROUP BY caja_id
        ) g ON g.caja_id = c.id
        LEFT JOIN (
          SELECT caja_id, SUM(monto) AS repuesto FROM caja_reposicion GROUP BY caja_id
        ) r ON r.caja_id = c.id;

    -- Columnas agregadas después de la primera versión (por si la tabla ya existía)
    ALTER TABLE caja_recibo_comprobante
      ADD COLUMN IF NOT EXISTS concepto VARCHAR(200),
      ADD COLUMN IF NOT EXISTS serie    INTEGER,
      ADD COLUMN IF NOT EXISTS pago     JSONB;

    -- Serie única de recibos
    CREATE SEQUENCE IF NOT EXISTS caja_recibo_serie_seq START 1;
    CREATE UNIQUE INDEX IF NOT EXISTS uq_caja_recibo_serie ON caja_recibo_comprobante (serie) WHERE serie IS NOT NULL;

    -- Recibos generados que todavía no tienen número: se numeran en orden de creación
    UPDATE caja_recibo_comprobante c
       SET serie  = x.n + COALESCE((SELECT MAX(serie) FROM caja_recibo_comprobante), 0),
           numero = lpad((x.n + COALESCE((SELECT MAX(serie) FROM caja_recibo_comprobante), 0))::text, 6, '0')
      FROM (SELECT id, row_number() OVER (ORDER BY id) AS n
              FROM caja_recibo_comprobante WHERE es_generado AND serie IS NULL) x
     WHERE c.id = x.id;

    -- La secuencia sigue desde el último número usado
    SELECT setval('caja_recibo_serie_seq',
                  COALESCE((SELECT MAX(serie) FROM caja_recibo_comprobante), 1),
                  (SELECT MAX(serie) IS NOT NULL FROM caja_recibo_comprobante));

    -- Datos del formulario de rendición mensual (FOR-CON-01)
    CREATE TABLE IF NOT EXISTS caja_rendicion_config (
      clave  VARCHAR(40) PRIMARY KEY,
      valor  TEXT        NOT NULL
    );
    INSERT INTO caja_rendicion_config (clave, valor) VALUES
      ('revisado_por',  'Cecilia Silvera'),
      ('aprobado_por',  'Rissely Gutierrez'),
      ('codigo',        'FOR-CON -01'),
      ('revision',      '0'),
      ('emision',       '2026-03-20')
    ON CONFLICT (clave) DO NOTHING;
  `);

  // ── Permisos ──
  const caja = await permiso(client, [
    'caja_chica', 'Registrar caja chica',
    'Registrar y anular los gastos de las cajas de las que eres responsable (ve solo tus cajas). Para ver todas las cajas se usa "Ver cajas chicas".',
    '/admin/caja-chica/registrar', 'Caja chica', 19,
  ]);
  const ver = await permiso(client, [
    'caja_ver', 'Ver cajas chicas',
    'Ver TODAS las cajas chicas: gastos, saldo y reporte. Solo lectura (no registra ni repone).',
    '/admin/caja-chica/ver', 'Caja chica', 20,
  ]);
  const reposicion = await permiso(client, [
    'caja_reposicion', 'Reposición de caja chica',
    'Reponer las cajas chicas a fin de mes. Ve todas las cajas (uso exclusivo de Caja).',
    '/admin/caja-chica/reposicion', 'Caja chica', 21,
  ]);
  const config = await permiso(client, [
    'caja_config', 'Cajas y tipos de gasto',
    'Crear cajas chicas (lugar, responsable, fondo), designar sus aprobadores y administrar los tipos de gasto.',
    '/admin/gestion/cajas-chicas', 'Gestión', 22,
  ]);
  const alertas = await permiso(client, [
    'caja_alertas', 'Alertas de caja chica',
    'Ver las cajas chicas con demasiadas reposiciones en el mes (uso del auxiliar contable).',
    '/admin/caja-chica/alertas', 'Caja chica', 23,
  ]);

  const admin = `r.nombre = 'Administrador'`;
  if (caja) await darAcceso(client, 'caja_chica', admin);
  if (reposicion) await darAcceso(client, 'caja_reposicion', admin);
  if (config) await darAcceso(client, 'caja_config', admin);
  if (alertas) await darAcceso(client, 'caja_alertas', `${admin} OR r.nombre ILIKE 'auxiliar%contable%'`);
  if (ver) {
    await darAcceso(
      client,
      'caja_ver',
      `${admin} OR r.nombre ILIKE 'gerencia%' OR r.nombre ILIKE 'gerente%'
       OR EXISTS (SELECT 1 FROM rol_modulo rr JOIN modulo mr ON mr.id = rr.modulo_id
                   WHERE rr.rol_id = r.id AND mr.clave = 'caja_reposicion' AND rr.acceso)`,
    );
  }
}

async function down(client) {
  await client.query(`
    DELETE FROM modulo WHERE clave IN ('caja_chica', 'caja_ver', 'caja_reposicion', 'caja_config', 'caja_alertas');
    DROP VIEW IF EXISTS v_caja_saldo;
    DROP TABLE IF EXISTS caja_rendicion_config;
    DROP TABLE IF EXISTS caja_aprobacion;
    DROP TABLE IF EXISTS caja_recibo_comprobante;
    DROP TABLE IF EXISTS caja_gasto;
    DROP TABLE IF EXISTS caja_reposicion;
    DROP TABLE IF EXISTS caja_aprobador;
    DROP TABLE IF EXISTS caja_chica;
    DROP TABLE IF EXISTS tipo_gasto;
    DROP TABLE IF EXISTS caja_parametro;
    DROP SEQUENCE IF EXISTS caja_recibo_serie_seq;
    DROP FUNCTION IF EXISTS trg_caja_aprobacion_valida();
    DROP FUNCTION IF EXISTS trg_caja_gasto_protegido();
  `);
}

return { up, down };
})();

const PARTES = [
  { nombre: '017_caja_chica', ...P017 },
];

export async function up(client) {
  for (const parte of PARTES) await parte.up(client);
}

export async function down(client) {
  for (const parte of [...PARTES].reverse()) await parte.down(client);
}
