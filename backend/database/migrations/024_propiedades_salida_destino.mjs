/**
 * 024 · Propiedades: a quién y para qué sale una salida
 *
 * - `entregado_a`: nombre escrito a mano de quien recibe (antes se elegía una persona de la lista; `responsable_id` se conserva).
 * - `destino`: 'equipo' (con su equipo) o 'campamento' (con una nota). Las salidas que ya tenían equipo quedan como 'equipo'.
 * - `nota`: texto libre, se usa cuando el destino es el campamento.
 * - `prop_persona`: personal de la propiedad (jornaleros y operadores, de una propiedad) y personas externas (sin propiedad), con nombre y CI.
 *   No tienen usuario ni ficha de Personal. `prop_salida.persona_id` enlaza la salida con esa persona cuando se eligió de la lista.
 * - `prop_equipo.nro_motor`: número de motor del equipo. Los equipos que ya estaban habilitados lo toman de Activos (`motorizados.motor`) si lo tenían.
 *
 * - `prop_bitacora_equipo.operador_id` y `prop_carga_combustible.operador_id`: ahora apuntan a `prop_persona` (operadores de la propiedad) y ya no a `personal`.
 *   Lo que ya estaba registrado se traspasa: cada persona de `personal` usada como operador pasa a ser un operador de la propiedad del equipo (mismo nombre y CI; sin CI se usa 'SIN-CI-<id>').
 *
 * - `generar_codigo_activo`: ignora los códigos del lugar que no terminan en número (por ejemplo, equipos con código escrito a mano) y ya no falla con ellos.
 * - `usuario.sesion_valida_desde`: cuando un administrador cambia la clave de un usuario, los tokens emitidos antes de esa hora dejan de valer.
 *
 * - Permisos nuevos de Propiedades: `prop_personal` (llevar el personal: jornaleros, operadores y externos) y `prop_encargados` (registrar encargados de la propiedad).
 *   Los roles y usuarios que ya tenían `prop_config` reciben ambos, así nadie pierde la pantalla "Personal por propiedad".
 *
 * - Bitácora de la propiedad: `bitacora_auditoria` guarda ahora la propiedad (`lugar_id`) y una frase legible (`detalle`) de cada movimiento, y el permiso `prop_bitacora`
 *   ("Ver bitácora de propiedades", por defecto solo el Administrador). La tabla ya impedía editar o borrar sus filas.
 *
 * - Permiso nuevo `prop_control_stock` ("Control de stock": contar, ajustar y registrar daños o pérdidas). Antes lo daba `prop_inventario_registrar`;
 *   los roles y usuarios que tenían ese permiso lo reciben, así nadie pierde la pantalla.
 * - Permiso nuevo `prop_reportes` ("Ver reportes": reportes de Propiedades por fechas, con Excel y PDF; sin tablas nuevas). Lo reciben los roles y usuarios que tenían `prop_costos`.
 * - Se elimina "Solicitud de insumos": tablas `prop_pedido` y `prop_pedido_item`, columna `prop_salida.pedido_id` y permisos `prop_pedidos` y `prop_pedidos_aprobar`.
 *   Lo que había en esas tablas se pierde. Al bajar se vuelven a crear vacías (los permisos quedan solo para el Administrador).
 * - Se quita `prop_plan_tarea_kit` (insumos que se cargaban solos al marcar una tarea): ya no se usa. Al bajar se vuelve a crear vacía.
 * - Se quita `prop_mantenimiento.costo_mano_obra` (mano de obra / servicio externo): ya no se registra. Al bajar vuelve la columna en 0.
 *
 * - Solicitudes de mantenimiento (el encargado pide, Contabilidad aprueba): `prop_solicitud_mant` (código SM-0001, equipo, propiedad, solicitante, tipo, urgencia,
 *   monto estimado y aprobado, estado, quién revisó y el motivo), `prop_solicitud_mant_tarea` (tareas del plan que incluye) y `prop_solicitud_mant_evento`
 *   (quién cambió el estado y cuándo, para la línea de tiempo). Permiso nuevo `prop_solicitudes` ("Solicitudes de mantenimiento"): lo reciben los roles y usuarios
 *   que tenían `prop_equipos_registrar`. Al bajar se borran las tablas.
 * - Permiso nuevo `prop_solicitudes_aprobar` ("Aprobar solicitudes de mantenimiento", para Contabilidad: ve las solicitudes de todas las propiedades y las aprueba,
 *   observa o rechaza). Por defecto solo el Administrador; se da a otros roles desde la matriz.
 *
 * - Schema `propiedades`: todas las tablas `prop_*` y la vista `prop_stock` pasan de `public` al schema `propiedades` (mismo nombre, mismos datos; en producción estaban vacías).
 *   La base queda con `search_path = public, propiedades` (ALTER DATABASE), así el código las encuentra sin cambiar las consultas. Aplica a conexiones nuevas:
 *   hay que reiniciar el backend después de migrar. Las migraciones siguientes de Propiedades deben empezar con
 *   `SELECT set_config('search_path', 'propiedades, public', true)` para crear lo nuevo en ese schema. Al bajar vuelven a `public` y se borra el schema.
 *
 * - Módulo nuevo Recepción (schema `recepcion`, tablas `rec_`; `search_path = public, propiedades, recepcion`):
 *   · `rec_contacto`: directorio de contactos (proveedor, cliente, institución, otro), independiente de `proveedor` y `cliente`. Permisos `rec_contactos` y `rec_contactos_registrar`.
 *   · `rec_documento` (+ `rec_documento_adjunto`): documentos enviados (ubicación y a quién va) y recibidos (quién lo mandó, quién lo recibió y para quién es); solo registro (se ven, no se anulan ni se editan), con PDF o fotos.
 *   · Inventario de oficina, sin costos y con un solo almacén: `rec_item` (código MO-0001), `rec_entrada`/`rec_salida` (EN-/SA-, con sus `_item`, anulables) y la vista `rec_stock`.
 *   · `personal` recibe la ficha completa (todas opcionales): fecha de nacimiento, celular personal y corporativo, contacto de emergencia, vencimiento de la licencia y el PDF privado
 *     del carnet y de la licencia (`carnet_pdf_id`, `licencia_pdf_id`: guardan el id de Cloudinary, nunca una dirección pública). Permisos `rec_personal`, `rec_personal_editar`
 *     y `rec_personal_documentos` (sensible: ver y subir los PDF); más `rec_documentos`, `rec_inventario` (cada uno con su `_registrar`) y `rec_reportes`. Todos nacen solo para el Administrador. Al bajar se quitan las columnas y el schema.
 *
 * - Ajustes de Activos: `activo.fecha_adquision` y `activo.costo_adquision` pasan a llamarse `fecha_adquisicion` y `costo_adquisicion` (era un error de ortografía; la API sigue
 *   entregando los nombres de antes). `activo.tipo_activo` recibe el CHECK `ck_activo_tipo_activo` con los 15 tipos que usa el sistema, pero solo si todos los activos que ya existen
 *   lo cumplen (si alguno no, se avisa con un NOTICE y no se agrega). Al bajar se quita el CHECK y se devuelven los nombres.
 *
 * Idempotente. Al bajar, el operador de las bitácoras y cargas queda vacío (no se puede volver a `personal`).
 */

