/**
 * 026 · Servicio menor
 *
 * Un servicio menor (un foco, el limpiaparabrisas, una llanta…) no necesita hoja, firma ni agenda:
 * la solicitud nace ya lista para ingresar al taller (estado RESERVADA) y el operador solo registra el ingreso.
 * Se marca con `es_menor`; la regla "elegir rutinario o reparación" ahora también acepta el servicio menor.
 */
export async function up(client) {
  await client.query(`
    ALTER TABLE solicitud_mantenimiento ADD COLUMN IF NOT EXISTS es_menor boolean NOT NULL DEFAULT false;
    ALTER TABLE solicitud_mantenimiento DROP CONSTRAINT IF EXISTS ck_solicitud_servicio;
    ALTER TABLE solicitud_mantenimiento ADD CONSTRAINT ck_solicitud_servicio CHECK (es_rutinario OR es_reparacion OR es_menor);
  `);
}

export async function down(client) {
  await client.query(`
    DELETE FROM solicitud_mantenimiento WHERE es_menor AND NOT (es_rutinario OR es_reparacion);
    ALTER TABLE solicitud_mantenimiento DROP CONSTRAINT IF EXISTS ck_solicitud_servicio;
    ALTER TABLE solicitud_mantenimiento ADD CONSTRAINT ck_solicitud_servicio CHECK (es_rutinario OR es_reparacion);
    ALTER TABLE solicitud_mantenimiento DROP COLUMN IF EXISTS es_menor;
  `);
}
