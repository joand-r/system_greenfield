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

export async function up(client) {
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
export async function down(client) {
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