const TIPOS_ACTIVO = [
  'EDIFICACION', 'ELECTRODOMESTICO', 'EQUIPO_CAMPO', 'HERRAMIENTA', 'MUEBLES_OFICINA', 'MUEBLES_HOGAR', 'UTENSILIO_EQUIPAMIENTO', 'EQUIPO_TECNOLOGICO',
  'CELULAR', 'VEHICULO', 'MAQUINARIA', 'TERRENO', 'CONTENEDOR', 'EQUIPAMIENTO_ESTACION_SERVICIO', 'EQUIPAMIENTO_VEHICULO',
];

const renombrarColumnaActivo = (desde, hacia) => `
  DO $$
  BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'activo' AND column_name = '${desde}')
       AND NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'activo' AND column_name = '${hacia}') THEN
      ALTER TABLE public.activo RENAME COLUMN ${desde} TO ${hacia};
    END IF;
  END $$;
`;

async function ajustesActivo(client) {
  await client.query(renombrarColumnaActivo('fecha_adquision', 'fecha_adquisicion'));
  await client.query(renombrarColumnaActivo('costo_adquision', 'costo_adquisicion'));
  const lista = TIPOS_ACTIVO.map((t) => `'${t}'`).join(', ');
  await client.query(`
    DO $$
    BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ck_activo_tipo_activo' AND conrelid = 'public.activo'::regclass) THEN
        IF EXISTS (SELECT 1 FROM public.activo WHERE tipo_activo NOT IN (${lista})) THEN
          RAISE NOTICE 'ck_activo_tipo_activo no se agregó: hay activos con un tipo fuera de la lista';
        ELSE
          ALTER TABLE public.activo ADD CONSTRAINT ck_activo_tipo_activo CHECK (tipo_activo IN (${lista}));
        END IF;
      END IF;
    END $$;
  `);
}

