-- ============================================================================
-- Copia los datos del esquema "viejo" (respaldo de Supabase) al esquema "public" (migraciones actuales).
--
--  * Copia solo tablas que existen en los dos esquemas y solo las columnas que coinciden.
--  * Convierte tipos pasando por texto (enums, fechas, números…).
--  * personal: el cargo y el departamento en texto pasan a cargo_id (con fn_cargo_id de la migración 003).
--  * Respeta las llaves foráneas reintentando por rondas (no importa el orden de las tablas).
--  * Desactiva los triggers de usuario de cada tabla solo durante su copia (así no se duplican bitácoras ni se
--    cambian fechas). Si una tabla falla, se deshace solo esa tabla y se informa el motivo.
--  * Las filas que ya existen (datos base de las migraciones) se respetan: ON CONFLICT DO NOTHING.
--  * Al final ajusta todos los contadores de ids (secuencias).
--
-- Se puede ejecutar varias veces sin duplicar datos.
-- ============================================================================

\set ON_ERROR_STOP off
SET client_min_messages = notice;

DROP TABLE IF EXISTS pg_temp._copia;
CREATE TEMP TABLE _copia (
  tabla       text PRIMARY KEY,
  estado      text NOT NULL DEFAULT 'pendiente',   -- pendiente | ok | error
  en_viejo    bigint,
  copiadas    bigint,
  detalle     text
);

-- Copia una tabla. Devuelve las filas insertadas; lanza el error si algo falla.
CREATE OR REPLACE FUNCTION pg_temp.copiar_tabla(p_tabla text) RETURNS bigint AS $$
DECLARE
  v_ins   text;
  v_sel   text;
  v_n     bigint;
  v_viejo_tiene_cargo boolean;
  v_nuevo_tiene_cargo_id boolean;
BEGIN
  SELECT string_agg(quote_ident(a.attname), ', ' ORDER BY a.attnum),
         string_agg(
           CASE WHEN va.atttypid = a.atttypid
                THEN 'v.' || quote_ident(a.attname)
                ELSE 'v.' || quote_ident(a.attname) || '::text::' || format_type(a.atttypid, a.atttypmod)
           END, ', ' ORDER BY a.attnum)
    INTO v_ins, v_sel
    FROM pg_attribute a
    JOIN pg_attribute va
      ON va.attrelid = ('viejo.' || quote_ident(p_tabla))::regclass
     AND va.attname = a.attname AND va.attnum > 0 AND NOT va.attisdropped
   WHERE a.attrelid = ('public.' || quote_ident(p_tabla))::regclass
     AND a.attnum > 0 AND NOT a.attisdropped AND a.attgenerated = '';

  -- personal: cargo y departamento (texto) -> cargo_id
  IF p_tabla = 'personal' THEN
    SELECT count(*) = 2 INTO v_viejo_tiene_cargo
      FROM information_schema.columns
     WHERE table_schema = 'viejo' AND table_name = 'personal' AND column_name IN ('cargo', 'departamento');
    SELECT count(*) = 1 INTO v_nuevo_tiene_cargo_id
      FROM information_schema.columns
     WHERE table_schema = 'public' AND table_name = 'personal' AND column_name = 'cargo_id';
    IF v_viejo_tiene_cargo AND v_nuevo_tiene_cargo_id AND v_ins !~ 'cargo_id' THEN
      v_ins := v_ins || ', cargo_id';
      v_sel := v_sel || ', public.fn_cargo_id(COALESCE(NULLIF(BTRIM(v.departamento), ''''), ''General''), '
                     || 'COALESCE(NULLIF(BTRIM(v.cargo), ''''), ''Sin cargo''))';
    END IF;
  END IF;

  IF v_ins IS NULL THEN
    RETURN 0;  -- no hay columnas en común
  END IF;

  EXECUTE format('ALTER TABLE public.%I DISABLE TRIGGER USER', p_tabla);
  EXECUTE format('INSERT INTO public.%I (%s) OVERRIDING SYSTEM VALUE SELECT %s FROM viejo.%I v ON CONFLICT DO NOTHING',
                 p_tabla, v_ins, v_sel, p_tabla);
  GET DIAGNOSTICS v_n = ROW_COUNT;
  EXECUTE format('ALTER TABLE public.%I ENABLE TRIGGER USER', p_tabla);
  RETURN v_n;
