/**
 * Migración 001 — ESQUEMA BASE COMPLETO (listo para producción)
 *
 *   Une en una sola las antiguas 001–011 (esquema base, índices/triggers/vistas, control vehicular, alertas,
 *   información vehicular, actas de entrega y baja, notificaciones, dashboard, seguimiento de mantenimiento,
 *   incidencia y limpieza). Deja la base exactamente en el estado final.
 *
 *   Incluye: tipos ENUM, tablas, índices, funciones, triggers, vistas y los datos base (roles, módulos, matriz
 *   de acceso, operadoras, tipos de mantenimiento, accesorios y regla de alerta por kilometraje).
 *
 *   Seguridad: si la base ya tiene el esquema (tabla `activo`), no hace nada. Corre dentro de una transacción.
 *   El primer administrador se crea con `npm run db:seed`.
 */
const ESQUEMA = String.raw`
SET LOCAL check_function_bodies = false;

--
-- Name: clasificacionactivo; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE clasificacionactivo AS ENUM (
    'FIJO',
    'MENOR'
);

--
-- Name: estadoactividadvehicular; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE estadoactividadvehicular AS ENUM (
    'EN_CURSO',
    'FINALIZADA',
    'ANULADA'
);

--
-- Name: estadoactivo; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE estadoactivo AS ENUM (
    'NUEVO',
    'USADO',
    'DISPONIBLE',
    'DANADO',
    'DONADO',
    'VENDIDO',
    'TRANSFERIR',
    'ASIGNADO',
    'DESUSO'
);

--
-- Name: estadosolicitudmantenimiento; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE estadosolicitudmantenimiento AS ENUM (
    'PENDIENTE',
    'FIRMADA',
    'RESERVADA',
    'COMPLETADA',
    'RECHAZADA',
    'CANCELADA'
);

--
-- Name: tipoactividadvehicular; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE tipoactividadvehicular AS ENUM (
    'PRESTAMO',
    'TRASPASO',
    'REVISION',
    'MANTENIMIENTO',
    'SINIESTRO',
    'ENTREGA',
    'BAJA',
    'INCIDENCIA'
);

--
-- Name: tipoconstancia; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE tipoconstancia AS ENUM (
    'FACTURA',
    'PROFORMA',
    'RECIBO'
);

--
-- Name: tipodaniotercero; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE tipodaniotercero AS ENUM (
    'PUBLICO',
    'PRIVADO',
    'AMBOS'
);

--
-- Name: tipolugar; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE tipolugar AS ENUM (
    'VIVIENDA',
    'OFICINA',
    'ALMACEN',
    'CENTER',
    'PROPIEDAD'
);

--
-- Name: validacionmantenimiento; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE validacionmantenimiento AS ENUM (
    'PENDIENTE',
    'VALIDADO',
    'OBSERVADO'
);

--
-- Name: fn_modulos_usuario(bigint); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION fn_modulos_usuario(p_usuario_id bigint) RETURNS TABLE(clave character varying, ruta character varying)
    LANGUAGE sql STABLE
    AS $$
      SELECT m.clave, m.ruta
        FROM modulo m
       WHERE m.activo AND fn_tiene_acceso(p_usuario_id, m.clave::TEXT)
       ORDER BY m.orden;
    $$;

--
-- Name: fn_rango_actividad(date, time without time zone, date, time without time zone); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION fn_rango_actividad(p_fi date, p_hi time without time zone, p_ff date, p_hf time without time zone) RETURNS tsrange
    LANGUAGE sql IMMUTABLE
    AS $$
      SELECT TSRANGE((p_fi + p_hi)::TIMESTAMP,
                     CASE WHEN p_ff IS NULL THEN NULL ELSE (p_ff + COALESCE(p_hf, TIME '23:59:59'))::TIMESTAMP END,
                     '[)');
    $$;

--
-- Name: fn_tiene_acceso(bigint, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION fn_tiene_acceso(p_usuario_id bigint, p_clave text) RETURNS boolean
    LANGUAGE sql STABLE
    AS $$
      SELECT COALESCE(
        (SELECT CASE WHEN r.nombre = 'Administrador' THEN TRUE
                     ELSE COALESCE(um.acceso, rm.acceso, FALSE) END
           FROM usuario u
           LEFT JOIN roles r           ON r.id = u.rol_id
           JOIN modulo m               ON m.clave = p_clave AND m.activo
           LEFT JOIN rol_modulo rm     ON rm.rol_id = u.rol_id AND rm.modulo_id = m.id
           LEFT JOIN usuario_modulo um ON um.usuario_id = u.id AND um.modulo_id = m.id
          WHERE u.id = p_usuario_id),
        FALSE);
    $$;

--
-- Name: generar_codigo_activo(bigint); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION generar_codigo_activo(p_lugar_id bigint) RETURNS character varying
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

--
-- Name: trg_admin_siempre_acceso(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION trg_admin_siempre_acceso() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    BEGIN
      IF EXISTS (SELECT 1 FROM roles WHERE id = NEW.rol_id AND nombre = 'Administrador') THEN
        NEW.acceso := TRUE;
      END IF;
      RETURN NEW;
    END;
    $$;

--
-- Name: trg_baja_cierra_entrega(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION trg_baja_cierra_entrega() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    BEGIN
      UPDATE actividad_entrega SET fecha_fin = NEW.fecha, hora_fin = NEW.hora WHERE actividad_id = NEW.entrega_id;
      RETURN NEW;
    END;
    $$;

--
-- Name: trg_baja_valida(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION trg_baja_valida() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    DECLARE v_act_baja BIGINT; v_act_ent BIGINT; v_fecha DATE; v_hora TIME; v_fin DATE;
    BEGIN
      SELECT activo_id INTO v_act_baja FROM actividad_vehicular WHERE id = NEW.actividad_id;
      SELECT a.activo_id, e.fecha, e.hora, e.fecha_fin INTO v_act_ent, v_fecha, v_hora, v_fin
        FROM actividad_entrega e JOIN actividad_vehicular a ON a.id = e.actividad_id WHERE e.actividad_id = NEW.entrega_id;
      IF v_act_ent IS DISTINCT FROM v_act_baja THEN
        RAISE EXCEPTION 'La baja debe ser del mismo vehículo de la entrega';
      END IF;
      IF v_fin IS NOT NULL THEN
        RAISE EXCEPTION 'Esa asignación ya fue dada de baja';
      END IF;
      IF (NEW.fecha + NEW.hora) < (v_fecha + v_hora) THEN
        RAISE EXCEPTION 'La baja no puede ser anterior a la entrega';
      END IF;
      RETURN NEW;
    END;
    $$;

--
-- Name: trg_bitacora_inmutable(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION trg_bitacora_inmutable() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    BEGIN
      RAISE EXCEPTION 'La bitácora de auditoría es inmutable: los registros no se pueden modificar';
    END;
    $$;

--
-- Name: trg_entrega_unica(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION trg_entrega_unica() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    DECLARE v_activo BIGINT; v_persona INTEGER; v_estado EstadoActividadVehicular; v_cod VARCHAR;
    BEGIN
      SELECT activo_id, personal_id, estado INTO v_activo, v_persona, v_estado FROM actividad_vehicular WHERE id = NEW.actividad_id;
      IF v_estado = 'ANULADA' OR NEW.fecha_fin IS NOT NULL THEN RETURN NEW; END IF;

      SELECT a.codigo INTO v_cod FROM actividad_vehicular a JOIN actividad_entrega e ON e.actividad_id = a.id
       WHERE a.activo_id = v_activo AND a.id <> NEW.actividad_id AND a.estado <> 'ANULADA' AND e.fecha_fin IS NULL LIMIT 1;
      IF v_cod IS NOT NULL THEN
        RAISE EXCEPTION 'El vehículo ya está asignado (acta %): dalo de baja antes de entregarlo de nuevo', v_cod;
      END IF;

      SELECT a.codigo INTO v_cod FROM actividad_vehicular a JOIN actividad_entrega e ON e.actividad_id = a.id
       WHERE a.personal_id = v_persona AND a.id <> NEW.actividad_id AND a.estado <> 'ANULADA' AND e.fecha_fin IS NULL LIMIT 1;
      IF v_cod IS NOT NULL THEN
        RAISE EXCEPTION 'La persona ya tiene un vehículo asignado (acta %): dalo de baja antes de entregarle otro', v_cod;
      END IF;
      RETURN NEW;
    END;
    $$;

--
-- Name: trg_finalizar_actividad(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION trg_finalizar_actividad() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    BEGIN
      IF TG_TABLE_NAME IN ('actividad_revision', 'actividad_siniestro', 'actividad_baja') THEN
        UPDATE actividad_vehicular SET estado = 'FINALIZADA' WHERE id = NEW.actividad_id AND estado = 'EN_CURSO';
      ELSIF NEW.fecha_fin IS NOT NULL THEN
        UPDATE actividad_vehicular SET estado = 'FINALIZADA' WHERE id = NEW.actividad_id AND estado = 'EN_CURSO';
      ELSE
        UPDATE actividad_vehicular SET estado = 'EN_CURSO' WHERE id = NEW.actividad_id AND estado = 'FINALIZADA';
      END IF;
      RETURN NEW;
    END;
    $$;

--
-- Name: trg_kilometraje_no_retrocede(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION trg_kilometraje_no_retrocede() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    DECLARE v_max INTEGER;
    BEGIN
      SELECT MAX(kilometraje) INTO v_max FROM actividad_vehicular
       WHERE activo_id = NEW.activo_id AND estado <> 'ANULADA' AND id <> COALESCE(NEW.id, 0);
      IF v_max IS NOT NULL AND NEW.kilometraje < v_max THEN
        RAISE EXCEPTION 'El kilometraje (%) no puede ser menor al último registrado (%)', NEW.kilometraje, v_max;
      END IF;
      RETURN NEW;
    END;
    $$;

--
-- Name: trg_max_fotos(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION trg_max_fotos() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    BEGIN
      IF (SELECT COUNT(*) FROM actividad_foto WHERE actividad_id = NEW.actividad_id) >= 10 THEN
        RAISE EXCEPTION 'Una actividad admite como máximo 10 fotos';
      END IF;
      RETURN NEW;
    END;
    $$;

--
-- Name: trg_modulo_nuevo(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION trg_modulo_nuevo() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    BEGIN
      INSERT INTO rol_modulo (rol_id, modulo_id, acceso)
      SELECT r.id, NEW.id, (r.nombre = 'Administrador') FROM roles r
      ON CONFLICT (rol_id, modulo_id) DO NOTHING;
      RETURN NEW;
    END;
    $$;

--
-- Name: trg_normalizar_email(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION trg_normalizar_email() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    BEGIN
      NEW.email := LOWER(BTRIM(NEW.email));
      RETURN NEW;
    END;
    $$;

--
-- Name: trg_proteger_rol_sistema(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION trg_proteger_rol_sistema() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    BEGIN
      IF OLD.es_sistema THEN
        IF TG_OP = 'DELETE' THEN
          RAISE EXCEPTION 'El rol "%" es del sistema y no se puede eliminar', OLD.nombre;
        ELSIF NEW.nombre IS DISTINCT FROM OLD.nombre OR NEW.es_sistema IS DISTINCT FROM OLD.es_sistema THEN
          RAISE EXCEPTION 'El rol "%" es del sistema y no se puede modificar', OLD.nombre;
        END IF;
      END IF;
      IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
      RETURN NEW;
    END;
    $$;

--
-- Name: trg_proteger_ultimo_admin(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION trg_proteger_ultimo_admin() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    DECLARE
      v_admin_id BIGINT;
      v_otros    INTEGER;
    BEGIN
      SELECT id INTO v_admin_id FROM roles WHERE nombre = 'Administrador';
      IF OLD.rol_id IS NOT DISTINCT FROM v_admin_id
         AND (TG_OP = 'DELETE' OR NEW.rol_id IS DISTINCT FROM OLD.rol_id) THEN
        SELECT COUNT(*) INTO v_otros FROM usuario WHERE rol_id = v_admin_id AND id <> OLD.id;
        IF v_otros = 0 THEN
          RAISE EXCEPTION 'Debe existir al menos un usuario Administrador';
        END IF;
      END IF;
      IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
      RETURN NEW;
    END;
    $$;

--
-- Name: trg_rol_nuevo(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION trg_rol_nuevo() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    BEGIN
      INSERT INTO rol_modulo (rol_id, modulo_id, acceso)
      SELECT NEW.id, m.id, (NEW.nombre = 'Administrador') FROM modulo m
      ON CONFLICT (rol_id, modulo_id) DO NOTHING;
      RETURN NEW;
    END;
    $$;

--
-- Name: trg_set_updated_at(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION trg_set_updated_at() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    BEGIN
      NEW.updated_at := CURRENT_TIMESTAMP;
      RETURN NEW;
    END;
    $$;

--
-- Name: trg_sin_cruce_actividad(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION trg_sin_cruce_actividad() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    DECLARE
      v_activo BIGINT;
      v_estado EstadoActividadVehicular;
      v_rango  TSRANGE;
      v_choca  VARCHAR;
      v_nuevo  TEXT := CASE TG_TABLE_NAME WHEN 'actividad_prestamo' THEN 'PRESTAMO'
                                          WHEN 'actividad_traspaso' THEN 'TRASPASO' ELSE 'MANTENIMIENTO' END;
    BEGIN
      SELECT activo_id, estado INTO v_activo, v_estado FROM actividad_vehicular WHERE id = NEW.actividad_id;
      IF v_estado = 'ANULADA' THEN RETURN NEW; END IF;

      v_rango := fn_rango_actividad(NEW.fecha_inicio, NEW.hora_inicio, NEW.fecha_fin, NEW.hora_fin);

      SELECT a.codigo INTO v_choca
        FROM actividad_vehicular a
        LEFT JOIN actividad_prestamo      p ON p.actividad_id = a.id
        LEFT JOIN actividad_traspaso      t ON t.actividad_id = a.id
        LEFT JOIN actividad_mantenimiento m ON m.actividad_id = a.id
       WHERE a.activo_id = v_activo
         AND a.id <> NEW.actividad_id
         AND a.estado <> 'ANULADA'
         AND a.tipo IN ('PRESTAMO', 'TRASPASO', 'MANTENIMIENTO')
         -- Un préstamo y un mantenimiento sí pueden coincidir (la asignación continúa durante el taller)
         AND NOT ((v_nuevo = 'MANTENIMIENTO' AND a.tipo = 'PRESTAMO') OR (v_nuevo = 'PRESTAMO' AND a.tipo = 'MANTENIMIENTO'))
         AND COALESCE(p.fecha_inicio, t.fecha_inicio, m.fecha_inicio) IS NOT NULL
         AND fn_rango_actividad(
               COALESCE(p.fecha_inicio, t.fecha_inicio, m.fecha_inicio),
               COALESCE(p.hora_inicio,  t.hora_inicio,  m.hora_inicio),
               COALESCE(p.fecha_fin,    t.fecha_fin,    m.fecha_fin),
               COALESCE(p.hora_fin,     t.hora_fin,     m.hora_fin)) && v_rango
       LIMIT 1;

      IF v_choca IS NOT NULL THEN
        RAISE EXCEPTION 'El vehículo ya tiene la actividad % en esas fechas (cierra o devuelve esa primero)', v_choca;
      END IF;
      RETURN NEW;
    END;
    $$;

--
-- Name: trg_siniestro_fecha(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION trg_siniestro_fecha() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    BEGIN
      IF NEW.fecha > CURRENT_DATE THEN
        RAISE EXCEPTION 'La fecha del siniestro no puede ser futura';
      END IF;
      RETURN NEW;
    END;
    $$;

--
-- Name: trg_solicitud_solo_vehiculos(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION trg_solicitud_solo_vehiculos() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    BEGIN
      IF NOT EXISTS (SELECT 1 FROM activo a JOIN motorizados mo ON mo.activo_id = a.id WHERE a.id = NEW.activo_id AND a.tipo_activo = 'VEHICULO') THEN
        RAISE EXCEPTION 'El activo % no es un vehículo', NEW.activo_id;
      END IF;
      RETURN NEW;
    END;
    $$;

--
-- Name: trg_solicitud_updated(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION trg_solicitud_updated() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    BEGIN NEW.updated_at := CURRENT_TIMESTAMP; RETURN NEW; END;
    $$;

--
-- Name: trg_solo_vehiculos(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION trg_solo_vehiculos() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    BEGIN
      IF NOT EXISTS (SELECT 1 FROM activo WHERE id = NEW.activo_id AND tipo_activo = 'VEHICULO') THEN
        RAISE EXCEPTION 'El activo % no es un vehículo', NEW.activo_id;
      END IF;
      RETURN NEW;
    END;
    $$;

--
-- Name: trg_tercero_requiere_danio(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION trg_tercero_requiere_danio() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    BEGIN
      IF NOT EXISTS (SELECT 1 FROM actividad_siniestro WHERE actividad_id = NEW.siniestro_id AND danio_tercero) THEN
        RAISE EXCEPTION 'Marca "daño a tercero" en el siniestro antes de agregar vehículos de terceros';
      END IF;
      RETURN NEW;
    END;
    $$;

--
-- Name: trg_tipo_actividad_coincide(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION trg_tipo_actividad_coincide() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    DECLARE v_esperado TEXT; v_real TEXT;
    BEGIN
      v_esperado := CASE TG_TABLE_NAME
        WHEN 'actividad_prestamo'  THEN 'PRESTAMO'
        WHEN 'actividad_traspaso'  THEN 'TRASPASO'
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
    $$;

--
-- Name: trg_validar_mantenimiento(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION trg_validar_mantenimiento() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    BEGIN
      IF NEW.validacion <> 'PENDIENTE' AND NEW.fecha_fin IS NULL THEN
        RAISE EXCEPTION 'El mantenimiento aún no ha vuelto: registra la fecha de fin antes de validarlo';
      END IF;
      IF NEW.validacion <> 'PENDIENTE' AND NEW.validado_at IS NULL THEN
        NEW.validado_at := CURRENT_TIMESTAMP;
      END IF;
      RETURN NEW;
    END;
    $$;

--
-- Name: accesorio; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE accesorio (
    id bigint NOT NULL,
    nombre character varying(100) NOT NULL,
    tipo_vehiculo character varying(100),
    detalle text,
    estado character varying(10) DEFAULT 'ACTIVO'::character varying NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    en_acta boolean DEFAULT false NOT NULL,
    orden_acta smallint,
    CONSTRAINT accesorio_estado_check CHECK (((estado)::text = ANY ((ARRAY['ACTIVO'::character varying, 'INACTIVO'::character varying])::text[])))
);

--
-- Name: accesorio_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE accesorio_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

--
-- Name: accesorio_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE accesorio_id_seq OWNED BY accesorio.id;

--
-- Name: actividad_baja; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE actividad_baja (
    actividad_id bigint NOT NULL,
    entrega_id bigint NOT NULL,
    fecha date NOT NULL,
    hora time without time zone NOT NULL,
    observaciones text
);

--
-- Name: actividad_entrega; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE actividad_entrega (
    actividad_id bigint NOT NULL,
    fecha date NOT NULL,
    hora time without time zone NOT NULL,
    fecha_fin date,
    hora_fin time without time zone,
    receptor_nombre character varying(80) NOT NULL,
    receptor_ci character varying(20) NOT NULL,
    receptor_cargo character varying(80) NOT NULL,
    receptor_zona character varying(120) NOT NULL,
    veh_placa character varying(15) NOT NULL,
    veh_modelo character varying(100),
    veh_tipo character varying(100),
    veh_anho integer,
    veh_chasis character varying(100),
    capacidad_carga_kg integer NOT NULL,
    cond_funcionamiento boolean DEFAULT true NOT NULL,
    cond_sin_danos boolean DEFAULT true NOT NULL,
    cond_fotos boolean DEFAULT true NOT NULL,
    observaciones text,
    formato_codigo character varying(12) DEFAULT 'AC-ADM-01'::character varying NOT NULL,
    formato_revision smallint DEFAULT 0 NOT NULL,
    firmante_nombre character varying(80) DEFAULT 'Luis Fernando Arias'::character varying NOT NULL,
    firmante_cargo character varying(80) DEFAULT 'Gerente Administrativo y Financiero'::character varying NOT NULL,
    CONSTRAINT actividad_entrega_capacidad_carga_kg_check CHECK ((capacidad_carga_kg > 0)),
    CONSTRAINT ck_entrega_fin CHECK (((fecha_fin IS NULL) OR (fecha_fin >= fecha)))
);

--
-- Name: actividad_foto; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE actividad_foto (
    id bigint NOT NULL,
    actividad_id bigint NOT NULL,
    url character varying(500) NOT NULL,
    descripcion character varying(150),
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);

--
-- Name: actividad_foto_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE actividad_foto_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

--
-- Name: actividad_foto_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE actividad_foto_id_seq OWNED BY actividad_foto.id;

--
-- Name: actividad_incidencia; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE actividad_incidencia (
    actividad_id bigint NOT NULL,
    fecha date NOT NULL,
    hora time without time zone NOT NULL
);

--
-- Name: actividad_mantenimiento; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE actividad_mantenimiento (
    actividad_id bigint NOT NULL,
    fecha_inicio date NOT NULL,
    hora_inicio time without time zone NOT NULL,
    fecha_fin date,
    hora_fin time without time zone,
    observacion text,
    taller_id bigint NOT NULL,
    validacion validacionmantenimiento DEFAULT 'PENDIENTE'::validacionmantenimiento NOT NULL,
    factura_url character varying(500),
    factura_monto numeric(12,2),
    validacion_nota text,
    validado_por bigint,
    validado_at timestamp without time zone,
    CONSTRAINT actividad_mantenimiento_factura_monto_check CHECK ((factura_monto >= (0)::numeric)),
    CONSTRAINT ck_mantenimiento_fin CHECK (((fecha_fin IS NULL) OR (fecha_fin >= fecha_inicio)))
);

--
-- Name: actividad_prestamo; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE actividad_prestamo (
    actividad_id bigint NOT NULL,
    fecha_inicio date NOT NULL,
    hora_inicio time without time zone NOT NULL,
    fecha_fin date,
    hora_fin time without time zone,
    km_devolucion integer,
    CONSTRAINT actividad_prestamo_km_devolucion_check CHECK ((km_devolucion >= 0)),
    CONSTRAINT ck_prestamo_fin CHECK (((fecha_fin IS NULL) OR (fecha_fin >= fecha_inicio)))
);

--
-- Name: actividad_revision; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE actividad_revision (
    actividad_id bigint NOT NULL,
    fecha date NOT NULL
);

--
-- Name: actividad_siniestro; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE actividad_siniestro (
    actividad_id bigint NOT NULL,
    fecha date NOT NULL,
    hora time without time zone NOT NULL,
    lugar character varying(255) NOT NULL,
    conductor_es_comercial boolean DEFAULT true NOT NULL,
    conductor_nombre character varying(150) NOT NULL,
    conductor_licencia character varying(50) NOT NULL,
    licencia_foto_url character varying(500),
    danio_tercero boolean DEFAULT false NOT NULL,
    danio_tipo tipodaniotercero,
    danio_descripcion text,
    CONSTRAINT ck_siniestro_danio CHECK ((((danio_tercero = false) AND (danio_tipo IS NULL) AND (danio_descripcion IS NULL)) OR ((danio_tercero = true) AND (danio_tipo IS NOT NULL))))
);

--
-- Name: actividad_traspaso; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE actividad_traspaso (
    actividad_id bigint NOT NULL,
    fecha_inicio date NOT NULL,
    hora_inicio time without time zone NOT NULL,
    fecha_fin date,
    hora_fin time without time zone,
    comercial_nuevo_id bigint NOT NULL,
    CONSTRAINT ck_traspaso_fin CHECK (((fecha_fin IS NULL) OR (fecha_fin >= fecha_inicio)))
);

--
-- Name: seq_actividad_vehicular_codigo; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE seq_actividad_vehicular_codigo
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

--
-- Name: actividad_vehicular; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE actividad_vehicular (
    id bigint NOT NULL,
    codigo character varying(20) DEFAULT ('CV-'::text || lpad((nextval('seq_actividad_vehicular_codigo'::regclass))::text, 5, '0'::text)) NOT NULL,
    tipo tipoactividadvehicular NOT NULL,
    activo_id bigint NOT NULL,
    kilometraje integer NOT NULL,
    motivo text,
    estado estadoactividadvehicular DEFAULT 'EN_CURSO'::estadoactividadvehicular NOT NULL,
    usuario_id bigint,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    comercial_id bigint,
    personal_id bigint,
    CONSTRAINT actividad_vehicular_kilometraje_check CHECK ((kilometraje >= 0))
);

--
-- Name: actividad_vehicular_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE actividad_vehicular_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

--
-- Name: actividad_vehicular_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE actividad_vehicular_id_seq OWNED BY actividad_vehicular.id;

--
-- Name: activo; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE activo (
    id bigint NOT NULL,
    nombre character varying(255) NOT NULL,
    tipo_activo character varying(50) NOT NULL,
    codigo character varying(100) NOT NULL,
    serie character varying(100),
    imagen character varying(500),
    estado estadoactivo DEFAULT 'DISPONIBLE'::estadoactivo,
    descripcion text,
    fecha_adquision date,
    costo_adquision numeric(15,2),
    tipo_constancia tipoconstancia,
    nro_constancia character varying(100),
    lugar_id bigint,
    marca_id bigint,
    proveedor_id bigint,
    clasificacion clasificacionactivo DEFAULT 'FIJO'::clasificacionactivo NOT NULL
);

--
-- Name: activo_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE activo_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

--
-- Name: activo_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE activo_id_seq OWNED BY activo.id;

--
-- Name: baja_accesorio; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE baja_accesorio (
    baja_id bigint NOT NULL,
    accesorio_id bigint NOT NULL,
    tiene boolean NOT NULL
);

--
-- Name: bitacora_auditoria; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE bitacora_auditoria (
    id bigint NOT NULL,
    usuario_id bigint NOT NULL,
    accion character varying(20) NOT NULL,
    tabla_afectada character varying(100) NOT NULL,
    registro_id bigint NOT NULL,
    datos_anteriores jsonb,
    datos_nuevos jsonb,
    fecha timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    ip_usuario character varying(50)
);

--
-- Name: bitacora_auditoria_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE bitacora_auditoria_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

--
-- Name: bitacora_auditoria_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE bitacora_auditoria_id_seq OWNED BY bitacora_auditoria.id;

--
-- Name: celulares; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE celulares (
    activo_id bigint NOT NULL,
    modelo character varying(100),
    procesador character varying(100),
    memoria character varying(50),
    capacidad_disco character varying(50),
    imei_1 character varying(50),
    imei_2 character varying(50),
    estado_operativo character varying(20) DEFAULT 'DISPONIBLE'::character varying NOT NULL,
    fecha_baja date,
    motivo_baja text,
    accesorios text
);

--
-- Name: comentario; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE comentario (
    id bigint NOT NULL,
    nombre character varying(100),
    email character varying(150),
    mensaje text NOT NULL,
    ip character varying(64),
    leido boolean DEFAULT false NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);

--
-- Name: comentario_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE comentario_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

--
-- Name: comentario_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE comentario_id_seq OWNED BY comentario.id;

--
-- Name: contenedores; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE contenedores (
    activo_id bigint NOT NULL,
    tipo_contenedor character varying(100),
    dimensiones character varying(100),
    codigo_identificador character varying(100)
);

--
-- Name: documento_vehiculo; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE documento_vehiculo (
    id bigint NOT NULL,
    activo_id bigint NOT NULL,
    nombre character varying(120) NOT NULL,
    archivo_nombre character varying(200) NOT NULL,
    tamano_bytes integer NOT NULL,
    contenido bytea NOT NULL,
    subido_por bigint,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    actividad_id integer,
    CONSTRAINT documento_vehiculo_tamano_bytes_check CHECK ((tamano_bytes > 0))
);

--
-- Name: documento_vehiculo_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE documento_vehiculo_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

--
-- Name: documento_vehiculo_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE documento_vehiculo_id_seq OWNED BY documento_vehiculo.id;

--
-- Name: entrega_accesorio; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE entrega_accesorio (
    entrega_id bigint NOT NULL,
    accesorio_id bigint NOT NULL,
    tiene boolean NOT NULL
);

--
-- Name: equipamiento_estacion_servicio; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE equipamiento_estacion_servicio (
    activo_id bigint NOT NULL,
    tipo_equipamiento character varying(100)
);

--
-- Name: equipamiento_vehiculos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE equipamiento_vehiculos (
    activo_id bigint NOT NULL,
    tipo_equipamiento character varying(100)
);

--
-- Name: equipos_tecnologicos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE equipos_tecnologicos (
    activo_id bigint NOT NULL,
    modelo character varying(100),
    procesador character varying(100),
    memoria character varying(50),
    capacidad_disco character varying(50)
);

--
-- Name: historial_linea; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE historial_linea (
    id bigint NOT NULL,
    linea_id bigint NOT NULL,
    personal_anterior_id bigint,
    personal_nuevo_id bigint,
    plan_anterior_id bigint,
    plan_nuevo_id bigint,
    tipo_evento character varying(50) NOT NULL,
    motivo text,
    usuario_id integer,
    fecha timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    activo_anterior_id bigint,
    activo_nuevo_id bigint,
    CONSTRAINT historial_linea_tipo_evento_check CHECK (((tipo_evento)::text = ANY ((ARRAY['ASIGNACION'::character varying, 'TRANSFERENCIA'::character varying, 'CAMBIO_PLAN'::character varying, 'CAMBIO_EQUIPO'::character varying, 'EDICION'::character varying, 'BAJA'::character varying, 'REACTIVACION'::character varying])::text[])))
);

--
-- Name: historial_linea_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE historial_linea_id_seq
    AS bigint
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

--
-- Name: historial_linea_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE historial_linea_id_seq OWNED BY historial_linea.id;

--
-- Name: linea; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE linea (
    id bigint NOT NULL,
    numero character varying(10) NOT NULL,
    plan_id bigint NOT NULL,
    personal_id bigint,
    estado character varying(10) DEFAULT 'ACTIVA'::character varying NOT NULL,
    fecha_asignacion date DEFAULT CURRENT_DATE,
    fecha_baja date,
    motivo_baja text,
    observaciones text,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    activo_id bigint,
    CONSTRAINT linea_estado_check CHECK (((estado)::text = ANY ((ARRAY['ACTIVA'::character varying, 'BAJA'::character varying, 'DISPONIBLE'::character varying, 'SUSPENDIDA'::character varying])::text[])))
);

--
-- Name: linea_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE linea_id_seq
    AS bigint
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

--
-- Name: linea_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE linea_id_seq OWNED BY linea.id;

--
-- Name: lugar; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE lugar (
    id bigint NOT NULL,
    nombre character varying(255) NOT NULL,
    inicial character varying(10),
    tipo tipolugar NOT NULL
);

--
-- Name: lugar_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE lugar_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

--
-- Name: lugar_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE lugar_id_seq OWNED BY lugar.id;

--
-- Name: mantenimiento_detalle; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE mantenimiento_detalle (
    id bigint NOT NULL,
    mantenimiento_id bigint NOT NULL,
    tipo_mantenimiento_id bigint NOT NULL,
    nota text,
    realizado boolean
);

--
-- Name: mantenimiento_detalle_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE mantenimiento_detalle_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

--
-- Name: mantenimiento_detalle_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE mantenimiento_detalle_id_seq OWNED BY mantenimiento_detalle.id;

--
-- Name: marca; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE marca (
    id bigint NOT NULL,
    nombre character varying(255) NOT NULL,
    descripcion text
);

--
-- Name: marca_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE marca_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

--
-- Name: marca_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE marca_id_seq OWNED BY marca.id;

--
-- Name: modulo; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE modulo (
    id bigint NOT NULL,
    clave character varying(40) NOT NULL,
    nombre character varying(80) NOT NULL,
    descripcion text,
    ruta character varying(120) NOT NULL,
    grupo character varying(40) DEFAULT 'General'::character varying NOT NULL,
    orden integer DEFAULT 0 NOT NULL,
    activo boolean DEFAULT true NOT NULL
);

--
-- Name: modulo_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE modulo_id_seq
    AS bigint
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

--
-- Name: modulo_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE modulo_id_seq OWNED BY modulo.id;

--
-- Name: motorizados; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE motorizados (
    activo_id bigint NOT NULL,
    tipo_vehiculo character varying(100),
    motor character varying(100),
    chasis character varying(100),
    color character varying(50),
    placa character varying(10),
    modelo character varying(100),
    anho integer
);

--
-- Name: movimiento; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE movimiento (
    id bigint NOT NULL,
    codigo_movimiento character varying(100) NOT NULL,
    fecha_movimiento timestamp without time zone NOT NULL,
    responsable character varying(255) NOT NULL,
    observaciones text,
    estado estadoactivo DEFAULT 'DISPONIBLE'::estadoactivo NOT NULL,
    activo_id bigint NOT NULL,
    lugar_origen_id bigint,
    lugar_destino_id bigint,
    nuevo_activo_id bigint
);

--
-- Name: movimiento_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE movimiento_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

--
-- Name: movimiento_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE movimiento_id_seq OWNED BY movimiento.id;

--
-- Name: personal; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE personal (
    id bigint NOT NULL,
    nombre character varying(80) NOT NULL,
    departamento character varying(30) NOT NULL,
    cargo character varying(80) NOT NULL,
    estado character varying(10) DEFAULT 'ACTIVO'::character varying NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    ci character varying(20),
    zona character varying(120),
    CONSTRAINT personal_estado_check CHECK (((estado)::text = ANY ((ARRAY['ACTIVO'::character varying, 'INACTIVO'::character varying])::text[])))
);

--
-- Name: personal_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE personal_id_seq
    AS bigint
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

--
-- Name: personal_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE personal_id_seq OWNED BY personal.id;

--
-- Name: plan_telefonia; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE plan_telefonia (
    id bigint NOT NULL,
    telefonia_id bigint NOT NULL,
    nombre character varying(30) NOT NULL,
    costo numeric(10,2) DEFAULT 0.00 NOT NULL,
    estado character varying(20) DEFAULT 'DISPONIBLE'::character varying NOT NULL,
    descripcion text,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT plan_telefonia_estado_check CHECK (((estado)::text = ANY ((ARRAY['DISPONIBLE'::character varying, 'NO_DISPONIBLE'::character varying])::text[])))
);

--
-- Name: plan_telefonia_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE plan_telefonia_id_seq
    AS bigint
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

--
-- Name: plan_telefonia_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE plan_telefonia_id_seq OWNED BY plan_telefonia.id;

--
-- Name: proveedor; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE proveedor (
    id bigint NOT NULL,
    nombre character varying(255) NOT NULL,
    nit character varying(50) NOT NULL
);

--
-- Name: proveedor_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE proveedor_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

--
-- Name: proveedor_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE proveedor_id_seq OWNED BY proveedor.id;

--
-- Name: push_suscripcion; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE push_suscripcion (
    id bigint NOT NULL,
    usuario_id bigint NOT NULL,
    endpoint text NOT NULL,
    p256dh text NOT NULL,
    auth text NOT NULL,
    dispositivo character varying(200),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);

--
-- Name: push_suscripcion_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE push_suscripcion_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

--
-- Name: push_suscripcion_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE push_suscripcion_id_seq OWNED BY push_suscripcion.id;

--
-- Name: regla_alerta_km; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE regla_alerta_km (
    id bigint NOT NULL,
    tipo_mantenimiento_id bigint NOT NULL,
    cada_km integer NOT NULL,
    activo boolean DEFAULT true NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT regla_alerta_km_cada_km_check CHECK ((cada_km > 0))
);

--
-- Name: regla_alerta_km_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE regla_alerta_km_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

--
-- Name: regla_alerta_km_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE regla_alerta_km_id_seq OWNED BY regla_alerta_km.id;

--
-- Name: revision_accesorio; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE revision_accesorio (
    revision_id bigint NOT NULL,
    accesorio_id bigint NOT NULL,
    tiene boolean NOT NULL
);

--
-- Name: rol_modulo; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE rol_modulo (
    rol_id bigint NOT NULL,
    modulo_id bigint NOT NULL,
    acceso boolean DEFAULT false NOT NULL
);

--
-- Name: roles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE roles (
    id bigint NOT NULL,
    nombre character varying(50) NOT NULL,
    descripcion text,
    es_sistema boolean DEFAULT false NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);

--
-- Name: roles_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE roles_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

--
-- Name: roles_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE roles_id_seq OWNED BY roles.id;

--
-- Name: seguimiento_mantenimiento; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE seguimiento_mantenimiento (
    id bigint NOT NULL,
    solicitud_id bigint,
    actividad_id bigint,
    fecha_entrega_estimada date,
    observaciones text,
    se_quedo_en text,
    se_quedo_en_at timestamp without time zone,
    actualizado_por bigint,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT ck_seguimiento_origen CHECK (((solicitud_id IS NOT NULL) OR (actividad_id IS NOT NULL)))
);

--
-- Name: seguimiento_mantenimiento_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE seguimiento_mantenimiento_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

--
-- Name: seguimiento_mantenimiento_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE seguimiento_mantenimiento_id_seq OWNED BY seguimiento_mantenimiento.id;

--
-- Name: seq_solicitud_mantenimiento_codigo; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE seq_solicitud_mantenimiento_codigo
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

--
-- Name: siniestro_tercero; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE siniestro_tercero (
    id bigint NOT NULL,
    siniestro_id bigint NOT NULL,
    tipo character varying(20) DEFAULT 'VEHICULO'::character varying NOT NULL,
    conductor_nombre character varying(150) NOT NULL,
    licencia character varying(50) NOT NULL,
    placa character varying(15) NOT NULL,
    CONSTRAINT siniestro_tercero_tipo_check CHECK (((tipo)::text = 'VEHICULO'::text))
);

--
-- Name: siniestro_tercero_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE siniestro_tercero_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

--
-- Name: siniestro_tercero_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE siniestro_tercero_id_seq OWNED BY siniestro_tercero.id;

--
-- Name: solicitud_mantenimiento; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE solicitud_mantenimiento (
    id bigint NOT NULL,
    codigo character varying(20) DEFAULT ('SM-'::text || lpad((nextval('seq_solicitud_mantenimiento_codigo'::regclass))::text, 5, '0'::text)) NOT NULL,
    activo_id bigint NOT NULL,
    estado estadosolicitudmantenimiento DEFAULT 'PENDIENTE'::estadosolicitudmantenimiento NOT NULL,
    kilometraje integer NOT NULL,
    es_rutinario boolean DEFAULT false NOT NULL,
    es_reparacion boolean DEFAULT false NOT NULL,
    taller_id bigint,
    observaciones text,
    fecha_agenda date,
    hora_agenda_inicio time without time zone,
    hora_agenda_fin time without time zone,
    firmada_at timestamp without time zone,
    firmada_por bigint,
    firmado_url character varying(500),
    reservada_at timestamp without time zone,
    motivo_rechazo text,
    actividad_id bigint,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    comercial_id bigint NOT NULL,
    CONSTRAINT ck_solicitud_horas CHECK (((hora_agenda_fin IS NULL) OR (hora_agenda_inicio IS NULL) OR (hora_agenda_fin > hora_agenda_inicio))),
    CONSTRAINT ck_solicitud_rechazo CHECK (((estado <> 'RECHAZADA'::estadosolicitudmantenimiento) OR (motivo_rechazo IS NOT NULL))),
    CONSTRAINT ck_solicitud_servicio CHECK ((es_rutinario OR es_reparacion)),
    CONSTRAINT solicitud_mantenimiento_kilometraje_check CHECK ((kilometraje >= 0))
);

--
-- Name: solicitud_mantenimiento_detalle; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE solicitud_mantenimiento_detalle (
    id bigint NOT NULL,
    solicitud_id bigint NOT NULL,
    tipo_mantenimiento_id bigint NOT NULL,
    nota character varying(255)
);

--
-- Name: solicitud_mantenimiento_detalle_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE solicitud_mantenimiento_detalle_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

--
-- Name: solicitud_mantenimiento_detalle_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE solicitud_mantenimiento_detalle_id_seq OWNED BY solicitud_mantenimiento_detalle.id;

--
-- Name: solicitud_mantenimiento_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE solicitud_mantenimiento_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

--
-- Name: solicitud_mantenimiento_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE solicitud_mantenimiento_id_seq OWNED BY solicitud_mantenimiento.id;

--
-- Name: taller; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE taller (
    id bigint NOT NULL,
    nombre character varying(150) NOT NULL,
    direccion character varying(255) NOT NULL,
    estado character varying(10) DEFAULT 'ACTIVO'::character varying NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT taller_estado_check CHECK (((estado)::text = ANY ((ARRAY['ACTIVO'::character varying, 'INACTIVO'::character varying])::text[])))
);

--
-- Name: taller_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE taller_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

--
-- Name: taller_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE taller_id_seq OWNED BY taller.id;

--
-- Name: telefonia; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE telefonia (
    id bigint NOT NULL,
    nombre character varying(30) NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);

--
-- Name: telefonia_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE telefonia_id_seq
    AS bigint
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

--
-- Name: telefonia_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE telefonia_id_seq OWNED BY telefonia.id;

--
-- Name: terreno; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE terreno (
    activo_id bigint NOT NULL,
    folio character varying(100),
    nro_registro character varying(100),
    area numeric(15,2),
    ubicacion character varying(255)
);

--
-- Name: tipo_mantenimiento; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE tipo_mantenimiento (
    id bigint NOT NULL,
    nombre character varying(100) NOT NULL,
    detalle text,
    estado character varying(10) DEFAULT 'ACTIVO'::character varying NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT tipo_mantenimiento_estado_check CHECK (((estado)::text = ANY ((ARRAY['ACTIVO'::character varying, 'INACTIVO'::character varying])::text[])))
);

--
-- Name: tipo_mantenimiento_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE tipo_mantenimiento_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

--
-- Name: tipo_mantenimiento_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE tipo_mantenimiento_id_seq OWNED BY tipo_mantenimiento.id;

--
-- Name: usuario; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE usuario (
    id bigint NOT NULL,
    email character varying(255),
    password character varying(255) NOT NULL,
    nombre character varying(255) NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    rol_id bigint,
    usuario character varying(40),
    intentos_fallidos smallint DEFAULT 0 NOT NULL,
    bloqueado_hasta timestamp with time zone,
    personal_id bigint,
    CONSTRAINT ck_usuario_acceso CHECK (((email IS NOT NULL) OR (usuario IS NOT NULL)))
);

--
-- Name: usuario_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE usuario_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

--
-- Name: usuario_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE usuario_id_seq OWNED BY usuario.id;

--
-- Name: usuario_modulo; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE usuario_modulo (
    usuario_id bigint NOT NULL,
    modulo_id bigint NOT NULL,
    acceso boolean NOT NULL,
    updated_by bigint
);

--
-- Name: v_actividades_vehiculares; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW v_actividades_vehiculares AS
 SELECT av.id,
    av.codigo,
    av.tipo,
    av.estado,
    av.activo_id,
    mo.placa,
    a.nombre AS vehiculo,
    av.comercial_id,
    (COALESCE(per.nombre, pe.nombre))::text AS comercial,
    av.kilometraje,
    av.motivo,
    (COALESCE(p.fecha_inicio, t.fecha_inicio, r.fecha, m.fecha_inicio, s.fecha, en.fecha, ba.fecha, inc.fecha))::text AS fecha_inicio,
    to_char((COALESCE(p.hora_inicio, t.hora_inicio, m.hora_inicio, s.hora, en.hora, ba.hora, inc.hora))::interval, 'HH24:MI'::text) AS hora_inicio,
    (COALESCE(p.fecha_fin, t.fecha_fin, m.fecha_fin, en.fecha_fin))::text AS fecha_fin,
    to_char((COALESCE(p.hora_fin, t.hora_fin, m.hora_fin, en.hora_fin))::interval, 'HH24:MI'::text) AS hora_fin,
    (pn.nombre)::text AS comercial_nuevo,
    tl.nombre AS taller,
    m.validacion,
    (( SELECT count(*) AS count
           FROM actividad_foto f
          WHERE (f.actividad_id = av.id)))::integer AS total_fotos,
    av.created_at,
    s.lugar,
    s.conductor_nombre AS conductor,
    av.personal_id,
    ba.entrega_id
   FROM ((((((((((((((actividad_vehicular av
     JOIN activo a ON ((a.id = av.activo_id)))
     LEFT JOIN motorizados mo ON ((mo.activo_id = av.activo_id)))
     LEFT JOIN usuario pe ON ((pe.id = av.comercial_id)))
     LEFT JOIN personal per ON ((per.id = av.personal_id)))
     LEFT JOIN actividad_prestamo p ON ((p.actividad_id = av.id)))
     LEFT JOIN actividad_traspaso t ON ((t.actividad_id = av.id)))
     LEFT JOIN usuario pn ON ((pn.id = t.comercial_nuevo_id)))
     LEFT JOIN actividad_revision r ON ((r.actividad_id = av.id)))
     LEFT JOIN actividad_mantenimiento m ON ((m.actividad_id = av.id)))
     LEFT JOIN taller tl ON ((tl.id = m.taller_id)))
     LEFT JOIN actividad_siniestro s ON ((s.actividad_id = av.id)))
     LEFT JOIN actividad_entrega en ON ((en.actividad_id = av.id)))
     LEFT JOIN actividad_baja ba ON ((ba.actividad_id = av.id)))
     LEFT JOIN actividad_incidencia inc ON ((inc.actividad_id = av.id)));

--
-- Name: v_activos_detalle; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW v_activos_detalle AS
 SELECT a.id,
    a.nombre,
    a.tipo_activo,
    a.codigo,
    a.serie,
    a.imagen,
    a.estado,
    a.descripcion,
    a.fecha_adquision,
    a.costo_adquision,
    a.tipo_constancia,
    a.nro_constancia,
    a.lugar_id,
    a.marca_id,
    a.proveedor_id,
    a.clasificacion,
    l.nombre AS lugar_nombre,
    l.inicial AS lugar_inicial,
    m.nombre AS marca_nombre,
    p.nombre AS proveedor_nombre
   FROM (((activo a
     LEFT JOIN lugar l ON ((l.id = a.lugar_id)))
     LEFT JOIN marca m ON ((m.id = a.marca_id)))
     LEFT JOIN proveedor p ON ((p.id = a.proveedor_id)));

--
-- Name: v_vehiculos_control; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW v_vehiculos_control AS
 SELECT a.id,
    a.codigo,
    a.nombre,
    a.imagen,
    mo.placa,
    mo.modelo,
    mo.color,
    mo.anho,
    mo.tipo_vehiculo,
    a.lugar_id,
    l.nombre AS lugar,
    COALESCE(( SELECT max(GREATEST(av.kilometraje, COALESCE(p.km_devolucion, 0))) AS max
           FROM (actividad_vehicular av
             LEFT JOIN actividad_prestamo p ON ((p.actividad_id = av.id)))
          WHERE ((av.activo_id = a.id) AND (av.estado <> 'ANULADA'::estadoactividadvehicular))), 0) AS kilometraje_actual,
        CASE
            WHEN (EXISTS ( SELECT 1
               FROM (actividad_vehicular av
                 JOIN actividad_mantenimiento m ON ((m.actividad_id = av.id)))
              WHERE ((av.activo_id = a.id) AND (av.estado = 'EN_CURSO'::estadoactividadvehicular) AND (m.fecha_fin IS NULL)))) THEN 'EN_TALLER'::text
            WHEN (EXISTS ( SELECT 1
               FROM (actividad_vehicular av
                 JOIN actividad_prestamo p ON ((p.actividad_id = av.id)))
              WHERE ((av.activo_id = a.id) AND (av.estado = 'EN_CURSO'::estadoactividadvehicular) AND (p.fecha_fin IS NULL)))) THEN 'EN_PRESTAMO'::text
            WHEN (ent.actividad_id IS NOT NULL) THEN 'ASIGNADO'::text
            ELSE 'DISPONIBLE'::text
        END AS situacion,
    (ent.receptor_nombre)::character varying(255) AS comercial_actual,
    ( SELECT u.id
           FROM usuario u
          WHERE (u.personal_id = ent.personal_id)) AS comercial_actual_id,
    (( SELECT count(*) AS count
           FROM solicitud_mantenimiento s
          WHERE ((s.activo_id = a.id) AND (s.estado = ANY (ARRAY['PENDIENTE'::estadosolicitudmantenimiento, 'FIRMADA'::estadosolicitudmantenimiento])))))::integer AS solicitudes_abiertas,
    ent.personal_id AS asignado_personal_id,
    ent.receptor_cargo AS asignado_cargo,
    ent.actividad_id AS entrega_actual_id,
    (ent.fecha)::text AS asignado_desde,
    ((ent.actividad_id IS NULL) AND (NOT (EXISTS ( SELECT 1
           FROM (actividad_vehicular av
             JOIN actividad_mantenimiento m ON ((m.actividad_id = av.id)))
          WHERE ((av.activo_id = a.id) AND (av.estado = 'EN_CURSO'::estadoactividadvehicular) AND (m.fecha_fin IS NULL))))) AND (NOT (EXISTS ( SELECT 1
           FROM (actividad_vehicular av
             JOIN actividad_prestamo p ON ((p.actividad_id = av.id)))
          WHERE ((av.activo_id = a.id) AND (av.estado = 'EN_CURSO'::estadoactividadvehicular) AND (p.fecha_fin IS NULL)))))) AS disponible_acta
   FROM (((activo a
     JOIN motorizados mo ON ((mo.activo_id = a.id)))
     LEFT JOIN lugar l ON ((l.id = a.lugar_id)))
     LEFT JOIN LATERAL ( SELECT av.id AS actividad_id,
            av.personal_id,
            e.receptor_nombre,
            e.receptor_cargo,
            e.fecha
           FROM (actividad_vehicular av
             JOIN actividad_entrega e ON ((e.actividad_id = av.id)))
          WHERE ((av.activo_id = a.id) AND (av.estado = 'EN_CURSO'::estadoactividadvehicular) AND (e.fecha_fin IS NULL))
          ORDER BY av.id DESC
         LIMIT 1) ent ON (true))
  WHERE ((a.tipo_activo)::text = 'VEHICULO'::text);

--
-- Name: v_alertas_vehiculo; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW v_alertas_vehiculo AS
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
   FROM (((v_vehiculos_control v
     CROSS JOIN regla_alerta_km r)
     JOIN tipo_mantenimiento tm ON ((tm.id = r.tipo_mantenimiento_id)))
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
                  WHERE ((av.activo_id = v.id) AND (av.estado = 'FINALIZADA'::estadoactividadvehicular) AND (md.tipo_mantenimiento_id = r.tipo_mantenimiento_id) AND (md.realizado IS NOT FALSE))) AS fecha) base)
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
  WHERE (s.estado = ANY (ARRAY['PENDIENTE'::estadosolicitudmantenimiento, 'FIRMADA'::estadosolicitudmantenimiento, 'RESERVADA'::estadosolicitudmantenimiento]));

--
-- Name: v_lineas_detalle; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW v_lineas_detalle AS
 SELECT li.id,
    li.numero,
    li.estado,
    li.fecha_asignacion,
    li.fecha_baja,
    li.motivo_baja,
    li.observaciones,
    pl.id AS plan_id,
    pl.nombre AS plan_nombre,
    pl.costo AS plan_costo,
    t.id AS telefonia_id,
    t.nombre AS telefonia_nombre,
    pe.id AS personal_id,
    pe.nombre AS personal_nombre,
    pe.departamento,
    pe.cargo,
    a.id AS activo_id,
    a.codigo AS activo_codigo,
    a.nombre AS activo_nombre
   FROM ((((linea li
     JOIN plan_telefonia pl ON ((pl.id = li.plan_id)))
     JOIN telefonia t ON ((t.id = pl.telefonia_id)))
     LEFT JOIN personal pe ON ((pe.id = li.personal_id)))
     LEFT JOIN activo a ON ((a.id = li.activo_id)));

--
-- Name: v_permisos_efectivos; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW v_permisos_efectivos AS
 SELECT u.id AS usuario_id,
    u.nombre AS usuario,
    u.email,
    r.nombre AS rol,
    m.id AS modulo_id,
    m.clave,
    m.nombre AS modulo,
    m.grupo,
    m.orden,
        CASE
            WHEN ((r.nombre)::text = 'Administrador'::text) THEN true
            ELSE COALESCE(um.acceso, rm.acceso, false)
        END AS acceso,
        CASE
            WHEN ((r.nombre)::text = 'Administrador'::text) THEN 'sistema'::text
            WHEN (um.acceso IS NOT NULL) THEN 'usuario'::text
            ELSE 'rol'::text
        END AS origen
   FROM ((((usuario u
     LEFT JOIN roles r ON ((r.id = u.rol_id)))
     CROSS JOIN modulo m)
     LEFT JOIN rol_modulo rm ON (((rm.rol_id = u.rol_id) AND (rm.modulo_id = m.id))))
     LEFT JOIN usuario_modulo um ON (((um.usuario_id = u.id) AND (um.modulo_id = m.id))))
  WHERE m.activo;

--
-- Name: v_resumen_inventario; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW v_resumen_inventario AS
 SELECT COALESCE(l.nombre, 'Sin lugar'::character varying) AS lugar,
    a.estado,
    a.clasificacion,
    count(*) AS cantidad,
    COALESCE(sum(a.costo_adquision), (0)::numeric) AS valor_total
   FROM (activo a
     LEFT JOIN lugar l ON ((l.id = a.lugar_id)))
  GROUP BY COALESCE(l.nombre, 'Sin lugar'::character varying), a.estado, a.clasificacion;

--
-- Name: accesorio id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY accesorio ALTER COLUMN id SET DEFAULT nextval('accesorio_id_seq'::regclass);

--
-- Name: actividad_foto id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY actividad_foto ALTER COLUMN id SET DEFAULT nextval('actividad_foto_id_seq'::regclass);

--
-- Name: actividad_vehicular id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY actividad_vehicular ALTER COLUMN id SET DEFAULT nextval('actividad_vehicular_id_seq'::regclass);

--
-- Name: activo id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY activo ALTER COLUMN id SET DEFAULT nextval('activo_id_seq'::regclass);

--
-- Name: bitacora_auditoria id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY bitacora_auditoria ALTER COLUMN id SET DEFAULT nextval('bitacora_auditoria_id_seq'::regclass);

--
-- Name: comentario id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY comentario ALTER COLUMN id SET DEFAULT nextval('comentario_id_seq'::regclass);

--
-- Name: documento_vehiculo id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY documento_vehiculo ALTER COLUMN id SET DEFAULT nextval('documento_vehiculo_id_seq'::regclass);

--
-- Name: historial_linea id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY historial_linea ALTER COLUMN id SET DEFAULT nextval('historial_linea_id_seq'::regclass);

--
-- Name: linea id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY linea ALTER COLUMN id SET DEFAULT nextval('linea_id_seq'::regclass);

--
-- Name: lugar id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY lugar ALTER COLUMN id SET DEFAULT nextval('lugar_id_seq'::regclass);

--
-- Name: mantenimiento_detalle id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY mantenimiento_detalle ALTER COLUMN id SET DEFAULT nextval('mantenimiento_detalle_id_seq'::regclass);

--
-- Name: marca id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY marca ALTER COLUMN id SET DEFAULT nextval('marca_id_seq'::regclass);

--
-- Name: modulo id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY modulo ALTER COLUMN id SET DEFAULT nextval('modulo_id_seq'::regclass);

--
-- Name: movimiento id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY movimiento ALTER COLUMN id SET DEFAULT nextval('movimiento_id_seq'::regclass);

--
-- Name: personal id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY personal ALTER COLUMN id SET DEFAULT nextval('personal_id_seq'::regclass);

--
-- Name: plan_telefonia id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY plan_telefonia ALTER COLUMN id SET DEFAULT nextval('plan_telefonia_id_seq'::regclass);

--
-- Name: proveedor id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY proveedor ALTER COLUMN id SET DEFAULT nextval('proveedor_id_seq'::regclass);

--
-- Name: push_suscripcion id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY push_suscripcion ALTER COLUMN id SET DEFAULT nextval('push_suscripcion_id_seq'::regclass);

--
-- Name: regla_alerta_km id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY regla_alerta_km ALTER COLUMN id SET DEFAULT nextval('regla_alerta_km_id_seq'::regclass);

--
-- Name: roles id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY roles ALTER COLUMN id SET DEFAULT nextval('roles_id_seq'::regclass);

--
-- Name: seguimiento_mantenimiento id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY seguimiento_mantenimiento ALTER COLUMN id SET DEFAULT nextval('seguimiento_mantenimiento_id_seq'::regclass);

--
-- Name: siniestro_tercero id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY siniestro_tercero ALTER COLUMN id SET DEFAULT nextval('siniestro_tercero_id_seq'::regclass);

--
-- Name: solicitud_mantenimiento id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY solicitud_mantenimiento ALTER COLUMN id SET DEFAULT nextval('solicitud_mantenimiento_id_seq'::regclass);

--
-- Name: solicitud_mantenimiento_detalle id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY solicitud_mantenimiento_detalle ALTER COLUMN id SET DEFAULT nextval('solicitud_mantenimiento_detalle_id_seq'::regclass);

--
-- Name: taller id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY taller ALTER COLUMN id SET DEFAULT nextval('taller_id_seq'::regclass);

--
-- Name: telefonia id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY telefonia ALTER COLUMN id SET DEFAULT nextval('telefonia_id_seq'::regclass);

--
-- Name: tipo_mantenimiento id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY tipo_mantenimiento ALTER COLUMN id SET DEFAULT nextval('tipo_mantenimiento_id_seq'::regclass);

--
-- Name: usuario id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY usuario ALTER COLUMN id SET DEFAULT nextval('usuario_id_seq'::regclass);

--
-- Name: accesorio accesorio_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY accesorio
    ADD CONSTRAINT accesorio_pkey PRIMARY KEY (id);

--
-- Name: actividad_baja actividad_baja_entrega_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY actividad_baja
    ADD CONSTRAINT actividad_baja_entrega_id_key UNIQUE (entrega_id);

--
-- Name: actividad_baja actividad_baja_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY actividad_baja
    ADD CONSTRAINT actividad_baja_pkey PRIMARY KEY (actividad_id);

--
-- Name: actividad_entrega actividad_entrega_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY actividad_entrega
    ADD CONSTRAINT actividad_entrega_pkey PRIMARY KEY (actividad_id);

--
-- Name: actividad_foto actividad_foto_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY actividad_foto
    ADD CONSTRAINT actividad_foto_pkey PRIMARY KEY (id);

--
-- Name: actividad_incidencia actividad_incidencia_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY actividad_incidencia
    ADD CONSTRAINT actividad_incidencia_pkey PRIMARY KEY (actividad_id);

--
-- Name: actividad_mantenimiento actividad_mantenimiento_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY actividad_mantenimiento
    ADD CONSTRAINT actividad_mantenimiento_pkey PRIMARY KEY (actividad_id);

--
-- Name: actividad_prestamo actividad_prestamo_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY actividad_prestamo
    ADD CONSTRAINT actividad_prestamo_pkey PRIMARY KEY (actividad_id);

--
-- Name: actividad_revision actividad_revision_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY actividad_revision
    ADD CONSTRAINT actividad_revision_pkey PRIMARY KEY (actividad_id);

--
-- Name: actividad_siniestro actividad_siniestro_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY actividad_siniestro
    ADD CONSTRAINT actividad_siniestro_pkey PRIMARY KEY (actividad_id);

--
-- Name: actividad_traspaso actividad_traspaso_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY actividad_traspaso
    ADD CONSTRAINT actividad_traspaso_pkey PRIMARY KEY (actividad_id);

--
-- Name: actividad_vehicular actividad_vehicular_codigo_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY actividad_vehicular
    ADD CONSTRAINT actividad_vehicular_codigo_key UNIQUE (codigo);

--
-- Name: actividad_vehicular actividad_vehicular_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY actividad_vehicular
    ADD CONSTRAINT actividad_vehicular_pkey PRIMARY KEY (id);

--
-- Name: activo activo_codigo_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY activo
    ADD CONSTRAINT activo_codigo_key UNIQUE (codigo);

--
-- Name: activo activo_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY activo
    ADD CONSTRAINT activo_pkey PRIMARY KEY (id);

--
-- Name: baja_accesorio baja_accesorio_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY baja_accesorio
    ADD CONSTRAINT baja_accesorio_pkey PRIMARY KEY (baja_id, accesorio_id);

--
-- Name: bitacora_auditoria bitacora_auditoria_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY bitacora_auditoria
    ADD CONSTRAINT bitacora_auditoria_pkey PRIMARY KEY (id);

--
-- Name: celulares celulares_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY celulares
    ADD CONSTRAINT celulares_pkey PRIMARY KEY (activo_id);

--
-- Name: comentario comentario_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY comentario
    ADD CONSTRAINT comentario_pkey PRIMARY KEY (id);

--
-- Name: contenedores contenedores_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY contenedores
    ADD CONSTRAINT contenedores_pkey PRIMARY KEY (activo_id);

--
-- Name: documento_vehiculo documento_vehiculo_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY documento_vehiculo
    ADD CONSTRAINT documento_vehiculo_pkey PRIMARY KEY (id);

--
-- Name: entrega_accesorio entrega_accesorio_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY entrega_accesorio
    ADD CONSTRAINT entrega_accesorio_pkey PRIMARY KEY (entrega_id, accesorio_id);

--
-- Name: equipamiento_estacion_servicio equipamiento_estacion_servicio_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY equipamiento_estacion_servicio
    ADD CONSTRAINT equipamiento_estacion_servicio_pkey PRIMARY KEY (activo_id);

--
-- Name: equipamiento_vehiculos equipamiento_vehiculos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY equipamiento_vehiculos
    ADD CONSTRAINT equipamiento_vehiculos_pkey PRIMARY KEY (activo_id);

--
-- Name: equipos_tecnologicos equipos_tecnologicos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY equipos_tecnologicos
    ADD CONSTRAINT equipos_tecnologicos_pkey PRIMARY KEY (activo_id);

--
-- Name: historial_linea historial_linea_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY historial_linea
    ADD CONSTRAINT historial_linea_pkey PRIMARY KEY (id);

--
-- Name: linea linea_numero_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY linea
    ADD CONSTRAINT linea_numero_key UNIQUE (numero);

--
-- Name: linea linea_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY linea
    ADD CONSTRAINT linea_pkey PRIMARY KEY (id);

--
-- Name: lugar lugar_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY lugar
    ADD CONSTRAINT lugar_pkey PRIMARY KEY (id);

--
-- Name: mantenimiento_detalle mantenimiento_detalle_mantenimiento_id_tipo_mantenimiento_i_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY mantenimiento_detalle
    ADD CONSTRAINT mantenimiento_detalle_mantenimiento_id_tipo_mantenimiento_i_key UNIQUE (mantenimiento_id, tipo_mantenimiento_id);

--
-- Name: mantenimiento_detalle mantenimiento_detalle_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY mantenimiento_detalle
    ADD CONSTRAINT mantenimiento_detalle_pkey PRIMARY KEY (id);

--
-- Name: marca marca_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY marca
    ADD CONSTRAINT marca_pkey PRIMARY KEY (id);

--
-- Name: modulo modulo_clave_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY modulo
    ADD CONSTRAINT modulo_clave_key UNIQUE (clave);

--
-- Name: modulo modulo_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY modulo
    ADD CONSTRAINT modulo_pkey PRIMARY KEY (id);

--
-- Name: motorizados motorizados_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY motorizados
    ADD CONSTRAINT motorizados_pkey PRIMARY KEY (activo_id);

--
-- Name: movimiento movimiento_codigo_movimiento_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY movimiento
    ADD CONSTRAINT movimiento_codigo_movimiento_key UNIQUE (codigo_movimiento);

--
-- Name: movimiento movimiento_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY movimiento
    ADD CONSTRAINT movimiento_pkey PRIMARY KEY (id);

--
-- Name: personal personal_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY personal
    ADD CONSTRAINT personal_pkey PRIMARY KEY (id);

--
-- Name: plan_telefonia plan_telefonia_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY plan_telefonia
    ADD CONSTRAINT plan_telefonia_pkey PRIMARY KEY (id);

--
-- Name: proveedor proveedor_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY proveedor
    ADD CONSTRAINT proveedor_pkey PRIMARY KEY (id);

--
-- Name: push_suscripcion push_suscripcion_endpoint_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY push_suscripcion
    ADD CONSTRAINT push_suscripcion_endpoint_key UNIQUE (endpoint);

--
-- Name: push_suscripcion push_suscripcion_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY push_suscripcion
    ADD CONSTRAINT push_suscripcion_pkey PRIMARY KEY (id);

--
-- Name: regla_alerta_km regla_alerta_km_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY regla_alerta_km
    ADD CONSTRAINT regla_alerta_km_pkey PRIMARY KEY (id);

--
-- Name: regla_alerta_km regla_alerta_km_tipo_mantenimiento_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY regla_alerta_km
    ADD CONSTRAINT regla_alerta_km_tipo_mantenimiento_id_key UNIQUE (tipo_mantenimiento_id);

--
-- Name: revision_accesorio revision_accesorio_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY revision_accesorio
    ADD CONSTRAINT revision_accesorio_pkey PRIMARY KEY (revision_id, accesorio_id);

--
-- Name: rol_modulo rol_modulo_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY rol_modulo
    ADD CONSTRAINT rol_modulo_pkey PRIMARY KEY (rol_id, modulo_id);

--
-- Name: roles roles_nombre_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY roles
    ADD CONSTRAINT roles_nombre_key UNIQUE (nombre);

--
-- Name: roles roles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY roles
    ADD CONSTRAINT roles_pkey PRIMARY KEY (id);

--
-- Name: seguimiento_mantenimiento seguimiento_mantenimiento_actividad_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY seguimiento_mantenimiento
    ADD CONSTRAINT seguimiento_mantenimiento_actividad_id_key UNIQUE (actividad_id);

--
-- Name: seguimiento_mantenimiento seguimiento_mantenimiento_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY seguimiento_mantenimiento
    ADD CONSTRAINT seguimiento_mantenimiento_pkey PRIMARY KEY (id);

--
-- Name: seguimiento_mantenimiento seguimiento_mantenimiento_solicitud_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY seguimiento_mantenimiento
    ADD CONSTRAINT seguimiento_mantenimiento_solicitud_id_key UNIQUE (solicitud_id);

--
-- Name: siniestro_tercero siniestro_tercero_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY siniestro_tercero
    ADD CONSTRAINT siniestro_tercero_pkey PRIMARY KEY (id);

--
-- Name: solicitud_mantenimiento solicitud_mantenimiento_codigo_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY solicitud_mantenimiento
    ADD CONSTRAINT solicitud_mantenimiento_codigo_key UNIQUE (codigo);

--
-- Name: solicitud_mantenimiento_detalle solicitud_mantenimiento_detal_solicitud_id_tipo_mantenimien_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY solicitud_mantenimiento_detalle
    ADD CONSTRAINT solicitud_mantenimiento_detal_solicitud_id_tipo_mantenimien_key UNIQUE (solicitud_id, tipo_mantenimiento_id);

--
-- Name: solicitud_mantenimiento_detalle solicitud_mantenimiento_detalle_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY solicitud_mantenimiento_detalle
    ADD CONSTRAINT solicitud_mantenimiento_detalle_pkey PRIMARY KEY (id);

--
-- Name: solicitud_mantenimiento solicitud_mantenimiento_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY solicitud_mantenimiento
    ADD CONSTRAINT solicitud_mantenimiento_pkey PRIMARY KEY (id);

--
-- Name: taller taller_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY taller
    ADD CONSTRAINT taller_pkey PRIMARY KEY (id);

--
-- Name: telefonia telefonia_nombre_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY telefonia
    ADD CONSTRAINT telefonia_nombre_key UNIQUE (nombre);

--
-- Name: telefonia telefonia_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY telefonia
    ADD CONSTRAINT telefonia_pkey PRIMARY KEY (id);

--
-- Name: terreno terreno_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY terreno
    ADD CONSTRAINT terreno_pkey PRIMARY KEY (activo_id);

--
-- Name: tipo_mantenimiento tipo_mantenimiento_nombre_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY tipo_mantenimiento
    ADD CONSTRAINT tipo_mantenimiento_nombre_key UNIQUE (nombre);

--
-- Name: tipo_mantenimiento tipo_mantenimiento_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY tipo_mantenimiento
    ADD CONSTRAINT tipo_mantenimiento_pkey PRIMARY KEY (id);

--
-- Name: usuario usuario_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY usuario
    ADD CONSTRAINT usuario_email_key UNIQUE (email);

--
-- Name: usuario_modulo usuario_modulo_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY usuario_modulo
    ADD CONSTRAINT usuario_modulo_pkey PRIMARY KEY (usuario_id, modulo_id);

--
-- Name: usuario usuario_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY usuario
    ADD CONSTRAINT usuario_pkey PRIMARY KEY (id);

--
-- Name: idx_accesorio_estado; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_accesorio_estado ON accesorio USING btree (estado);

--
-- Name: idx_accesorio_tipo_vehiculo; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_accesorio_tipo_vehiculo ON accesorio USING btree (tipo_vehiculo);

--
-- Name: idx_actividad_foto_act; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_actividad_foto_act ON actividad_foto USING btree (actividad_id);

--
-- Name: idx_actividad_mantenimiento_validado_por; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_actividad_mantenimiento_validado_por ON actividad_mantenimiento USING btree (validado_por);

--
-- Name: idx_activo_clasificacion; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_activo_clasificacion ON activo USING btree (clasificacion);

--
-- Name: idx_activo_estado; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_activo_estado ON activo USING btree (estado);

--
-- Name: idx_activo_fecha_adquision; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_activo_fecha_adquision ON activo USING btree (fecha_adquision);

--
-- Name: idx_activo_lugar_estado; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_activo_lugar_estado ON activo USING btree (lugar_id, estado);

--
-- Name: idx_activo_lugar_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_activo_lugar_id ON activo USING btree (lugar_id);

--
-- Name: idx_activo_marca_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_activo_marca_id ON activo USING btree (marca_id);

--
-- Name: idx_activo_nombre; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_activo_nombre ON activo USING btree (nombre);

--
-- Name: idx_activo_proveedor_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_activo_proveedor_id ON activo USING btree (proveedor_id);

--
-- Name: idx_activo_tipo_activo; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_activo_tipo_activo ON activo USING btree (tipo_activo);

--
-- Name: idx_actvehic_activo_fecha; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_actvehic_activo_fecha ON actividad_vehicular USING btree (activo_id, created_at DESC);

--
-- Name: idx_actvehic_comercial; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_actvehic_comercial ON actividad_vehicular USING btree (comercial_id);

--
-- Name: idx_actvehic_estado; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_actvehic_estado ON actividad_vehicular USING btree (estado);

--
-- Name: idx_actvehic_personal; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_actvehic_personal ON actividad_vehicular USING btree (personal_id);

--
-- Name: idx_actvehic_tipo; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_actvehic_tipo ON actividad_vehicular USING btree (tipo);

--
-- Name: idx_actvehic_usuario; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_actvehic_usuario ON actividad_vehicular USING btree (usuario_id);

--
-- Name: idx_baja_acc_acc; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_baja_acc_acc ON baja_accesorio USING btree (accesorio_id);

--
-- Name: idx_bitacora_accion; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_bitacora_accion ON bitacora_auditoria USING btree (accion);

--
-- Name: idx_bitacora_fecha; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_bitacora_fecha ON bitacora_auditoria USING btree (fecha);

--
-- Name: idx_bitacora_registro; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_bitacora_registro ON bitacora_auditoria USING btree (registro_id);

--
-- Name: idx_bitacora_tabla; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_bitacora_tabla ON bitacora_auditoria USING btree (tabla_afectada);

--
-- Name: idx_bitacora_tabla_reg; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_bitacora_tabla_reg ON bitacora_auditoria USING btree (tabla_afectada, registro_id);

--
-- Name: idx_bitacora_usuario; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_bitacora_usuario ON bitacora_auditoria USING btree (usuario_id);

--
-- Name: idx_celulares_estado_operativo; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_celulares_estado_operativo ON celulares USING btree (estado_operativo);

--
-- Name: idx_celulares_imei_1; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_celulares_imei_1 ON celulares USING btree (imei_1);

--
-- Name: idx_celulares_imei_2; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_celulares_imei_2 ON celulares USING btree (imei_2);

--
-- Name: idx_comentario_created_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_comentario_created_at ON comentario USING btree (created_at DESC);

--
-- Name: idx_comentario_sin_leer; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_comentario_sin_leer ON comentario USING btree (created_at DESC) WHERE (leido = false);

--
-- Name: idx_contenedores_codigo_ident; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_contenedores_codigo_ident ON contenedores USING btree (codigo_identificador);

--
-- Name: idx_documento_vehiculo_actividad_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_documento_vehiculo_actividad_id ON documento_vehiculo USING btree (actividad_id);

--
-- Name: idx_documento_vehiculo_activo; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_documento_vehiculo_activo ON documento_vehiculo USING btree (activo_id);

--
-- Name: idx_documento_vehiculo_subido_por; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_documento_vehiculo_subido_por ON documento_vehiculo USING btree (subido_por);

--
-- Name: idx_entrega_acc_acc; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_entrega_acc_acc ON entrega_accesorio USING btree (accesorio_id);

--
-- Name: idx_entrega_vigente; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_entrega_vigente ON actividad_entrega USING btree (actividad_id) WHERE (fecha_fin IS NULL);

--
-- Name: idx_equip_estacion_tipo; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_equip_estacion_tipo ON equipamiento_estacion_servicio USING btree (tipo_equipamiento);

--
-- Name: idx_historial_linea_activo_ant; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_historial_linea_activo_ant ON historial_linea USING btree (activo_anterior_id);

--
-- Name: idx_historial_linea_activo_nuevo; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_historial_linea_activo_nuevo ON historial_linea USING btree (activo_nuevo_id);

--
-- Name: idx_historial_linea_fecha; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_historial_linea_fecha ON historial_linea USING btree (fecha DESC);

--
-- Name: idx_historial_linea_linea_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_historial_linea_linea_id ON historial_linea USING btree (linea_id);

--
-- Name: idx_historial_linea_pers_ant; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_historial_linea_pers_ant ON historial_linea USING btree (personal_anterior_id);

--
-- Name: idx_historial_linea_pers_nuevo; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_historial_linea_pers_nuevo ON historial_linea USING btree (personal_nuevo_id);

--
-- Name: idx_historial_linea_plan_anterior_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_historial_linea_plan_anterior_id ON historial_linea USING btree (plan_anterior_id);

--
-- Name: idx_historial_linea_plan_nuevo_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_historial_linea_plan_nuevo_id ON historial_linea USING btree (plan_nuevo_id);

--
-- Name: idx_historial_linea_tipo_evento; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_historial_linea_tipo_evento ON historial_linea USING btree (tipo_evento);

--
-- Name: idx_historial_linea_usuario_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_historial_linea_usuario_id ON historial_linea USING btree (usuario_id);

--
-- Name: idx_linea_activo_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_linea_activo_id ON linea USING btree (activo_id);

--
-- Name: idx_linea_estado; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_linea_estado ON linea USING btree (estado);

--
-- Name: idx_linea_fecha_asignacion; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_linea_fecha_asignacion ON linea USING btree (fecha_asignacion DESC);

--
-- Name: idx_linea_personal_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_linea_personal_id ON linea USING btree (personal_id);

--
-- Name: idx_linea_plan_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_linea_plan_id ON linea USING btree (plan_id);

--
-- Name: idx_lugar_nombre; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lugar_nombre ON lugar USING btree (nombre);

--
-- Name: idx_mant_detalle_mant; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_mant_detalle_mant ON mantenimiento_detalle USING btree (mantenimiento_id);

--
-- Name: idx_mant_detalle_tipo; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_mant_detalle_tipo ON mantenimiento_detalle USING btree (tipo_mantenimiento_id);

--
-- Name: idx_mantenimiento_abierto; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_mantenimiento_abierto ON actividad_mantenimiento USING btree (actividad_id) WHERE (fecha_fin IS NULL);

--
-- Name: idx_mantenimiento_taller; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_mantenimiento_taller ON actividad_mantenimiento USING btree (taller_id);

--
-- Name: idx_mantenimiento_validacion; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_mantenimiento_validacion ON actividad_mantenimiento USING btree (validacion);

--
-- Name: idx_marca_nombre; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_marca_nombre ON marca USING btree (nombre);

--
-- Name: idx_motorizados_placa; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_motorizados_placa ON motorizados USING btree (placa);

--
-- Name: idx_movimiento_activo_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_movimiento_activo_id ON movimiento USING btree (activo_id);

--
-- Name: idx_movimiento_destino; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_movimiento_destino ON movimiento USING btree (lugar_destino_id);

--
-- Name: idx_movimiento_fecha; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_movimiento_fecha ON movimiento USING btree (fecha_movimiento);

--
-- Name: idx_movimiento_nuevo_activo; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_movimiento_nuevo_activo ON movimiento USING btree (nuevo_activo_id);

--
-- Name: idx_movimiento_origen; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_movimiento_origen ON movimiento USING btree (lugar_origen_id);

--
-- Name: idx_personal_departamento; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_personal_departamento ON personal USING btree (departamento);

--
-- Name: idx_personal_estado; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_personal_estado ON personal USING btree (estado);

--
-- Name: idx_personal_nombre; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_personal_nombre ON personal USING btree (nombre);

--
-- Name: idx_plan_telefonia_estado; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_plan_telefonia_estado ON plan_telefonia USING btree (estado);

--
-- Name: idx_plan_telefonia_telefonia_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_plan_telefonia_telefonia_id ON plan_telefonia USING btree (telefonia_id);

--
-- Name: idx_prestamo_abierto; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_prestamo_abierto ON actividad_prestamo USING btree (actividad_id) WHERE (fecha_fin IS NULL);

--
-- Name: idx_prestamo_fechas; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_prestamo_fechas ON actividad_prestamo USING btree (fecha_inicio, fecha_fin);

--
-- Name: idx_proveedor_nombre; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_proveedor_nombre ON proveedor USING btree (nombre);

--
-- Name: idx_push_suscripcion_usuario; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_push_suscripcion_usuario ON push_suscripcion USING btree (usuario_id);

--
-- Name: idx_rev_accesorio_acc; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_rev_accesorio_acc ON revision_accesorio USING btree (accesorio_id);

--
-- Name: idx_rol_modulo_modulo_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_rol_modulo_modulo_id ON rol_modulo USING btree (modulo_id);

--
-- Name: idx_seguimiento_mantenimiento_actualizado_por; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_seguimiento_mantenimiento_actualizado_por ON seguimiento_mantenimiento USING btree (actualizado_por);

--
-- Name: idx_siniestro_fecha; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_siniestro_fecha ON actividad_siniestro USING btree (fecha DESC);

--
-- Name: idx_siniestro_tercero; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_siniestro_tercero ON siniestro_tercero USING btree (siniestro_id);

--
-- Name: idx_solicitud_activo; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_solicitud_activo ON solicitud_mantenimiento USING btree (activo_id, estado);

--
-- Name: idx_solicitud_comercial; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_solicitud_comercial ON solicitud_mantenimiento USING btree (comercial_id);

--
-- Name: idx_solicitud_estado; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_solicitud_estado ON solicitud_mantenimiento USING btree (estado, created_at DESC);

--
-- Name: idx_solicitud_mantenimiento_actividad_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_solicitud_mantenimiento_actividad_id ON solicitud_mantenimiento USING btree (actividad_id);

--
-- Name: idx_solicitud_mantenimiento_detalle_tipo_mantenimiento_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_solicitud_mantenimiento_detalle_tipo_mantenimiento_id ON solicitud_mantenimiento_detalle USING btree (tipo_mantenimiento_id);

--
-- Name: idx_solicitud_mantenimiento_firmada_por; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_solicitud_mantenimiento_firmada_por ON solicitud_mantenimiento USING btree (firmada_por);

--
-- Name: idx_solicitud_mantenimiento_taller_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_solicitud_mantenimiento_taller_id ON solicitud_mantenimiento USING btree (taller_id);

--
-- Name: idx_taller_estado; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_taller_estado ON taller USING btree (estado);

--
-- Name: idx_taller_nombre; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_taller_nombre ON taller USING btree (nombre);

--
-- Name: idx_tipo_mantenimiento_estado; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_tipo_mantenimiento_estado ON tipo_mantenimiento USING btree (estado);

--
-- Name: idx_traspaso_comercial_nuevo; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_traspaso_comercial_nuevo ON actividad_traspaso USING btree (comercial_nuevo_id);

--
-- Name: idx_usuario_modulo_modulo_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_usuario_modulo_modulo_id ON usuario_modulo USING btree (modulo_id);

--
-- Name: idx_usuario_modulo_updated_by; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_usuario_modulo_updated_by ON usuario_modulo USING btree (updated_by);

--
-- Name: idx_usuario_rol_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_usuario_rol_id ON usuario USING btree (rol_id);

--
-- Name: uq_solicitud_abierta_por_comercial; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_solicitud_abierta_por_comercial ON solicitud_mantenimiento USING btree (comercial_id) WHERE (estado = ANY (ARRAY['PENDIENTE'::estadosolicitudmantenimiento, 'FIRMADA'::estadosolicitudmantenimiento, 'RESERVADA'::estadosolicitudmantenimiento]));

--
-- Name: uq_usuario_login; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_usuario_login ON usuario USING btree (lower((usuario)::text)) WHERE (usuario IS NOT NULL);

--
-- Name: uq_usuario_personal; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_usuario_personal ON usuario USING btree (personal_id) WHERE (personal_id IS NOT NULL);

--
-- Name: actividad_vehicular trg_actvehic_km; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_actvehic_km BEFORE INSERT OR UPDATE OF kilometraje ON actividad_vehicular FOR EACH ROW EXECUTE FUNCTION trg_kilometraje_no_retrocede();

--
-- Name: actividad_vehicular trg_actvehic_solo_vehiculos; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_actvehic_solo_vehiculos BEFORE INSERT OR UPDATE OF activo_id ON actividad_vehicular FOR EACH ROW EXECUTE FUNCTION trg_solo_vehiculos();

--
-- Name: actividad_vehicular trg_actvehic_updated; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_actvehic_updated BEFORE UPDATE ON actividad_vehicular FOR EACH ROW EXECUTE FUNCTION trg_set_updated_at();

--
-- Name: actividad_baja trg_baja_cierra; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_baja_cierra AFTER INSERT ON actividad_baja FOR EACH ROW EXECUTE FUNCTION trg_baja_cierra_entrega();

--
-- Name: actividad_baja trg_baja_finalizar; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_baja_finalizar AFTER INSERT ON actividad_baja FOR EACH ROW EXECUTE FUNCTION trg_finalizar_actividad();

--
-- Name: actividad_baja trg_baja_tipo; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_baja_tipo BEFORE INSERT ON actividad_baja FOR EACH ROW EXECUTE FUNCTION trg_tipo_actividad_coincide();

--
-- Name: actividad_baja trg_baja_valida; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_baja_valida BEFORE INSERT ON actividad_baja FOR EACH ROW EXECUTE FUNCTION trg_baja_valida();

--
-- Name: bitacora_auditoria trg_bitacora_inmutable; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_bitacora_inmutable BEFORE UPDATE ON bitacora_auditoria FOR EACH ROW EXECUTE FUNCTION trg_bitacora_inmutable();

--
-- Name: actividad_entrega trg_entrega_finalizar; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_entrega_finalizar AFTER INSERT OR UPDATE ON actividad_entrega FOR EACH ROW EXECUTE FUNCTION trg_finalizar_actividad();

--
-- Name: actividad_entrega trg_entrega_tipo; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_entrega_tipo BEFORE INSERT ON actividad_entrega FOR EACH ROW EXECUTE FUNCTION trg_tipo_actividad_coincide();

--
-- Name: actividad_entrega trg_entrega_unica; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_entrega_unica BEFORE INSERT OR UPDATE ON actividad_entrega FOR EACH ROW EXECUTE FUNCTION trg_entrega_unica();

--
-- Name: actividad_foto trg_foto_max; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_foto_max BEFORE INSERT ON actividad_foto FOR EACH ROW EXECUTE FUNCTION trg_max_fotos();

--
-- Name: linea trg_linea_updated; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_linea_updated BEFORE UPDATE ON linea FOR EACH ROW EXECUTE FUNCTION trg_set_updated_at();

--
-- Name: actividad_mantenimiento trg_mant_cruce; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_mant_cruce BEFORE INSERT OR UPDATE ON actividad_mantenimiento FOR EACH ROW EXECUTE FUNCTION trg_sin_cruce_actividad();

--
-- Name: actividad_mantenimiento trg_mant_finalizar; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_mant_finalizar AFTER INSERT OR UPDATE ON actividad_mantenimiento FOR EACH ROW EXECUTE FUNCTION trg_finalizar_actividad();

--
-- Name: actividad_mantenimiento trg_mant_tipo; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_mant_tipo BEFORE INSERT ON actividad_mantenimiento FOR EACH ROW EXECUTE FUNCTION trg_tipo_actividad_coincide();

--
-- Name: actividad_mantenimiento trg_mant_validar; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_mant_validar BEFORE INSERT OR UPDATE ON actividad_mantenimiento FOR EACH ROW EXECUTE FUNCTION trg_validar_mantenimiento();

--
-- Name: modulo trg_modulo_nuevo; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_modulo_nuevo AFTER INSERT ON modulo FOR EACH ROW EXECUTE FUNCTION trg_modulo_nuevo();

--
-- Name: personal trg_personal_updated; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_personal_updated BEFORE UPDATE ON personal FOR EACH ROW EXECUTE FUNCTION trg_set_updated_at();

--
-- Name: plan_telefonia trg_plan_telefonia_updated; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_plan_telefonia_updated BEFORE UPDATE ON plan_telefonia FOR EACH ROW EXECUTE FUNCTION trg_set_updated_at();

--
-- Name: actividad_prestamo trg_prestamo_cruce; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_prestamo_cruce BEFORE INSERT OR UPDATE ON actividad_prestamo FOR EACH ROW EXECUTE FUNCTION trg_sin_cruce_actividad();

--
-- Name: actividad_prestamo trg_prestamo_finalizar; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_prestamo_finalizar AFTER INSERT OR UPDATE ON actividad_prestamo FOR EACH ROW EXECUTE FUNCTION trg_finalizar_actividad();

--
-- Name: actividad_prestamo trg_prestamo_tipo; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_prestamo_tipo BEFORE INSERT ON actividad_prestamo FOR EACH ROW EXECUTE FUNCTION trg_tipo_actividad_coincide();

--
-- Name: actividad_revision trg_revision_finalizar; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_revision_finalizar AFTER INSERT ON actividad_revision FOR EACH ROW EXECUTE FUNCTION trg_finalizar_actividad();

--
-- Name: actividad_revision trg_revision_tipo; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_revision_tipo BEFORE INSERT ON actividad_revision FOR EACH ROW EXECUTE FUNCTION trg_tipo_actividad_coincide();

--
-- Name: rol_modulo trg_rol_modulo_admin; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_rol_modulo_admin BEFORE INSERT OR UPDATE ON rol_modulo FOR EACH ROW EXECUTE FUNCTION trg_admin_siempre_acceso();

--
-- Name: roles trg_roles_nuevo; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_roles_nuevo AFTER INSERT ON roles FOR EACH ROW EXECUTE FUNCTION trg_rol_nuevo();

--
-- Name: roles trg_roles_sistema; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_roles_sistema BEFORE DELETE OR UPDATE ON roles FOR EACH ROW EXECUTE FUNCTION trg_proteger_rol_sistema();

--
-- Name: actividad_siniestro trg_siniestro_fecha; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_siniestro_fecha BEFORE INSERT OR UPDATE OF fecha ON actividad_siniestro FOR EACH ROW EXECUTE FUNCTION trg_siniestro_fecha();

--
-- Name: actividad_siniestro trg_siniestro_finalizar; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_siniestro_finalizar AFTER INSERT ON actividad_siniestro FOR EACH ROW EXECUTE FUNCTION trg_finalizar_actividad();

--
-- Name: actividad_siniestro trg_siniestro_tipo; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_siniestro_tipo BEFORE INSERT ON actividad_siniestro FOR EACH ROW EXECUTE FUNCTION trg_tipo_actividad_coincide();

--
-- Name: solicitud_mantenimiento trg_solicitud_upd; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_solicitud_upd BEFORE UPDATE ON solicitud_mantenimiento FOR EACH ROW EXECUTE FUNCTION trg_solicitud_updated();

--
-- Name: solicitud_mantenimiento trg_solicitud_vehiculo; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_solicitud_vehiculo BEFORE INSERT ON solicitud_mantenimiento FOR EACH ROW EXECUTE FUNCTION trg_solicitud_solo_vehiculos();

--
-- Name: taller trg_taller_updated; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_taller_updated BEFORE UPDATE ON taller FOR EACH ROW EXECUTE FUNCTION trg_set_updated_at();

--
-- Name: telefonia trg_telefonia_updated; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_telefonia_updated BEFORE UPDATE ON telefonia FOR EACH ROW EXECUTE FUNCTION trg_set_updated_at();

--
-- Name: siniestro_tercero trg_tercero_danio; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_tercero_danio BEFORE INSERT ON siniestro_tercero FOR EACH ROW EXECUTE FUNCTION trg_tercero_requiere_danio();

--
-- Name: tipo_mantenimiento trg_tipo_mant_updated; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_tipo_mant_updated BEFORE UPDATE ON tipo_mantenimiento FOR EACH ROW EXECUTE FUNCTION trg_set_updated_at();

--
-- Name: actividad_traspaso trg_traspaso_cruce; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_traspaso_cruce BEFORE INSERT OR UPDATE ON actividad_traspaso FOR EACH ROW EXECUTE FUNCTION trg_sin_cruce_actividad();

--
-- Name: actividad_traspaso trg_traspaso_finalizar; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_traspaso_finalizar AFTER INSERT OR UPDATE ON actividad_traspaso FOR EACH ROW EXECUTE FUNCTION trg_finalizar_actividad();

--
-- Name: actividad_traspaso trg_traspaso_tipo; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_traspaso_tipo BEFORE INSERT ON actividad_traspaso FOR EACH ROW EXECUTE FUNCTION trg_tipo_actividad_coincide();

--
-- Name: usuario trg_usuario_email; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_usuario_email BEFORE INSERT OR UPDATE OF email ON usuario FOR EACH ROW EXECUTE FUNCTION trg_normalizar_email();

--
-- Name: usuario trg_usuario_ultimo_admin; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_usuario_ultimo_admin BEFORE DELETE OR UPDATE OF rol_id ON usuario FOR EACH ROW EXECUTE FUNCTION trg_proteger_ultimo_admin();

--
-- Name: actividad_baja actividad_baja_actividad_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY actividad_baja
    ADD CONSTRAINT actividad_baja_actividad_id_fkey FOREIGN KEY (actividad_id) REFERENCES actividad_vehicular(id) ON DELETE CASCADE;

--
-- Name: actividad_baja actividad_baja_entrega_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY actividad_baja
    ADD CONSTRAINT actividad_baja_entrega_id_fkey FOREIGN KEY (entrega_id) REFERENCES actividad_entrega(actividad_id) ON DELETE RESTRICT;

--
-- Name: actividad_entrega actividad_entrega_actividad_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY actividad_entrega
    ADD CONSTRAINT actividad_entrega_actividad_id_fkey FOREIGN KEY (actividad_id) REFERENCES actividad_vehicular(id) ON DELETE CASCADE;

--
-- Name: actividad_foto actividad_foto_actividad_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY actividad_foto
    ADD CONSTRAINT actividad_foto_actividad_id_fkey FOREIGN KEY (actividad_id) REFERENCES actividad_vehicular(id) ON DELETE CASCADE;

--
-- Name: actividad_incidencia actividad_incidencia_actividad_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY actividad_incidencia
    ADD CONSTRAINT actividad_incidencia_actividad_id_fkey FOREIGN KEY (actividad_id) REFERENCES actividad_vehicular(id) ON DELETE CASCADE;

--
-- Name: actividad_mantenimiento actividad_mantenimiento_actividad_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY actividad_mantenimiento
    ADD CONSTRAINT actividad_mantenimiento_actividad_id_fkey FOREIGN KEY (actividad_id) REFERENCES actividad_vehicular(id) ON DELETE CASCADE;

--
-- Name: actividad_mantenimiento actividad_mantenimiento_taller_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY actividad_mantenimiento
    ADD CONSTRAINT actividad_mantenimiento_taller_id_fkey FOREIGN KEY (taller_id) REFERENCES taller(id) ON DELETE RESTRICT;

--
-- Name: actividad_mantenimiento actividad_mantenimiento_validado_por_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY actividad_mantenimiento
    ADD CONSTRAINT actividad_mantenimiento_validado_por_fkey FOREIGN KEY (validado_por) REFERENCES usuario(id) ON DELETE SET NULL;

--
-- Name: actividad_prestamo actividad_prestamo_actividad_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY actividad_prestamo
    ADD CONSTRAINT actividad_prestamo_actividad_id_fkey FOREIGN KEY (actividad_id) REFERENCES actividad_vehicular(id) ON DELETE CASCADE;

--
-- Name: actividad_revision actividad_revision_actividad_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY actividad_revision
    ADD CONSTRAINT actividad_revision_actividad_id_fkey FOREIGN KEY (actividad_id) REFERENCES actividad_vehicular(id) ON DELETE CASCADE;

--
-- Name: actividad_siniestro actividad_siniestro_actividad_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY actividad_siniestro
    ADD CONSTRAINT actividad_siniestro_actividad_id_fkey FOREIGN KEY (actividad_id) REFERENCES actividad_vehicular(id) ON DELETE CASCADE;

--
-- Name: actividad_traspaso actividad_traspaso_actividad_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY actividad_traspaso
    ADD CONSTRAINT actividad_traspaso_actividad_id_fkey FOREIGN KEY (actividad_id) REFERENCES actividad_vehicular(id) ON DELETE CASCADE;

--
-- Name: actividad_traspaso actividad_traspaso_comercial_nuevo_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY actividad_traspaso
    ADD CONSTRAINT actividad_traspaso_comercial_nuevo_id_fkey FOREIGN KEY (comercial_nuevo_id) REFERENCES usuario(id) ON DELETE RESTRICT;

--
-- Name: actividad_vehicular actividad_vehicular_activo_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY actividad_vehicular
    ADD CONSTRAINT actividad_vehicular_activo_id_fkey FOREIGN KEY (activo_id) REFERENCES activo(id) ON DELETE CASCADE;

--
-- Name: actividad_vehicular actividad_vehicular_comercial_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY actividad_vehicular
    ADD CONSTRAINT actividad_vehicular_comercial_id_fkey FOREIGN KEY (comercial_id) REFERENCES usuario(id) ON DELETE SET NULL;

--
-- Name: actividad_vehicular actividad_vehicular_personal_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY actividad_vehicular
    ADD CONSTRAINT actividad_vehicular_personal_id_fkey FOREIGN KEY (personal_id) REFERENCES personal(id) ON DELETE SET NULL;

--
-- Name: actividad_vehicular actividad_vehicular_usuario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY actividad_vehicular
    ADD CONSTRAINT actividad_vehicular_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES usuario(id) ON DELETE SET NULL;

--
-- Name: baja_accesorio baja_accesorio_accesorio_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY baja_accesorio
    ADD CONSTRAINT baja_accesorio_accesorio_id_fkey FOREIGN KEY (accesorio_id) REFERENCES accesorio(id) ON DELETE RESTRICT;

--
-- Name: baja_accesorio baja_accesorio_baja_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY baja_accesorio
    ADD CONSTRAINT baja_accesorio_baja_id_fkey FOREIGN KEY (baja_id) REFERENCES actividad_baja(actividad_id) ON DELETE CASCADE;

--
-- Name: documento_vehiculo documento_vehiculo_actividad_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY documento_vehiculo
    ADD CONSTRAINT documento_vehiculo_actividad_id_fkey FOREIGN KEY (actividad_id) REFERENCES actividad_vehicular(id) ON DELETE SET NULL;

--
-- Name: documento_vehiculo documento_vehiculo_activo_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY documento_vehiculo
    ADD CONSTRAINT documento_vehiculo_activo_id_fkey FOREIGN KEY (activo_id) REFERENCES activo(id) ON DELETE CASCADE;

--
-- Name: documento_vehiculo documento_vehiculo_subido_por_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY documento_vehiculo
    ADD CONSTRAINT documento_vehiculo_subido_por_fkey FOREIGN KEY (subido_por) REFERENCES usuario(id) ON DELETE SET NULL;

--
-- Name: entrega_accesorio entrega_accesorio_accesorio_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY entrega_accesorio
    ADD CONSTRAINT entrega_accesorio_accesorio_id_fkey FOREIGN KEY (accesorio_id) REFERENCES accesorio(id) ON DELETE RESTRICT;

--
-- Name: entrega_accesorio entrega_accesorio_entrega_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY entrega_accesorio
    ADD CONSTRAINT entrega_accesorio_entrega_id_fkey FOREIGN KEY (entrega_id) REFERENCES actividad_entrega(actividad_id) ON DELETE CASCADE;

--
-- Name: activo fk_activo_lugar; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY activo
    ADD CONSTRAINT fk_activo_lugar FOREIGN KEY (lugar_id) REFERENCES lugar(id);

--
-- Name: activo fk_activo_marca; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY activo
    ADD CONSTRAINT fk_activo_marca FOREIGN KEY (marca_id) REFERENCES marca(id) ON DELETE SET NULL;

--
-- Name: activo fk_activo_proveedor; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY activo
    ADD CONSTRAINT fk_activo_proveedor FOREIGN KEY (proveedor_id) REFERENCES proveedor(id) ON DELETE SET NULL;

--
-- Name: bitacora_auditoria fk_bitacora_usuario; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY bitacora_auditoria
    ADD CONSTRAINT fk_bitacora_usuario FOREIGN KEY (usuario_id) REFERENCES usuario(id) ON DELETE CASCADE;

--
-- Name: celulares fk_celular_padre; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY celulares
    ADD CONSTRAINT fk_celular_padre FOREIGN KEY (activo_id) REFERENCES activo(id) ON DELETE CASCADE;

--
-- Name: contenedores fk_contenedor_padre; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY contenedores
    ADD CONSTRAINT fk_contenedor_padre FOREIGN KEY (activo_id) REFERENCES activo(id) ON DELETE CASCADE;

--
-- Name: equipamiento_estacion_servicio fk_equip_estacion_padre; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY equipamiento_estacion_servicio
    ADD CONSTRAINT fk_equip_estacion_padre FOREIGN KEY (activo_id) REFERENCES activo(id) ON DELETE CASCADE;

--
-- Name: equipamiento_vehiculos fk_equip_vehiculo_padre; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY equipamiento_vehiculos
    ADD CONSTRAINT fk_equip_vehiculo_padre FOREIGN KEY (activo_id) REFERENCES activo(id) ON DELETE CASCADE;

--
-- Name: motorizados fk_motorizado_padre; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY motorizados
    ADD CONSTRAINT fk_motorizado_padre FOREIGN KEY (activo_id) REFERENCES activo(id) ON DELETE CASCADE;

--
-- Name: movimiento fk_movimiento_activo; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY movimiento
    ADD CONSTRAINT fk_movimiento_activo FOREIGN KEY (activo_id) REFERENCES activo(id) ON DELETE CASCADE;

--
-- Name: movimiento fk_movimiento_destino; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY movimiento
    ADD CONSTRAINT fk_movimiento_destino FOREIGN KEY (lugar_destino_id) REFERENCES lugar(id) ON DELETE SET NULL;

--
-- Name: movimiento fk_movimiento_nuevo_activo; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY movimiento
    ADD CONSTRAINT fk_movimiento_nuevo_activo FOREIGN KEY (nuevo_activo_id) REFERENCES activo(id) ON DELETE SET NULL;

--
-- Name: movimiento fk_movimiento_origen; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY movimiento
    ADD CONSTRAINT fk_movimiento_origen FOREIGN KEY (lugar_origen_id) REFERENCES lugar(id) ON DELETE SET NULL;

--
-- Name: equipos_tecnologicos fk_tecnologico_padre; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY equipos_tecnologicos
    ADD CONSTRAINT fk_tecnologico_padre FOREIGN KEY (activo_id) REFERENCES activo(id) ON DELETE CASCADE;

--
-- Name: terreno fk_terreno_padre; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY terreno
    ADD CONSTRAINT fk_terreno_padre FOREIGN KEY (activo_id) REFERENCES activo(id) ON DELETE CASCADE;

--
-- Name: historial_linea historial_linea_activo_anterior_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY historial_linea
    ADD CONSTRAINT historial_linea_activo_anterior_id_fkey FOREIGN KEY (activo_anterior_id) REFERENCES activo(id) ON DELETE SET NULL;

--
-- Name: historial_linea historial_linea_activo_nuevo_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY historial_linea
    ADD CONSTRAINT historial_linea_activo_nuevo_id_fkey FOREIGN KEY (activo_nuevo_id) REFERENCES activo(id) ON DELETE SET NULL;

--
-- Name: historial_linea historial_linea_linea_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY historial_linea
    ADD CONSTRAINT historial_linea_linea_id_fkey FOREIGN KEY (linea_id) REFERENCES linea(id) ON DELETE CASCADE;

--
-- Name: historial_linea historial_linea_personal_anterior_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY historial_linea
    ADD CONSTRAINT historial_linea_personal_anterior_id_fkey FOREIGN KEY (personal_anterior_id) REFERENCES personal(id) ON DELETE SET NULL;

--
-- Name: historial_linea historial_linea_personal_nuevo_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY historial_linea
    ADD CONSTRAINT historial_linea_personal_nuevo_id_fkey FOREIGN KEY (personal_nuevo_id) REFERENCES personal(id) ON DELETE SET NULL;

--
-- Name: historial_linea historial_linea_plan_anterior_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY historial_linea
    ADD CONSTRAINT historial_linea_plan_anterior_id_fkey FOREIGN KEY (plan_anterior_id) REFERENCES plan_telefonia(id) ON DELETE SET NULL;

--
-- Name: historial_linea historial_linea_plan_nuevo_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY historial_linea
    ADD CONSTRAINT historial_linea_plan_nuevo_id_fkey FOREIGN KEY (plan_nuevo_id) REFERENCES plan_telefonia(id) ON DELETE SET NULL;

--
-- Name: historial_linea historial_linea_usuario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY historial_linea
    ADD CONSTRAINT historial_linea_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES usuario(id) ON DELETE SET NULL;

--
-- Name: linea linea_activo_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY linea
    ADD CONSTRAINT linea_activo_id_fkey FOREIGN KEY (activo_id) REFERENCES activo(id) ON DELETE SET NULL;

--
-- Name: linea linea_personal_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY linea
    ADD CONSTRAINT linea_personal_id_fkey FOREIGN KEY (personal_id) REFERENCES personal(id) ON DELETE SET NULL;

--
-- Name: linea linea_plan_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY linea
    ADD CONSTRAINT linea_plan_id_fkey FOREIGN KEY (plan_id) REFERENCES plan_telefonia(id) ON DELETE RESTRICT;

--
-- Name: mantenimiento_detalle mantenimiento_detalle_mantenimiento_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY mantenimiento_detalle
    ADD CONSTRAINT mantenimiento_detalle_mantenimiento_id_fkey FOREIGN KEY (mantenimiento_id) REFERENCES actividad_mantenimiento(actividad_id) ON DELETE CASCADE;

--
-- Name: mantenimiento_detalle mantenimiento_detalle_tipo_mantenimiento_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY mantenimiento_detalle
    ADD CONSTRAINT mantenimiento_detalle_tipo_mantenimiento_id_fkey FOREIGN KEY (tipo_mantenimiento_id) REFERENCES tipo_mantenimiento(id) ON DELETE RESTRICT;

--
-- Name: plan_telefonia plan_telefonia_telefonia_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY plan_telefonia
    ADD CONSTRAINT plan_telefonia_telefonia_id_fkey FOREIGN KEY (telefonia_id) REFERENCES telefonia(id) ON DELETE RESTRICT;

--
-- Name: push_suscripcion push_suscripcion_usuario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY push_suscripcion
    ADD CONSTRAINT push_suscripcion_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES usuario(id) ON DELETE CASCADE;

--
-- Name: regla_alerta_km regla_alerta_km_tipo_mantenimiento_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY regla_alerta_km
    ADD CONSTRAINT regla_alerta_km_tipo_mantenimiento_id_fkey FOREIGN KEY (tipo_mantenimiento_id) REFERENCES tipo_mantenimiento(id) ON DELETE CASCADE;

--
-- Name: revision_accesorio revision_accesorio_accesorio_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY revision_accesorio
    ADD CONSTRAINT revision_accesorio_accesorio_id_fkey FOREIGN KEY (accesorio_id) REFERENCES accesorio(id) ON DELETE RESTRICT;

--
-- Name: revision_accesorio revision_accesorio_revision_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY revision_accesorio
    ADD CONSTRAINT revision_accesorio_revision_id_fkey FOREIGN KEY (revision_id) REFERENCES actividad_revision(actividad_id) ON DELETE CASCADE;

--
-- Name: rol_modulo rol_modulo_modulo_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY rol_modulo
    ADD CONSTRAINT rol_modulo_modulo_id_fkey FOREIGN KEY (modulo_id) REFERENCES modulo(id) ON DELETE CASCADE;

--
-- Name: rol_modulo rol_modulo_rol_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY rol_modulo
    ADD CONSTRAINT rol_modulo_rol_id_fkey FOREIGN KEY (rol_id) REFERENCES roles(id) ON DELETE CASCADE;

--
-- Name: seguimiento_mantenimiento seguimiento_mantenimiento_actividad_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY seguimiento_mantenimiento
    ADD CONSTRAINT seguimiento_mantenimiento_actividad_id_fkey FOREIGN KEY (actividad_id) REFERENCES actividad_mantenimiento(actividad_id) ON DELETE CASCADE;

--
-- Name: seguimiento_mantenimiento seguimiento_mantenimiento_actualizado_por_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY seguimiento_mantenimiento
    ADD CONSTRAINT seguimiento_mantenimiento_actualizado_por_fkey FOREIGN KEY (actualizado_por) REFERENCES usuario(id) ON DELETE SET NULL;

--
-- Name: seguimiento_mantenimiento seguimiento_mantenimiento_solicitud_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY seguimiento_mantenimiento
    ADD CONSTRAINT seguimiento_mantenimiento_solicitud_id_fkey FOREIGN KEY (solicitud_id) REFERENCES solicitud_mantenimiento(id) ON DELETE CASCADE;

--
-- Name: siniestro_tercero siniestro_tercero_siniestro_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY siniestro_tercero
    ADD CONSTRAINT siniestro_tercero_siniestro_id_fkey FOREIGN KEY (siniestro_id) REFERENCES actividad_siniestro(actividad_id) ON DELETE CASCADE;

--
-- Name: solicitud_mantenimiento solicitud_mantenimiento_actividad_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY solicitud_mantenimiento
    ADD CONSTRAINT solicitud_mantenimiento_actividad_id_fkey FOREIGN KEY (actividad_id) REFERENCES actividad_vehicular(id) ON DELETE SET NULL;

--
-- Name: solicitud_mantenimiento solicitud_mantenimiento_activo_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY solicitud_mantenimiento
    ADD CONSTRAINT solicitud_mantenimiento_activo_id_fkey FOREIGN KEY (activo_id) REFERENCES activo(id) ON DELETE RESTRICT;

--
-- Name: solicitud_mantenimiento solicitud_mantenimiento_comercial_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY solicitud_mantenimiento
    ADD CONSTRAINT solicitud_mantenimiento_comercial_id_fkey FOREIGN KEY (comercial_id) REFERENCES usuario(id) ON DELETE RESTRICT;

--
-- Name: solicitud_mantenimiento_detalle solicitud_mantenimiento_detalle_solicitud_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY solicitud_mantenimiento_detalle
    ADD CONSTRAINT solicitud_mantenimiento_detalle_solicitud_id_fkey FOREIGN KEY (solicitud_id) REFERENCES solicitud_mantenimiento(id) ON DELETE CASCADE;

--
-- Name: solicitud_mantenimiento_detalle solicitud_mantenimiento_detalle_tipo_mantenimiento_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY solicitud_mantenimiento_detalle
    ADD CONSTRAINT solicitud_mantenimiento_detalle_tipo_mantenimiento_id_fkey FOREIGN KEY (tipo_mantenimiento_id) REFERENCES tipo_mantenimiento(id) ON DELETE RESTRICT;

--
-- Name: solicitud_mantenimiento solicitud_mantenimiento_firmada_por_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY solicitud_mantenimiento
    ADD CONSTRAINT solicitud_mantenimiento_firmada_por_fkey FOREIGN KEY (firmada_por) REFERENCES usuario(id) ON DELETE SET NULL;

--
-- Name: solicitud_mantenimiento solicitud_mantenimiento_taller_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY solicitud_mantenimiento
    ADD CONSTRAINT solicitud_mantenimiento_taller_id_fkey FOREIGN KEY (taller_id) REFERENCES taller(id) ON DELETE RESTRICT;

--
-- Name: usuario_modulo usuario_modulo_modulo_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY usuario_modulo
    ADD CONSTRAINT usuario_modulo_modulo_id_fkey FOREIGN KEY (modulo_id) REFERENCES modulo(id) ON DELETE CASCADE;

--
-- Name: usuario_modulo usuario_modulo_updated_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY usuario_modulo
    ADD CONSTRAINT usuario_modulo_updated_by_fkey FOREIGN KEY (updated_by) REFERENCES usuario(id) ON DELETE SET NULL;

--
-- Name: usuario_modulo usuario_modulo_usuario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY usuario_modulo
    ADD CONSTRAINT usuario_modulo_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES usuario(id) ON DELETE CASCADE;

--
-- Name: usuario usuario_personal_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY usuario
    ADD CONSTRAINT usuario_personal_id_fkey FOREIGN KEY (personal_id) REFERENCES personal(id) ON DELETE SET NULL;

--
-- Name: usuario usuario_rol_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY usuario
    ADD CONSTRAINT usuario_rol_id_fkey FOREIGN KEY (rol_id) REFERENCES roles(id) ON DELETE RESTRICT;

--
-- PostgreSQL database dump complete
--
`;