async function sesionesRevocables(client) {
  await client.query(`ALTER TABLE public.usuario ADD COLUMN IF NOT EXISTS sesion_valida_desde TIMESTAMPTZ`);
}

const CODIGO_ACTIVO_ORIGINAL = `
CREATE OR REPLACE FUNCTION public.generar_codigo_activo(p_lugar_id bigint) RETURNS character varying
    LANGUAGE plpgsql
    AS $$
    DECLARE
      v_inicial        VARCHAR(10);
      v_ultimo_numero  INTEGER;
    BEGIN
      SELECT inicial INTO v_inicial FROM lugar WHERE id = p_lugar_id;

      IF v_inicial IS NULL THEN
        RAISE EXCEPTION 'Lugar no encontrado con ID: %', p_lugar_id;
      END IF;

      SELECT COALESCE(MAX(CAST(SUBSTRING(codigo FROM LENGTH(v_inicial) + 2) AS INTEGER)), 0)
        INTO v_ultimo_numero
        FROM activo
       WHERE codigo LIKE v_inicial || '-%';

      RETURN v_inicial || '-' || LPAD((v_ultimo_numero + 1)::TEXT, 5, '0');
    END;
    $$;
`;

const CODIGO_ACTIVO_TOLERANTE = CODIGO_ACTIVO_ORIGINAL.replace(
  "WHERE codigo LIKE v_inicial || '-%';",
  () => "WHERE codigo LIKE v_inicial || '-%'\n         AND SUBSTRING(codigo FROM LENGTH(v_inicial) + 2) ~ '^[0-9]{1,9}$';",
);

async function sesionesRevocablesBajar(client) {
  await client.query(`ALTER TABLE public.usuario DROP COLUMN IF EXISTS sesion_valida_desde`);
}

async function ajustesActivoBajar(client) {
  await client.query(`ALTER TABLE public.activo DROP CONSTRAINT IF EXISTS ck_activo_tipo_activo`);
  await client.query(renombrarColumnaActivo('fecha_adquisicion', 'fecha_adquision'));
  await client.query(renombrarColumnaActivo('costo_adquisicion', 'costo_adquision'));
}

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

export async function up(client) {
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

  await recepcion(client);
  await ajustesActivo(client);
  await sesionesRevocables(client);
  await client.query(CODIGO_ACTIVO_TOLERANTE);
}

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

async function recepcion(client) {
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

export async function down(client) {
  await sesionesRevocablesBajar(client);
  await client.query(CODIGO_ACTIVO_ORIGINAL);
  await ajustesActivoBajar(client);
  // Recepción primero: permisos, columnas nuevas de personal y el schema completo
  await client.query(`DELETE FROM modulo WHERE clave LIKE 'rec\\_%'`);
  await client.query(`
    ALTER TABLE public.personal
      DROP COLUMN IF EXISTS fecha_nacimiento, DROP COLUMN IF EXISTS celular_personal, DROP COLUMN IF EXISTS celular_corporativo,
      DROP COLUMN IF EXISTS emergencia_nombre, DROP COLUMN IF EXISTS emergencia_telefono, DROP COLUMN IF EXISTS licencia_vence,
      DROP COLUMN IF EXISTS carnet_pdf_id, DROP COLUMN IF EXISTS licencia_pdf_id;
  `);
  await client.query(`DROP SCHEMA IF EXISTS recepcion CASCADE`);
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
