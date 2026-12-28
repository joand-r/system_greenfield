/**
 * 005 · Vehículos: control vehicular
 *
 * Reúne la antigua 016_control_vehicular y las observaciones al devolver un préstamo de camioneta. Idempotente.
 */

const P016 = (() => {
/**
 * 016 · Control Vehicular
 *
 * Unión de las migraciones del módulo (antes sueltas: 016_control_vehicular, 018_control_vehicular, 022_alertas_km_confiables,
 * 023_alertas_aceite_con_rutinario, 024_trabajos_extra_mantenimiento y 026_servicio_menor).
 *   · Base del control vehicular: entregas de carga inicial, origen de las solicitudes, una solicitud en trámite por vehículo,
 *     detalle del taller, acta firmada y limpieza del traspaso.
 *   · Columnas, permisos por acción y agrupación en la matriz.
 *   · Alertas por kilometraje confiables (y el rutinario cuenta como cambio de aceite).
 *   · Trabajos extra al validar un mantenimiento (`mantenimiento_detalle.es_extra`).
 *   · Servicio menor (`solicitud_mantenimiento.es_menor`): sin aprobación, hoja ni agenda.
 *
 * Cada parte conserva su texto original y se ejecuta en orden dentro de una sola transacción;
 * `down` las revierte en orden inverso. Idempotente.
 */

const PARTES = [
  // ── 016_control_vehicular ──
  (() => {
/**
 * 016 · Control Vehicular
 *
 * Une las antiguas 017_asignacion_inicial, 024_solicitud_origen, 025_mantenimiento_detalle_url,
 * 026_solicitud_una_por_vehiculo y 027_entrega_acta_firmada_revision_detalle, y limpia lo que ya no se usa.
 *
 *   · Asignación inicial: la entrega puede ser de origen CARGA_INICIAL (sin acta): no exige C.I., cargo, zona ni capacidad de carga.
 *   · Solicitudes de mantenimiento: `origen` (COMERCIAL o ENCARGADO), `creada_por` y `colaborador_nombre`.
 *   · Una solicitud en trámite por VEHÍCULO (índice único parcial), sin importar quién la registre.
 *   · `actividad_mantenimiento.detalle_url`: foto o PDF del detalle que entrega el taller (opcional).
 *   · `actividad_entrega.acta_firmada_url` y `actividad_revision.detalle`.
 *   · Limpieza: el traspaso ya no se usa (el servicio lo rechaza), así que se elimina la tabla `actividad_traspaso` SOLO si está
 *     vacía; la vista `v_actividades_vehiculares` y los dos disparadores que la mencionaban se redefinen sin ella.
 *     (El valor 'TRASPASO' del tipo de actividad se conserva: un enum no puede quitar valores.)
 *   · Índice nuevo en `solicitud_mantenimiento (creada_por)`, que es llave foránea y no tenía.
 *
 * Idempotente.
 */

async function up(client) {
  // ── Asignación inicial (sin acta) ──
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

    ALTER TABLE actividad_entrega  ADD COLUMN IF NOT EXISTS acta_firmada_url VARCHAR(500);
    ALTER TABLE actividad_revision ADD COLUMN IF NOT EXISTS detalle TEXT;
  `);

  // ── Solicitudes de mantenimiento: origen y una en trámite por vehículo ──
  await client.query(`
    ALTER TABLE solicitud_mantenimiento
      ADD COLUMN IF NOT EXISTS origen             VARCHAR(10) NOT NULL DEFAULT 'COMERCIAL',
      ADD COLUMN IF NOT EXISTS creada_por         BIGINT REFERENCES usuario(id) ON DELETE SET NULL,
      ADD COLUMN IF NOT EXISTS colaborador_nombre VARCHAR(255);

    DO $$
    BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ck_solicitud_origen') THEN
        ALTER TABLE solicitud_mantenimiento ADD CONSTRAINT ck_solicitud_origen CHECK (origen IN ('COMERCIAL', 'ENCARGADO'));
      END IF;
    END $$;

    -- Las que ya existen las pidió el comercial: quedan como su propia creadora
    UPDATE solicitud_mantenimiento SET creada_por = comercial_id WHERE creada_por IS NULL;

    CREATE INDEX IF NOT EXISTS idx_solicitud_creada_por ON solicitud_mantenimiento (creada_por);

    DO $$
    DECLARE dup TEXT;
    BEGIN
      SELECT string_agg(DISTINCT mo.placa, ', ') INTO dup
        FROM solicitud_mantenimiento s JOIN motorizados mo ON mo.activo_id = s.activo_id
       WHERE s.estado IN ('PENDIENTE', 'FIRMADA', 'RESERVADA')
         AND s.activo_id IN (
           SELECT activo_id FROM solicitud_mantenimiento
            WHERE estado IN ('PENDIENTE', 'FIRMADA', 'RESERVADA') GROUP BY activo_id HAVING COUNT(*) > 1
         );
      IF dup IS NOT NULL THEN
        RAISE EXCEPTION 'Hay más de una solicitud en trámite para el mismo vehículo (%). Cancela o completa las repetidas y vuelve a correr la migración.', dup;
      END IF;
    END $$;

    DROP INDEX IF EXISTS uq_solicitud_abierta_por_comercial;
    CREATE UNIQUE INDEX IF NOT EXISTS uq_solicitud_abierta_por_vehiculo ON solicitud_mantenimiento (activo_id)
      WHERE estado IN ('PENDIENTE', 'FIRMADA', 'RESERVADA');
  `);

  // ── Detalle del mantenimiento ──
  await client.query(`ALTER TABLE actividad_mantenimiento ADD COLUMN IF NOT EXISTS detalle_url VARCHAR(500);`);

  // ── Limpieza: traspaso ──
  const { rows } = await client.query(`SELECT to_regclass('public.actividad_traspaso') IS NOT NULL AS existe`);
  const existe = rows[0].existe;
  let filas = 0;
  let actividades = 0;
  if (existe) {
    // La tabla se nombra aquí (y no en la consulta de arriba) porque solo existe en este caso
    filas = Number((await client.query(`SELECT COUNT(*) AS n FROM actividad_traspaso`)).rows[0].n);
    actividades = Number((await client.query(`SELECT COUNT(*) AS n FROM actividad_vehicular WHERE tipo::text = 'TRASPASO'`)).rows[0].n);
  }

  if (existe && (filas > 0 || actividades > 0)) {
    console.log(`   ⚠️  Se conserva actividad_traspaso: tiene ${filas} fila(s) y hay ${actividades} actividad(es) de tipo TRASPASO.`);
  } else if (existe) {
    await client.query(`
      CREATE OR REPLACE FUNCTION trg_sin_cruce_actividad() RETURNS trigger LANGUAGE plpgsql AS $fn$
      DECLARE
        v_activo BIGINT;
        v_estado EstadoActividadVehicular;
        v_rango  TSRANGE;
        v_choca  VARCHAR;
        v_nuevo  TEXT := CASE TG_TABLE_NAME WHEN 'actividad_prestamo' THEN 'PRESTAMO' ELSE 'MANTENIMIENTO' END;
      BEGIN
        SELECT activo_id, estado INTO v_activo, v_estado FROM actividad_vehicular WHERE id = NEW.actividad_id;
        IF v_estado = 'ANULADA' THEN RETURN NEW; END IF;

        v_rango := fn_rango_actividad(NEW.fecha_inicio, NEW.hora_inicio, NEW.fecha_fin, NEW.hora_fin);

        SELECT a.codigo INTO v_choca
          FROM actividad_vehicular a
          LEFT JOIN actividad_prestamo      p ON p.actividad_id = a.id
          LEFT JOIN actividad_mantenimiento m ON m.actividad_id = a.id
         WHERE a.activo_id = v_activo
           AND a.id <> NEW.actividad_id
           AND a.estado <> 'ANULADA'
           AND a.tipo IN ('PRESTAMO', 'MANTENIMIENTO')
           -- Un préstamo y un mantenimiento sí pueden coincidir (la asignación continúa durante el taller)
           AND NOT ((v_nuevo = 'MANTENIMIENTO' AND a.tipo = 'PRESTAMO') OR (v_nuevo = 'PRESTAMO' AND a.tipo = 'MANTENIMIENTO'))
           AND COALESCE(p.fecha_inicio, m.fecha_inicio) IS NOT NULL
           AND fn_rango_actividad(
                 COALESCE(p.fecha_inicio, m.fecha_inicio),
                 COALESCE(p.hora_inicio,  m.hora_inicio),
                 COALESCE(p.fecha_fin,    m.fecha_fin),
                 COALESCE(p.hora_fin,     m.hora_fin)) && v_rango
         LIMIT 1;

        IF v_choca IS NOT NULL THEN
          RAISE EXCEPTION 'El vehículo ya tiene la actividad % en esas fechas (cierra o devuelve esa primero)', v_choca;
        END IF;
        RETURN NEW;
      END;
      $fn$;

      CREATE OR REPLACE FUNCTION trg_tipo_actividad_coincide() RETURNS trigger LANGUAGE plpgsql AS $fn$
      DECLARE v_esperado TEXT; v_real TEXT;
      BEGIN
        v_esperado := CASE TG_TABLE_NAME
          WHEN 'actividad_prestamo'  THEN 'PRESTAMO'
          WHEN 'actividad_revision'  THEN 'REVISION'
          WHEN 'actividad_siniestro' THEN 'SINIESTRO'
          WHEN 'actividad_entrega'   THEN 'ENTREGA'
          WHEN 'actividad_baja'      THEN 'BAJA'
          ELSE 'MANTENIMIENTO' END;
        SELECT tipo::TEXT INTO v_real FROM actividad_vehicular WHERE id = NEW.actividad_id;
        IF v_real IS DISTINCT FROM v_esperado THEN
          RAISE EXCEPTION 'La actividad % no es de tipo %', NEW.actividad_id, v_esperado;
        END IF;
        RETURN NEW;
      END;
      $fn$;

      DROP VIEW IF EXISTS v_actividades_vehiculares;
      DROP TABLE actividad_traspaso;

      -- Mismas columnas que antes (comercial_nuevo queda siempre vacía) para no tocar el código que la lee
      CREATE VIEW v_actividades_vehiculares AS
       SELECT av.id,
          av.codigo,
          av.tipo,
          av.estado,
          av.activo_id,
          mo.placa,
          a.nombre AS vehiculo,
          av.comercial_id,
          COALESCE(per.nombre, pe.nombre)::text AS comercial,
          av.kilometraje,
          av.motivo,
          COALESCE(p.fecha_inicio, r.fecha, m.fecha_inicio, s.fecha, en.fecha, ba.fecha, inc.fecha)::text AS fecha_inicio,
          to_char(COALESCE(p.hora_inicio, m.hora_inicio, s.hora, en.hora, ba.hora, inc.hora)::interval, 'HH24:MI'::text) AS hora_inicio,
          COALESCE(p.fecha_fin, m.fecha_fin, en.fecha_fin)::text AS fecha_fin,
          to_char(COALESCE(p.hora_fin, m.hora_fin, en.hora_fin)::interval, 'HH24:MI'::text) AS hora_fin,
          NULL::text AS comercial_nuevo,
          tl.nombre AS taller,
          m.validacion,
          (( SELECT count(*) AS count
                 FROM actividad_foto f
                WHERE f.actividad_id = av.id))::integer AS total_fotos,
          av.created_at,
          s.lugar,
          s.conductor_nombre AS conductor,
          av.personal_id,
          ba.entrega_id
         FROM actividad_vehicular av
           JOIN activo a ON a.id = av.activo_id
           LEFT JOIN motorizados mo ON mo.activo_id = av.activo_id
           LEFT JOIN usuario pe ON pe.id = av.comercial_id
           LEFT JOIN personal per ON per.id = av.personal_id
           LEFT JOIN actividad_prestamo p ON p.actividad_id = av.id
           LEFT JOIN actividad_revision r ON r.actividad_id = av.id
           LEFT JOIN actividad_mantenimiento m ON m.actividad_id = av.id
           LEFT JOIN taller tl ON tl.id = m.taller_id
           LEFT JOIN actividad_siniestro s ON s.actividad_id = av.id
           LEFT JOIN actividad_entrega en ON en.actividad_id = av.id
           LEFT JOIN actividad_baja ba ON ba.actividad_id = av.id
           LEFT JOIN actividad_incidencia inc ON inc.actividad_id = av.id;
    `);
  }
}

/**
 * Revierte lo agregado. La tabla `actividad_traspaso` NO se vuelve a crear (no tenía datos ni uso).
 */
async function down(client) {
  await client.query(`
    DROP INDEX IF EXISTS uq_solicitud_abierta_por_vehiculo;
    -- Para volver a "una por comercial" se cancelan las más nuevas de quien tenga varias en trámite
    UPDATE solicitud_mantenimiento s SET estado = 'CANCELADA'
     WHERE s.origen = 'COMERCIAL' AND s.estado IN ('PENDIENTE', 'FIRMADA', 'RESERVADA')
       AND s.id <> (SELECT MIN(x.id) FROM solicitud_mantenimiento x
                     WHERE x.comercial_id = s.comercial_id AND x.origen = 'COMERCIAL' AND x.estado IN ('PENDIENTE', 'FIRMADA', 'RESERVADA'));
    UPDATE solicitud_mantenimiento SET estado = 'CANCELADA' WHERE origen = 'ENCARGADO' AND estado IN ('PENDIENTE', 'FIRMADA', 'RESERVADA');
    CREATE UNIQUE INDEX IF NOT EXISTS uq_solicitud_abierta_por_comercial ON solicitud_mantenimiento (comercial_id)
      WHERE estado IN ('PENDIENTE', 'FIRMADA', 'RESERVADA');
    DROP INDEX IF EXISTS idx_solicitud_creada_por;
    ALTER TABLE solicitud_mantenimiento DROP CONSTRAINT IF EXISTS ck_solicitud_origen;
    ALTER TABLE solicitud_mantenimiento DROP COLUMN IF EXISTS colaborador_nombre, DROP COLUMN IF EXISTS creada_por, DROP COLUMN IF EXISTS origen;
    ALTER TABLE actividad_mantenimiento DROP COLUMN IF EXISTS detalle_url;
    ALTER TABLE actividad_revision DROP COLUMN IF EXISTS detalle;
    ALTER TABLE actividad_entrega  DROP COLUMN IF EXISTS acta_firmada_url;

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

  return { up, down };
  })(),

  // ── 018_control_vehicular ──
  (() => {
/**
 * 018 · Control Vehicular: columnas, permisos por acción y agrupación en la matriz
 *
 * Unión de las migraciones por módulo (antes sueltas: 018_control_vehicular_columnas, 019_control_vehicular_permisos, 020_permisos_por_modulo).
 * Cada parte conserva su texto original y se ejecuta en orden dentro de una sola transacción;
 * `down` las revierte en orden inverso. Idempotente.
 */

const PARTES = [
  // ── 018_control_vehicular_columnas ──
  (() => {
/**
 * 018 · Control Vehicular: columnas sin uso
 *
 *   · actividad_vehicular.comercial_id  Ya nada la escribe (la persona del vehículo se guarda en `personal_id`).
 *   · actividad_foto.descripcion        Ningún formulario la guarda.
 *
 * Cada columna se elimina SOLO si está vacía en todas las filas; si tiene datos se conserva y se avisa.
 * La vista `v_actividades_vehiculares` se redefine sin `comercial_id` (el nombre sale de `personal_id`).
 *
 * Idempotente.
 */

async function up(client) {
  const vacia = async (tabla, columna) => {
    const { rows: ex } = await client.query(
      `SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = $1 AND column_name = $2`,
      [tabla, columna],
    );
    if (!ex.length) return { existe: false, vacia: true };
    const { rows } = await client.query(`SELECT COUNT(${columna}) AS n FROM ${tabla}`);
    return { existe: true, vacia: Number(rows[0].n) === 0, filas: Number(rows[0].n) };
  };

  const comercial = await vacia('actividad_vehicular', 'comercial_id');
  const foto = await vacia('actividad_foto', 'descripcion');
  const conTraspaso = (await client.query(`SELECT to_regclass('public.actividad_traspaso') IS NOT NULL AS t`)).rows[0].t;

  await client.query(`DROP VIEW IF EXISTS v_actividades_vehiculares`);

  if (comercial.existe && comercial.vacia) await client.query(`ALTER TABLE actividad_vehicular DROP COLUMN comercial_id`);
  else if (comercial.existe) console.log(`   ⚠️  Se conserva actividad_vehicular.comercial_id: ${comercial.filas} fila(s) con dato.`);

  if (foto.existe && foto.vacia) await client.query(`ALTER TABLE actividad_foto DROP COLUMN descripcion`);
  else if (foto.existe) console.log(`   ⚠️  Se conserva actividad_foto.descripcion: ${foto.filas} fila(s) con dato.`);

  // Si algún traspaso impidió borrar su tabla (016), la vista lo sigue mostrando
  const t = conTraspaso;
  await client.query(`
    CREATE VIEW v_actividades_vehiculares AS
     SELECT av.id,
        av.codigo,
        av.tipo,
        av.estado,
        av.activo_id,
        mo.placa,
        a.nombre AS vehiculo,
        per.nombre::text AS comercial,
        av.kilometraje,
        av.motivo,
        COALESCE(p.fecha_inicio, ${t ? 't.fecha_inicio, ' : ''}r.fecha, m.fecha_inicio, s.fecha, en.fecha, ba.fecha, inc.fecha)::text AS fecha_inicio,
        to_char(COALESCE(p.hora_inicio, ${t ? 't.hora_inicio, ' : ''}m.hora_inicio, s.hora, en.hora, ba.hora, inc.hora)::interval, 'HH24:MI'::text) AS hora_inicio,
        COALESCE(p.fecha_fin, ${t ? 't.fecha_fin, ' : ''}m.fecha_fin, en.fecha_fin)::text AS fecha_fin,
        to_char(COALESCE(p.hora_fin, ${t ? 't.hora_fin, ' : ''}m.hora_fin, en.hora_fin)::interval, 'HH24:MI'::text) AS hora_fin,
        ${t ? 'pn.nombre::text' : 'NULL::text'} AS comercial_nuevo,
        tl.nombre AS taller,
        m.validacion,
        (( SELECT count(*) AS count
               FROM actividad_foto f
              WHERE f.actividad_id = av.id))::integer AS total_fotos,
        av.created_at,
        s.lugar,
        s.conductor_nombre AS conductor,
        av.personal_id,
        ba.entrega_id
       FROM actividad_vehicular av
         JOIN activo a ON a.id = av.activo_id
         LEFT JOIN motorizados mo ON mo.activo_id = av.activo_id
         LEFT JOIN personal per ON per.id = av.personal_id
         LEFT JOIN actividad_prestamo p ON p.actividad_id = av.id
         ${t ? 'LEFT JOIN actividad_traspaso t ON t.actividad_id = av.id\n         LEFT JOIN usuario pn ON pn.id = t.comercial_nuevo_id' : ''}
         LEFT JOIN actividad_revision r ON r.actividad_id = av.id
         LEFT JOIN actividad_mantenimiento m ON m.actividad_id = av.id
         LEFT JOIN taller tl ON tl.id = m.taller_id
         LEFT JOIN actividad_siniestro s ON s.actividad_id = av.id
         LEFT JOIN actividad_entrega en ON en.actividad_id = av.id
         LEFT JOIN actividad_baja ba ON ba.actividad_id = av.id
         LEFT JOIN actividad_incidencia inc ON inc.actividad_id = av.id;
  `);
}

async function down(client) {
  await client.query(`
    ALTER TABLE actividad_foto ADD COLUMN IF NOT EXISTS descripcion VARCHAR(150);
    ALTER TABLE actividad_vehicular ADD COLUMN IF NOT EXISTS comercial_id BIGINT REFERENCES usuario(id) ON DELETE SET NULL;
    CREATE INDEX IF NOT EXISTS idx_actvehic_comercial ON actividad_vehicular (comercial_id);
  `);
}

  return { up, down };
  })(),

  // ── 019_control_vehicular_permisos ──
  (() => {
/**
 * 019 · Control Vehicular: permisos por acción
 *
 * Antes un solo permiso (`vehiculos`) servía para todo. Ahora son cuatro, y los tres nuevos cuelgan del primero:
 *   · vehiculos            Ver            Lista, detalle, historial y reportes (es el permiso que ya existía).
 *   · vehiculos_registrar  Registrar      Entregas, préstamos, revisiones, mantenimientos, siniestros, incidencias,
 *                                         solicitudes del encargado, cierres y actas firmadas.
 *   · vehiculos_validar    Validar        Validar la factura del mantenimiento y aprobar, agendar o rechazar solicitudes.
 *   · vehiculos_anular     Anular         Anular actividades y dar de baja un vehículo.
 *
 * Nadie pierde acceso: al crearse cada permiso nuevo lo reciben los roles y usuarios que hoy tienen `vehiculos`
 * (y la misma excepción personal, si la tenían). Después se ajusta desde la matriz de permisos.
 * Idempotente: los accesos se copian solo cuando el permiso se crea.
 */

const GRUPO = 'Control Vehicular';

const NUEVOS = [
  ['vehiculos_registrar', 'Registrar actividades',
   'Registrar entregas, préstamos, revisiones, mantenimientos, siniestros e incidencias; cerrar actividades y subir actas firmadas.'],
  ['vehiculos_validar', 'Validar y aprobar',
   'Validar la factura de un mantenimiento y aprobar, agendar o rechazar las solicitudes de mantenimiento.'],
  ['vehiculos_anular', 'Anular y dar de baja',
   'Anular actividades registradas y dar de baja un vehículo (devolución y fin de la asignación).'],
];

async function up(client) {
  await client.query(
    `UPDATE modulo SET nombre = 'Ver Control Vehicular', grupo = $1,
                       descripcion = 'Ver la flota: vehículos, actividades, solicitudes, historial y reportes (sin registrar ni cambiar nada).'
      WHERE clave = 'vehiculos'`,
    [GRUPO],
  );

  const base = (await client.query(`SELECT ruta, grupo, orden FROM modulo WHERE clave = 'vehiculos'`)).rows[0];
  if (!base) throw new Error('Falta el permiso base "vehiculos"');

  for (const [clave, nombre, descripcion] of NUEVOS) {
    const { rows } = await client.query(
      `INSERT INTO modulo (clave, nombre, descripcion, ruta, grupo, orden) VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (clave) DO UPDATE SET nombre = EXCLUDED.nombre, descripcion = EXCLUDED.descripcion, grupo = EXCLUDED.grupo
       RETURNING id, (xmax = 0) AS nuevo`,
      [clave, nombre, descripcion, base.ruta, GRUPO, base.orden],
    );
    if (!rows[0].nuevo) continue;
    const id = rows[0].id;

    // Los roles que ya entraban a Control Vehicular conservan todo
    await client.query(
      `INSERT INTO rol_modulo (rol_id, modulo_id, acceso)
       SELECT rm.rol_id, $1, TRUE
         FROM rol_modulo rm JOIN modulo v ON v.id = rm.modulo_id AND v.clave = 'vehiculos'
        WHERE rm.acceso
       ON CONFLICT (rol_id, modulo_id) DO UPDATE SET acceso = TRUE`,
      [id],
    );
    // Los usuarios con una excepción propia sobre `vehiculos` (dar o quitar) la repiten en el permiso nuevo
    await client.query(
      `INSERT INTO usuario_modulo (usuario_id, modulo_id, acceso, updated_by)
       SELECT um.usuario_id, $1, um.acceso, um.updated_by
         FROM usuario_modulo um JOIN modulo v ON v.id = um.modulo_id AND v.clave = 'vehiculos'
       ON CONFLICT (usuario_id, modulo_id) DO NOTHING`,
      [id],
    );
  }
}

async function down(client) {
  await client.query(`
    DELETE FROM modulo WHERE clave IN ('vehiculos_registrar', 'vehiculos_validar', 'vehiculos_anular');
    UPDATE modulo SET nombre = 'Control Vehicular', grupo = 'General',
                      descripcion = 'Préstamos, traspasos, revisiones y mantenimientos de vehículos.'
     WHERE clave = 'vehiculos';
  `);
}

  return { up, down };
  })(),

  // ── 020_permisos_por_modulo ──
  (() => {
/**
 * 020 · Permisos agrupados por módulo en la matriz
 *
 * Todo lo de vehículos queda en el grupo "Vehículos": ver Control Vehicular (con sus acciones),
 * Información Vehicular y Mi Vehículo. "General" queda solo con el Panel.
 * Solo cambia cómo se muestran los permisos; nadie gana ni pierde acceso.
 */
const GRUPO = 'Vehículos';

// [clave, orden]: Control Vehicular y sus acciones, luego Información y Mi Vehículo
const ORDEN = [
  ['vehiculos', 2],
  ['vehiculos_registrar', 2],
  ['vehiculos_validar', 2],
  ['vehiculos_anular', 2],
  ['vehiculos_info', 2],
  ['mi_vehiculo', 12],
];

async function up(client) {
  for (const [clave, orden] of ORDEN) {
    await client.query(`UPDATE modulo SET grupo = $1, orden = $2 WHERE clave = $3`, [GRUPO, orden, clave]);
  }
}

async function down(client) {
  await client.query(`UPDATE modulo SET grupo = 'Control Vehicular' WHERE clave IN ('vehiculos', 'vehiculos_registrar', 'vehiculos_validar', 'vehiculos_anular')`);
  await client.query(`UPDATE modulo SET grupo = 'General' WHERE clave IN ('vehiculos_info', 'mi_vehiculo')`);
  await client.query(`UPDATE modulo SET orden = 13 WHERE clave = 'vehiculos_info'`);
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
  })(),

  // ── 022_alertas_km_confiables ──
  (() => {
/**
 * 022 · Alertas por kilometraje: que no salten por datos incompletos ni por kilómetros mal digitados
 *
 * Problema: el cambio de aceite salía en alerta en camionetas a las que se lo hicieron hace poco.
 * Causas (la vista `v_alertas_vehiculo` calculaba mal en dos casos):
 *
 *   1. Kilometraje actual = el MAYOR kilometraje de todos los registros. Un solo número mal digitado
 *      (por ejemplo 712.420 en vez de 71.242) dejaba "recorridos" enormes para siempre.
 *      Ahora se usa la ÚLTIMA lectura registrada (por fecha), igual que haría una persona.
 *   2. Base del conteo = el MAYOR kilometraje donde se hizo el servicio, y si el servicio nunca se
 *      registró se contaba desde el "primer registro" del vehículo. Ahora se cuenta desde el ÚLTIMO
 *      servicio hecho (por fecha) y, si el vehículo todavía no tiene ninguno registrado, NO se alerta
 *      (no se puede saber cuánto lleva).
 *
 * También se ignoran los registros con kilometraje 0 (dato vacío). La parte «REPETIDO» no cambia.
 * Solo cambia la vista: no se toca ningún dato. `down` deja la vista como estaba.
 */

const VISTA_NUEVA = `
SELECT v.id AS activo_id,
    'KM'::text AS tipo,
    tm.nombre AS servicio,
    r.cada_km,
    base.km AS km_base,
    lectura.km AS km_actual,
    (lectura.km - base.km) AS km_recorridos,
    NULL::bigint AS solicitud_id,
    NULL::text AS comercial,
    base.fecha AS fecha_base
   FROM v_vehiculos_control v
     CROSS JOIN regla_alerta_km r
     JOIN tipo_mantenimiento tm ON ((tm.id = r.tipo_mantenimiento_id))
     CROSS JOIN LATERAL ( SELECT av.kilometraje AS km,
            (m.fecha_inicio)::text AS fecha
           FROM ((actividad_vehicular av
             JOIN actividad_mantenimiento m ON ((m.actividad_id = av.id)))
             JOIN mantenimiento_detalle md ON ((md.mantenimiento_id = av.id)))
          WHERE ((av.activo_id = v.id) AND (av.estado = 'FINALIZADA'::estadoactividadvehicular) AND (md.tipo_mantenimiento_id = r.tipo_mantenimiento_id) AND (md.realizado IS NOT FALSE) AND (av.kilometraje > 0))
          ORDER BY m.fecha_inicio DESC, av.id DESC
         LIMIT 1) base
     CROSS JOIN LATERAL ( SELECT GREATEST(av.kilometraje, COALESCE(p.km_devolucion, 0)) AS km
           FROM (actividad_vehicular av
             LEFT JOIN actividad_prestamo p ON ((p.actividad_id = av.id)))
          WHERE ((av.activo_id = v.id) AND (av.estado <> 'ANULADA'::estadoactividadvehicular) AND (av.kilometraje > 0))
          ORDER BY av.created_at DESC, av.id DESC
         LIMIT 1) lectura
  WHERE (r.activo AND ((lectura.km - base.km) >= r.cada_km) AND (NOT (EXISTS ( SELECT 1
           FROM ((actividad_vehicular av
             JOIN actividad_mantenimiento m ON (((m.actividad_id = av.id) AND (m.fecha_fin IS NULL))))
             JOIN mantenimiento_detalle md ON ((md.mantenimiento_id = av.id)))
          WHERE ((av.activo_id = v.id) AND (av.estado = 'EN_CURSO'::estadoactividadvehicular) AND (md.tipo_mantenimiento_id = r.tipo_mantenimiento_id))))))
UNION ALL
 SELECT s.activo_id,
    'REPETIDO'::text AS tipo,
    tm.nombre AS servicio,
    NULL::integer AS cada_km,
    ult.kilometraje AS km_base,
    NULL::integer AS km_actual,
    NULL::integer AS km_recorridos,
    s.id AS solicitud_id,
    u.nombre AS comercial,
    ult.fecha AS fecha_base
   FROM (((((solicitud_mantenimiento s
     JOIN usuario u ON ((u.id = s.comercial_id)))
     JOIN solicitud_mantenimiento_detalle d ON ((d.solicitud_id = s.id)))
     JOIN tipo_mantenimiento tm ON ((tm.id = d.tipo_mantenimiento_id)))
     JOIN LATERAL ( SELECT av.id,
            av.kilometraje,
            (m.fecha_inicio)::text AS fecha
           FROM (actividad_vehicular av
             JOIN actividad_mantenimiento m ON ((m.actividad_id = av.id)))
          WHERE ((av.activo_id = s.activo_id) AND (av.estado <> 'ANULADA'::estadoactividadvehicular))
          ORDER BY m.fecha_inicio DESC, av.id DESC
         LIMIT 1) ult ON (true))
     JOIN mantenimiento_detalle md ON (((md.mantenimiento_id = ult.id) AND (md.tipo_mantenimiento_id = d.tipo_mantenimiento_id))))
  WHERE (s.estado = ANY (ARRAY['PENDIENTE'::estadosolicitudmantenimiento, 'FIRMADA'::estadosolicitudmantenimiento, 'RESERVADA'::estadosolicitudmantenimiento]))`;

const VISTA_ANTERIOR = `
SELECT v.id AS activo_id,
    'KM'::text AS tipo,
    tm.nombre AS servicio,
    r.cada_km,
    base.km AS km_base,
    v.kilometraje_actual AS km_actual,
    (v.kilometraje_actual - base.km) AS km_recorridos,
    NULL::bigint AS solicitud_id,
    NULL::text AS comercial,
    base.fecha AS fecha_base
   FROM v_vehiculos_control v
     CROSS JOIN regla_alerta_km r
     JOIN tipo_mantenimiento tm ON ((tm.id = r.tipo_mantenimiento_id))
     CROSS JOIN LATERAL ( SELECT COALESCE(( SELECT max(av.kilometraje) AS max
                   FROM (actividad_vehicular av
                     JOIN mantenimiento_detalle md ON ((md.mantenimiento_id = av.id)))
                  WHERE ((av.activo_id = v.id) AND (av.estado = 'FINALIZADA'::estadoactividadvehicular) AND (md.tipo_mantenimiento_id = r.tipo_mantenimiento_id) AND (md.realizado IS NOT FALSE))), ( SELECT min(av.kilometraje) AS min
                   FROM actividad_vehicular av
                  WHERE ((av.activo_id = v.id) AND (av.estado <> 'ANULADA'::estadoactividadvehicular))), 0) AS km,
            ( SELECT (max(m.fecha_inicio))::text AS max
                   FROM ((actividad_vehicular av
                     JOIN actividad_mantenimiento m ON ((m.actividad_id = av.id)))
                     JOIN mantenimiento_detalle md ON ((md.mantenimiento_id = av.id)))
                  WHERE ((av.activo_id = v.id) AND (av.estado = 'FINALIZADA'::estadoactividadvehicular) AND (md.tipo_mantenimiento_id = r.tipo_mantenimiento_id) AND (md.realizado IS NOT FALSE))) AS fecha) base
  WHERE (r.activo AND ((v.kilometraje_actual - base.km) >= r.cada_km) AND (NOT (EXISTS ( SELECT 1
           FROM ((actividad_vehicular av
             JOIN actividad_mantenimiento m ON (((m.actividad_id = av.id) AND (m.fecha_fin IS NULL))))
             JOIN mantenimiento_detalle md ON ((md.mantenimiento_id = av.id)))
          WHERE ((av.activo_id = v.id) AND (av.estado = 'EN_CURSO'::estadoactividadvehicular) AND (md.tipo_mantenimiento_id = r.tipo_mantenimiento_id))))))
UNION ALL
 SELECT s.activo_id,
    'REPETIDO'::text AS tipo,
    tm.nombre AS servicio,
    NULL::integer AS cada_km,
    ult.kilometraje AS km_base,
    NULL::integer AS km_actual,
    NULL::integer AS km_recorridos,
    s.id AS solicitud_id,
    u.nombre AS comercial,
    ult.fecha AS fecha_base
   FROM (((((solicitud_mantenimiento s
     JOIN usuario u ON ((u.id = s.comercial_id)))
     JOIN solicitud_mantenimiento_detalle d ON ((d.solicitud_id = s.id)))
     JOIN tipo_mantenimiento tm ON ((tm.id = d.tipo_mantenimiento_id)))
     JOIN LATERAL ( SELECT av.id,
            av.kilometraje,
            (m.fecha_inicio)::text AS fecha
           FROM (actividad_vehicular av
             JOIN actividad_mantenimiento m ON ((m.actividad_id = av.id)))
          WHERE ((av.activo_id = s.activo_id) AND (av.estado <> 'ANULADA'::estadoactividadvehicular))
          ORDER BY m.fecha_inicio DESC, av.id DESC
         LIMIT 1) ult ON (true))
     JOIN mantenimiento_detalle md ON (((md.mantenimiento_id = ult.id) AND (md.tipo_mantenimiento_id = d.tipo_mantenimiento_id))))
  WHERE (s.estado = ANY (ARRAY['PENDIENTE'::estadosolicitudmantenimiento, 'FIRMADA'::estadosolicitudmantenimiento, 'RESERVADA'::estadosolicitudmantenimiento]));`;

async function up(client) {
  await client.query('DROP VIEW IF EXISTS v_alertas_vehiculo');
  await client.query(`CREATE VIEW v_alertas_vehiculo AS ${VISTA_NUEVA}`);
}

async function down(client) {
  await client.query('DROP VIEW IF EXISTS v_alertas_vehiculo');
  await client.query(`CREATE VIEW v_alertas_vehiculo AS ${VISTA_ANTERIOR}`);
}

  return { up, down };
  })(),

  // ── 023_alertas_aceite_con_rutinario ──
  (() => {
/**
 * 023 · El «Mantenimiento rutinario» (tipo Preventivo) también cuenta como cambio de aceite
 *
 * En esta flota el mantenimiento rutinario incluye el cambio de aceite, así que ya no se alerta
 * por aceite a un vehículo al que se le hizo su rutinario hace poco.
 * El conteo de km del «Cambio de aceite» parte del último servicio de tipo «Cambio de aceite» o «Preventivo».
 * Solo cambia la vista (no se toca ningún dato). `down` deja la vista como en la 022.
 */
// La 022 va en la misma unión: `down` deja la vista como estaba en ella
const up022 = (client) => PARTES[2].up(client);

const VISTA_NUEVA = `
SELECT v.id AS activo_id,
    'KM'::text AS tipo,
    tm.nombre AS servicio,
    r.cada_km,
    base.km AS km_base,
    lectura.km AS km_actual,
    (lectura.km - base.km) AS km_recorridos,
    NULL::bigint AS solicitud_id,
    NULL::text AS comercial,
    base.fecha AS fecha_base
   FROM v_vehiculos_control v
     CROSS JOIN regla_alerta_km r
     JOIN tipo_mantenimiento tm ON ((tm.id = r.tipo_mantenimiento_id))
     LEFT JOIN LATERAL ( SELECT t.id FROM tipo_mantenimiento t WHERE lower(t.nombre) = 'preventivo' LIMIT 1) tm_rut ON (r.tipo_mantenimiento_id = (SELECT t2.id FROM tipo_mantenimiento t2 WHERE lower(t2.nombre) = 'cambio de aceite' LIMIT 1))
     CROSS JOIN LATERAL ( SELECT av.kilometraje AS km,
            (m.fecha_inicio)::text AS fecha
           FROM ((actividad_vehicular av
             JOIN actividad_mantenimiento m ON ((m.actividad_id = av.id)))
             JOIN mantenimiento_detalle md ON ((md.mantenimiento_id = av.id)))
          WHERE ((av.activo_id = v.id) AND (av.estado = 'FINALIZADA'::estadoactividadvehicular) AND (md.tipo_mantenimiento_id IN (r.tipo_mantenimiento_id, tm_rut.id)) AND (md.realizado IS NOT FALSE) AND (av.kilometraje > 0))
          ORDER BY m.fecha_inicio DESC, av.id DESC
         LIMIT 1) base
     CROSS JOIN LATERAL ( SELECT GREATEST(av.kilometraje, COALESCE(p.km_devolucion, 0)) AS km
           FROM (actividad_vehicular av
             LEFT JOIN actividad_prestamo p ON ((p.actividad_id = av.id)))
          WHERE ((av.activo_id = v.id) AND (av.estado <> 'ANULADA'::estadoactividadvehicular) AND (av.kilometraje > 0))
          ORDER BY av.created_at DESC, av.id DESC
         LIMIT 1) lectura
  WHERE (r.activo AND ((lectura.km - base.km) >= r.cada_km) AND (NOT (EXISTS ( SELECT 1
           FROM ((actividad_vehicular av
             JOIN actividad_mantenimiento m ON (((m.actividad_id = av.id) AND (m.fecha_fin IS NULL))))
             JOIN mantenimiento_detalle md ON ((md.mantenimiento_id = av.id)))
          WHERE ((av.activo_id = v.id) AND (av.estado = 'EN_CURSO'::estadoactividadvehicular) AND (md.tipo_mantenimiento_id = r.tipo_mantenimiento_id))))))
UNION ALL
 SELECT s.activo_id,
    'REPETIDO'::text AS tipo,
    tm.nombre AS servicio,
    NULL::integer AS cada_km,
    ult.kilometraje AS km_base,
    NULL::integer AS km_actual,
    NULL::integer AS km_recorridos,
    s.id AS solicitud_id,
    u.nombre AS comercial,
    ult.fecha AS fecha_base
   FROM (((((solicitud_mantenimiento s
     JOIN usuario u ON ((u.id = s.comercial_id)))
     JOIN solicitud_mantenimiento_detalle d ON ((d.solicitud_id = s.id)))
     JOIN tipo_mantenimiento tm ON ((tm.id = d.tipo_mantenimiento_id)))
     JOIN LATERAL ( SELECT av.id,
            av.kilometraje,
            (m.fecha_inicio)::text AS fecha
           FROM (actividad_vehicular av
             JOIN actividad_mantenimiento m ON ((m.actividad_id = av.id)))
          WHERE ((av.activo_id = s.activo_id) AND (av.estado <> 'ANULADA'::estadoactividadvehicular))
          ORDER BY m.fecha_inicio DESC, av.id DESC
         LIMIT 1) ult ON (true))
     JOIN mantenimiento_detalle md ON (((md.mantenimiento_id = ult.id) AND (md.tipo_mantenimiento_id = d.tipo_mantenimiento_id))))
  WHERE (s.estado = ANY (ARRAY['PENDIENTE'::estadosolicitudmantenimiento, 'FIRMADA'::estadosolicitudmantenimiento, 'RESERVADA'::estadosolicitudmantenimiento]))`;

async function up(client) {
  await client.query('DROP VIEW IF EXISTS v_alertas_vehiculo');
  await client.query(`CREATE VIEW v_alertas_vehiculo AS ${VISTA_NUEVA}`);
}

async function down(client) {
  await up022(client);
}

  return { up, down };
  })(),

  // ── 024_trabajos_extra_mantenimiento ──
  (() => {
/**
 * 024 · Trabajos extra en el mantenimiento
 *
 * Al validar un mantenimiento se pueden agregar trabajos que el taller hizo sin estar planificados
 * (por ejemplo, un cambio de aceite). Se guardan como realizados y se marcan con `es_extra`
 * para distinguirlos de lo planificado. Las alertas por kilometraje los toman igual que a los demás.
 */
async function up(client) {
  await client.query('ALTER TABLE mantenimiento_detalle ADD COLUMN IF NOT EXISTS es_extra boolean NOT NULL DEFAULT false');
}

async function down(client) {
  await client.query('ALTER TABLE mantenimiento_detalle DROP COLUMN IF EXISTS es_extra');
}

  return { up, down };
  })(),

  // ── 026_servicio_menor ──
  (() => {
/**
 * 026 · Servicio menor
 *
 * Un servicio menor (un foco, el limpiaparabrisas, una llanta…) no necesita hoja, firma ni agenda:
 * la solicitud nace ya lista para ingresar al taller (estado RESERVADA) y el operador solo registra el ingreso.
 * Se marca con `es_menor`; la regla "elegir rutinario o reparación" ahora también acepta el servicio menor.
 */
async function up(client) {
  await client.query(`
    ALTER TABLE solicitud_mantenimiento ADD COLUMN IF NOT EXISTS es_menor boolean NOT NULL DEFAULT false;
    ALTER TABLE solicitud_mantenimiento DROP CONSTRAINT IF EXISTS ck_solicitud_servicio;
    ALTER TABLE solicitud_mantenimiento ADD CONSTRAINT ck_solicitud_servicio CHECK (es_rutinario OR es_reparacion OR es_menor);
  `);
}

async function down(client) {
  await client.query(`
    DELETE FROM solicitud_mantenimiento WHERE es_menor AND NOT (es_rutinario OR es_reparacion);
    ALTER TABLE solicitud_mantenimiento DROP CONSTRAINT IF EXISTS ck_solicitud_servicio;
    ALTER TABLE solicitud_mantenimiento ADD CONSTRAINT ck_solicitud_servicio CHECK (es_rutinario OR es_reparacion);
    ALTER TABLE solicitud_mantenimiento DROP COLUMN IF EXISTS es_menor;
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

const PARTES = [
  { nombre: '016_control_vehicular', ...P016 },
  {
    nombre: 'prestamo_observaciones_devolucion',
    async up(client) {
      await client.query(`ALTER TABLE actividad_prestamo ADD COLUMN IF NOT EXISTS observaciones_devolucion text`);
    },
    async down(client) {
      await client.query(`ALTER TABLE actividad_prestamo DROP COLUMN IF EXISTS observaciones_devolucion`);
    },
  },
];

export async function up(client) {
  for (const parte of PARTES) await parte.up(client);
}

export async function down(client) {
  for (const parte of [...PARTES].reverse()) await parte.down(client);
}
