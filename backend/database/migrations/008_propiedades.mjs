/**
 * 008 · Propiedades
 *
 * Reúne las antiguas 020_propiedades, 022_propiedades_codigo_equipo y la parte de Propiedades de la 024
 * (salida con destino, personal de la propiedad, solicitudes de mantenimiento, reportes, bitácora y schema `propiedades`).
 * La base queda con `search_path = public, propiedades, recepcion`: hay que reiniciar el backend después de migrar.
 * Cada parte conserva su texto original y se ejecuta en orden; `down` las revierte en orden inverso. Idempotente.
 */

const P020 = (() => {
/**
 * 020 · Propiedades: tablas, permisos, orden de la matriz y sublotes
 *
 * Unión de las migraciones por módulo (antes sueltas: 023_propiedades, 024_propiedades_permisos_orden, 025_propiedades_lotes_sublotes).
 * Cada parte conserva su texto original y se ejecuta en orden dentro de una sola transacción;
 * `down` las revierte en orden inverso. Idempotente.
 */

const PARTES = [
  // ── 023_propiedades ──
  (() => {
/**
 * 023 · Módulo Propiedades
 *
 * Una propiedad es un `lugar` de tipo PROPIEDAD. Todo lo del módulo cuelga de ahí.
 *
 * Regla de nombres: las tablas EXCLUSIVAS de Propiedades llevan el prefijo `prop_`; las que comparten otros módulos no.
 *   Compartidas (sin prefijo):
 *     listas_valores_unicos   una sola tabla para todas las listas de valores (categorías, unidades, cultivos...).
 *     lugar_personal          personal designado por lugar (quién puede trabajar en esa propiedad).
 *     lote, campana, lote_campana   agrícola (un lote tiene un cultivo por campaña).
 *   Del módulo (`prop_`):
 *     prop_deposito · prop_item (+_envase, _compat_clase, _compat_equipo) · prop_equipo
 *     prop_entrada(+_item) · prop_salida(+_item) · prop_traspaso(+_item) · prop_conteo(+_item) · prop_ajuste · prop_incidente
 *     prop_pedido(+_item) · prop_bitacora_equipo · prop_plan_tarea(+_kit) · prop_mantenimiento(+_tarea) · prop_carga_combustible
 *   Vista `prop_stock`: existencias por depósito e ítem (entradas − salidas + traspasos ± ajustes − cargas).
 *
 * Los equipos NO se duplican: `prop_equipo` apunta a `activo` (maquinaria o vehículo) y solo guarda lo propio de Propiedades.
 * El stock no se guarda: se calcula en la vista, así no puede quedar descuadrado.
 * Los valores de estado van en minúscula (igual que en pantalla). Las llaves foráneas llevan su índice. Idempotente.
 *
 * Permisos (grupo "Propiedades"): ver y registrar por submódulo, `prop_costos` (ver montos), `prop_config`, `prop_todas`.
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

const PERMISOS = [
  ['prop_inventario', 'Ver inventario', 'Ver inventario, ítems, depósitos, entradas, salidas, traspasos y conteos de tus propiedades.', '/admin/propiedades/inventario', 31],
  ['prop_inventario_registrar', 'Registrar inventario', 'Crear ítems y depósitos; registrar entradas, salidas, traspasos, ajustes, conteos e incidentes; atender solicitudes.', '/admin/propiedades/inventario', 32],
  ['prop_pedidos', 'Solicitar insumos', 'Ver y crear solicitudes de insumos.', '/admin/propiedades/pedidos', 33],
  ['prop_pedidos_aprobar', 'Aprobar solicitudes', 'Aprobar o rechazar las solicitudes de insumos.', '/admin/propiedades/pedidos', 34],
  ['prop_equipos', 'Ver equipos y mantenimiento', 'Ver los equipos, su hoja de vida y el mantenimiento.', '/admin/propiedades/equipos', 35],
  ['prop_equipos_registrar', 'Registrar equipos y mantenimiento', 'Habilitar equipos, anotar la bitácora de uso, el plan y los mantenimientos.', '/admin/propiedades/equipos', 36],
  ['prop_combustible', 'Ver combustible', 'Ver tanques y cargas de combustible.', '/admin/propiedades/combustible', 37],
  ['prop_combustible_registrar', 'Registrar combustible', 'Cargar combustible a los equipos.', '/admin/propiedades/combustible', 38],
  ['prop_lotes', 'Ver lotes y campañas', 'Ver lotes, campañas y cultivos.', '/admin/propiedades/lotes', 39],
  ['prop_lotes_registrar', 'Registrar lotes y campañas', 'Crear y editar lotes, campañas y cultivos por campaña.', '/admin/propiedades/lotes', 40],
  ['prop_costos', 'Ver costos de Propiedades', 'Ver los montos: costo de entradas, valor del inventario, mano de obra y gasto por lote.', '/admin/propiedades', 41],
  ['prop_config', 'Configurar Propiedades', 'Administrar las listas de valores y el personal designado en cada propiedad.', '/admin/propiedades/configuracion', 42],
  ['prop_todas', 'Ver todas las propiedades', 'Ver todas las propiedades sin estar designado en ellas (uso de gerencia).', '/admin/propiedades', 43],
];

const LISTAS = ['cat_consumible', 'cat_herramienta', 'clase_equipo', 'tipo_deposito', 'unidad_medida', 'unidad_compra', 'uso_lote', 'cultivo', 'labor', 'motivo_ajuste'];

async function up(client) {
  await client.query(`
    -- Una propiedad es un lugar de tipo PROPIEDAD
    CREATE OR REPLACE FUNCTION trg_lugar_es_propiedad() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      IF NOT EXISTS (SELECT 1 FROM lugar WHERE id = NEW.lugar_id AND tipo = 'PROPIEDAD') THEN
        RAISE EXCEPTION 'El lugar % no es una propiedad', NEW.lugar_id USING ERRCODE = '23514';
      END IF;
      RETURN NEW;
    END $$;

    -- ── Listas de valores únicos ─────────────────────────────────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS listas_valores_unicos (
      id      BIGSERIAL PRIMARY KEY,
      lista   VARCHAR(20) NOT NULL CHECK (lista IN (${LISTAS.map((l) => `'${l}'`).join(', ')})),
      nombre  VARCHAR(80) NOT NULL,
      activo  BOOLEAN     NOT NULL DEFAULT TRUE,
      sistema BOOLEAN     NOT NULL DEFAULT FALSE
    );
    CREATE UNIQUE INDEX IF NOT EXISTS ux_listas_valores_lista_nombre ON listas_valores_unicos (lista, LOWER(nombre));

    -- Valores que el sistema usa para activar funciones: no se renombran ni se desactivan
    INSERT INTO listas_valores_unicos (lista, nombre, sistema) VALUES
      ('cat_consumible', 'Combustibles', TRUE),
      ('tipo_deposito', 'Tanque de combustible', TRUE)
    ON CONFLICT DO NOTHING;

    -- ── Personal designado por propiedad ─────────────────────────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS lugar_personal (
      lugar_id    BIGINT NOT NULL REFERENCES lugar(id) ON DELETE CASCADE,
      personal_id BIGINT NOT NULL REFERENCES personal(id) ON DELETE CASCADE,
      PRIMARY KEY (lugar_id, personal_id)
    );
    CREATE INDEX IF NOT EXISTS idx_lugar_personal_personal ON lugar_personal (personal_id);

    -- ── Agrícola ─────────────────────────────────────────────────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS lote (
      id            BIGSERIAL PRIMARY KEY,
      lugar_id      BIGINT        NOT NULL REFERENCES lugar(id),
      codigo        VARCHAR(10)   NOT NULL,
      nombre        VARCHAR(80)   NOT NULL,
      superficie_ha NUMERIC(10,2) NOT NULL CHECK (superficie_ha >= 0),
      uso_id        BIGINT        REFERENCES listas_valores_unicos(id),
      activo        BOOLEAN       NOT NULL DEFAULT TRUE,
      UNIQUE (lugar_id, codigo)
    );
    CREATE INDEX IF NOT EXISTS idx_lote_uso ON lote (uso_id);
    DROP TRIGGER IF EXISTS trg_lote_propiedad ON lote;
    CREATE TRIGGER trg_lote_propiedad BEFORE INSERT OR UPDATE OF lugar_id ON lote FOR EACH ROW EXECUTE FUNCTION trg_lugar_es_propiedad();

    CREATE TABLE IF NOT EXISTS campana (
      id     BIGSERIAL PRIMARY KEY,
      nombre VARCHAR(80) NOT NULL,
      tipo   VARCHAR(10) NOT NULL CHECK (tipo IN ('verano', 'invierno', 'otra')),
      inicio DATE        NOT NULL,
      fin    DATE,
      estado VARCHAR(10) NOT NULL DEFAULT 'abierta' CHECK (estado IN ('abierta', 'cerrada')),
      CHECK (fin IS NULL OR fin >= inicio)
    );

    CREATE TABLE IF NOT EXISTS lote_campana (
      id         BIGSERIAL PRIMARY KEY,
      lote_id    BIGINT NOT NULL REFERENCES lote(id),
      campana_id BIGINT NOT NULL REFERENCES campana(id),
      cultivo_id BIGINT NOT NULL REFERENCES listas_valores_unicos(id),
      siembra    DATE,
      cosecha    DATE,
      UNIQUE (lote_id, campana_id),
      CHECK (cosecha IS NULL OR siembra IS NULL OR cosecha >= siembra)
    );
    CREATE INDEX IF NOT EXISTS idx_lote_campana_campana ON lote_campana (campana_id);
    CREATE INDEX IF NOT EXISTS idx_lote_campana_cultivo ON lote_campana (cultivo_id);

    -- ── Inventario ───────────────────────────────────────────────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS prop_deposito (
      id             BIGSERIAL PRIMARY KEY,
      lugar_id       BIGINT       NOT NULL REFERENCES lugar(id),
      codigo         VARCHAR(20)  NOT NULL,
      nombre         VARCHAR(80)  NOT NULL,
      tipo_id        BIGINT       NOT NULL REFERENCES listas_valores_unicos(id),
      responsable_id BIGINT       REFERENCES personal(id),
      capacidad_l    NUMERIC(12,2) CHECK (capacidad_l IS NULL OR capacidad_l > 0),
      activo         BOOLEAN      NOT NULL DEFAULT TRUE,
      UNIQUE (lugar_id, codigo)
    );
    CREATE INDEX IF NOT EXISTS idx_prop_deposito_tipo ON prop_deposito (tipo_id);
    CREATE INDEX IF NOT EXISTS idx_prop_deposito_responsable ON prop_deposito (responsable_id);
    DROP TRIGGER IF EXISTS trg_prop_deposito_propiedad ON prop_deposito;
    CREATE TRIGGER trg_prop_deposito_propiedad BEFORE INSERT OR UPDATE OF lugar_id ON prop_deposito FOR EACH ROW EXECUTE FUNCTION trg_lugar_es_propiedad();

    CREATE TABLE IF NOT EXISTS prop_item (
      id                  BIGSERIAL PRIMARY KEY,
      codigo              VARCHAR(20)   NOT NULL UNIQUE,
      nombre              VARCHAR(120)  NOT NULL,
      clase               VARCHAR(12)   NOT NULL CHECK (clase IN ('consumible', 'herramienta')),
      categoria_id        BIGINT        NOT NULL REFERENCES listas_valores_unicos(id),
      unidad_id           BIGINT        NOT NULL REFERENCES listas_valores_unicos(id),
      stock_minimo        NUMERIC(14,3) NOT NULL DEFAULT 0 CHECK (stock_minimo >= 0),
      deposito_habitual_id BIGINT       REFERENCES prop_deposito(id),
      ubicacion           VARCHAR(80),
      descripcion         TEXT,
      foto_url            VARCHAR(500),
      activo              BOOLEAN       NOT NULL DEFAULT TRUE
    );
    CREATE UNIQUE INDEX IF NOT EXISTS ux_prop_item_nombre ON prop_item (LOWER(nombre));
    CREATE INDEX IF NOT EXISTS idx_prop_item_categoria ON prop_item (categoria_id);
    CREATE INDEX IF NOT EXISTS idx_prop_item_unidad ON prop_item (unidad_id);
    CREATE INDEX IF NOT EXISTS idx_prop_item_deposito ON prop_item (deposito_habitual_id);

    -- Solo los ítems que se compran en bidones, sacos, tambores...
    CREATE TABLE IF NOT EXISTS prop_item_envase (
      item_id          BIGINT PRIMARY KEY REFERENCES prop_item(id) ON DELETE CASCADE,
      unidad_compra_id BIGINT        NOT NULL REFERENCES listas_valores_unicos(id),
      contenido        NUMERIC(14,3) NOT NULL CHECK (contenido > 0),
      seguir_envases   BOOLEAN       NOT NULL DEFAULT FALSE
    );
    CREATE INDEX IF NOT EXISTS idx_prop_item_envase_unidad ON prop_item_envase (unidad_compra_id);

    -- ── Equipos (de Activos) ─────────────────────────────────────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS prop_equipo (
      id                  BIGSERIAL PRIMARY KEY,
      activo_id           BIGINT        NOT NULL UNIQUE REFERENCES activo(id),
      lugar_id            BIGINT        NOT NULL REFERENCES lugar(id),
      clase_id            BIGINT        REFERENCES listas_valores_unicos(id),
      tipo_medidor        VARCHAR(5)    NOT NULL CHECK (tipo_medidor IN ('horas', 'km')),
      lectura_inicial     NUMERIC(12,1) NOT NULL DEFAULT 0 CHECK (lectura_inicial >= 0),
      combustible_item_id BIGINT        REFERENCES prop_item(id),
      consumo_ref         NUMERIC(8,2)  CHECK (consumo_ref IS NULL OR consumo_ref > 0),
      responsable_id      BIGINT        REFERENCES personal(id),
      estado              VARCHAR(14)   NOT NULL DEFAULT 'operativo' CHECK (estado IN ('operativo', 'mantenimiento', 'fuera_servicio', 'baja'))
    );
    CREATE INDEX IF NOT EXISTS idx_prop_equipo_lugar ON prop_equipo (lugar_id);
    CREATE INDEX IF NOT EXISTS idx_prop_equipo_clase ON prop_equipo (clase_id);
    CREATE INDEX IF NOT EXISTS idx_prop_equipo_combustible ON prop_equipo (combustible_item_id);
    CREATE INDEX IF NOT EXISTS idx_prop_equipo_responsable ON prop_equipo (responsable_id);
    DROP TRIGGER IF EXISTS trg_prop_equipo_propiedad ON prop_equipo;
    CREATE TRIGGER trg_prop_equipo_propiedad BEFORE INSERT OR UPDATE OF lugar_id ON prop_equipo FOR EACH ROW EXECUTE FUNCTION trg_lugar_es_propiedad();

    -- A qué sirve un ítem. Sin filas en ninguna de las dos = genérico (cualquier equipo)
    CREATE TABLE IF NOT EXISTS prop_item_compat_clase (
      item_id  BIGINT NOT NULL REFERENCES prop_item(id) ON DELETE CASCADE,
      clase_id BIGINT NOT NULL REFERENCES listas_valores_unicos(id),
      PRIMARY KEY (item_id, clase_id)
    );
    CREATE INDEX IF NOT EXISTS idx_prop_compat_clase_clase ON prop_item_compat_clase (clase_id);
    CREATE TABLE IF NOT EXISTS prop_item_compat_equipo (
      item_id   BIGINT NOT NULL REFERENCES prop_item(id) ON DELETE CASCADE,
      equipo_id BIGINT NOT NULL REFERENCES prop_equipo(id) ON DELETE CASCADE,
      PRIMARY KEY (item_id, equipo_id)
    );
    CREATE INDEX IF NOT EXISTS idx_prop_compat_equipo_equipo ON prop_item_compat_equipo (equipo_id);

    -- ── Solicitud de insumos ─────────────────────────────────────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS prop_pedido (
      id              BIGSERIAL PRIMARY KEY,
      numero          VARCHAR(12) GENERATED ALWAYS AS ('PI-' || LPAD(id::text, 4, '0')) STORED,
      lugar_id        BIGINT      NOT NULL REFERENCES lugar(id),
      solicitante_id  BIGINT      NOT NULL REFERENCES personal(id),
      fecha           DATE        NOT NULL DEFAULT CURRENT_DATE,
      fecha_necesaria DATE        NOT NULL,
      estado          VARCHAR(10) NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'aprobada', 'rechazada', 'atendida', 'cancelada')),
      labor           VARCHAR(80),
      equipo_id       BIGINT      REFERENCES prop_equipo(id),
      lote_id         BIGINT      REFERENCES lote(id),
      nota            TEXT,
      motivo_rechazo  TEXT,
      registrado_por  BIGINT      NOT NULL REFERENCES usuario(id),
      created_at      TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT ck_prop_pedido_rechazo CHECK (estado <> 'rechazada' OR motivo_rechazo IS NOT NULL)
    );
    CREATE INDEX IF NOT EXISTS idx_prop_pedido_lugar ON prop_pedido (lugar_id, estado);
    CREATE INDEX IF NOT EXISTS idx_prop_pedido_solicitante ON prop_pedido (solicitante_id);
    CREATE INDEX IF NOT EXISTS idx_prop_pedido_equipo ON prop_pedido (equipo_id);
    CREATE INDEX IF NOT EXISTS idx_prop_pedido_lote ON prop_pedido (lote_id);
    CREATE INDEX IF NOT EXISTS idx_prop_pedido_registrado_por ON prop_pedido (registrado_por);

    CREATE TABLE IF NOT EXISTS prop_pedido_item (
      id        BIGSERIAL PRIMARY KEY,
      pedido_id BIGINT        NOT NULL REFERENCES prop_pedido(id) ON DELETE CASCADE,
      item_id   BIGINT        NOT NULL REFERENCES prop_item(id),
      cantidad  NUMERIC(14,3) NOT NULL CHECK (cantidad > 0),
      detalle   VARCHAR(200),
      UNIQUE (pedido_id, item_id)
    );
    CREATE INDEX IF NOT EXISTS idx_prop_pedido_item_item ON prop_pedido_item (item_id);

    -- ── Movimientos ──────────────────────────────────────────────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS prop_entrada (
      id             BIGSERIAL PRIMARY KEY,
      numero         VARCHAR(12) GENERATED ALWAYS AS ('EN-' || LPAD(id::text, 4, '0')) STORED,
      deposito_id    BIGINT      NOT NULL REFERENCES prop_deposito(id),
      proveedor_id   BIGINT      REFERENCES proveedor(id),
      fecha          DATE        NOT NULL,
      nro_documento  VARCHAR(40),
      condicion      VARCHAR(7)  NOT NULL CHECK (condicion IN ('contado', 'credito')),
      pagada         BOOLEAN     NOT NULL DEFAULT TRUE,
      vence          DATE,
      registrado_por BIGINT      NOT NULL REFERENCES usuario(id),
      created_at     TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT ck_prop_entrada_credito CHECK (condicion = 'credito' OR (pagada AND vence IS NULL))
    );
    CREATE INDEX IF NOT EXISTS idx_prop_entrada_deposito ON prop_entrada (deposito_id, fecha);
    CREATE INDEX IF NOT EXISTS idx_prop_entrada_proveedor ON prop_entrada (proveedor_id);
    CREATE INDEX IF NOT EXISTS idx_prop_entrada_registrado_por ON prop_entrada (registrado_por);

    CREATE TABLE IF NOT EXISTS prop_entrada_item (
      id         BIGSERIAL PRIMARY KEY,
      entrada_id BIGINT        NOT NULL REFERENCES prop_entrada(id) ON DELETE CASCADE,
      item_id    BIGINT        NOT NULL REFERENCES prop_item(id),
      cantidad   NUMERIC(14,3) NOT NULL CHECK (cantidad > 0),
      costo_unit NUMERIC(14,4) NOT NULL DEFAULT 0 CHECK (costo_unit >= 0),
      UNIQUE (entrada_id, item_id)
    );
    CREATE INDEX IF NOT EXISTS idx_prop_entrada_item_item ON prop_entrada_item (item_id);

    CREATE TABLE IF NOT EXISTS prop_salida (
      id               BIGSERIAL PRIMARY KEY,
      numero           VARCHAR(12) GENERATED ALWAYS AS ('SA-' || LPAD(id::text, 4, '0')) STORED,
      deposito_id      BIGINT      NOT NULL REFERENCES prop_deposito(id),
      fecha            DATE        NOT NULL,
      responsable_id   BIGINT      REFERENCES personal(id),
      equipo_id        BIGINT      REFERENCES prop_equipo(id),
      lote_id          BIGINT      REFERENCES lote(id),
      labor            VARCHAR(80),
      estado           VARCHAR(10) NOT NULL DEFAULT 'emitida' CHECK (estado IN ('emitida', 'anulada')),
      motivo_anulacion TEXT,
      pedido_id        BIGINT      REFERENCES prop_pedido(id),
      registrado_por   BIGINT      NOT NULL REFERENCES usuario(id),
      created_at       TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT ck_prop_salida_anulada CHECK (estado <> 'anulada' OR motivo_anulacion IS NOT NULL)
    );
    CREATE INDEX IF NOT EXISTS idx_prop_salida_deposito ON prop_salida (deposito_id, fecha);
    CREATE INDEX IF NOT EXISTS idx_prop_salida_responsable ON prop_salida (responsable_id);
    CREATE INDEX IF NOT EXISTS idx_prop_salida_equipo ON prop_salida (equipo_id);
    CREATE INDEX IF NOT EXISTS idx_prop_salida_lote ON prop_salida (lote_id);
    CREATE INDEX IF NOT EXISTS idx_prop_salida_pedido ON prop_salida (pedido_id);
    CREATE INDEX IF NOT EXISTS idx_prop_salida_registrado_por ON prop_salida (registrado_por);

    CREATE TABLE IF NOT EXISTS prop_salida_item (
      id        BIGSERIAL PRIMARY KEY,
      salida_id BIGINT        NOT NULL REFERENCES prop_salida(id) ON DELETE CASCADE,
      item_id   BIGINT        NOT NULL REFERENCES prop_item(id),
      cantidad  NUMERIC(14,3) NOT NULL CHECK (cantidad > 0),
      devuelto  NUMERIC(14,3) NOT NULL DEFAULT 0,
      UNIQUE (salida_id, item_id),
      CHECK (devuelto >= 0 AND devuelto <= cantidad)
    );
    CREATE INDEX IF NOT EXISTS idx_prop_salida_item_item ON prop_salida_item (item_id);

    CREATE TABLE IF NOT EXISTS prop_traspaso (
      id             BIGSERIAL PRIMARY KEY,
      numero         VARCHAR(12) GENERATED ALWAYS AS ('TR-' || LPAD(id::text, 4, '0')) STORED,
      origen_id      BIGINT      NOT NULL REFERENCES prop_deposito(id),
      destino_id     BIGINT      NOT NULL REFERENCES prop_deposito(id),
      fecha          DATE        NOT NULL,
      nota           TEXT,
      registrado_por BIGINT      NOT NULL REFERENCES usuario(id),
      created_at     TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CHECK (origen_id <> destino_id)
    );
    CREATE INDEX IF NOT EXISTS idx_prop_traspaso_origen ON prop_traspaso (origen_id);
    CREATE INDEX IF NOT EXISTS idx_prop_traspaso_destino ON prop_traspaso (destino_id);
    CREATE INDEX IF NOT EXISTS idx_prop_traspaso_registrado_por ON prop_traspaso (registrado_por);

    CREATE TABLE IF NOT EXISTS prop_traspaso_item (
      id          BIGSERIAL PRIMARY KEY,
      traspaso_id BIGINT        NOT NULL REFERENCES prop_traspaso(id) ON DELETE CASCADE,
      item_id     BIGINT        NOT NULL REFERENCES prop_item(id),
      cantidad    NUMERIC(14,3) NOT NULL CHECK (cantidad > 0),
      UNIQUE (traspaso_id, item_id)
    );
    CREATE INDEX IF NOT EXISTS idx_prop_traspaso_item_item ON prop_traspaso_item (item_id);

    CREATE TABLE IF NOT EXISTS prop_conteo (
      id          BIGSERIAL PRIMARY KEY,
      deposito_id BIGINT      NOT NULL REFERENCES prop_deposito(id),
      fecha       DATE        NOT NULL DEFAULT CURRENT_DATE,
      estado      VARCHAR(8)  NOT NULL DEFAULT 'abierta' CHECK (estado IN ('abierta', 'cerrada')),
      registrado_por BIGINT   NOT NULL REFERENCES usuario(id)
    );
    CREATE UNIQUE INDEX IF NOT EXISTS ux_prop_conteo_abierto ON prop_conteo (deposito_id) WHERE estado = 'abierta';
    CREATE INDEX IF NOT EXISTS idx_prop_conteo_registrado_por ON prop_conteo (registrado_por);

    CREATE TABLE IF NOT EXISTS prop_conteo_item (
      conteo_id BIGINT        NOT NULL REFERENCES prop_conteo(id) ON DELETE CASCADE,
      item_id   BIGINT        NOT NULL REFERENCES prop_item(id),
      sistema   NUMERIC(14,3) NOT NULL,
      contado   NUMERIC(14,3) CHECK (contado IS NULL OR contado >= 0),
      PRIMARY KEY (conteo_id, item_id)
    );
    CREATE INDEX IF NOT EXISTS idx_prop_conteo_item_item ON prop_conteo_item (item_id);

    CREATE TABLE IF NOT EXISTS prop_ajuste (
      id             BIGSERIAL PRIMARY KEY,
      deposito_id    BIGINT        NOT NULL REFERENCES prop_deposito(id),
      item_id        BIGINT        NOT NULL REFERENCES prop_item(id),
      fecha          DATE          NOT NULL,
      cantidad       NUMERIC(14,3) NOT NULL CHECK (cantidad <> 0),
      motivo_id      BIGINT        NOT NULL REFERENCES listas_valores_unicos(id),
      nota           TEXT,
      conteo_id      BIGINT        REFERENCES prop_conteo(id),
      registrado_por BIGINT        NOT NULL REFERENCES usuario(id),
      created_at     TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_prop_ajuste_deposito_item ON prop_ajuste (deposito_id, item_id);
    CREATE INDEX IF NOT EXISTS idx_prop_ajuste_item ON prop_ajuste (item_id);
    CREATE INDEX IF NOT EXISTS idx_prop_ajuste_motivo ON prop_ajuste (motivo_id);
    CREATE INDEX IF NOT EXISTS idx_prop_ajuste_conteo ON prop_ajuste (conteo_id);
    CREATE INDEX IF NOT EXISTS idx_prop_ajuste_registrado_por ON prop_ajuste (registrado_por);

    -- Algo le pasó a una herramienta: se da de baja con un ajuste y queda este registro
    CREATE TABLE IF NOT EXISTS prop_incidente (
      id          BIGSERIAL PRIMARY KEY,
      item_id     BIGINT        NOT NULL REFERENCES prop_item(id),
      deposito_id BIGINT        NOT NULL REFERENCES prop_deposito(id),
      fecha       DATE          NOT NULL,
      tipo        VARCHAR(8)    NOT NULL CHECK (tipo IN ('dano', 'perdida', 'robo')),
      cantidad    NUMERIC(14,3) NOT NULL CHECK (cantidad > 0),
      costo       NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (costo >= 0),
      descripcion TEXT          NOT NULL,
      ajuste_id   BIGINT        NOT NULL UNIQUE REFERENCES prop_ajuste(id)
    );
    CREATE INDEX IF NOT EXISTS idx_prop_incidente_item ON prop_incidente (item_id);
    CREATE INDEX IF NOT EXISTS idx_prop_incidente_deposito ON prop_incidente (deposito_id);

    -- ── Hoja de vida del equipo ──────────────────────────────────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS prop_bitacora_equipo (
      id              BIGSERIAL PRIMARY KEY,
      equipo_id       BIGINT        NOT NULL REFERENCES prop_equipo(id),
      fecha           DATE          NOT NULL,
      operador_id     BIGINT        REFERENCES personal(id),
      origen          VARCHAR(80),
      destino         VARCHAR(80),
      lote_id         BIGINT        REFERENCES lote(id),
      labor           VARCHAR(80),
      lectura_inicial NUMERIC(12,1) NOT NULL,
      lectura_final   NUMERIC(12,1) NOT NULL,
      nota            TEXT,
      registrado_por  BIGINT        NOT NULL REFERENCES usuario(id),
      CHECK (lectura_final >= lectura_inicial)
    );
    CREATE INDEX IF NOT EXISTS idx_prop_bitacora_equipo ON prop_bitacora_equipo (equipo_id, fecha);
    CREATE INDEX IF NOT EXISTS idx_prop_bitacora_operador ON prop_bitacora_equipo (operador_id);
    CREATE INDEX IF NOT EXISTS idx_prop_bitacora_lote ON prop_bitacora_equipo (lote_id);
    CREATE INDEX IF NOT EXISTS idx_prop_bitacora_registrado_por ON prop_bitacora_equipo (registrado_por);

    CREATE TABLE IF NOT EXISTS prop_plan_tarea (
      id             BIGSERIAL PRIMARY KEY,
      equipo_id      BIGINT        NOT NULL REFERENCES prop_equipo(id),
      nombre         VARCHAR(120)  NOT NULL,
      cada_valor     NUMERIC(12,1) CHECK (cada_valor IS NULL OR cada_valor > 0),
      cada_dias      INTEGER       CHECK (cada_dias IS NULL OR cada_dias > 0),
      ultima_fecha   DATE,
      ultima_lectura NUMERIC(12,1),
      activo         BOOLEAN       NOT NULL DEFAULT TRUE,
      CHECK (cada_valor IS NOT NULL OR cada_dias IS NOT NULL)
    );
    CREATE INDEX IF NOT EXISTS idx_prop_plan_tarea_equipo ON prop_plan_tarea (equipo_id);

    -- Insumos que usa normalmente la tarea: se cargan solos al marcarla en un mantenimiento
    CREATE TABLE IF NOT EXISTS prop_plan_tarea_kit (
      tarea_id BIGINT        NOT NULL REFERENCES prop_plan_tarea(id) ON DELETE CASCADE,
      item_id  BIGINT        NOT NULL REFERENCES prop_item(id),
      cantidad NUMERIC(14,3) NOT NULL CHECK (cantidad > 0),
      PRIMARY KEY (tarea_id, item_id)
    );
    CREATE INDEX IF NOT EXISTS idx_prop_plan_tarea_kit_item ON prop_plan_tarea_kit (item_id);

    -- Mantenimiento de Propiedades (el de Vehículos es otro: actividad_mantenimiento)
    CREATE TABLE IF NOT EXISTS prop_mantenimiento (
      id              BIGSERIAL PRIMARY KEY,
      equipo_id       BIGINT        NOT NULL REFERENCES prop_equipo(id),
      fecha           DATE          NOT NULL,
      tipo            VARCHAR(11)   NOT NULL CHECK (tipo IN ('preventivo', 'correctivo')),
      lectura         NUMERIC(12,1) NOT NULL,
      taller_id       BIGINT        REFERENCES taller(id),
      descripcion     TEXT,
      costo_mano_obra NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (costo_mano_obra >= 0),
      salida_id       BIGINT        REFERENCES prop_salida(id),
      registrado_por  BIGINT        NOT NULL REFERENCES usuario(id),
      created_at      TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_prop_mantenimiento_equipo ON prop_mantenimiento (equipo_id, fecha);
    CREATE INDEX IF NOT EXISTS idx_prop_mantenimiento_taller ON prop_mantenimiento (taller_id);
    CREATE INDEX IF NOT EXISTS idx_prop_mantenimiento_salida ON prop_mantenimiento (salida_id);
    CREATE INDEX IF NOT EXISTS idx_prop_mantenimiento_registrado_por ON prop_mantenimiento (registrado_por);

    CREATE TABLE IF NOT EXISTS prop_mantenimiento_tarea (
      mantenimiento_id BIGINT NOT NULL REFERENCES prop_mantenimiento(id) ON DELETE CASCADE,
      tarea_id         BIGINT NOT NULL REFERENCES prop_plan_tarea(id),
      PRIMARY KEY (mantenimiento_id, tarea_id)
    );
    CREATE INDEX IF NOT EXISTS idx_prop_mantenimiento_tarea_tarea ON prop_mantenimiento_tarea (tarea_id);

    -- ── Combustible ──────────────────────────────────────────────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS prop_carga_combustible (
      id             BIGSERIAL PRIMARY KEY,
      equipo_id      BIGINT        NOT NULL REFERENCES prop_equipo(id),
      deposito_id    BIGINT        NOT NULL REFERENCES prop_deposito(id),
      item_id        BIGINT        NOT NULL REFERENCES prop_item(id),
      fecha          DATE          NOT NULL,
      litros         NUMERIC(12,2) NOT NULL CHECK (litros > 0),
      lectura        NUMERIC(12,1) NOT NULL,
      tanque_lleno   BOOLEAN       NOT NULL DEFAULT TRUE,
      operador_id    BIGINT        REFERENCES personal(id),
      lote_id        BIGINT        REFERENCES lote(id),
      labor          VARCHAR(80),
      registrado_por BIGINT        NOT NULL REFERENCES usuario(id),
      created_at     TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_prop_carga_equipo ON prop_carga_combustible (equipo_id, fecha);
    CREATE INDEX IF NOT EXISTS idx_prop_carga_deposito ON prop_carga_combustible (deposito_id);
    CREATE INDEX IF NOT EXISTS idx_prop_carga_item ON prop_carga_combustible (item_id);
    CREATE INDEX IF NOT EXISTS idx_prop_carga_operador ON prop_carga_combustible (operador_id);
    CREATE INDEX IF NOT EXISTS idx_prop_carga_lote ON prop_carga_combustible (lote_id);
    CREATE INDEX IF NOT EXISTS idx_prop_carga_registrado_por ON prop_carga_combustible (registrado_por);

    -- ── Existencias ──────────────────────────────────────────────────────────────────────────────────
    CREATE OR REPLACE VIEW prop_stock AS
    SELECT deposito_id, item_id, SUM(cantidad)::NUMERIC(16,3) AS cantidad
      FROM (
        SELECT e.deposito_id, i.item_id, i.cantidad
          FROM prop_entrada e JOIN prop_entrada_item i ON i.entrada_id = e.id
        UNION ALL
        SELECT s.deposito_id, i.item_id, -(i.cantidad - i.devuelto)
          FROM prop_salida s JOIN prop_salida_item i ON i.salida_id = s.id WHERE s.estado = 'emitida'
        UNION ALL
        SELECT deposito_id, item_id, -litros FROM prop_carga_combustible
        UNION ALL
        SELECT t.origen_id, i.item_id, -i.cantidad
          FROM prop_traspaso t JOIN prop_traspaso_item i ON i.traspaso_id = t.id
        UNION ALL
        SELECT t.destino_id, i.item_id, i.cantidad
          FROM prop_traspaso t JOIN prop_traspaso_item i ON i.traspaso_id = t.id
        UNION ALL
        SELECT deposito_id, item_id, cantidad FROM prop_ajuste
      ) m
     GROUP BY deposito_id, item_id;
  `);

  // ── Permisos ──
  for (const [clave, nombre, descripcion, ruta, orden] of PERMISOS) {
    const nuevo = await permiso(client, [clave, nombre, descripcion, ruta, 'Propiedades', orden]);
    // Por defecto solo el Administrador; el resto se da desde la matriz de permisos
    if (nuevo) {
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
  await client.query(`
    DROP VIEW IF EXISTS prop_stock;
    DROP TABLE IF EXISTS prop_carga_combustible, prop_mantenimiento_tarea, prop_mantenimiento, prop_plan_tarea_kit, prop_plan_tarea,
      prop_bitacora_equipo, prop_incidente, prop_ajuste, prop_conteo_item, prop_conteo, prop_traspaso_item, prop_traspaso,
      prop_salida_item, prop_salida, prop_entrada_item, prop_entrada, prop_pedido_item, prop_pedido,
      prop_item_compat_equipo, prop_item_compat_clase, prop_equipo, prop_item_envase, prop_item, prop_deposito,
      lote_campana, campana, lote, lugar_personal, listas_valores_unicos CASCADE;
    DROP FUNCTION IF EXISTS trg_lugar_es_propiedad();
    DELETE FROM modulo WHERE clave LIKE 'prop\\_%';
  `);
}

  return { up, down };
  })(),

  // ── 024_propiedades_permisos_orden ──
  (() => {
/**
 * 024 · Permisos de Propiedades ordenados como los demás módulos
 *
 *  Cada permiso de acción ("Registrar…", "Aprobar…") queda justo debajo de su permiso de ver (la matriz los muestra con sangría).
 *  "Ver costos de Propiedades" es un permiso SENSIBLE: sin él no se ve ningún monto (ni se puede fijar un precio) en
 *  inventario, entradas, depósitos, combustible, lotes ni mantenimiento. Solo lo tiene el Administrador; los demás, por excepción.
 *
 * Solo cambia cómo se muestran los permisos; nadie gana ni pierde acceso.
 */
const GRUPO = 'Propiedades';

// [clave, nombre, descripción, orden]
const PERMISOS = [
  ['prop_inventario', 'Ver inventario', 'Ver ítems, depósitos, entradas, salidas, traspasos y conteos de sus propiedades (sin montos).', 31],
  ['prop_inventario_registrar', 'Registrar inventario', 'Crear ítems y depósitos; registrar entradas, salidas, traspasos, ajustes, conteos e incidentes; atender solicitudes.', 32],
  ['prop_pedidos', 'Ver y pedir insumos', 'Ver las solicitudes de insumos y crear las propias.', 33],
  ['prop_pedidos_aprobar', 'Aprobar solicitudes', 'Aprobar o rechazar las solicitudes de insumos.', 34],
  ['prop_equipos', 'Ver equipos y mantenimiento', 'Ver los equipos, su hoja de vida, la línea de tiempo y el mantenimiento (sin montos).', 35],
  ['prop_equipos_registrar', 'Registrar equipos y mantenimiento', 'Habilitar equipos, anotar el uso, el plan y los mantenimientos.', 36],
  ['prop_combustible', 'Ver combustible', 'Ver los tanques y las cargas de combustible (sin montos).', 37],
  ['prop_combustible_registrar', 'Registrar combustible', 'Cargar combustible a los equipos.', 38],
  ['prop_lotes', 'Ver lotes y campañas', 'Ver lotes, campañas y cultivos (sin el gasto).', 39],
  ['prop_lotes_registrar', 'Registrar lotes y campañas', 'Crear y editar lotes, campañas y cultivos por campaña.', 40],
  ['prop_costos', 'Ver costos de Propiedades', 'SENSIBLE · Ver y registrar montos en todo Propiedades: costo de entradas, valor del inventario y de cada depósito, mano de obra, costo de incidentes y gasto por lote (insumos y combustible). Sin este permiso no se ve ningún monto.', 41],
  ['prop_config', 'Configurar Propiedades', 'Administrar las listas de valores y el personal designado en cada propiedad.', 42],
  ['prop_todas', 'Ver todas las propiedades', 'Ver todas las propiedades sin estar designado en ellas (uso de gerencia).', 43],
];

async function up(client) {
  for (const [clave, nombre, descripcion, orden] of PERMISOS) {
    await client.query(`UPDATE modulo SET nombre = $2, descripcion = $3, grupo = $4, orden = $5 WHERE clave = $1`, [clave, nombre, descripcion, GRUPO, orden]);
  }
}

async function down() {
  // Solo textos y orden: no hace falta deshacer
}

  return { up, down };
  })(),

  // ── 025_propiedades_lotes_sublotes ──
  (() => {
/**
 * 025 · Lotes con código propio y sublotes
 *
 *  - El código del lote deja de ser automático (L-01...): lo escriben ellos (LT-21) y es el identificador dentro de la propiedad.
 *  - Un lote se puede dividir en sublotes (LT-21-A, LT-21-B...): `lote.padre_id` apunta al lote madre. Un solo nivel.
 *    Todo lo que ya apuntaba a `lote` (salidas, pedidos, combustible, bitácora, campañas) sigue funcionando para ambos.
 *
 * Los lotes que ya existían conservan su código actual; pueden cambiarlo desde Lotes y campañas.
 */
async function up(client) {
  await client.query(`
    ALTER TABLE lote ALTER COLUMN codigo TYPE VARCHAR(30);
    ALTER TABLE lote ADD COLUMN IF NOT EXISTS padre_id BIGINT REFERENCES lote(id);
    ALTER TABLE lote DROP CONSTRAINT IF EXISTS chk_lote_padre_distinto;
    ALTER TABLE lote ADD CONSTRAINT chk_lote_padre_distinto CHECK (padre_id IS NULL OR padre_id <> id);
    CREATE INDEX IF NOT EXISTS idx_lote_padre ON lote (padre_id);

    -- Un sublote: su lote madre debe ser de la misma propiedad y no ser, a su vez, un sublote; y un lote que ya
    -- tiene sublotes no puede pasar a ser sublote de otro (solo un nivel).
    CREATE OR REPLACE FUNCTION trg_lote_sublote() RETURNS trigger LANGUAGE plpgsql AS $$
    DECLARE
      madre RECORD;
    BEGIN
      IF NEW.padre_id IS NULL THEN
        RETURN NEW;
      END IF;
      SELECT lugar_id, padre_id INTO madre FROM lote WHERE id = NEW.padre_id;
      IF NOT FOUND THEN
        RAISE EXCEPTION 'El lote madre no existe';
      END IF;
      IF madre.lugar_id <> NEW.lugar_id THEN
        RAISE EXCEPTION 'El sublote debe ser de la misma propiedad que su lote madre';
      END IF;
      IF madre.padre_id IS NOT NULL THEN
        RAISE EXCEPTION 'Un sublote no se puede dividir más';
      END IF;
      IF TG_OP = 'UPDATE' AND EXISTS (SELECT 1 FROM lote WHERE padre_id = NEW.id) THEN
        RAISE EXCEPTION 'Un lote dividido no puede ser sublote de otro';
      END IF;
      RETURN NEW;
    END $$;
    DROP TRIGGER IF EXISTS trg_lote_sublote ON lote;
    CREATE TRIGGER trg_lote_sublote BEFORE INSERT OR UPDATE OF padre_id, lugar_id ON lote FOR EACH ROW EXECUTE FUNCTION trg_lote_sublote();
  `);
}

async function down(client) {
  await client.query(`
    DROP TRIGGER IF EXISTS trg_lote_sublote ON lote;
    DROP FUNCTION IF EXISTS trg_lote_sublote();
    DROP INDEX IF EXISTS idx_lote_padre;
    ALTER TABLE lote DROP CONSTRAINT IF EXISTS chk_lote_padre_distinto;
    ALTER TABLE lote DROP COLUMN IF EXISTS padre_id;
  `);
}

  return { up, down };
  })(),

];

async function up(client) {
  for (const parte of PARTES) await parte.up(client);
}

async function down(client) {
  for (const parte of [...PARTES].reverse()) await parte.down(client);
}

return { up, down };
})();

