/**
 * 013 · Clientes compartidos
 *
 * Los clientes los usan varios módulos: se crea el permiso `clientes` en Gestión. En bases antiguas la tabla
 * pasa además de `trials.cliente` a `public.cliente` (con sus llaves foráneas e índices); en una base nueva
 * la tabla la crea la 014_trials_mapa.
 *
 * Idempotente.
 */

export async function up(client) {
  await client.query(`
    DO $$
    BEGIN
      IF to_regclass('trials.cliente') IS NOT NULL AND to_regclass('public.cliente') IS NULL THEN
        ALTER TABLE trials.cliente SET SCHEMA public;
      END IF;
    END $$;

    INSERT INTO modulo (clave, nombre, descripcion, ruta, grupo, orden) VALUES
      ('clientes', 'Clientes', 'Clientes y empresas a las que se les hacen ensayos, visitas o entregas.', '/admin/clientes', 'Gestión', 12)
    ON CONFLICT (clave) DO UPDATE SET nombre = EXCLUDED.nombre, descripcion = EXCLUDED.descripcion, ruta = EXCLUDED.ruta,
                                      grupo = EXCLUDED.grupo, orden = EXCLUDED.orden;

    UPDATE rol_modulo rm SET acceso = TRUE
      FROM roles r, modulo m
     WHERE rm.rol_id = r.id AND rm.modulo_id = m.id
       AND r.nombre = 'Administrador' AND m.clave = 'clientes';
  `);
}

export async function down(client) {
  await client.query(`
    DELETE FROM modulo WHERE clave = 'clientes';
    DO $$
    BEGIN
      IF to_regclass('public.cliente') IS NOT NULL AND to_regclass('trials.cliente') IS NULL THEN
        ALTER TABLE public.cliente SET SCHEMA trials;
      END IF;
    END $$;
  `);
}
