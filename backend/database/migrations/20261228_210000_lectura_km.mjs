/**
 * Kilometraje desde la hoja de rendiciones: una lectura por cada fila de combustible (placa, km, fecha y id de la fila).
 *
 *   - `lectura_km.fuente_id` es el id de la fila en la hoja: sincronizar dos veces no duplica nada.
 *   - `estado`: VALIDA (cuenta para el km actual), REVISAR (dato dudoso, con su `motivo`) o DESCARTADA (la descartó una persona).
 *   - `revision`: APROBADA fuerza que una lectura dudosa valga; DESCARTADA la saca. Se conserva al volver a sincronizar.
 *   - `lectura_km_sync`: registro de cada sincronización (cuándo, quién la pidió, cuántas filas, si falló).
 */

export async function up(client) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS lectura_km (
      id           BIGSERIAL PRIMARY KEY,
      fuente_id    VARCHAR(80) NOT NULL UNIQUE,
      placa        VARCHAR(20),
      activo_id    BIGINT REFERENCES activo(id) ON DELETE SET NULL,
      km           INTEGER CHECK (km IS NULL OR km >= 0),
      fecha        DATE NOT NULL,
      responsable  VARCHAR(150),
      estado       VARCHAR(10) NOT NULL DEFAULT 'REVISAR' CHECK (estado IN ('VALIDA', 'REVISAR', 'DESCARTADA')),
      motivo       VARCHAR(20),
      revision     VARCHAR(10) CHECK (revision IN ('APROBADA', 'DESCARTADA')),
      revisada_por BIGINT REFERENCES usuario(id) ON DELETE SET NULL,
      created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_lectura_km_activo_fecha ON lectura_km (activo_id, fecha DESC);
    CREATE INDEX IF NOT EXISTS idx_lectura_km_estado ON lectura_km (estado);
    DROP TRIGGER IF EXISTS trg_lectura_km_updated ON lectura_km;
    CREATE TRIGGER trg_lectura_km_updated BEFORE UPDATE ON lectura_km FOR EACH ROW EXECUTE FUNCTION trg_set_updated_at();

    CREATE TABLE IF NOT EXISTS lectura_km_sync (
      id           BIGSERIAL PRIMARY KEY,
      iniciada_en  TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
      terminada_en TIMESTAMPTZ,
      origen       VARCHAR(10) NOT NULL CHECK (origen IN ('MANUAL', 'AUTO')),
      usuario_id   BIGINT REFERENCES usuario(id) ON DELETE SET NULL,
      leidas       INTEGER,
      nuevas       INTEGER,
      error        TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_lectura_km_sync_inicio ON lectura_km_sync (iniciada_en DESC);
  `);
}

export async function down(client) {
  await client.query(`
    DROP TABLE IF EXISTS lectura_km_sync;
    DROP TABLE IF EXISTS lectura_km;
  `);
}