const P022 = (() => {
/**
 * 022 · Propiedades: código propio del equipo
 *
 * El código del equipo lo escriben en Propiedades al habilitarlo; NO es el código del activo (Activos maneja el suyo).
 * Los equipos que ya estaban habilitados conservan como código el que tenía su activo, para no romper nada;
 * si dos quedaran iguales, el segundo pasa a `EQ-<id>`. Único sin distinguir mayúsculas. Idempotente.
 */

async function up(client) {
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

async function down(client) {
  await client.query(`
    DROP INDEX IF EXISTS uq_prop_equipo_codigo;
    ALTER TABLE prop_equipo DROP COLUMN IF EXISTS codigo;
  `);
}

return { up, down };
})();

const P024prop = (() => {
const PERMISOS_NUEVOS = [
  ['prop_personal', 'Personal por propiedad', 'Llevar el personal de cada propiedad: registrar jornaleros, operadores y personas externas (nombre y CI).', '/admin/gestion/personal-propiedades', 44],
  ['prop_encargados', 'Registrar encargados', 'Designar o quitar a los encargados de la propiedad (personal con usuario). Necesita el permiso de personal por propiedad.', '/admin/gestion/personal-propiedades', 45],
  ['prop_reportes', 'Ver reportes', 'Reportes de inventario, equipos, lotes y combustible por fechas, con filtros y exportación a Excel o PDF. Los montos solo se ven con el permiso de costos.', '/admin/propiedades/reportes', 47, 'prop_costos'],
  ['prop_solicitudes', 'Solicitudes de mantenimiento', 'Pedir mantenimientos de los equipos a Contabilidad y ver cómo van las solicitudes de tus propiedades. Necesita ver equipos y mantenimiento.', '/admin/propiedades/solicitudes', 48, 'prop_equipos_registrar'],
  ['prop_control_stock', 'Control de stock', 'Contar el inventario, corregir diferencias y registrar daños o pérdidas de herramientas. Necesita ver el inventario.', '/admin/propiedades/ajustes', 33, 'prop_inventario_registrar'],
];

/** Mueve todas las tablas y vistas `prop_*` de un schema a otro (las tablas arrastran sus índices, secuencias y restricciones) */
const mover = (desde, hacia, patron) => `
  DO $$
  DECLARE r record;
  BEGIN
    FOR r IN SELECT tablename AS n FROM pg_tables WHERE schemaname = '${desde}' AND tablename LIKE '${patron}' LOOP
      EXECUTE format('ALTER TABLE ${desde}.%I SET SCHEMA ${hacia}', r.n);
    END LOOP;
    FOR r IN SELECT viewname AS n FROM pg_views WHERE schemaname = '${desde}' AND viewname LIKE '${patron}' LOOP
      EXECUTE format('ALTER VIEW ${desde}.%I SET SCHEMA ${hacia}', r.n);
    END LOOP;
  END $$;
`;

async function up(client) {
  // Propiedades vive en su propio schema: se mueven las tablas y, dentro de esta migración, se busca primero ahí
  await client.query(`CREATE SCHEMA IF NOT EXISTS propiedades`);
  await client.query(`CREATE SCHEMA IF NOT EXISTS recepcion`);
  await client.query(mover('public', 'propiedades', 'prop\\_%'));
  await client.query(`SELECT set_config('search_path', 'propiedades, public', true)`);
  await client.query(`DO $$ BEGIN EXECUTE format('ALTER DATABASE %I SET search_path TO public, propiedades, recepcion', current_database()); END $$`);

  await client.query(`
    ALTER TABLE prop_salida
      ADD COLUMN IF NOT EXISTS entregado_a VARCHAR(80),
      ADD COLUMN IF NOT EXISTS destino     VARCHAR(10),
      ADD COLUMN IF NOT EXISTS nota        VARCHAR(200);

    UPDATE prop_salida SET destino = 'equipo' WHERE destino IS NULL AND equipo_id IS NOT NULL;

    CREATE TABLE IF NOT EXISTS prop_persona (
      id        BIGSERIAL PRIMARY KEY,
      tipo      VARCHAR(10)  NOT NULL,
      nombre    VARCHAR(80)  NOT NULL,
      ci        VARCHAR(20)  NOT NULL,
      lugar_id  BIGINT       REFERENCES lugar(id) ON DELETE CASCADE,
      activo    BOOLEAN      NOT NULL DEFAULT TRUE,
      creado_en TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
      CONSTRAINT ck_prop_persona_tipo   CHECK (tipo IN ('jornalero', 'operador', 'externo')),
      CONSTRAINT ck_prop_persona_nombre CHECK (btrim(nombre) <> '' AND btrim(ci) <> ''),
      CONSTRAINT ck_prop_persona_lugar  CHECK ((tipo = 'externo' AND lugar_id IS NULL) OR (tipo <> 'externo' AND lugar_id IS NOT NULL))
    );
    CREATE UNIQUE INDEX IF NOT EXISTS ux_prop_persona_ci ON prop_persona (upper(btrim(ci)));
    CREATE INDEX IF NOT EXISTS ix_prop_persona_lugar ON prop_persona (lugar_id);

    ALTER TABLE prop_salida ADD COLUMN IF NOT EXISTS persona_id BIGINT REFERENCES prop_persona(id);
    CREATE INDEX IF NOT EXISTS ix_prop_salida_persona ON prop_salida (persona_id) WHERE persona_id IS NOT NULL;

    ALTER TABLE prop_equipo ADD COLUMN IF NOT EXISTS nro_motor VARCHAR(60);
    UPDATE prop_equipo q
       SET nro_motor = LEFT(NULLIF(TRIM(mo.motor), ''), 60)
      FROM motorizados mo
     WHERE mo.activo_id = q.activo_id AND q.nro_motor IS NULL;

    DO $$
    BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ck_prop_salida_destino') THEN
        ALTER TABLE prop_salida ADD CONSTRAINT ck_prop_salida_destino
          CHECK (destino IS NULL OR destino IN ('equipo', 'campamento'));
      END IF;
    END $$;

    -- Los insumos "kit" de las tareas del plan ya no se usan
    DROP TABLE IF EXISTS prop_plan_tarea_kit;

    -- Mantenimiento: ya no se registra la mano de obra ni el servicio externo
    ALTER TABLE prop_mantenimiento DROP COLUMN IF EXISTS costo_mano_obra;

    -- Solicitudes de mantenimiento: las pide el encargado de la propiedad y las resuelve Contabilidad
    CREATE TABLE IF NOT EXISTS prop_solicitud_mant (
      id                    BIGSERIAL PRIMARY KEY,
      numero                VARCHAR(12)   GENERATED ALWAYS AS ('SM-' || LPAD(id::text, 4, '0')) STORED,
      equipo_id             BIGINT        NOT NULL REFERENCES prop_equipo(id),
      lugar_id              BIGINT        NOT NULL REFERENCES lugar(id),
      solicitante_id        BIGINT        NOT NULL REFERENCES usuario(id),
      fecha                 DATE          NOT NULL DEFAULT CURRENT_DATE,
      tipo                  VARCHAR(10)   NOT NULL CHECK (tipo IN ('preventivo', 'correctivo')),
      urgencia              VARCHAR(8)    NOT NULL DEFAULT 'normal' CHECK (urgencia IN ('normal', 'urgente')),
      lectura               NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (lectura >= 0),
      descripcion           VARCHAR(1000) NOT NULL CHECK (btrim(descripcion) <> ''),
      taller_id             BIGINT        REFERENCES taller(id),
      monto_estimado        NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (monto_estimado >= 0),
      monto_aprobado        NUMERIC(14,2) CHECK (monto_aprobado IS NULL OR monto_aprobado >= 0),
      estado                VARCHAR(10)   NOT NULL DEFAULT 'enviada' CHECK (estado IN ('enviada', 'observada', 'aprobada', 'rechazada', 'ejecutada', 'cancelada')),
      revisado_por          BIGINT        REFERENCES usuario(id),
      revisado_en           TIMESTAMPTZ,
      motivo                VARCHAR(500),
      sin_aprobacion_previa BOOLEAN       NOT NULL DEFAULT FALSE,
      mantenimiento_id      BIGINT        REFERENCES prop_mantenimiento(id) ON DELETE SET NULL,
      created_at            TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
      CONSTRAINT ck_prop_sol_motivo CHECK (estado NOT IN ('observada', 'rechazada') OR btrim(COALESCE(motivo, '')) <> '')
    );
    CREATE INDEX IF NOT EXISTS idx_prop_sol_lugar ON prop_solicitud_mant (lugar_id, estado);
    CREATE INDEX IF NOT EXISTS idx_prop_sol_equipo ON prop_solicitud_mant (equipo_id);
    CREATE INDEX IF NOT EXISTS idx_prop_sol_solicitante ON prop_solicitud_mant (solicitante_id);
    CREATE INDEX IF NOT EXISTS idx_prop_sol_taller ON prop_solicitud_mant (taller_id) WHERE taller_id IS NOT NULL;
    CREATE INDEX IF NOT EXISTS idx_prop_sol_revisado_por ON prop_solicitud_mant (revisado_por) WHERE revisado_por IS NOT NULL;
    CREATE INDEX IF NOT EXISTS idx_prop_sol_mantenimiento ON prop_solicitud_mant (mantenimiento_id) WHERE mantenimiento_id IS NOT NULL;

    CREATE TABLE IF NOT EXISTS prop_solicitud_mant_tarea (
      solicitud_id BIGINT NOT NULL REFERENCES prop_solicitud_mant(id) ON DELETE CASCADE,
      tarea_id     BIGINT NOT NULL REFERENCES prop_plan_tarea(id),
      PRIMARY KEY (solicitud_id, tarea_id)
    );
    CREATE INDEX IF NOT EXISTS idx_prop_sol_tarea_tarea ON prop_solicitud_mant_tarea (tarea_id);

    CREATE TABLE IF NOT EXISTS prop_solicitud_mant_evento (
      id           BIGSERIAL PRIMARY KEY,
      solicitud_id BIGINT       NOT NULL REFERENCES prop_solicitud_mant(id) ON DELETE CASCADE,
      estado       VARCHAR(10)  NOT NULL,
      usuario_id   BIGINT       NOT NULL REFERENCES usuario(id),
      nota         VARCHAR(500),
      creado_en    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_prop_sol_evento_sol ON prop_solicitud_mant_evento (solicitud_id, id);
    CREATE INDEX IF NOT EXISTS idx_prop_sol_evento_usuario ON prop_solicitud_mant_evento (usuario_id);

    -- Solicitud de insumos: ya no existe
    ALTER TABLE prop_salida DROP COLUMN IF EXISTS pedido_id;
    DROP TABLE IF EXISTS prop_pedido_item;
    DROP TABLE IF EXISTS prop_pedido;

    -- Bitácora de la propiedad: de qué propiedad es cada movimiento y qué se hizo, en una frase
    ALTER TABLE bitacora_auditoria ADD COLUMN IF NOT EXISTS lugar_id BIGINT;
    ALTER TABLE bitacora_auditoria ADD COLUMN IF NOT EXISTS detalle  VARCHAR(240);
    CREATE INDEX IF NOT EXISTS idx_bitacora_lugar_fecha ON bitacora_auditoria (lugar_id, fecha DESC) WHERE lugar_id IS NOT NULL;

    -- El operador de la bitácora y de las cargas pasa de personal a prop_persona
    DO $$
    BEGIN
      IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'prop_bitacora_equipo_operador_id_fkey' AND confrelid = 'personal'::regclass) THEN
        INSERT INTO prop_persona (tipo, nombre, ci, lugar_id)
        SELECT 'operador', pe.nombre, COALESCE(NULLIF(btrim(pe.ci), ''), 'SIN-CI-' || pe.id), u.lugar_id
          FROM (SELECT o.operador_id, MIN(q.lugar_id) AS lugar_id
                  FROM (SELECT operador_id, equipo_id FROM prop_bitacora_equipo WHERE operador_id IS NOT NULL
                        UNION ALL
                        SELECT operador_id, equipo_id FROM prop_carga_combustible WHERE operador_id IS NOT NULL) o
                  JOIN prop_equipo q ON q.id = o.equipo_id
                 GROUP BY o.operador_id) u
          JOIN personal pe ON pe.id = u.operador_id
        ON CONFLICT (upper(btrim(ci))) DO NOTHING;

        UPDATE prop_bitacora_equipo b SET operador_id = pp.id
          FROM personal pe JOIN prop_persona pp ON upper(btrim(pp.ci)) = upper(btrim(COALESCE(NULLIF(btrim(pe.ci), ''), 'SIN-CI-' || pe.id)))
         WHERE pe.id = b.operador_id;
        UPDATE prop_carga_combustible c SET operador_id = pp.id
          FROM personal pe JOIN prop_persona pp ON upper(btrim(pp.ci)) = upper(btrim(COALESCE(NULLIF(btrim(pe.ci), ''), 'SIN-CI-' || pe.id)))
         WHERE pe.id = c.operador_id;

        ALTER TABLE prop_bitacora_equipo DROP CONSTRAINT prop_bitacora_equipo_operador_id_fkey;
        ALTER TABLE prop_carga_combustible DROP CONSTRAINT IF EXISTS prop_carga_combustible_operador_id_fkey;
        ALTER TABLE prop_bitacora_equipo ADD CONSTRAINT prop_bitacora_equipo_operador_id_fkey FOREIGN KEY (operador_id) REFERENCES prop_persona(id);
        ALTER TABLE prop_carga_combustible ADD CONSTRAINT prop_carga_combustible_operador_id_fkey FOREIGN KEY (operador_id) REFERENCES prop_persona(id);
      END IF;
    END $$;
  `);

  // Permisos nuevos: los toman quienes ya tenían "Configurar Propiedades" (antes ese permiso daba la pantalla de personal)
  await client.query(`UPDATE modulo SET descripcion = 'Administrar las listas de valores y las campañas.' WHERE clave = 'prop_config'`);
  await client.query(`DELETE FROM modulo WHERE clave IN ('prop_pedidos', 'prop_pedidos_aprobar')`);
  await client.query(`UPDATE modulo SET descripcion = 'Crear ítems y depósitos; registrar entradas, salidas y traspasos.' WHERE clave = 'prop_inventario_registrar'`);
  // Ver la bitácora: por defecto solo el Administrador (se da a otros roles desde la matriz)
  const bit = await client.query(
    `INSERT INTO modulo (clave, nombre, descripcion, ruta, grupo, orden)
     VALUES ('prop_bitacora', 'Ver bitácora de propiedades', 'SENSIBLE · Ver quién registró, editó o anuló cada cosa en las propiedades, con lo que cambió y marcas de atención.', '/admin/propiedades/bitacora', 'Propiedades', 46)
     ON CONFLICT (clave) DO UPDATE SET nombre = EXCLUDED.nombre, descripcion = EXCLUDED.descripcion, ruta = EXCLUDED.ruta, grupo = EXCLUDED.grupo, orden = EXCLUDED.orden
     RETURNING (xmax = 0) AS nuevo`,
  );
  if (bit.rows[0].nuevo) {
    await client.query(
      `UPDATE rol_modulo rm SET acceso = TRUE
         FROM roles r, modulo m
        WHERE rm.rol_id = r.id AND rm.modulo_id = m.id AND m.clave = 'prop_bitacora' AND r.nombre = 'Administrador'`,
    );
  }
  // Aprobar solicitudes de mantenimiento: por defecto solo el Administrador (se da a Contabilidad desde la matriz)
  const apr = await client.query(
    `INSERT INTO modulo (clave, nombre, descripcion, ruta, grupo, orden)
     VALUES ('prop_solicitudes_aprobar', 'Aprobar solicitudes de mantenimiento', 'Revisar las solicitudes de mantenimiento de todas las propiedades: aprobar con el monto, observar o rechazar. Necesita el permiso de solicitudes.', '/admin/propiedades/solicitudes/bandeja', 'Propiedades', 49)
     ON CONFLICT (clave) DO UPDATE SET nombre = EXCLUDED.nombre, descripcion = EXCLUDED.descripcion, ruta = EXCLUDED.ruta, grupo = EXCLUDED.grupo, orden = EXCLUDED.orden
     RETURNING (xmax = 0) AS nuevo`,
  );
  if (apr.rows[0].nuevo) {
    await client.query(
      `UPDATE rol_modulo rm SET acceso = TRUE
         FROM roles r, modulo m
        WHERE rm.rol_id = r.id AND rm.modulo_id = m.id AND m.clave = 'prop_solicitudes_aprobar' AND r.nombre = 'Administrador'`,
    );
  }
  for (const [clave, nombre, descripcion, ruta, orden, origen = 'prop_config'] of PERMISOS_NUEVOS) {
    const { rows } = await client.query(
      `INSERT INTO modulo (clave, nombre, descripcion, ruta, grupo, orden) VALUES ($1, $2, $3, $4, 'Propiedades', $5)
       ON CONFLICT (clave) DO UPDATE SET nombre = EXCLUDED.nombre, descripcion = EXCLUDED.descripcion, ruta = EXCLUDED.ruta, grupo = EXCLUDED.grupo, orden = EXCLUDED.orden
       RETURNING id, (xmax = 0) AS nuevo`,
      [clave, nombre, descripcion, ruta, orden],
    );
    if (!rows[0].nuevo) continue;
    const id = rows[0].id;
    await client.query(
      `INSERT INTO rol_modulo (rol_id, modulo_id, acceso)
       SELECT rm.rol_id, $1, TRUE
         FROM rol_modulo rm JOIN modulo o ON o.id = rm.modulo_id AND o.clave = $2
        WHERE rm.acceso
       ON CONFLICT (rol_id, modulo_id) DO UPDATE SET acceso = TRUE`,
      [id, origen],
    );
    await client.query(
      `INSERT INTO usuario_modulo (usuario_id, modulo_id, acceso, updated_by)
       SELECT um.usuario_id, $1, um.acceso, um.updated_by
         FROM usuario_modulo um JOIN modulo o ON o.id = um.modulo_id AND o.clave = $2
       ON CONFLICT (usuario_id, modulo_id) DO NOTHING`,
      [id, origen],
    );
  }

}

async function down(client) {
  await client.query(`SELECT set_config('search_path', 'propiedades, public', true)`);
  await client.query(`
    CREATE TABLE IF NOT EXISTS prop_pedido (
      id              BIGSERIAL PRIMARY KEY,
      numero          VARCHAR(12) GENERATED ALWAYS AS ('PI-' || LPAD(id::text, 4, '0')) STORED,
      lugar_id        BIGINT      NOT NULL REFERENCES lugar(id),
      solicitante_id  BIGINT      NOT NULL REFERENCES personal(id),
      fecha           DATE        NOT NULL DEFAULT CURRENT_DATE,
      fecha_necesaria DATE        NOT NULL,
      estado          VARCHAR(10) NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'aprobada', 'rechazada', 'atendida', 'cancelada')),
      labor           VARCHAR(80),
      equipo_id       BIGINT      REFERENCES prop_equipo(id),
      lote_id         BIGINT      REFERENCES lote(id),
      nota            TEXT,
      motivo_rechazo  TEXT,
      registrado_por  BIGINT      NOT NULL REFERENCES usuario(id),
      created_at      TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT ck_prop_pedido_rechazo CHECK (estado <> 'rechazada' OR motivo_rechazo IS NOT NULL)
    );
    CREATE INDEX IF NOT EXISTS idx_prop_pedido_lugar ON prop_pedido (lugar_id, estado);
    CREATE INDEX IF NOT EXISTS idx_prop_pedido_solicitante ON prop_pedido (solicitante_id);
    CREATE INDEX IF NOT EXISTS idx_prop_pedido_equipo ON prop_pedido (equipo_id);
    CREATE INDEX IF NOT EXISTS idx_prop_pedido_lote ON prop_pedido (lote_id);
    CREATE INDEX IF NOT EXISTS idx_prop_pedido_registrado_por ON prop_pedido (registrado_por);

    CREATE TABLE IF NOT EXISTS prop_pedido_item (
      id        BIGSERIAL PRIMARY KEY,
      pedido_id BIGINT        NOT NULL REFERENCES prop_pedido(id) ON DELETE CASCADE,
      item_id   BIGINT        NOT NULL REFERENCES prop_item(id),
      cantidad  NUMERIC(14,3) NOT NULL CHECK (cantidad > 0),
      detalle   VARCHAR(200),
      UNIQUE (pedido_id, item_id)
    );
    CREATE INDEX IF NOT EXISTS idx_prop_pedido_item_item ON prop_pedido_item (item_id);

    ALTER TABLE prop_salida ADD COLUMN IF NOT EXISTS pedido_id BIGINT REFERENCES prop_pedido(id);
    CREATE INDEX IF NOT EXISTS idx_prop_salida_pedido ON prop_salida (pedido_id);
  `);
  for (const [clave, nombre, descripcion, orden] of [
    ['prop_pedidos', 'Ver y pedir insumos', 'Ver las solicitudes de insumos y crear las propias.', 33],
    ['prop_pedidos_aprobar', 'Aprobar solicitudes', 'Aprobar o rechazar las solicitudes de insumos.', 34],
  ]) {
    await client.query(
      `INSERT INTO modulo (clave, nombre, descripcion, ruta, grupo, orden) VALUES ($1, $2, $3, '/admin/propiedades/pedidos', 'Propiedades', $4)
       ON CONFLICT (clave) DO NOTHING`,
      [clave, nombre, descripcion, orden],
    );
    await client.query(
      `UPDATE rol_modulo rm SET acceso = TRUE FROM roles r, modulo m
        WHERE rm.rol_id = r.id AND rm.modulo_id = m.id AND m.clave = $1 AND r.nombre = 'Administrador'`,
      [clave],
    );
  }
  await client.query(`UPDATE modulo SET descripcion = 'Crear ítems y depósitos; registrar entradas, salidas, traspasos, ajustes, conteos e incidentes; atender solicitudes.' WHERE clave = 'prop_inventario_registrar'`);
  await client.query(`
    CREATE TABLE IF NOT EXISTS prop_plan_tarea_kit (
      tarea_id BIGINT        NOT NULL REFERENCES prop_plan_tarea(id) ON DELETE CASCADE,
      item_id  BIGINT        NOT NULL REFERENCES prop_item(id),
      cantidad NUMERIC(14,3) NOT NULL CHECK (cantidad > 0),
      PRIMARY KEY (tarea_id, item_id)
    );
    CREATE INDEX IF NOT EXISTS idx_prop_plan_tarea_kit_item ON prop_plan_tarea_kit (item_id);

    ALTER TABLE prop_mantenimiento ADD COLUMN IF NOT EXISTS costo_mano_obra NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (costo_mano_obra >= 0);

    DROP INDEX IF EXISTS idx_bitacora_lugar_fecha;
    ALTER TABLE bitacora_auditoria DROP COLUMN IF EXISTS detalle, DROP COLUMN IF EXISTS lugar_id;
  `);
  await client.query(`
    DROP TABLE IF EXISTS prop_solicitud_mant_evento;
    DROP TABLE IF EXISTS prop_solicitud_mant_tarea;
    DROP TABLE IF EXISTS prop_solicitud_mant;
  `);
  await client.query(`DELETE FROM modulo WHERE clave IN ('prop_personal', 'prop_encargados', 'prop_bitacora', 'prop_control_stock', 'prop_reportes', 'prop_solicitudes', 'prop_solicitudes_aprobar')`);
  await client.query(`UPDATE modulo SET descripcion = 'Administrar las listas de valores y el personal designado en cada propiedad.' WHERE clave = 'prop_config'`);
  await client.query(`
    DO $$
    BEGIN
      IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'prop_bitacora_equipo_operador_id_fkey' AND confrelid = to_regclass('prop_persona')) THEN
        ALTER TABLE prop_bitacora_equipo DROP CONSTRAINT prop_bitacora_equipo_operador_id_fkey;
        ALTER TABLE prop_carga_combustible DROP CONSTRAINT IF EXISTS prop_carga_combustible_operador_id_fkey;
        UPDATE prop_bitacora_equipo SET operador_id = NULL;
        UPDATE prop_carga_combustible SET operador_id = NULL;
        ALTER TABLE prop_bitacora_equipo ADD CONSTRAINT prop_bitacora_equipo_operador_id_fkey FOREIGN KEY (operador_id) REFERENCES personal(id);
        ALTER TABLE prop_carga_combustible ADD CONSTRAINT prop_carga_combustible_operador_id_fkey FOREIGN KEY (operador_id) REFERENCES personal(id);
      END IF;
    END $$;
    ALTER TABLE prop_equipo DROP COLUMN IF EXISTS nro_motor;
    ALTER TABLE prop_salida DROP COLUMN IF EXISTS persona_id;
    DROP TABLE IF EXISTS prop_persona;
    ALTER TABLE prop_salida DROP CONSTRAINT IF EXISTS ck_prop_salida_destino;
    ALTER TABLE prop_salida DROP COLUMN IF EXISTS nota, DROP COLUMN IF EXISTS destino, DROP COLUMN IF EXISTS entregado_a;
  `);
  // Las tablas vuelven a public (como las dejó la 020) y el schema se borra
  await client.query(`SELECT set_config('search_path', 'public', true)`);
  await client.query(mover('propiedades', 'public', '%'));
  await client.query(`DO $$ BEGIN EXECUTE format('ALTER DATABASE %I RESET search_path', current_database()); END $$`);
  await client.query(`DROP SCHEMA IF EXISTS propiedades`);
}

return { up, down };
})();

const PARTES = [
  { nombre: '020_propiedades', ...P020 },
  { nombre: '022_propiedades_codigo_equipo', ...P022 },
  { nombre: '024_propiedades', ...P024prop },
];

export async function up(client) {
  for (const parte of PARTES) await parte.up(client);
}

export async function down(client) {
  for (const parte of [...PARTES].reverse()) await parte.down(client);
}
