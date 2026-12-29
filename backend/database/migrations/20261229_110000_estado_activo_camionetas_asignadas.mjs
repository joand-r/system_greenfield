/**
 * El estado de una camioneta en Activos sigue a su asignación.
 *
 * Hasta hoy, entregar una camioneta con acta no cambiaba su estado en Activos. Desde ahora lo hace el sistema
 * (ASIGNADO al entregar, DISPONIBLE al dar de baja la asignación). Esta migración corrige solo las camionetas que ya
 * están asignadas con acta vigente y siguen con otro estado.
 *
 *   - Solo cambia el estado de camionetas con asignación vigente; no toca las que ya dicen ASIGNADO ni las dadas de baja
 *     (VENDIDO, DONADO, DANADO, TRANSFERIR) o en desuso.
 *   - Es solo de datos. Idempotente.
 *
 * down: no hace nada: no se guardó el estado anterior de cada camioneta.
 */

export async function up(client) {
  await client.query(`
    UPDATE activo a
       SET estado = 'ASIGNADO'
     WHERE a.tipo_activo = 'VEHICULO'
       AND a.estado::text NOT IN ('ASIGNADO', 'VENDIDO', 'DONADO', 'DANADO', 'TRANSFERIR', 'DESUSO')
       AND EXISTS (
         SELECT 1
           FROM actividad_vehicular av
           JOIN actividad_entrega e ON e.actividad_id = av.id
          WHERE av.activo_id = a.id AND av.estado = 'EN_CURSO' AND e.fecha_fin IS NULL
       )
  `);
}

export async function down() {
  // El estado anterior de cada camioneta no se conserva.
}
