/**
 * 004 · Trials: mapa del center
 *
 * Reúne la antigua 014_trials_mapa. Idempotente.
 */

const P014 = (() => {
/**
 * 014 · Mapa de Trials (único esquema de Trials que se conserva)
 *
 * Reemplaza a las antiguas migraciones de Trials (002_migracion_trials, 004_trials_mapa, 012_trials_ubicacion y 014 a 021), que
 * creaban todo el módulo de ensayos y luego lo borraban. Deja solo lo que usa el mapa del center:
 *   - `center` (lugares que son centers: imagen, responsable), `cliente`
 *   - `trials.campania`, `trials.lote`, `trials.lote_fase`, `trials.parcela_campo` y la vista `trials.v_parcela_campo`
 *   - los módulos de permisos `trials` y `trials_config`
 *   - en `proveedor`: es_fabricante, es_comercializador, nit opcional y nombre único
 *
 * Sirve para las dos situaciones:
 *   - base nueva: crea todo lo anterior.
 *   - base que ya tenía Trials completo: no toca el mapa y borra los restos de ensayos, evaluaciones, bitácora,
 *     lluvia y catálogos (¡no se puede deshacer! antes: pg_dump -n trials -Fc -f trials_antes.dump <base>).
 */
const CREAR_MAPA = `
CREATE SCHEMA IF NOT EXISTS trials;

CREATE OR REPLACE FUNCTION public.trg_center_valida_lugar()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
    BEGIN
      IF (SELECT tipo FROM lugar WHERE id = NEW.lugar_id) <> 'CENTER' THEN
        RAISE EXCEPTION 'El lugar % no es de tipo CENTER', NEW.lugar_id;
      END IF;
      RETURN NEW;
    END;
    $function$
;
CREATE OR REPLACE FUNCTION public.trg_lugar_conserva_center()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
    BEGIN
      IF NEW.tipo <> 'CENTER' AND EXISTS (SELECT 1 FROM center WHERE lugar_id = NEW.id) THEN
        RAISE EXCEPTION 'El lugar % tiene un center: no puede dejar de ser de tipo CENTER', NEW.id;
      END IF;
      RETURN NEW;
    END;
    $function$
;
CREATE OR REPLACE FUNCTION trials.trg_lote_parcelas()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
    BEGIN
      DELETE FROM trials.parcela_campo WHERE lote_id = NEW.id AND (franja > NEW.n_franjas OR columna > NEW.n_columnas);
      INSERT INTO trials.parcela_campo (lote_id, franja, columna)
      SELECT NEW.id, f, c FROM generate_series(1, NEW.n_franjas) f CROSS JOIN generate_series(1, NEW.n_columnas) c
      ON CONFLICT (lote_id, franja, columna) DO NOTHING;
      RETURN NEW;
    END;
    $function$
;
CREATE OR REPLACE FUNCTION trials.trg_lote_valida()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
    BEGIN
      IF EXISTS (SELECT 1 FROM trials.lote_fase WHERE lote_id = NEW.id AND franja_hasta > NEW.n_franjas) THEN
        RAISE EXCEPTION 'El lote % tiene fases que llegan más allá de la franja %: ajusta las fases primero', NEW.numero, NEW.n_franjas;
      END IF;
      RETURN NEW;
    END;
    $function$
;
CREATE OR REPLACE FUNCTION trials.trg_fase_valida()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
    DECLARE
      v_n SMALLINT;
    BEGIN
      SELECT n_franjas INTO v_n FROM trials.lote WHERE id = NEW.lote_id;
      IF NEW.franja_hasta > v_n THEN
        RAISE EXCEPTION 'La fase llega a la franja % pero el lote tiene % franjas', NEW.franja_hasta, v_n;
      END IF;
      IF EXISTS (
        SELECT 1 FROM trials.lote_fase f
         WHERE f.lote_id = NEW.lote_id AND f.campania_id = NEW.campania_id
           AND f.id IS DISTINCT FROM NEW.id
           AND f.franja_desde <= NEW.franja_hasta AND f.franja_hasta >= NEW.franja_desde
      ) THEN
        RAISE EXCEPTION 'La fase (franjas % a %) se traslapa con otra fase de esta campaña en el mismo lote', NEW.franja_desde, NEW.franja_hasta;
      END IF;
      RETURN NEW;
    END;
    $function$
;

--

CREATE TABLE public.center (
    lugar_id bigint NOT NULL,
    zona character varying(100),
    superficie_ha numeric(10,2),
    suelo character varying(100),
    gps_lat numeric(9,6),
    gps_lng numeric(9,6),
    descripcion text,
    responsable_id bigint,
    imagen_url character varying(500),
    imagen_ancho integer,
    imagen_alto integer,
    CONSTRAINT ck_center_imagen CHECK ((((imagen_url IS NULL) AND (imagen_ancho IS NULL) AND (imagen_alto IS NULL)) OR ((imagen_url IS NOT NULL) AND (imagen_ancho > 0) AND (imagen_alto > 0))))
);

CREATE TABLE public.cliente (
    id bigint NOT NULL,
    nombre character varying(255) NOT NULL,
    documento character varying(50),
    telefono character varying(30),
    email character varying(255),
    direccion character varying(255),
    estado character varying(10) DEFAULT 'ACTIVO'::character varying NOT NULL,
    CONSTRAINT cliente_estado_check CHECK (((estado)::text = ANY ((ARRAY['ACTIVO'::character varying, 'INACTIVO'::character varying])::text[])))
);

CREATE SEQUENCE public.cliente_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.cliente_id_seq OWNED BY public.cliente.id;

CREATE TABLE trials.campania (
    id bigint NOT NULL,
    nombre character varying(100) NOT NULL,
    ciclo character(1) NOT NULL,
    anio smallint NOT NULL,
    fecha_inicio date,
    fecha_fin date,
    estado character varying(10) DEFAULT 'CERRADA'::character varying NOT NULL,
    CONSTRAINT campania_ciclo_check CHECK ((ciclo = ANY (ARRAY['V'::bpchar, 'I'::bpchar]))),
    CONSTRAINT campania_estado_check CHECK (((estado)::text = ANY ((ARRAY['ACTIVA'::character varying, 'CERRADA'::character varying])::text[]))),
    CONSTRAINT ck_campania_fechas CHECK (((fecha_inicio IS NULL) OR (fecha_fin IS NULL) OR (fecha_fin >= fecha_inicio)))
);

CREATE SEQUENCE trials.campania_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE trials.campania_id_seq OWNED BY trials.campania.id;

CREATE TABLE trials.lote (
    id bigint NOT NULL,
    center_id bigint NOT NULL,
    numero smallint NOT NULL,
    nombre character varying(100),
    n_franjas smallint NOT NULL,
    n_columnas smallint DEFAULT 4 NOT NULL,
    eje_franjas character(1) DEFAULT 'X'::bpchar NOT NULL,
    contorno jsonb NOT NULL,
    superficie_ha numeric(10,2),
    estado character varying(10) DEFAULT 'ACTIVO'::character varying NOT NULL,
    CONSTRAINT ck_lote_contorno CHECK (((jsonb_typeof(contorno) = 'array'::text) AND (jsonb_array_length(contorno) >= 3))),
    CONSTRAINT lote_eje_franjas_check CHECK ((eje_franjas = ANY (ARRAY['X'::bpchar, 'Y'::bpchar]))),
    CONSTRAINT lote_estado_check CHECK (((estado)::text = ANY ((ARRAY['ACTIVO'::character varying, 'INACTIVO'::character varying])::text[]))),
    CONSTRAINT lote_n_columnas_check CHECK (((n_columnas >= 1) AND (n_columnas <= 26))),
    CONSTRAINT lote_n_franjas_check CHECK (((n_franjas >= 1) AND (n_franjas <= 500))),
    CONSTRAINT lote_numero_check CHECK ((numero > 0))
);

CREATE TABLE trials.lote_fase (
    id bigint NOT NULL,
    campania_id bigint NOT NULL,
    lote_id bigint NOT NULL,
    nombre character varying(100) NOT NULL,
    franja_desde smallint NOT NULL,
    franja_hasta smallint NOT NULL,
    uso character varying(10) DEFAULT 'ENSAYO'::character varying NOT NULL,
    nota character varying(255),
    CONSTRAINT ck_fase_rango CHECK ((franja_hasta >= franja_desde)),
    CONSTRAINT lote_fase_franja_desde_check CHECK ((franja_desde > 0)),
    CONSTRAINT lote_fase_uso_check CHECK (((uso)::text = ANY ((ARRAY['ENSAYO'::character varying, 'COBERTURA'::character varying, 'PASTURA'::character varying])::text[])))
);

CREATE SEQUENCE trials.lote_fase_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE trials.lote_fase_id_seq OWNED BY trials.lote_fase.id;

CREATE SEQUENCE trials.lote_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE trials.lote_id_seq OWNED BY trials.lote.id;

CREATE TABLE trials.parcela_campo (
    id bigint NOT NULL,
    lote_id bigint NOT NULL,
    franja smallint NOT NULL,
    columna smallint NOT NULL,
    CONSTRAINT parcela_campo_columna_check CHECK ((columna > 0)),
    CONSTRAINT parcela_campo_franja_check CHECK ((franja > 0))
);

CREATE SEQUENCE trials.parcela_campo_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE trials.parcela_campo_id_seq OWNED BY trials.parcela_campo.id;

CREATE VIEW trials.v_parcela_campo AS
 SELECT pc.id,
    pc.lote_id,
    l.center_id,
    l.numero AS lote_numero,
    pc.franja,
    pc.columna,
    chr((64 + pc.columna)) AS letra,
    ((((('L'::text || l.numero) || 'F'::text) || pc.franja) || 'C'::text) || chr((64 + pc.columna))) AS codigo
   FROM (trials.parcela_campo pc
     JOIN trials.lote l ON ((l.id = pc.lote_id)));

ALTER TABLE ONLY public.cliente ALTER COLUMN id SET DEFAULT nextval('public.cliente_id_seq'::regclass);

ALTER TABLE ONLY trials.campania ALTER COLUMN id SET DEFAULT nextval('trials.campania_id_seq'::regclass);

ALTER TABLE ONLY trials.lote ALTER COLUMN id SET DEFAULT nextval('trials.lote_id_seq'::regclass);

ALTER TABLE ONLY trials.lote_fase ALTER COLUMN id SET DEFAULT nextval('trials.lote_fase_id_seq'::regclass);

ALTER TABLE ONLY trials.parcela_campo ALTER COLUMN id SET DEFAULT nextval('trials.parcela_campo_id_seq'::regclass);

ALTER TABLE ONLY public.center
    ADD CONSTRAINT center_pkey PRIMARY KEY (lugar_id);

ALTER TABLE ONLY public.cliente
    ADD CONSTRAINT cliente_pkey PRIMARY KEY (id);

ALTER TABLE ONLY trials.campania
    ADD CONSTRAINT campania_ciclo_anio_key UNIQUE (ciclo, anio);

ALTER TABLE ONLY trials.campania
    ADD CONSTRAINT campania_pkey PRIMARY KEY (id);

ALTER TABLE ONLY trials.lote
    ADD CONSTRAINT lote_center_id_numero_key UNIQUE (center_id, numero);

ALTER TABLE ONLY trials.lote_fase
    ADD CONSTRAINT lote_fase_pkey PRIMARY KEY (id);

ALTER TABLE ONLY trials.lote
    ADD CONSTRAINT lote_pkey PRIMARY KEY (id);

ALTER TABLE ONLY trials.parcela_campo
    ADD CONSTRAINT parcela_campo_lote_id_franja_columna_key UNIQUE (lote_id, franja, columna);

ALTER TABLE ONLY trials.parcela_campo
    ADD CONSTRAINT parcela_campo_pkey PRIMARY KEY (id);

CREATE INDEX idx_center_responsable ON public.center USING btree (responsable_id);

CREATE UNIQUE INDEX uq_cliente_nombre ON public.cliente USING btree (lower((nombre)::text));

CREATE INDEX idx_lote_fase_campania ON trials.lote_fase USING btree (campania_id);

CREATE INDEX idx_lote_fase_lote_campania ON trials.lote_fase USING btree (lote_id, campania_id);

CREATE UNIQUE INDEX uq_campania_activa ON trials.campania USING btree (estado) WHERE ((estado)::text = 'ACTIVA'::text);

CREATE TRIGGER trg_center_lugar BEFORE INSERT OR UPDATE OF lugar_id ON public.center FOR EACH ROW EXECUTE FUNCTION public.trg_center_valida_lugar();

CREATE TRIGGER trg_fase_valida BEFORE INSERT OR UPDATE ON trials.lote_fase FOR EACH ROW EXECUTE FUNCTION trials.trg_fase_valida();

CREATE TRIGGER trg_lote_parcelas AFTER INSERT OR UPDATE OF n_franjas, n_columnas ON trials.lote FOR EACH ROW EXECUTE FUNCTION trials.trg_lote_parcelas();

CREATE TRIGGER trg_lote_valida BEFORE UPDATE OF n_franjas ON trials.lote FOR EACH ROW EXECUTE FUNCTION trials.trg_lote_valida();

ALTER TABLE ONLY public.center
    ADD CONSTRAINT center_lugar_id_fkey FOREIGN KEY (lugar_id) REFERENCES public.lugar(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.center
    ADD CONSTRAINT center_responsable_id_fkey FOREIGN KEY (responsable_id) REFERENCES public.personal(id) ON DELETE RESTRICT;

ALTER TABLE ONLY trials.lote
    ADD CONSTRAINT lote_center_id_fkey FOREIGN KEY (center_id) REFERENCES public.center(lugar_id) ON DELETE CASCADE;

ALTER TABLE ONLY trials.lote_fase
    ADD CONSTRAINT lote_fase_campania_id_fkey FOREIGN KEY (campania_id) REFERENCES trials.campania(id) ON DELETE CASCADE;

ALTER TABLE ONLY trials.lote_fase
    ADD CONSTRAINT lote_fase_lote_id_fkey FOREIGN KEY (lote_id) REFERENCES trials.lote(id) ON DELETE CASCADE;

ALTER TABLE ONLY trials.parcela_campo
    ADD CONSTRAINT parcela_campo_lote_id_fkey FOREIGN KEY (lote_id) REFERENCES trials.lote(id) ON DELETE CASCADE;

CREATE TRIGGER trg_lugar_center BEFORE UPDATE OF tipo ON public.lugar FOR EACH ROW EXECUTE FUNCTION public.trg_lugar_conserva_center();
`;

const BASE_NUEVA_EXTRAS = `
  -- índices que no hacen falta (los cubren otros)
  DROP INDEX IF EXISTS idx_activo_lugar_id;
  DROP INDEX IF EXISTS idx_bitacora_tabla;
  DROP INDEX IF EXISTS idx_mant_detalle_mant;

  -- proveedor: puede ser fabricante y/o comercializador; el NIT es opcional; un nombre una sola vez
  ALTER TABLE proveedor ADD COLUMN IF NOT EXISTS es_fabricante      BOOLEAN NOT NULL DEFAULT FALSE;
  ALTER TABLE proveedor ADD COLUMN IF NOT EXISTS es_comercializador BOOLEAN NOT NULL DEFAULT FALSE;
  ALTER TABLE proveedor ALTER COLUMN nit DROP NOT NULL;
`;

const MODULOS = `
  INSERT INTO modulo (clave, nombre, descripcion, ruta, grupo, orden) VALUES
    ('trials', 'Trials', 'Mapa de los centers de ensayo: lotes, franjas y fases por campaña.', '/admin/trials', 'Trials', 15),
    ('trials_config', 'Configuración de Trials', 'Campañas y centers (imagen, lotes y fases).', '/admin/trials/configuracion', 'Trials', 16)
  ON CONFLICT (clave) DO NOTHING;

  UPDATE rol_modulo rm SET acceso = TRUE
    FROM roles r, modulo m
   WHERE rm.rol_id = r.id AND rm.modulo_id = m.id
     AND r.nombre = 'Administrador' AND m.clave IN ('trials', 'trials_config');
`;

/** Restos de ensayos, evaluaciones, bitácora, lluvia y catálogos (solo existen en bases viejas) */
const LIMPIAR_ENSAYOS = `
  DROP VIEW IF EXISTS trials.v_rendimiento_tratamiento, trials.v_tratamiento_costo, trials.v_protocolo_avance,
                      trials.v_protocolo_resumen, trials.v_ensayo_campo CASCADE;

  DROP TABLE IF EXISTS
    trials.evaluacion_foto, trials.evaluacion_muestra, trials.evaluacion_valor, trials.evaluacion,
    trials.bitacora_trials_producto, trials.bitacora_trials_parcela, trials.bitacora_trials,
    trials.lluvia_registro, trials.pluviometro,
    trials.parcela, trials.protocolo_campo, trials.protocolo_variable_trat, trials.protocolo_variable,
    trials.protocolo_aplicacion, trials.protocolo_tratamiento, trials.protocolo,
    trials.producto_ingrediente, trials.producto, trials.ingrediente_activo,
    trials.variable_opcion, trials.variable, trials.variable_categoria,
    trials.variedad, trials.cultivo, trials.fenologia_estadio, trials.tipo_ensayo, trials.unidad_medida,
    trials.etapa_aplicacion, trials.metodo_aplicacion, trials.estado_vegetacion, trials.labranza,
    trials.cobertura, trials.tipo_suelo, trials.propiedad, trials.parametro
  CASCADE;

  DROP FUNCTION IF EXISTS trials.fn_codigo_protocolo(bigint, bigint) CASCADE;
  DROP FUNCTION IF EXISTS trials.fn_validar_campo_ensayo(bigint, bigint) CASCADE;
  DROP FUNCTION IF EXISTS trials.trg_parcela_campo_valida() CASCADE;
  DROP FUNCTION IF EXISTS trials.trg_protocolo_campo_valida() CASCADE;

  ALTER TABLE center DROP COLUMN IF EXISTS sigla_ensayo;
`;

async function up(client) {
  const yaTieneMapa = (await client.query(`SELECT to_regclass('trials.lote') IS NOT NULL AS ok`)).rows[0].ok;
  if (!yaTieneMapa) {
    await client.query(CREAR_MAPA);
    await client.query(BASE_NUEVA_EXTRAS);
    await client.query(`
      DO $$
      BEGIN
        IF EXISTS (SELECT 1 FROM proveedor GROUP BY LOWER(nombre) HAVING COUNT(*) > 1) THEN
          RAISE NOTICE 'Hay proveedores con nombre repetido: unifícalos y crea uq_proveedor_nombre a mano';
        ELSE
          CREATE UNIQUE INDEX IF NOT EXISTS uq_proveedor_nombre ON proveedor (LOWER(nombre));
        END IF;
      END $$;
    `);
  }
  await client.query(MODULOS);
  await client.query(LIMPIAR_ENSAYOS);
}

// No hay vuelta atrás: restaura la copia de la base si hace falta.
async function down() {}

return { up, down };
})();

const PARTES = [
  { nombre: '014_trials_mapa', ...P014 },
];

export async function up(client) {
  for (const parte of PARTES) await parte.up(client);
}

export async function down(client) {
  for (const parte of [...PARTES].reverse()) await parte.down(client);
}