const DATOS_BASE = String.raw`
INSERT INTO roles (nombre, descripcion, es_sistema) VALUES
  ('Administrador', NULL, TRUE),
  ('Operadora', NULL, TRUE),
  ('Comercial', 'Comercial: ve su vehículo y solicita mantenimientos.', FALSE)
ON CONFLICT (nombre) DO NOTHING;

INSERT INTO modulo (clave, nombre, descripcion, ruta, grupo, orden) VALUES
  ('panel', 'Panel General', 'Vista general con activos, líneas, teléfonos y vehículos.', '/admin/panel', 'General', 1),
  ('vehiculos', 'Control Vehicular', 'Préstamos, traspasos, revisiones y mantenimientos de vehículos.', '/admin/panel/vehiculos/control', 'General', 2),
  ('activos', 'Activos', 'Inventario de activos fijos y menores, registro y detalle.', '/admin/activos', 'Operación', 3),
  ('lineas', 'Líneas y Teléfono', 'Líneas, planes, telefonías, celulares y personal asignado.', '/admin/lineas', 'Operación', 4),
  ('movimientos', 'Movimientos', 'Traslados, asignaciones y bajas de activos.', '/admin/movimientos', 'Operación', 5),
  ('marcas', 'Marcas', 'Catálogo de marcas y fabricantes.', '/admin/marcas', 'Gestión', 6),
  ('proveedores', 'Proveedores', 'Directorio de proveedores y empresas.', '/admin/proveedores', 'Gestión', 7),
  ('lugares', 'Lugares', 'Sedes, almacenes y ubicaciones de operación.', '/admin/lugares', 'Gestión', 8),
  ('accesorios', 'Accesorios', 'Accesorios que se revisan en los vehículos.', '/admin/accesorios', 'Gestión', 9),
  ('tipos_mantenimiento', 'Tipos de mantenimiento', 'Detalle de trabajos de mantenimiento.', '/admin/tipos-mantenimiento', 'Gestión', 10),
  ('talleres', 'Talleres', 'Talleres donde se hacen los mantenimientos.', '/admin/talleres', 'Gestión', 11),
  ('mi_vehiculo', 'Mi Vehículo', 'Vehículo asignado al comercial y sus solicitudes de mantenimiento.', '/admin/panel/mi-vehiculo', 'General', 12),
  ('vehiculos_info', 'Información Vehicular', 'Documentos PDF de cada vehículo: SOAT, seguro, inspección y más.', '/admin/panel/vehiculos/info', 'General', 13),
  ('dashboard_vehiculos', 'Dashboard de Vehículos', 'Gasto en mantenimiento, ingresos al taller, alertas y estado de la flota.', '/admin/dashboard/vehiculos', 'Dashboard', 14)
ON CONFLICT (clave) DO NOTHING;

-- Matriz de acceso inicial por rol (los triggers ya crearon las filas en FALSE)
UPDATE rol_modulo rm SET acceso = x.acceso
  FROM (VALUES
    ('Administrador', 'panel', TRUE),
    ('Administrador', 'vehiculos', TRUE),
    ('Administrador', 'activos', TRUE),
    ('Administrador', 'lineas', TRUE),
    ('Administrador', 'movimientos', TRUE),
    ('Administrador', 'marcas', TRUE),
    ('Administrador', 'proveedores', TRUE),
    ('Administrador', 'lugares', TRUE),
    ('Administrador', 'accesorios', TRUE),
    ('Administrador', 'tipos_mantenimiento', TRUE),
    ('Administrador', 'talleres', TRUE),
    ('Administrador', 'mi_vehiculo', TRUE),
    ('Administrador', 'vehiculos_info', TRUE),
    ('Administrador', 'dashboard_vehiculos', TRUE),
    ('Operadora', 'panel', TRUE),
    ('Operadora', 'vehiculos', TRUE),
    ('Operadora', 'activos', TRUE),
    ('Operadora', 'lineas', TRUE),
    ('Operadora', 'movimientos', TRUE),
    ('Operadora', 'marcas', TRUE),
    ('Operadora', 'proveedores', TRUE),
    ('Operadora', 'lugares', TRUE),
    ('Operadora', 'accesorios', TRUE),
    ('Operadora', 'tipos_mantenimiento', TRUE),
    ('Operadora', 'talleres', TRUE),
    ('Operadora', 'mi_vehiculo', FALSE),
    ('Operadora', 'vehiculos_info', TRUE),
    ('Operadora', 'dashboard_vehiculos', FALSE),
    ('Comercial', 'panel', FALSE),
    ('Comercial', 'vehiculos', FALSE),
    ('Comercial', 'activos', FALSE),
    ('Comercial', 'lineas', FALSE),
    ('Comercial', 'movimientos', FALSE),
    ('Comercial', 'marcas', FALSE),
    ('Comercial', 'proveedores', FALSE),
    ('Comercial', 'lugares', FALSE),
    ('Comercial', 'accesorios', FALSE),
    ('Comercial', 'tipos_mantenimiento', FALSE),
    ('Comercial', 'talleres', FALSE),
    ('Comercial', 'mi_vehiculo', TRUE),
    ('Comercial', 'vehiculos_info', FALSE),
    ('Comercial', 'dashboard_vehiculos', FALSE)
  ) AS x(rol, modulo, acceso)
  JOIN roles r ON r.nombre = x.rol
  JOIN modulo m ON m.clave = x.modulo
 WHERE rm.rol_id = r.id AND rm.modulo_id = m.id;

INSERT INTO telefonia (nombre) VALUES ('Tigo'), ('Entel'), ('Viva')
ON CONFLICT DO NOTHING;

INSERT INTO tipo_mantenimiento (nombre, detalle) VALUES
  ('Preventivo', 'Mantenimiento programado según kilometraje'),
  ('Cambio de aceite', 'Aceite de motor y filtro'),
  ('Frenos', 'Pastillas, discos y líquido de frenos'),
  ('Llantas', 'Cambio, alineación y balanceo'),
  ('Batería', 'Revisión o cambio de batería'),
  ('Correctivo', 'Reparación de una falla')
ON CONFLICT (nombre) DO NOTHING;

INSERT INTO accesorio (nombre, tipo_vehiculo, detalle, en_acta, orden_acta)
SELECT v.* FROM (VALUES
  ('Rueda de auxilio'::VARCHAR, NULL::VARCHAR, NULL::TEXT, TRUE, 7::SMALLINT),
  ('Gato'::VARCHAR, NULL::VARCHAR, NULL::TEXT, TRUE, 2::SMALLINT),
  ('Extintor'::VARCHAR, NULL::VARCHAR, NULL::TEXT, TRUE, 5::SMALLINT),
  ('Triángulos'::VARCHAR, NULL::VARCHAR, NULL::TEXT, TRUE, 4::SMALLINT),
  ('Botiquín'::VARCHAR, NULL::VARCHAR, NULL::TEXT, TRUE, 6::SMALLINT),
  ('Radio / pantalla'::VARCHAR, NULL::VARCHAR, NULL::TEXT, FALSE, NULL::SMALLINT),
  ('Documentación'::VARCHAR, NULL::VARCHAR, NULL::TEXT, TRUE, 12::SMALLINT),
  ('Llaves'::VARCHAR, NULL::VARCHAR, NULL::TEXT, TRUE, 1::SMALLINT),
  ('Desarmador'::VARCHAR, NULL::VARCHAR, NULL::TEXT, TRUE, 11::SMALLINT),
  ('Alicate'::VARCHAR, NULL::VARCHAR, NULL::TEXT, TRUE, 10::SMALLINT),
  ('Carpa'::VARCHAR, NULL::VARCHAR, NULL::TEXT, TRUE, 8::SMALLINT),
  ('Llave de ruedas'::VARCHAR, NULL::VARCHAR, NULL::TEXT, TRUE, 3::SMALLINT),
  ('Tuercas de seguridad'::VARCHAR, NULL::VARCHAR, NULL::TEXT, TRUE, 9::SMALLINT)
) AS v(nombre, tipo_vehiculo, detalle, en_acta, orden_acta)
 WHERE NOT EXISTS (SELECT 1 FROM accesorio);

INSERT INTO regla_alerta_km (tipo_mantenimiento_id, cada_km, activo)
SELECT t.id, v.cada_km, v.activo FROM (VALUES
  ('Cambio de aceite', 8000, TRUE)
) AS v(tipo, cada_km, activo)
 JOIN tipo_mantenimiento t ON t.nombre = v.tipo
 WHERE NOT EXISTS (SELECT 1 FROM regla_alerta_km);
`;

export async function up(client) {
  const { rows } = await client.query(`SELECT to_regclass('public.activo') AS tabla`);
  if (rows[0].tabla) {
    console.log('   ↪ El esquema base ya existe: no se vuelve a crear.');
    return;
  }
  await client.query(ESQUEMA);
  await client.query(DATOS_BASE);
}

export async function down() {
  throw new Error('La migración 001 no se puede revertir: borraría todo el schema public. Para volver atrás restaura un respaldo con pg_restore.');
}