END;
$$ LANGUAGE plpgsql;

DO $$
DECLARE
  r        record;
  v_n      bigint;
  v_viejo  bigint;
  v_progreso boolean;
  v_ronda  int := 0;
BEGIN
  -- Tablas que están en los dos esquemas
  INSERT INTO _copia (tabla)
  SELECT c.relname
    FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
   WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p') AND c.relname <> 'schema_migrations'
     AND EXISTS (SELECT 1 FROM pg_class v JOIN pg_namespace vn ON vn.oid = v.relnamespace
                  WHERE vn.nspname = 'viejo' AND v.relname = c.relname AND v.relkind IN ('r', 'p'));

  -- Avisos: ids de datos base que no coinciden entre la base vieja y la nueva
  FOR r IN
    SELECT 'roles' AS t, n.id, n.nombre AS nuevo, o.nombre AS viejo
      FROM public.roles n JOIN viejo.roles o ON o.id = n.id WHERE n.nombre <> o.nombre
    UNION ALL
    SELECT 'modulo', n.id, n.clave, o.clave
      FROM public.modulo n JOIN viejo.modulo o ON o.id = n.id WHERE n.clave <> o.clave
  LOOP
    RAISE WARNING 'ATENCIÓN: % id=% es "%" en la base nueva y "%" en la vieja (revisar permisos/roles)', r.t, r.id, r.nuevo, r.viejo;
  END LOOP;

  -- Rondas: se repite mientras alguna tabla pendiente logre copiarse (resuelve el orden de las llaves foráneas)
  LOOP
    v_ronda := v_ronda + 1;
    v_progreso := false;
    FOR r IN SELECT tabla FROM _copia WHERE estado = 'pendiente' ORDER BY tabla LOOP
      BEGIN
        v_n := pg_temp.copiar_tabla(r.tabla);
        EXECUTE format('SELECT count(*) FROM viejo.%I', r.tabla) INTO v_viejo;
        UPDATE _copia SET estado = 'ok', en_viejo = v_viejo, copiadas = v_n,
               detalle = CASE WHEN v_n < v_viejo THEN (v_viejo - v_n) || ' filas ya existían (datos base)' END
         WHERE tabla = r.tabla;
        v_progreso := true;
      EXCEPTION WHEN OTHERS THEN
        UPDATE _copia SET detalle = SQLSTATE || ': ' || SQLERRM WHERE tabla = r.tabla;
      END;
    END LOOP;
    EXIT WHEN NOT v_progreso OR v_ronda >= 30;
  END LOOP;

  UPDATE _copia SET estado = 'error' WHERE estado = 'pendiente';

  -- Contadores de ids al día (serial e identity)
  FOR r IN
    SELECT c.relname AS tabla, a.attname AS col, pg_get_serial_sequence(format('public.%I', c.relname), a.attname) AS seq
      FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
      JOIN pg_attribute a ON a.attrelid = c.oid AND a.attnum > 0 AND NOT a.attisdropped
     WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p')
       AND pg_get_serial_sequence(format('public.%I', c.relname), a.attname) IS NOT NULL
  LOOP
    EXECUTE format('SELECT setval(%L, COALESCE((SELECT max(%I) FROM public.%I), 1), (SELECT max(%I) IS NOT NULL FROM public.%I))',
                   r.seq, r.col, r.tabla, r.col, r.tabla);
  END LOOP;
END $$;

\echo
\echo '=== Resultado por tabla (solo las que tienen datos o problemas) ==='
SELECT tabla, estado, en_viejo AS filas_en_viejo, copiadas, detalle
  FROM _copia
 WHERE estado = 'error' OR COALESCE(en_viejo, 0) > 0
 ORDER BY (estado = 'error') DESC, tabla;

\echo
\echo '=== Tablas con error: debe salir vacío ==='
SELECT tabla, detalle FROM _copia WHERE estado = 'error' ORDER BY tabla;
